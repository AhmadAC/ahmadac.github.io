// chemistry-svg.js - Pure SVG generators for Periodic Table tiles, Bohr models, Lewis structures, and SVG superscript normalization

import { createMolecularLewisSVG } from './molecular-lewis-svg.js?v=2.2';

export { createMolecularLewisSVG };

export function normalizeSvgSuperscripts(svgStr) {
    if (!svgStr || typeof svgStr !== 'string') return svgStr;
    if (!/baseline-shift/i.test(svgStr)) return svgStr;
    if (typeof DOMParser === 'undefined') return svgStr;

    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgStr, 'text/html');
        const svgEl = doc.body && doc.body.querySelector('svg');
        if (!svgEl) return svgStr;

        const parseFontSize = (el, fallback) => {
            if (!el) return fallback;
            const attrSize = el.getAttribute('font-size');
            if (attrSize) {
                const parsed = parseFloat(attrSize);
                if (!isNaN(parsed) && parsed > 0) return parsed;
            }
            const styleAttr = el.getAttribute('style') || '';
            const styleMatch = styleAttr.match(/font-size\s*:\s*([0-9.]+)/i);
            if (styleMatch) {
                const parsed = parseFloat(styleMatch[1]);
                if (!isNaN(parsed) && parsed > 0) return parsed;
            }
            return fallback;
        };

        const getBaselineShiftKind = (el) => {
            if (!el || el.nodeType !== 1) return null;
            const attr = (el.getAttribute('baseline-shift') || '').trim().toLowerCase();
            if (attr === 'super' || attr === 'sub') return attr;
            const styleAttr = el.getAttribute('style') || '';
            const styleMatch = styleAttr.match(/baseline-shift\s*:\s*(super|sub)\b/i);
            return styleMatch ? styleMatch[1].toLowerCase() : null;
        };

        const stripBaselineShift = (el) => {
            el.removeAttribute('baseline-shift');
            const styleAttr = el.getAttribute('style');
            if (styleAttr && /baseline-shift/i.test(styleAttr)) {
                const cleaned = styleAttr
                    .replace(/baseline-shift\s*:\s*[^;]+;?/gi, '')
                    .trim();
                if (cleaned) el.setAttribute('style', cleaned);
                else el.removeAttribute('style');
            }
        };

        const addDy = (el, delta) => {
            if (!delta) return;
            const existing = parseFloat(el.getAttribute('dy') || '0');
            const base = isNaN(existing) ? 0 : existing;
            const next = Math.round((base + delta) * 100) / 100;
            el.setAttribute('dy', String(next));
        };

        const svgNS = 'http://www.w3.org/2000/svg';
        const textElements = svgEl.querySelectorAll('text');

        textElements.forEach((textEl) => {
            const parentFontSize = parseFontSize(textEl, 14);
            let pendingShift = 0;
            const children = Array.from(textEl.childNodes);

            children.forEach((node) => {
                if (node.nodeType === 1 && node.tagName.toLowerCase() === 'tspan') {
                    const kind = getBaselineShiftKind(node);
                    if (kind) {
                        stripBaselineShift(node);
                        const shift = kind === 'super'
                            ? -Math.round(parentFontSize * 0.36 * 10) / 10
                            : Math.round(parentFontSize * 0.22 * 10) / 10;

                        if (node.hasAttribute('y')) {
                            addDy(node, shift);
                        } else {
                            addDy(node, shift + pendingShift);
                        }
                        pendingShift = -shift;
                    } else {
                        if (node.hasAttribute('y')) {
                            pendingShift = 0;
                        } else if (pendingShift !== 0) {
                            addDy(node, pendingShift);
                            pendingShift = 0;
                        }
                    }
                } else if (node.nodeType === 3) {
                    if (pendingShift !== 0 && node.nodeValue && node.nodeValue.length > 0) {
                        const wrapper = doc.createElementNS(svgNS, 'tspan');
                        wrapper.setAttribute('dy', String(Math.round(pendingShift * 100) / 100));
                        wrapper.textContent = node.nodeValue;
                        textEl.replaceChild(wrapper, node);
                        pendingShift = 0;
                    }
                }
            });
        });

        return svgEl.outerHTML;
    } catch (e) {
        console.error('normalizeSvgSuperscripts error:', e);
        return svgStr;
    }
}

