// resources-page.js - Turns the word processor's Resources.json into section tables.
// Keep editing the document as usual: large text (16pt+) starts a section, each link becomes a row,
// and plain text just before a link becomes that row's note.

const ICONS = {
    rules: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
    science: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
    book: '<path d="M12 6c-2-2-5-2-9-1v14c4-1 7-1 9 1 2-2 5-2 9-1V5c-4-1-7-1-9 1zM12 6v14"/>',
    pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6"/>',
    video: '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>',
    form: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'
};

// First match on the section heading picks its icon and colour
const THEMES = [
    [/rule|consent|form/i, 'rules', '#d9467a'],
    [/cod|program|python/i, 'code', '#7c5cff'],
    [/blender|3d|model/i, 'cube', '#e8760c'],
    [/typ|keyboard/i, 'keyboard', '#0f9d8a'],
    [/science|resource|chem|physic/i, 'science', '#008ee2'],
    [/.*/, 'book', '#5b7c99']
];

// Friendly names for links that were pasted as bare web addresses
const SITE_NAMES = {
    'blindtyping.com': 'BlindTyping lessons',
    'typingmentor.com': 'TypingMentor finger guide',
    'speedtypingonline.com': 'Speed Typing Online tutor',
    'ratatype.com': 'Ratatype typing tutor',
    'monkeytype.com': 'Monkeytype speed practice'
};

