// page-viewer.js - Displays PDF assignment pages (online and offline)

let pdfjsPromise = null;

function loadPdfJs() {
    if (!pdfjsPromise) {
        pdfjsPromise = import('./vendor/pdf.min.js').then(lib => {
            lib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.js', import.meta.url).href;
            return lib;
        }).catch(err => {
            pdfjsPromise = null;
            throw err;
        });
    }
    return pdfjsPromise;
}

export function ensurePageStyles() {
    if (document.getElementById('page-viewer-css')) return;
    const link = document.createElement('link');
    link.id = 'page-viewer-css';
    link.rel = 'stylesheet';
    link.href = new URL('./page-viewer.css', import.meta.url).href;
    document.head.appendChild(link);
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// **bold**, [label](https://...) and bare links. Built from DOM nodes, never innerHTML.
function appendInline(parent, text) {
    const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)|(https?:\/\/[^\s<]+)/g;
    let last = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
        parent.appendChild(document.createTextNode(text.slice(last, match.index)));
        if (match[1] !== undefined) {
            parent.appendChild(el('strong', '', match[1]));
        } else {
            const a = el('a', '', match[2] || match[4]);
            a.href = match[3] || match[4];
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            parent.appendChild(a);
        }
        last = pattern.lastIndex;
    }
    parent.appendChild(document.createTextNode(text.slice(last)));
}

// "# Heading", "- bullet", "1. numbered", blank line = new paragraph
export function renderRichText(text) {
    const box = el('div', 'page-text');
    let list = null;
    let para = null;

    String(text || '').split(/\r?\n/).forEach(line => {
        const heading = line.match(/^(#{1,3})\s+(.*)/);
        const bullet = line.match(/^\s*[-*•]\s+(.*)/);
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)/);

        if (bullet || numbered) {
            const tag = bullet ? 'UL' : 'OL';
            if (!list || list.tagName !== tag) {
                list = box.appendChild(el(tag));
                if (numbered) list.start = Number(numbered[1]);
            }
            appendInline(list.appendChild(el('li')), bullet ? bullet[1] : numbered[2]);
            para = null;
        } else if (heading) {
            appendInline(box.appendChild(el(`h${heading[1].length + 2}`)), heading[2]);
            list = para = null;
        } else if (!line.trim()) {
            list = para = null;
        } else {
            if (para) para.appendChild(el('br'));
            else para = box.appendChild(el('p'));
            appendInline(para, line);
            list = null;
        }
    });
    return box;
}

export function pdfUrl(file) {
    return '0_Quiz/' + String(file).split('/').map(encodeURIComponent).join('/');
}

async function renderPdf(url, holder) {
    try {
        const lib = await loadPdfJs();
        if (!holder.isConnected) return;
        const task = lib.getDocument({
            url,
            isEvalSupported: false,
            cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/',
            cMapPacked: true
        });
        const pdf = await task.promise;
        holder.textContent = '';

        const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
        const drawn = new WeakMap(); // canvas -> width it was drawn at

        const draw = async (slot) => {
            const canvas = slot.firstChild;
            const width = slot.clientWidth;
            if (!width || Math.abs((drawn.get(canvas) || 0) - width) < 8) return;
            drawn.set(canvas, width);
            const page = await pdf.getPage(Number(slot.dataset.page));
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: width / base.width * Math.min(window.devicePixelRatio || 1, 2) });
            const buffer = document.createElement('canvas');
            buffer.width = Math.floor(viewport.width);
            buffer.height = Math.floor(viewport.height);
            await page.render({ canvasContext: buffer.getContext('2d'), viewport }).promise;
            canvas.width = buffer.width;
            canvas.height = buffer.height;
            canvas.getContext('2d').drawImage(buffer, 0, 0);
            slot.style.aspectRatio = `${base.width} / ${base.height}`;
        };

        // Pages are drawn only as they scroll into view, to keep memory low on phones
        const observer = new IntersectionObserver(entries => {
            if (!holder.isConnected) {
                observer.disconnect();
                task.destroy();
                return;
            }
            entries.filter(e => e.isIntersecting).forEach(e => draw(e.target).catch(console.error));
        }, { rootMargin: '600px' });

        for (let n = 1; n <= pdf.numPages; n++) {
            const slot = el('div', 'pdf-sheet');
            slot.dataset.page = n;
            slot.style.aspectRatio = `${first.width} / ${first.height}`;
            slot.appendChild(el('canvas'));
            holder.appendChild(slot);
            observer.observe(slot);
        }
    } catch (err) {
        console.error('PDF display failed:', err);
        holder.textContent = 'The preview could not be shown here. Use Download to open the PDF.';
    }
}

export function renderPdfPage(container, rawData) {
    ensurePageStyles();
    const data = rawData.page || {};
    container.textContent = '';
    const root = container.appendChild(el('div', 'pdf-page'));

    if (data.info_above) root.appendChild(renderRichText(data.info_above));

    (data.pdfs || []).forEach(item => {
        const section = root.appendChild(el('section', 'pdf-block'));
        const head = section.appendChild(el('div', 'pdf-block-head'));
        head.appendChild(el('h3', '', item.label));
        const link = head.appendChild(el('a', 'pdf-download', 'Download'));
        link.href = pdfUrl(item.file);
        link.download = `${item.label}.pdf`;
        const holder = section.appendChild(el('div', 'pdf-sheets', 'Loading PDF...'));
        renderPdf(pdfUrl(item.file), holder);
    });

    if (data.info_below) root.appendChild(renderRichText(data.info_below));
}
