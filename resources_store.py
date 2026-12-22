# resources_store.py - Saves the Class Resources editor (offline server only)
import os
import re
import json
import html
import hashlib

from config import DATA_DIR
from quiz_store import robust_json_load_file
from page_store import PageError, safe_stem, data_path, write_atomic, backup

ALLOWED_FILES = {
    '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.zip',
    '.png', '.jpg', '.jpeg', '.mp4', '.mp3', '.py', '.ino', '.blend'
}


def _media_dir():
    """The media folder as it is spelled on disk (Windows may have 'Media')."""
    try:
        return next(n for n in os.listdir(DATA_DIR) if n.lower() == 'media')
    except (OSError, StopIteration):
        return 'media'


def save_file(filename, data):
    """Stores an attached file and returns the link to put in the document."""
    stem, ext = os.path.splitext(os.path.basename(filename.replace('\\', '/')))
    ext = ext.lower()
    if ext not in ALLOWED_FILES:
        raise PageError(f"'{ext or filename}' files cannot be attached.")
    stem = safe_stem(stem, 80) or 'file'
    name = f"{stem}{ext}"
    path = data_path(f"{_media_dir()}/resources/{name}")
    if os.path.isfile(path):
        with open(path, 'rb') as f:
            if f.read() != data:
                # Never overwrite a different file that happens to share the name
                name = f"{stem}-{hashlib.sha1(data).hexdigest()[:8]}{ext}"
                path = data_path(f"{_media_dir()}/resources/{name}")
    write_atomic(path, data)
    return f"media/resources/{name}"


def _clean(value):
    return re.sub(r'\s+', ' ', str(value or '')).strip()


def _build_html(sections):
    """Writes the same simple layout the word processor uses, so both can edit it."""
    out = ['<!DOCTYPE html><html><head><meta charset="utf-8" /></head>'
           '<body style="font-family:\'Calibri\'; font-size:12pt;">']
    links = 0
    for section in sections:
        title = _clean(section.get('title'))
        if not title:
            raise PageError("Every section needs a title.")
        out.append('<p><span style="font-family:\'Calibri Light\'; font-size:18pt; '
                   f'font-weight:700; color:#00bcd4;">{html.escape(title)}</span></p>')
        for row in section.get('rows') or []:
            label, href, note = (_clean(row.get(k)) for k in ('label', 'href', 'note'))
            if not label or not href:
                raise PageError(f"Each link in '{title}' needs a name and an address.")
            scheme = re.match(r'([a-z][a-z0-9+.-]+):', href, re.I)
            if scheme and scheme.group(1).lower() not in ('http', 'https', 'mailto'):
                raise PageError(f"'{label}' has an address that is not allowed.")
            before = f'{html.escape(note)} ' if note else ''
            out.append(f'<p>{before}<a href="{html.escape(href, quote=True)}">{html.escape(label)}</a></p>')
            links += 1
        extra = [_clean(t) for t in section.get('extra') or [] if _clean(t)]
        if not extra and not section.get('rows'):
            raise PageError(f"'{title}' is empty. Add a link or remove the section.")
        out.extend(f'<p>{html.escape(t)}</p>' for t in extra)
        out.append('<p><br /></p>')
    if not links:
        raise PageError("Keep at least one link on the page.")
    out.append('</body></html>')
    return '\n'.join(out)


def save(payload):
    sections = payload.get('sections') or []
    rel = f"{_media_dir()}/Resources.json"
    path = data_path(rel)
    existing = robust_json_load_file(path) or {}
    doc = {
        "metadata": existing.get('metadata') or {"type": "document", "format": "html"},
        "data": _build_html(sections),
        "widgets": []
    }
    if os.path.isfile(path):
        backup(rel)
    write_atomic(path, json.dumps(doc, indent=4, ensure_ascii=False).encode('utf-8'))
    return doc