function ensureStyles() {
    if (document.getElementById('resources-page-css')) return;
    const link = document.createElement('link');
    link.id = 'resources-page-css';
    link.rel = 'stylesheet';
    link.href = new URL('./resources-page.css', import.meta.url).href;
    document.head.appendChild(link);
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function icon(name) {
    const span = el('span', 'res-icon');
    span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
    return span;
}

// Reads the document line by line (paragraphs and <br> both end a line)
function readLines(body) {
    const lines = [];
    let line = { heading: '', parts: [] };
    const endLine = () => {
        if (line.heading.trim() || line.parts.length) lines.push(line);
        line = { heading: '', parts: [] };
    };
    const walk = (node, big) => {
        if (node.nodeType === Node.TEXT_NODE) {
            if (big) line.heading += node.textContent;
            else if (node.textContent.trim()) line.parts.push({ text: node.textContent.trim() });
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE || /^(STYLE|SCRIPT)$/.test(node.tagName)) return;
        if (node.tagName === 'BR') return endLine();
        if (node.tagName === 'A' && node.getAttribute('href')) {
            line.parts.push({ href: node.getAttribute('href').trim(), label: node.textContent.trim() });
            return;
        }
        const size = /font-size:\s*([\d.]+)pt/i.exec(node.getAttribute('style') || '');
        const isBig = /^H[1-6]$/.test(node.tagName) || (size ? Number(size[1]) >= 16 : big);
        const isBlock = /^(P|DIV|LI|H[1-6])$/.test(node.tagName);
        if (isBlock) endLine();
        node.childNodes.forEach(child => walk(child, isBig));
        if (isBlock) endLine();
    };
    body.childNodes.forEach(child => walk(child, false));
    endLine();
    return lines;
}

function toSections(lines) {
    const sections = [];
    let current = null;
    let pending = [];
    const section = title => {
        current = { title, rows: [], extra: [] };
        sections.push(current);
    };
    const flush = () => {
        if (pending.length) {
            if (!current) section('Resources');
            current.extra.push(...pending);
        }
        pending = [];
    };
    lines.forEach(line => {
        if (line.heading.trim()) {
            flush();
            section(line.heading.trim());
        }
        let lastRow = null;
        line.parts.forEach(part => {
            if (part.href) {
                if (!current) section('Resources');
                const note = pending.join(' ').replace(/\s*:$/, '');
                lastRow = { href: part.href, label: part.label || part.href, note };
                current.rows.push(lastRow);
                pending = [];
            } else {
                pending.push(part.text);
            }
        });
        // Text after the last link on a line belongs to that link
        if (lastRow && pending.length) {
            lastRow.note = [lastRow.note, ...pending].filter(Boolean).join(' ');
            pending = [];
        }
    });
    flush();
    return sections.filter(s => s.rows.length || s.extra.length);
}

// null when the document has content that sections of links cannot hold
export function readSections(rawData) {
    if (!rawData || rawData.widgets?.length) return null;
    const doc = new DOMParser().parseFromString(rawData.data || '', 'text/html');
    if (doc.querySelector('img, table, svg, iframe, video')) return null;
    return toSections(readLines(doc.body));
}

// Bare web addresses get a readable name
export function displayName(row) {
    if (!/^https?:\/\//i.test(row.label)) return row.label;
    try {
        const host = new URL(row.href).hostname.replace(/^www\./, '');
        return SITE_NAMES[host] || host;
    } catch (_) {
        return row.label;
    }
}

function describe(row) {
    const href = row.href.replace(/\\/g, '/');
    const external = /^(https?:|mailto:)/i.test(href);
    // Any other scheme (javascript:, data:, ...) is never made clickable
    if (!external && /^[a-z][a-z0-9+.-]+:/i.test(href)) return null;

    let host = '';
    if (external && !/^mailto:/i.test(href)) {
        try { host = new URL(href).hostname.replace(/^www\./, ''); } catch (_) {}
    }
    const name = displayName(row).replace(/\.pdf$/i, '');
    let url = href;
    if (!external) url = '0_Quiz/' + href.replace(/^(\.\/)?(0_Quiz\/)?/, '').replace(/#/g, '%23');

    let type = ['web', 'Website', 'Open'];
    let file = '';
    if (!external && !/\.html?$/i.test(href)) {
        file = href.split('/').pop();
        try { file = decodeURIComponent(file); } catch (_) {}
        type = /\.pdf$/i.test(href) ? ['pdf', 'PDF', 'Download'] : ['download', 'File', 'Download'];
    } else if (/forms\.(office|gle)|docs\.google\.com\/forms/i.test(href)) {
        type = ['form', 'Form', 'Fill in'];
    } else if (/youtu\.?be|youku|bilibili|vimeo/i.test(host)) {
        type = ['video', 'Video', 'Watch'];
    } else if (/\/download\/?($|\?)/i.test(href)) {
        type = ['download', 'Download', 'Get'];
    }

    const note = row.note && !name.toLowerCase().includes(row.note.toLowerCase()) ? row.note : '';
    return { name, url, file, type, detail: [note, host].filter(Boolean) };
}

function buildTable(rows, title) {
    const table = el('table', 'res-table');
    table.appendChild(el('caption', 'res-sr', title));
    const head = table.createTHead().insertRow();
    ['Resource', 'Type', 'Link'].forEach(text => {
        const th = el('th', '', text);
        th.scope = 'col';
        head.appendChild(th);
    });
    const body = table.createTBody();
    rows.forEach(item => {
        const tr = body.insertRow();

        const nameCell = tr.insertCell();
        nameCell.appendChild(el('span', 'res-name', item.name));
        item.detail.forEach(text => nameCell.appendChild(el('span', 'res-detail-line', text)));

        const typeCell = tr.insertCell();
        const badge = el('span', 'res-type');
        badge.append(icon(item.type[0]), el('span', '', item.type[1]));
        typeCell.appendChild(badge);

        const a = el('a', 'res-open', item.type[2]);
        a.href = item.url;
        a.setAttribute('aria-label', `${item.type[2]} ${item.name}`);
        if (item.file) {
            a.download = item.file;
        } else {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
        }
        tr.insertCell().appendChild(a);
    });
    return table;
}

// Returns false when the document has content a table would lose, so the caller shows it as-is
export function renderResourcesPage(container, rawData) {
    const sections = readSections(rawData);
    if (!container || !sections?.some(s => s.rows.length)) return false;

    ensureStyles();
    const page = el('div', 'res-page');
    const nav = el('nav', 'res-nav');
    nav.setAttribute('aria-label', 'Jump to section');
    page.appendChild(nav);

    sections.forEach(section => {
        const [, iconName, colour] = THEMES.find(t => t[0].test(section.title));
        const block = el('section', 'res-section');
        block.style.setProperty('--accent', colour);

        const heading = el('h3', 'res-heading');
        heading.append(icon(iconName), el('span', '', section.title));
        block.appendChild(heading);

        const rows = section.rows.map(describe).filter(Boolean);
        if (rows.length) block.appendChild(buildTable(rows, section.title));
        section.extra.forEach(text => block.appendChild(el('p', 'res-text', text)));
        page.appendChild(block);

        const jump = el('button', 'res-jump');
        jump.type = 'button';
        jump.style.setProperty('--accent', colour);
        jump.append(icon(iconName), el('span', '', section.title));
        jump.addEventListener('click', () => block.scrollIntoView({ block: 'start' }));
        nav.appendChild(jump);
    });

    container.replaceChildren(page);
    return true;
}
