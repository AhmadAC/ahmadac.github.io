# page_store.py - Storage for PDF assignment pages (offline server only)
import os
import re
import json
import html
import hashlib
import shutil
import time

from config import DATA_DIR, CONFIG_FILES
from quiz_store import robust_json_load_file, update_quiz_index

PAGES_DIR = 'pages'
PDF_DIR = 'media/pdfs'
MAX_PDF_BYTES = 50 * 1024 * 1024
BACKUP_DIR = os.path.join(os.path.expanduser('~'), '.mrcooper_quiz', 'backups')


class PageError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def safe_stem(text, limit=90):
    """Turns free text into a filename that is valid on Windows, Linux and in URLs."""
    text = re.sub(r'[\\/:*?"<>|#%\x00-\x1f]+', ' ', str(text or ''))
    return re.sub(r'\s+', ' ', text).strip(' .')[:limit].strip(' .')


def data_path(rel):
    base = os.path.abspath(DATA_DIR)
    target = os.path.abspath(os.path.join(base, rel))
    if target == base or os.path.commonpath([base, target]) != base:
        raise PageError("Invalid file path", 403)
    return target


def write_atomic(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'wb') as f:
        f.write(data)
    os.replace(tmp, path)


def save_pdf(filename, data):
    if not data.startswith(b'%PDF'):
        raise PageError(f"'{filename}' is not a PDF file.")
    if len(data) > MAX_PDF_BYTES:
        raise PageError("PDF is larger than 50 MB. Please compress it first.")
    stem = safe_stem(os.path.splitext(os.path.basename(filename))[0], 60) or 'document'
    # The content hash stops two different files with the same name overwriting each other
    rel = f"{PDF_DIR}/{stem}-{hashlib.sha1(data).hexdigest()[:8]}.pdf"
    write_atomic(data_path(rel), data)
    return rel


def is_page(doc):
    return isinstance(doc, dict) and isinstance(doc.get('metadata'), dict) and doc['metadata'].get('kind') == 'pdf_page'


def iter_pages():
    """Yields (relative_path, document) for every PDF page in the quiz folder."""
    index, _ = update_quiz_index()
    for rel in index.values():
        doc = robust_json_load_file(os.path.join(DATA_DIR, rel))
        if is_page(doc):
            yield rel, doc


def load_page(name):
    index, _ = update_quiz_index()
    rel = index.get(name)
    doc = robust_json_load_file(os.path.join(DATA_DIR, rel)) if rel else None
    if not is_page(doc):
        raise PageError("Page not found", 404)
    return doc


def _fallback_html(page):
    """Plain HTML copy of the page, used by older versions of the viewer."""
    def block(text):
        return '<p>' + html.escape(text).replace('\n', '<br>') + '</p>' if text else ''

    links = ''.join(
        f'<li><a href="{html.escape(p["file"], quote=True)}">{html.escape(p["label"])}</a></li>'
        for p in page['pdfs']
    )
    return f'<div style="padding:20px">{block(page["info_above"])}<ul>{links}</ul>{block(page["info_below"])}</div>'


def files_named(name):
    """Every quiz file with this title (ignoring case), as relative paths."""
    wanted = f"{name}.json".lower()
    found = []
    for root, dirs, files in os.walk(DATA_DIR):
        dirs[:] = [d for d in dirs if d not in ('media', 'bonus')]
        found += [os.path.relpath(os.path.join(root, f), DATA_DIR).replace('\\', '/')
                  for f in files if f.lower() == wanted]
    return found


def backup(rel):
    """Keeps a private copy of a file that is about to be saved over."""
    target = os.path.join(BACKUP_DIR, f"{time.strftime('%Y%m%d-%H%M%S')}-{os.path.basename(rel)}")
    os.makedirs(BACKUP_DIR, exist_ok=True)
    shutil.copy2(data_path(rel), target)


def save_page(payload):
    """Creates or updates a page, saving over any assignment with the same title."""
    name = safe_stem(payload.get('name'), 140)
    original = str(payload.get('original_name') or '')
    if not name or name.startswith('['):
        raise PageError("Please enter a title.")
    if f"{name}.json".lower() in {c.lower() for c in CONFIG_FILES} or name.lower() == 'resources':
        raise PageError("That title is reserved. Please choose another.")

    index, _ = update_quiz_index()
    old_rel = index.get(original) if original else None
    old_doc = robust_json_load_file(os.path.join(DATA_DIR, old_rel)) if old_rel else None
    if original and not is_page(old_doc):
        raise PageError("The page being edited no longer exists.", 404)

    pdfs = []
    for item in payload.get('pdfs') or []:
        rel = str(item.get('file', ''))
        if not rel.startswith(PDF_DIR + '/') or not os.path.isfile(data_path(rel)):
            raise PageError(f"Missing PDF: {rel}")
        label = str(item.get('label') or '').strip() or os.path.splitext(os.path.basename(rel))[0]
        pdfs.append({"file": rel, "label": label})

    page = {
        "info_above": str(payload.get('info_above') or '').strip(),
        "info_below": str(payload.get('info_below') or '').strip(),
        "pdfs": pdfs,
    }
    doc = {"metadata": {"type": "document", "kind": "pdf_page"}, "page": page, "data": _fallback_html(page)}

    folder = os.path.dirname(old_rel) if old_rel else PAGES_DIR
    rel = f"{folder}/{name}.json" if folder else f"{name}.json"

    # Clear out other assignments holding this title so the new page takes their place
    removed, replaced, old_pdfs = [], [], []
    for other in files_named(name):
        if other == old_rel:
            continue
        doc_there = robust_json_load_file(data_path(other))
        if is_page(doc_there):
            old_pdfs += [p.get('file', '') for p in doc_there['page'].get('pdfs', [])]
        backup(other)
        replaced.append(os.path.basename(other)[:-5])
        if other != rel:
            os.remove(data_path(other))
            removed.append(other)

    write_atomic(data_path(rel), json.dumps(doc, indent=4, ensure_ascii=False).encode('utf-8'))

    if old_rel and old_rel != rel:
        old_path = data_path(old_rel)
        # On Windows a case-only rename points at the file just written
        if os.path.exists(old_path) and not os.path.samefile(old_path, data_path(rel)):
            os.remove(old_path)
            removed.append(old_rel)
        elif os.path.exists(old_path):
            os.replace(old_path, data_path(rel))
            removed.append(old_rel)

    if old_doc:
        old_pdfs += [p.get('file', '') for p in old_doc['page'].get('pdfs', [])]
    removed.extend(remove_unused_pdfs(old_pdfs))

    update_quiz_index()
    return {"name": name, "replaced": replaced, "removed_paths": removed}


def used_pdfs():
    return {p.get('file') for _, doc in iter_pages() for p in doc.get('page', {}).get('pdfs', [])}


def remove_unused_pdfs(candidates):
    """Deletes the candidate PDFs that no page links to any more."""
    used = used_pdfs()
    removed = []
    for rel in candidates:
        if rel and rel.startswith(PDF_DIR + '/') and rel not in used:
            path = data_path(rel)
            if os.path.isfile(path):
                os.remove(path)
                removed.append(rel)
    return removed