export function createElementTileSVG(opts = {}) {
    const symbol = String(opts.symbol || "X");
    const number = opts.number !== undefined ? String(opts.number) : "";
    const name = String(opts.name || "");
    const mass = opts.mass !== undefined ? String(opts.mass) : "";
    const width = opts.width || 120;
    const height = opts.height || 140;

    let stroke = opts.stroke || opts.outline || opts.border || opts.color;
    const hasQuestionMark = symbol.includes('?') || number.includes('?') || name.includes('?') || mass.includes('?');

    if (!stroke) {
        if (opts.isQuestion || hasQuestionMark) {
            stroke = "#ea580c";
        } else {
            stroke = "#008ee2";
        }
    } else if (String(stroke).trim().toLowerCase() === "orange") {
        stroke = "#ea580c";
    }

    const isOrange = (stroke === "#ea580c" || opts.isQuestion || hasQuestionMark);
    const extraClass = isOrange ? " question-tile" : "";
    const strokeAttr = `stroke="${stroke}"`;

    return `<svg class="element-tile-svg${extraClass}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" width="${width}" height="${height}">
        <rect class="tile-bg" x="3" y="3" width="114" height="134" rx="10" ry="10" fill="#ffffff" ${strokeAttr} stroke-width="3"/>
        <text class="tile-number" x="12" y="24" font-size="14" font-weight="700">${number}</text>
        <text class="tile-symbol" x="60" y="76" font-size="38" font-weight="800" text-anchor="middle">${symbol}</text>
        <text class="tile-name" x="60" y="102" font-size="12" font-weight="600" text-anchor="middle">${name}</text>
        <text class="tile-mass" x="60" y="124" font-size="12" font-weight="500" text-anchor="middle">${mass}</text>
    </svg>`;
}

export function createBohrModelSVG(opts = {}) {
    const rawShells = opts.shells || [2, 8, 5];
    const shells = Array.isArray(rawShells) ? rawShells.map(Number) : String(rawShells).split(/[,\s]+/).map(Number);
    const width = opts.width || 170;
    const height = opts.height || 170;
    const showConfig = opts.showConfig === true;

    const cx = 100;
    const cy = 100;
    const numShells = Math.max(1, shells.length);
    const maxRadius = 78;
    const baseRadius = 26;
    const radiusStep = (maxRadius - baseRadius) / Math.max(1, numShells);

    let ringsSvg = "";
    let electronsSvg = "";

    const compassBaseAngles = [
        -Math.PI / 2, // North (0)
        0,            // East  (1)
        Math.PI / 2,  // South (2)
        Math.PI       // West  (3)
    ];

    shells.forEach((electronCount, sIdx) => {
        const r = baseRadius + (sIdx + 1) * radiusStep;
        ringsSvg += `<circle class="bohr-shell-ring" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4,4"/>`;

        const count = Math.max(0, parseInt(electronCount, 10) || 0);
        if (count === 0) return;

        let compassCounts = [0, 0, 0, 0];

        // First shell always places electrons at North and South (never North and East)
        if (sIdx === 0) {
            if (count === 1) {
                compassCounts = [1, 0, 0, 0];
            } else if (count === 2) {
                compassCounts = [1, 0, 1, 0];
            } else {
                const singles = Math.min(count, 4);
                for (let i = 0; i < singles; i++) {
                    compassCounts[i] = 1;
                }
                const pairs = Math.min(Math.max(0, count - 4), 4);
                for (let i = 0; i < pairs; i++) {
                    compassCounts[i] = 2;
                }
            }
        } else {
            const singles = Math.min(count, 4);
            for (let i = 0; i < singles; i++) {
                compassCounts[i] = 1;
            }
            const pairs = Math.min(Math.max(0, count - 4), 4);
            for (let i = 0; i < pairs; i++) {
                compassCounts[i] = 2;
            }
        }

        const delta = Math.max(0.12, Math.min(0.24, 7.5 / r));

        compassCounts.forEach((cNum, cIdx) => {
            const baseAngle = compassBaseAngles[cIdx];
            if (cNum === 1) {
                const ex = cx + r * Math.cos(baseAngle);
                const ey = cy + r * Math.sin(baseAngle);
                electronsSvg += `<circle class="bohr-electron" cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4.2" fill="#008ee2" stroke="#ffffff" stroke-width="1.5"/>`;
            } else if (cNum >= 2) {
                const ex1 = cx + r * Math.cos(baseAngle - delta);
                const ey1 = cy + r * Math.sin(baseAngle - delta);
                const ex2 = cx + r * Math.cos(baseAngle + delta);
                const ey2 = cy + r * Math.sin(baseAngle + delta);
                electronsSvg += `<circle class="bohr-electron" cx="${ex1.toFixed(1)}" cy="${ey1.toFixed(1)}" r="4.2" fill="#008ee2" stroke="#ffffff" stroke-width="1.5"/>`;
                electronsSvg += `<circle class="bohr-electron" cx="${ex2.toFixed(1)}" cy="${ey2.toFixed(1)}" r="4.2" fill="#008ee2" stroke="#ffffff" stroke-width="1.5"/>`;
            }
        });
    });

    const configStr = shells.join(', ');

    return `<svg class="bohr-model-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${width}" height="${height}">
        ${ringsSvg}
        <circle class="bohr-nucleus" cx="${cx}" cy="${cy}" r="11" fill="#94a3b8" stroke="#64748b" stroke-width="1.5"/>
        ${electronsSvg}
        ${showConfig ? `<text class="bohr-config-lbl" x="${cx}" y="194" font-size="11" font-weight="700" text-anchor="middle">(${configStr})</text>` : ''}
    </svg>`;
}

