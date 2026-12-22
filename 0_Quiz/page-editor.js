// page-editor.js - Create/edit PDF assignment pages and publish them (offline server only)

import { appSettings } from './config.js?v=2.2';
import { cleanQuizTitle } from './utils.js?v=2.2';
import { quizIndex } from './quiz-data.js?v=2.2';
import { renderRichText, ensurePageStyles } from './page-viewer.js';

const GRADES = ['6', '7', '8'];
let hooks = null;      // { getTargets(name), onSaved(oldName, newName) }
let overlay = null;
let state = null;      // the page currently being edited
let dirty = false;
let busy = false;

function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    children.forEach(c => c && node.appendChild(c));
    return node;
}

const button = (text, className, onclick) => el('button', { type: 'button', textContent: text, className, onclick });

async function request(url, options) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Server error (${res.status}). Restart the quiz server if you just updated it.`);
    return data;
}

const postJson = (url, body) => request(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
});

export function isPdfPage(name) {
    return String(quizIndex?.[name] || '').startsWith('pages/');
}

export function initPageEditor(appHooks) {
    hooks = appHooks;
    ensurePageStyles();
    document.head.appendChild(el('link', { rel: 'stylesheet', href: 'page-editor.css' }));
    window.addEventListener('keydown', e => {
        if (e.key === 'Escape' && overlay) {
            e.stopPropagation();
            closeOverlay();
        }
    }, true);
    // A PDF dropped beside the drop zone must not navigate away from the app
    ['dragover', 'drop'].forEach(type => window.addEventListener(type, e => { if (overlay) e.preventDefault(); }));
}

function closeOverlay(force = false) {
    if (!overlay || busy) return false;
    if (!force && dirty && !confirm('Discard your unsaved changes?')) return false;
    overlay.remove();
    overlay = null;
    state = null;
    dirty = false;
    return true;
}

function openOverlay(title, body, footer) {
    if (overlay && !closeOverlay()) return false;
    const card = el('div', { className: 'pe-card' }, [
        el('div', { className: 'pe-head' }, [el('h2', { textContent: title }), button('×', 'pe-x', () => closeOverlay())]),
        el('div', { className: 'pe-body' }, body),
        el('div', { className: 'pe-foot' }, footer)
    ]);
    overlay = el('div', { className: 'pe-overlay' }, [card]);
    document.body.appendChild(overlay);
    return true;
}

// ---------------------------------------------------------------- Editor

export async function openPageEditor(name = null) {
    let page = { info_above: '', info_below: '', pdfs: [] };
    if (name) {
        try {
            page = (await request(`/api/page?name=${encodeURIComponent(name)}`)).page;
        } catch (e) {
            return alert(e.message);
        }
    }

    const weekMatch = name ? name.match(/^W(\d+[A-Za-z]?) - (.*)$/) : null;
    state = {
        originalName: name,
        pdfs: page.pdfs.map(p => ({ ...p })),
        targets: new Set(name ? hooks.getTargets(name) : []),
        hidden: !!name && (window.appConfig?.ignore || []).includes(name)
    };
    const editing = state;

    const title = el('input', { type: 'text', className: 'pe-input', placeholder: 'e.g. Forces and Motion Worksheet', value: weekMatch ? weekMatch[2] : (name || '') });
    const week = el('input', { type: 'text', className: 'pe-input pe-week', placeholder: 'e.g. 18', value: weekMatch ? weekMatch[1] : '' });
    const above = el('textarea', { className: 'pe-input', rows: 5, value: page.info_above || '', placeholder: 'Instructions shown above the PDFs' });
    const below = el('textarea', { className: 'pe-input', rows: 3, value: page.info_below || '', placeholder: 'Extra notes or links shown below the PDFs' });

    const preview = el('div', { className: 'pe-preview' });
    const drawPreview = () => {
        preview.textContent = '';
        if (above.value.trim()) preview.appendChild(renderRichText(above.value));
        preview.appendChild(el('div', { className: 'pe-preview-pdf', textContent: '[ PDFs appear here ]' }));
        if (below.value.trim()) preview.appendChild(renderRichText(below.value));
    };
    above.oninput = below.oninput = drawPreview;
    drawPreview();

    const pdfList = el('div', { className: 'pe-pdfs' });
    const drawPdfs = () => {
        pdfList.textContent = '';
        editing.pdfs.forEach((pdf, i) => {
            const label = el('input', { type: 'text', className: 'pe-input', value: pdf.label, title: 'Heading shown above this PDF' });
            label.oninput = () => { pdf.label = label.value; dirty = true; };
            const move = step => {
                [editing.pdfs[i], editing.pdfs[i + step]] = [editing.pdfs[i + step], editing.pdfs[i]];
                dirty = true;
                drawPdfs();
            };
            const up = button('▲', 'pe-small', () => move(-1));
            const down = button('▼', 'pe-small', () => move(1));
            up.disabled = i === 0;
            down.disabled = i === editing.pdfs.length - 1;
            pdfList.appendChild(el('div', { className: 'pe-pdf-row' }, [
                label,
                el('span', { className: 'pe-muted', textContent: pdf.upload ? 'uploads on save' : 'saved' }),
                up, down,
                button('Remove', 'pe-small', () => { editing.pdfs.splice(i, 1); dirty = true; drawPdfs(); })
            ]));
        });
    };
    drawPdfs();

    const addFiles = files => {
        for (const file of files) {
            if (!/\.pdf$/i.test(file.name)) { alert(`${file.name} is not a PDF.`); continue; }
            if (file.size > 50 * 1024 * 1024) { alert(`${file.name} is larger than 50 MB.`); continue; }
            const stem = file.name.replace(/\.pdf$/i, '');
            editing.pdfs.push({ label: stem, upload: file });
            if (!title.value.trim()) title.value = stem;
            dirty = true;
        }
        drawPdfs();
    };
    const picker = el('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, hidden: true });
    picker.onchange = () => { addFiles(picker.files); picker.value = ''; };
    const drop = button('Drop PDF files here, or click to choose', 'pe-drop', () => picker.click());
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); };

    const hidden = el('input', { type: 'checkbox', checked: editing.hidden });
    const field = (labelText, ...nodes) => el('div', { className: 'pe-field' }, [el('label', { textContent: labelText }), ...nodes]);

    const save = button('Save page', 'btn-primary', async () => {
        if (busy) return;
        const cleanTitle = title.value.trim();
        const wk = week.value.trim().replace(/^w/i, '').toUpperCase();
        if (!cleanTitle) return alert('Please enter a title.');
        if (wk && !/^\d+[A-Z]?$/.test(wk)) return alert('Week should be a number, such as 18 or 18A.');
        if (!editing.pdfs.length && !above.value.trim() && !below.value.trim()) return alert('Add a PDF or some text first.');

        busy = true;
        save.disabled = true;
        save.textContent = 'Saving...';
        try {
            await savePage(editing, {
                name: wk ? `W${wk} - ${cleanTitle}` : cleanTitle,
                info_above: above.value,
                info_below: below.value,
                hidden: hidden.checked
            });
            busy = false;
            closeOverlay(true);
        } catch (e) {
            busy = false;
            save.disabled = false;
            save.textContent = 'Save page';
            alert('Could not save: ' + e.message);
        }
    });

    const body = [
        el('div', { className: 'pe-row' }, [field('Title', title), field('Week', week)]),
        field('PDF files', drop, picker, pdfList),
        field('Additional information (above the PDFs)', above),
        field('Notes (below the PDFs)', below),
        el('div', { className: 'pe-muted', textContent: 'Formatting: # heading, - bullet, 1. numbered, **bold**, [link text](https://...)' }),
        field('Text preview', preview),
        field('Assign to classes', buildClassPicker(editing)),
        el('label', { className: 'pe-check' }, [hidden, el('span', { textContent: 'Hide from students for now' })])
    ];

    const footer = [button('Cancel', 'btn-secondary', () => closeOverlay()), save];
    if (name) footer.unshift(button('New page', 'btn-secondary pe-left', () => openPageEditor()));

    // openOverlay may close a previous editor, which clears `state`
    if (!openOverlay(name ? `Edit page: ${cleanQuizTitle(name)}` : 'New PDF assignment page', body, footer)) return;
    state = editing;
    overlay.querySelector('.pe-body').addEventListener('input', () => { dirty = true; });
    overlay.querySelector('.pe-body').addEventListener('change', () => { dirty = true; });
    if (!name) title.focus();
}

function buildClassPicker(editing) {
    const wrap = el('div', { className: 'pe-classes' });
    const all = [];

    GRADES.forEach(grade => {
        const subjects = appSettings.subjects?.[grade] || [];
        (subjects.length ? subjects : [null]).forEach(subject => {
            const chips = ['A', 'B', 'C'].map(letter => {
                const cls = `G${grade}${letter}`;
                const key = subject ? `${cls}::${subject}` : cls;
                // A class-wide assignment counts for every subject of that class
                if (subject && editing.targets.has(cls)) editing.targets.add(key);
                const chip = button(cls, 'pe-chip', () => {
                    chip.classList.toggle('active');
                    chip.classList.contains('active') ? editing.targets.add(key) : editing.targets.delete(key);
                    dirty = true;
                });
                chip.classList.toggle('active', editing.targets.has(key));
                all.push(chip);
                return chip;
            });
            wrap.appendChild(el('div', { className: 'pe-class-row' }, [
                el('span', { className: 'pe-class-label', textContent: subject ? `Grade ${grade} ${subject}` : `Grade ${grade}` }),
                ...chips,
                button('All', 'pe-small', () => {
                    const turnOn = !chips.every(c => c.classList.contains('active'));
                    chips.filter(c => c.classList.contains('active') !== turnOn).forEach(c => c.click());
                })
            ]));
        });
    });

    // Drop bare class keys that were expanded into per-subject keys above
    GRADES.filter(g => (appSettings.subjects?.[g] || []).length)
        .forEach(g => ['A', 'B', 'C'].forEach(l => editing.targets.delete(`G${g}${l}`)));
    return wrap;
}

// Changes only this assignment's entries, leaving the rest of canvas.json untouched
function assignInCanvas(canvas, oldName, newName, targets) {
    const result = JSON.parse(JSON.stringify(canvas || {}));
    const stamps = {};

    const strip = (node, path) => {
        Object.keys(node).forEach(key => {
            if (node[key] && typeof node[key] === 'object') {
                strip(node[key], [...path, key]);
            } else if (key === oldName || key === newName) {
                stamps[path.join('/')] = node[key];
                delete node[key];
            }
        });
    };
    strip(result, []);

    const now = new Date().toISOString();
    targets.forEach(target => {
        const [cls, subject] = target.split('::');
        const grade = cls[1];
        const path = subject ? [grade, subject, cls] : [grade, cls];
        let node = result;
        path.forEach(key => { node = node[key] = node[key] || {}; });
        node[newName] = stamps[path.join('/')] || Object.values(stamps)[0] || now;
    });
    return result;
}

async function savePage(editing, fields) {
    for (const pdf of editing.pdfs) {
        if (!pdf.upload) continue;
        const res = await request(`/api/upload_pdf?name=${encodeURIComponent(pdf.upload.name)}`, {
            method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: pdf.upload
        });
        pdf.file = res.file;
        delete pdf.upload;
    }

    const oldName = editing.originalName;
    const { name, replaced = [] } = await postJson('/api/page', {
        ...fields,
        original_name: oldName,
        pdfs: editing.pdfs.map(({ file, label }) => ({ file, label }))
    });
    // From here the file exists, so a retry must treat it as an edit
    editing.originalName = name;

    const config = await request('/api/config');
    const gone = new Set([oldName, ...replaced].filter(Boolean));
    const swap = list => [...new Set(list.map(item => (gone.has(item) ? name : item)))];
    const order = config.order || {};
    Object.keys(order).forEach(k => { if (Array.isArray(order[k])) order[k] = swap(order[k]); });
    const ignore = (config.ignore || []).filter(t => t !== name && !gone.has(t));
    if (fields.hidden) ignore.push(name);

    // Titles saved over under different capitals must leave the class lists too
    let canvas = config.canvas;
    replaced.filter(t => t !== name).forEach(t => { canvas = assignInCanvas(canvas, t, t, []); });

    await postJson('/api/config', {
        canvas: assignInCanvas(canvas, oldName || name, name, [...editing.targets]),
        ignore,
        order
    });
    await hooks.onSaved(oldName, name);
}

// ---------------------------------------------------------------- Publishing

export async function openSyncDialog() {
    let settings;
    try {
        settings = await request('/api/sync/settings');
    } catch (e) {
        return alert(e.message);
    }

    const repo = el('input', { type: 'text', className: 'pe-input', value: settings.repo });
    const branch = el('input', { type: 'text', className: 'pe-input', value: settings.branch });
    const folder = el('input', { type: 'text', className: 'pe-input', value: settings.folder });
    const token = el('input', {
        type: 'password', className: 'pe-input', autocomplete: 'off',
        placeholder: settings.has_token ? 'Saved. Leave blank to keep it' : 'Paste your GitHub token'
    });
    const field = (text, node) => el('div', { className: 'pe-field' }, [el('label', { textContent: text }), node]);
    const setup = el('details', { className: 'pe-setup', open: !settings.has_token }, [
        el('summary', { textContent: 'GitHub connection' }),
        el('p', { className: 'pe-muted', textContent: 'On GitHub: Settings > Developer settings > Fine-grained tokens. Allow only this repository, with "Contents: Read and write". The token is stored in your user folder on this computer, never in the website.' }),
        field('Repository (owner/name)', repo),
        field('Branch', branch),
        field('Quiz folder in the repository', folder),
        field('Access token', token)
    ]);
    const results = el('div', { className: 'pe-changes' });
    let boxes = [];

    const run = async (label, task) => {
        if (busy) return;
        busy = true;
        check.disabled = publish.disabled = true;
        results.textContent = label;
        try {
            await task();
        } catch (e) {
            results.textContent = e.message;
        }
        busy = false;
        check.disabled = false;
        publish.disabled = !boxes.length;
    };

    const check = button('Check for changes', 'btn-secondary', () => run('Comparing with the website...', async () => {
        boxes = [];
        await postJson('/api/sync/settings', { repo: repo.value, branch: branch.value, folder: folder.value, token: token.value });
        token.value = '';
        const { changes, warnings } = await request('/api/sync/preview');
        results.textContent = '';
        setup.open = false;
        if (!changes.length) {
            results.textContent = 'The website is already up to date.';
            return;
        }
        warnings.forEach(w => results.appendChild(el('div', { className: 'pe-warning', textContent: w })));
        results.appendChild(el('div', { className: 'pe-muted', textContent: 'Ticked files will be published. Anything published is public, including hidden pages.' }));
        boxes = changes.map(change => {
            const box = el('input', { type: 'checkbox', checked: change.checked, value: change.path });
            results.appendChild(el('label', { className: 'pe-change' }, [
                box,
                el('span', { className: `pe-tag ${change.action}`, textContent: change.action }),
                el('span', { className: 'pe-path', textContent: change.path }),
                el('span', { className: 'pe-muted', textContent: change.note })
            ]));
            return box;
        });
    }));

    const publish = button('Publish ticked files', 'btn-primary', () => {
        const paths = boxes.filter(b => b.checked).map(b => b.value);
        if (!paths.length) return alert('Tick at least one file.');
        run('Publishing...', async () => {
            const res = await postJson('/api/sync/publish', { paths });
            boxes = [];
            results.textContent = `Published ${res.count} file(s). The website usually updates within a few minutes.`;
        });
    });
    publish.disabled = true;

    openOverlay('Sync to website', [setup, results], [button('Close', 'btn-secondary', () => closeOverlay()), check, publish]);
}
