// resources-editor.js - Ctrl+0 editor for the Class Resources page (offline server only)
import { readSections, displayName, renderResourcesPage } from './resources-page.js';
import { recursiveDecode, safeJsonParse } from './utils.js?v=2.2';

let overlay = null;
let sections = [];
let dirty = false;
let busy = false;

function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    children.forEach(c => c && node.appendChild(c));
    return node;
}

const button = (text, className, onclick, title = '') =>
    el('button', { type: 'button', textContent: text, className, onclick, title });

async function request(url, options) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Server error (${res.status}). Restart the quiz server after updating it.`);
    return data;
}

function ensureStyles() {
    ['page-editor.css', 'resources-editor.css'].forEach(file => {
        const href = new URL(`./${file}`, import.meta.url).href;
        if ([...document.styleSheets].some(s => s.href === href)) return;
        if (document.querySelector(`link[href="${href}"]`)) return;
        document.head.appendChild(el('link', { rel: 'stylesheet', href }));
    });
}

export function closeResourcesEditor(force = false) {
    if (!overlay || busy) return;
    if (!force && dirty && !confirm('Discard your unsaved changes?')) return;
    overlay.remove();
    overlay = null;
}

function move(list, index, step) {
    const [item] = list.splice(index, 1);
    list.splice(index + step, 0, item);
}

// "molview.org" means a website, not a file in the quiz folder
function fixAddress(value) {
    const text = value.trim();
    return /^(www\.)?([\w-]+\.)+(com|org|net|io|dev|edu|gov|cn|co|uk|me|app|ai)([\/?#]|$)/i.test(text)
        ? `https://${text}` : text;
}

function input(value, placeholder, onInput) {
    const node = el('input', { className: 'pe-input', value, placeholder, ariaLabel: placeholder });
    node.addEventListener('input', () => { onInput(node.value); dirty = true; });
    return node;
}

function rowTools(list, index, redraw, what) {
    const up = button('↑', 'pe-small', () => { move(list, index, -1); dirty = true; redraw(); }, `Move ${what} up`);
    const down = button('↓', 'pe-small', () => { move(list, index, 1); dirty = true; redraw(); }, `Move ${what} down`);
    up.disabled = index === 0;
    down.disabled = index === list.length - 1;
    const remove = button('Remove', 'pe-small re-remove', () => {
        if (what === 'section' && list[index].rows.length && !confirm('Remove this section and all its links?')) return;
        list.splice(index, 1);
        dirty = true;
        redraw();
    });
    return el('div', { className: 're-tools' }, [up, down, remove]);
}

function linkRow(section, row, index, redraw, showError) {
    const address = input(row.href, 'Web address, e.g. https://molview.org', v => { row.href = v; });
    const picker = el('input', { type: 'file', hidden: true });
    const attach = button('Attach file', 'pe-small', () => picker.click());
    picker.addEventListener('change', async () => {
        const file = picker.files[0];
        if (!file) return;
        busy = true;
        attach.disabled = true;
        attach.textContent = 'Uploading…';
        try {
            const res = await request(`/api/upload_resource?name=${encodeURIComponent(file.name)}`, {
                method: 'POST', body: file
            });
            row.href = res.file;
            row.label = row.label || file.name.replace(/\.[^.]+$/, '');
            dirty = true;
            busy = false;
            redraw();
        } catch (err) {
            busy = false;
            attach.disabled = false;
            attach.textContent = 'Attach file';
            showError(err.message);
        }
    });
    return el('div', { className: 're-link' }, [
        input(row.label, 'Name shown on the page', v => { row.label = v; }),
        el('div', { className: 're-address' }, [address, attach, picker]),
        input(row.note, 'Note under the name (optional)', v => { row.note = v; }),
        rowTools(section.rows, index, redraw, 'link')
    ]);
}

function build() {
    const body = el('div', { className: 'pe-body' });
    const error = el('div', { className: 'pe-warning', hidden: true, role: 'alert' });
    const showError = message => { error.textContent = message; error.hidden = !message; };

    const redraw = () => {
        const scroll = body.scrollTop;
        body.replaceChildren(...sections.map((section, i) => el('div', { className: 're-section' }, [
            el('div', { className: 're-section-head' }, [
                input(section.title, 'Section title', v => { section.title = v; }),
                rowTools(sections, i, redraw, 'section')
            ]),
            ...section.rows.map((row, j) => linkRow(section, row, j, redraw, showError)),
            section.extra.length
                ? input(section.extra.join(' '), 'Text under the table', v => { section.extra = [v]; })
                : null,
            button('+ Add link', 'pe-small', () => {
                section.rows.push({ label: '', href: '', note: '' });
                dirty = true;
                redraw();
                body.querySelectorAll('.re-section')[i].querySelector('.re-link:last-of-type input').focus();
            })
        ])), button('+ Add section', 'pe-chip', () => {
            sections.push({ title: '', rows: [{ label: '', href: '', note: '' }], extra: [] });
            dirty = true;
            redraw();
            body.lastChild.previousSibling.querySelector('input').focus();
        }));
        body.scrollTop = scroll;
    };

    const save = button('Save changes', 'pe-chip active', async () => {
        if (busy) return;
        busy = true;
        save.disabled = true;
        showError('');
        try {
            sections.forEach(s => s.rows.forEach(r => { r.href = fixAddress(r.href); }));
            const doc = await request('/api/resources', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sections })
            });
            busy = false;
            document.querySelectorAll('.document-content').forEach(c => {
                if (c.querySelector('.res-page')) renderResourcesPage(c, doc);
            });
            closeResourcesEditor(true);
        } catch (err) {
            busy = false;
            save.disabled = false;
            showError(err.message);
        }
    });

    redraw();
    const card = el('div', { className: 'pe-card re-card', role: 'dialog', ariaLabel: 'Edit Class Resources' }, [
        el('div', { className: 'pe-head' }, [
            el('h2', { textContent: 'Edit Class Resources' }),
            button('×', 'pe-x', () => closeResourcesEditor(), 'Close')
        ]),
        body,
        error,
        el('div', { className: 'pe-foot' }, [button('Cancel', 'pe-small', () => closeResourcesEditor()), save])
    ]);
    overlay = el('div', { className: 'pe-overlay' }, [card]);
    document.body.appendChild(overlay);
}

let opening = false;

export async function openResourcesEditor() {
    if (overlay || opening) return;
    opening = true;
    try {
        const res = await fetch(`0_Quiz/media/Resources.json?t=${Date.now()}`);
        if (!res.ok) throw new Error(`Could not read Resources.json (${res.status})`);
        const found = readSections(recursiveDecode(safeJsonParse(await res.text())));
        if (!found) throw new Error('This page has pictures or tables. Please edit it in the word processor.');
        sections = found.map(s => ({
            title: s.title,
            rows: s.rows.map(r => ({ label: displayName(r), href: r.href, note: r.note })),
            extra: s.extra
        }));
        dirty = false;
        ensureStyles();
        build();
    } catch (err) {
        alert(err.message);
    } finally {
        opening = false;
    }
}