export function createLewisStructureSVG(opts = {}) {
    if (opts.molecule || opts.mol) {
        return createMolecularLewisSVG(opts);
    }

    const symbol = String(opts.symbol || "X");
    const valence = Math.min(8, Math.max(0, parseInt(opts.valence !== undefined ? opts.valence : (opts.dots !== undefined ? opts.dots : 0), 10)));
    const width = opts.width || 120;
    const height = opts.height || 120;

    let dotCoords = [];
    if (valence === 1) dotCoords = [{ cx: 50, cy: 18 }];
    else if (valence === 2) dotCoords = [{ cx: 50, cy: 18 }, { cx: 82, cy: 50 }];
    else if (valence === 3) dotCoords = [{ cx: 50, cy: 18 }, { cx: 82, cy: 50 }, { cx: 50, cy: 82 }];
    else if (valence === 4) dotCoords = [{ cx: 50, cy: 18 }, { cx: 82, cy: 50 }, { cx: 50, cy: 82 }, { cx: 18, cy: 50 }];
    else if (valence === 5) dotCoords = [{ cx: 43, cy: 18 }, { cx: 57, cy: 18 }, { cx: 82, cy: 50 }, { cx: 50, cy: 82 }, { cx: 18, cy: 50 }];
    else if (valence === 6) dotCoords = [{ cx: 43, cy: 18 }, { cx: 57, cy: 18 }, { cx: 82, cy: 43 }, { cx: 82, cy: 57 }, { cx: 50, cy: 82 }, { cx: 18, cy: 50 }];
    else if (valence === 7) dotCoords = [{ cx: 43, cy: 18 }, { cx: 57, cy: 18 }, { cx: 82, cy: 43 }, { cx: 82, cy: 57 }, { cx: 43, cy: 82 }, { cx: 57, cy: 82 }, { cx: 18, cy: 50 }];
    else if (valence >= 8) dotCoords = [{ cx: 43, cy: 18 }, { cx: 57, cy: 18 }, { cx: 82, cy: 43 }, { cx: 82, cy: 57 }, { cx: 43, cy: 82 }, { cx: 57, cy: 82 }, { cx: 18, cy: 43 }, { cx: 18, cy: 57 }];

    const dotsSvg = dotCoords.map(d => `<circle class="lewis-dot" cx="${d.cx}" cy="${d.cy}" r="4.2" fill="#008ee2"/>`).join("");

    return `<svg class="lewis-structure-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${width}" height="${height}">
        <text class="lewis-symbol" x="50" y="60" font-size="34" font-weight="bold" text-anchor="middle">${symbol}</text>
        ${dotsSvg}
    </svg>`;
}

