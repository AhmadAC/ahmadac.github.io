# github_sync.py - Publishes offline changes to the GitHub Pages website (standard library only)
import os
import json
import base64
import hashlib
import threading
import urllib.request
import urllib.parse
import urllib.error

from config import DATA_DIR, WEB_DIR, CONFIG_FILES
from quiz_store import update_quiz_index
from page_store import PageError, PAGES_DIR, PDF_DIR, write_atomic

# Kept in the user's home folder so the access token can never be published with the website
STATE_DIR = os.path.join(os.path.expanduser('~'), '.mrcooper_quiz')
STATE_FILE = os.path.join(STATE_DIR, 'github_sync.json')
DEFAULTS = {"repo": "ahmadac/ahmadac.github.io", "branch": "main", "folder": "0_Quiz", "token": ""}

# Student results, webhook keys and local bookkeeping never leave this computer
PRIVATE_FILES = {'quizresults.json', 'autolink.json', 'missing.json', 'folder_config.txt'}
SHARED_CONFIG = CONFIG_FILES - {'QuizResults.json', 'autolink.json', 'missing.json'}
# Website files that must be online for PDF pages and Class Resources to display
SITE_FILES = [
    'view-mixin.js', 'page-viewer.js', 'page-viewer.css',
    'resources-page.js', 'resources-page.css',
    'vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'vendor/pdfjs-LICENSE.txt',
]

_LOCK = threading.RLock()


def _load_state():
    try:
        with open(STATE_FILE, 'r', encoding='utf-8') as f:
            state = json.load(f)
    except (OSError, ValueError):
        state = {}
    for key, value in DEFAULTS.items():
        state.setdefault(key, value)
    state.setdefault('published', {})   # repo path -> sha of the last version we published
    state.setdefault('removed', [])     # repo paths deleted or renamed in the app
    return state


def _save_state(state):
    write_atomic(STATE_FILE, json.dumps(state, indent=2).encode('utf-8'))
    try:
        os.chmod(STATE_FILE, 0o600)
    except OSError:
        pass


def get_settings():
    state = _load_state()
    return {"repo": state['repo'], "branch": state['branch'], "folder": state['folder'],
            "has_token": bool(state['token'])}


def save_settings(payload):
    with _LOCK:
        state = _load_state()
        previous = (state['repo'], state['branch'], state['folder'])
        for key in ('repo', 'branch', 'folder'):
            value = str(payload.get(key) or '').strip().strip('/')
            if value:
                state[key] = value
        token = str(payload.get('token') or '').strip()
        if token:
            state['token'] = token
        if (state['repo'], state['branch'], state['folder']) != previous:
            state['published'], state['removed'] = {}, []
        _save_state(state)
    return get_settings()


def record_removed(data_rels):
    """Remembers files deleted in the app so the next sync can delete them online."""
    if not data_rels:
        return
    with _LOCK:
        state = _load_state()
        paths = {f"{state['folder']}/{rel.replace(os.sep, '/')}" for rel in data_rels}
        state['removed'] = sorted(set(state['removed']) | paths)
        _save_state(state)


def _api(state, method, url, body=None):
    if not state['token']:
        raise PageError("Add your GitHub access token first.")
    req = urllib.request.Request(
        f"https://api.github.com/repos/{state['repo']}{url}",
        data=json.dumps(body).encode('utf-8') if body is not None else None,
        method=method,
        headers={
            'Authorization': f"Bearer {state['token']}",
            'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'User-Agent': 'MrCooperQuizServer-App',
        })
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            return json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        hints = {
            401: "GitHub rejected the token. Create a new one and paste it in.",
            403: "The token is not allowed to do this. It needs 'Contents: Read and write' on the repository.",
            404: "Repository or branch not found, or the token cannot access it.",
            422: "The website changed while publishing. Please check again.",
        }
        raise PageError(hints.get(e.code, f"GitHub error {e.code}"), 502)
    except urllib.error.URLError as e:
        raise PageError(f"Could not reach GitHub: {e.reason}", 502)


def _blob_sha(data):
    return hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest()


def _read(path):
    with open(path, 'rb') as f:
        return f.read()


def _remote_blob(state, sha):
    return base64.b64decode(_api(state, 'GET', f"/git/blobs/{sha}")['content'])


def _parse(data):
    try:
        return json.loads(data.decode('utf-8-sig'), strict=False)
    except ValueError:
        return None


def _local_files(folder):
    """Maps repo path -> local file path for everything that may be published."""
    files = {}
    for root, dirs, names in os.walk(DATA_DIR):
        dirs[:] = [d for d in dirs if not d.startswith('.') and d != '__pycache__']
        for name in names:
            if name.startswith('.') or name.lower() in PRIVATE_FILES or name.endswith(('.tmp', '.pyc')):
                continue
            path = os.path.join(root, name)
            rel = os.path.relpath(path, DATA_DIR).replace('\\', '/')
            # The website is case-sensitive and every link says 'media/'
            if rel.lower().startswith('media/'):
                rel = 'media/' + rel[6:]
            files[f"{folder}/{rel}"] = path
    for rel in SITE_FILES:
        path = os.path.join(WEB_DIR, rel)
        if os.path.isfile(path):
            files[rel] = path
    return files


def _canvas_names(node, found):
    if isinstance(node, dict):
        for key, value in node.items():
            if isinstance(value, dict):
                _canvas_names(value, found)
            else:
                found.add(key)
    return found


def _remote_state(state):
    ref = _api(state, 'GET', f"/git/ref/heads/{urllib.parse.quote(state['branch'])}")
    head = ref['object']['sha']
    tree_sha = _api(state, 'GET', f"/git/commits/{head}")['tree']['sha']
    tree = _api(state, 'GET', f"/git/trees/{tree_sha}?recursive=1")
    if tree.get('truncated'):
        raise PageError("The repository is too large to compare safely.", 502)
    return head, tree_sha, {t['path']: t['sha'] for t in tree['tree'] if t['type'] == 'blob'}


def _plan(state):
    update_quiz_index()
    head, tree_sha, remote = _remote_state(state)
    folder = state['folder']
    local = _local_files(folder)
    index_path = f"{folder}/quiz_index.json"
    changes, warnings = [], []

    for path, source in sorted(local.items()):
        if path == index_path:
            continue
        data = _read(source)
        old = remote.get(path)
        if old == _blob_sha(data):
            continue
        is_text = path.endswith(('.json', '.js', '.css', '.html', '.txt'))
        if old and is_text and old == _blob_sha(data.replace(b'\r\n', b'\n')):
            continue

        rel = path[len(folder) + 1:] if path.startswith(folder + '/') else None
        managed = rel is not None and (
            rel.startswith((PAGES_DIR + '/', PDF_DIR + '/', 'media/resources/'))
            or rel == 'media/Resources.json' or rel in SHARED_CONFIG)
        last = state['published'].get(path)
        conflict = bool(old and last and old != last)
        note = ''

        if rel is None:
            # Website code: only pre-selected while the live site is missing PDF page support
            checked = old is None or (last is not None and old == last)
            if old and path == 'view-mixin.js' and b'resources-page' not in _remote_blob(state, old):
                checked, note = True, 'needed to show PDF and resource pages online'
        elif managed:
            checked = not conflict
        else:
            checked = old is not None and last == old

        if rel in SHARED_CONFIG and old and path.endswith('.json'):
            theirs, ours = _parse(_remote_blob(state, old)), _parse(data)
            if theirs is not None and theirs == ours:
                continue
            if rel == 'canvas.json':
                removed_names = {os.path.splitext(os.path.basename(p))[0] for p in state['removed']}
                lost = _canvas_names(theirs, set()) - _canvas_names(ours, set()) - removed_names
                if lost:
                    warnings.append("Publishing canvas.json will un-assign these from the live site: "
                                    + ', '.join(sorted(lost)))

        if conflict:
            note = 'also changed online since your last sync'
        elif not note and not checked:
            note = 'not made by the page editor, tick to include'
        changes.append({"path": path, "action": "update" if old else "add", "checked": checked, "note": note})

    for path in sorted((set(state['published']) | set(state['removed'])) - set(local)):
        if path in remote and path.startswith(folder + '/') and path != index_path:
            changes.append({"path": path, "action": "delete", "checked": True, "note": ''})

    return head, tree_sha, remote, local, changes, warnings


def preview():
    with _LOCK:
        state = _load_state()
        _, _, _, _, changes, warnings = _plan(state)
    return {"changes": changes, "warnings": warnings}


def _merged_index(state, remote, local, selected):
    """Builds the online quiz_index.json from what will actually exist online."""
    folder = state['folder']
    index_path = f"{folder}/quiz_index.json"
    old = _parse(_remote_blob(state, remote[index_path])) if index_path in remote else {}
    index = dict(old or {})
    final = set(remote)
    for path, action in selected.items():
        (final.discard if action == 'delete' else final.add)(path)
    local_index, _ = update_quiz_index()
    for name, rel in local_index.items():
        if f"{folder}/{rel}" in final:
            index[name] = rel
    index = {name: rel for name, rel in index.items() if f"{folder}/{rel}" in final}
    return None if index == old else json.dumps(index, indent=4).encode('utf-8')


def publish(paths):
    with _LOCK:
        state = _load_state()
        head, tree_sha, remote, local, changes, _ = _plan(state)
        wanted = set(paths or [])
        selected = {c['path']: c['action'] for c in changes if c['path'] in wanted}
        uploads = {p: _read(local[p]) for p, a in selected.items() if a != 'delete'}
        index_data = _merged_index(state, remote, local, selected)
        if index_data is not None:
            uploads[f"{state['folder']}/quiz_index.json"] = index_data

        entries, shas = [], {}
        for path, data in uploads.items():
            sha = _api(state, 'POST', '/git/blobs',
                       {"content": base64.b64encode(data).decode('ascii'), "encoding": "base64"})['sha']
            shas[path] = sha
            entries.append({"path": path, "mode": "100644", "type": "blob", "sha": sha})
        deletes = [p for p, a in selected.items() if a == 'delete']
        entries += [{"path": p, "mode": "100644", "type": "blob", "sha": None} for p in deletes]
        if not entries:
            raise PageError("Nothing selected to publish.")

        new_tree = _api(state, 'POST', '/git/trees', {"base_tree": tree_sha, "tree": entries})['sha']
        commit = _api(state, 'POST', '/git/commits', {
            "message": f"Publish from quiz server ({len(entries)} files)",
            "tree": new_tree, "parents": [head]})['sha']
        _api(state, 'PATCH', f"/git/refs/heads/{urllib.parse.quote(state['branch'])}",
             {"sha": commit, "force": False})

        state['published'].update(shas)
        for path in deletes:
            state['published'].pop(path, None)
        state['removed'] = [p for p in state['removed'] if p not in deletes]
        _save_state(state)
    return {"success": True, "count": len(entries)}