export function expandDiagramShortcodesAndTags(text, isQuestion = false) {
    if (!text || typeof text !== 'string') return text;

    text = text.replace(/<element-tile\b([^>]*)(?:>(?:[\s\S]*?<\/element-tile>)?|\/>)/gi, (match, attrs) => {
        const cleanAttrs = attrs.replace(/&quot;/g, '"');
        const getAttr = (name) => {
            const m = cleanAttrs.match(new RegExp(`${name}=["']([^"']*)["']`, 'i'));
            return m ? m[1] : '';
        };
        return createElementTileSVG({
            symbol: getAttr('symbol'),
            number: getAttr('number'),
            name: getAttr('name'),
            mass: getAttr('mass'),
            stroke: getAttr('stroke') || getAttr('outline') || getAttr('border') || getAttr('color'),
            isQuestion: isQuestion
        });
    });

    text = text.replace(/<bohr-model\b([^>]*)(?:>(?:[\s\S]*?<\/bohr-model>)?|\/>)/gi, (match, attrs) => {
        const cleanAttrs = attrs.replace(/&quot;/g, '"');
        const getAttr = (name) => {
            const m = cleanAttrs.match(new RegExp(`${name}=["']([^"']*)["']`, 'i'));
            return m ? m[1] : '';
        };
        return createBohrModelSVG({
            symbol: getAttr('symbol'),
            protons: getAttr('protons'),
            shells: getAttr('shells') || [2, 8, 5]
        });
    });

    text = text.replace(/<lewis-structure\b([^>]*)(?:>(?:[\s\S]*?<\/lewis-structure>)?|\/>)/gi, (match, attrs) => {
        const cleanAttrs = attrs.replace(/&quot;/g, '"');
        const getAttr = (name) => {
            const m = cleanAttrs.match(new RegExp(`${name}=["']([^"']*)["']`, 'i'));
            return m ? m[1] : '';
        };
        const mol = getAttr('molecule') || getAttr('mol');
        if (mol) {
            return createMolecularLewisSVG({ molecule: mol });
        }
        return createLewisStructureSVG({
            symbol: getAttr('symbol'),
            valence: getAttr('valence') || getAttr('dots') || 0
        });
    });

    text = text.replace(/\[LEWIS_MOL:([^\]]+)\]/gi, (match, body) => {
        return createMolecularLewisSVG({ molecule: body.trim() });
    });

    text = text.replace(/\[ELEMENT:([^\]]+)\]/gi, (match, body) => {
        const parts = body.split(':').map(s => s.trim());
        let number = "", symbol = "", name = "", mass = "";
        if (/^\d+$/.test(parts[0])) {
            number = parts[0];
            symbol = parts[1] || "";
            name = parts[2] || "";
            mass = parts[3] || "";
        } else {
            symbol = parts[0] || "";
            number = parts[1] || "";
            name = parts[2] || "";
            mass = parts[3] || "";
        }
        return createElementTileSVG({ symbol, number, name, mass, isQuestion: isQuestion });
    });

    text = text.replace(/\[BOHR:([^\]]+)\]/gi, (match, body) => {
        const parts = body.split(':').map(s => s.trim());
        let symbol = parts[0] || "";
        let shellsStr = parts.length > 2 ? parts[2] : (parts[1] || "2,8,5");
        let protons = parts.length > 2 ? parts[1] : "";
        return createBohrModelSVG({ symbol, protons, shells: shellsStr });
    });

    text = text.replace(/\[LEWIS:([^\]]+)\]/gi, (match, body) => {
        const parts = body.split(':').map(s => s.trim());
        const symbol = parts[0] || "X";
        const valence = parts[1] || 0;
        return createLewisStructureSVG({ symbol, valence });
    });

    return text;
}