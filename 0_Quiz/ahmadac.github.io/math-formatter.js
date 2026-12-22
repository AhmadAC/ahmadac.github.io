// math-formatter.js - LaTeX math rendering, stacked fraction formatting, caret superscripts, and SVG-safe display formatting

import { expandDiagramShortcodesAndTags, normalizeSvgSuperscripts } from './chemistry-svg.js?v=2.2';

export function renderMathToHtml(text) {
    if (!text || typeof text !== 'string') return "";

    const protectedBlocks = [];
    text = text.replace(/(<svg[\s\S]*?<\/svg>|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>)/gi, (match) => {
        const idx = protectedBlocks.length;
        const normalized = /^<svg\b/i.test(match) ? normalizeSvgSuperscripts(match) : match;
        protectedBlocks.push(normalized);
        return `@@PROTECTEDBLK${idx}@@`;
    });

    function convertSup(expStr) {
        const clean = expStr.trim();
        return clean ? `<sup>${clean}</sup>` : '';
    }

    function formatMathExpr(expr) {
        let s = expr.trim();
        let placeholders = {};

        let lastS = "";
        while (s.includes('\\frac{') && s !== lastS) {
            lastS = s;
            s = s.replace(/\\frac\{((?:[^{}]|\{[^{}]*\})+)\}\{((?:[^{}]|\{[^{}]*\})+)\}/g, (match, num, den) => {
                num = num.trim();
                den = den.trim();
                if (num === '1' && den === '2') return '&frac12;';
                if (num === '1' && den === '4') return '&frac14;';
                if (num === '3' && den === '4') return '&frac34;';
                return `<span style="white-space: nowrap;"><sup>${num}</sup>&frasl;<sub>${den}</sub></span>`;
            });
        }

        s = s.replace(/\\(?:text|mathrm|mathbf|textbf)\{([^}]+)\}\^\{([^}]+)\}/g, (m, txt, exp) => {
            let idx = Object.keys(placeholders).length;
            let key = `@@MATHTXT${idx}@@`;
            let prefix = (m.startsWith('\\text{ ') || txt.startsWith(' ')) ? "&nbsp;" : "";
            placeholders[key] = `${prefix}${txt.trim()}${convertSup(exp)}`;
            return key;
        });

        s = s.replace(/\\(?:text|mathrm|mathbf|textbf)\{([^}]+)\}\^((?:[+-]?\d+(?:\.\d+)?(?:[+-](?![a-zA-Z0-9]))?)|(?:[+-]?[a-zA-Z])|[+-])/g, (m, txt, exp) => {
            let idx = Object.keys(placeholders).length;
            let key = `@@MATHTXT${idx}@@`;
            let prefix = (m.startsWith('\\text{ ') || txt.startsWith(' ')) ? "&nbsp;" : "";
            placeholders[key] = `${prefix}${txt.trim()}${convertSup(exp)}`;
            return key;
        });

        s = s.replace(/\\(?:text|mathrm|mathbf|textbf)\{([^}]+)\}/g, (m, content) => {
            let origContent = content;
            content = content.trim();
            let idx = Object.keys(placeholders).length;
            let key = `@@MATHTXT${idx}@@`;
            if (["GPE", "KE", "Total Energy", "constant"].includes(content) || (content.length > 1 && content === content.toUpperCase())) {
                placeholders[key] = `<b>${content}</b>`;
            } else {
                let prefix = (m.startsWith('\\text{ ') || origContent.startsWith(' ')) ? "&nbsp;" : "";
                placeholders[key] = `${prefix}${content}`;
            }
            return key;
        });

        const symbols = [
            [/\\times\b/g, ' &times; '],
            [/\\cdot\b/g, ' &sdot; '],
            [/\\div\b/g, ' &divide; '],
            [/\\pm\b/g, ' &plusmn; '],
            [/\\mp\b/g, ' &#8723; '],
            [/\\approx\b/g, ' &asymp; '],
            [/\\neq\b/g, ' &ne; '],
            [/\\ne\b/g, ' &ne; '],
            [/\\leq\b/g, ' &le; '],
            [/\\le\b/g, ' &le; '],
            [/\\geq\b/g, ' &ge; '],
            [/\\ge\b/g, ' &ge; '],
            [/\\infty\b/g, ' &infin; '],
            [/\\circ\b/g, '&deg;'],
            [/\\degree\b/g, '&deg;'],
            [/\\Delta\b/g, '&Delta;'],
            [/\\alpha\b/g, '&alpha;'],
            [/\\beta\b/g, '&beta;'],
            [/\\theta\b/g, '&theta;'],
            [/\\lambda\b/g, '&lambda;'],
            [/\\mu\b/g, '&mu;'],
            [/\\pi\b/g, '&pi;'],
            [/\\rho\b/g, '&rho;'],
            [/\\sigma\b/g, '&sigma;'],
            [/\\omega\b/g, '&omega;'],
            [/\\Omega\b/g, '&Omega;'],
            [/\\rightarrow\b/g, ' &rarr; '],
            [/\\leftarrow\b/g, ' &larr; '],
            [/\\quad\b/g, ' &nbsp;&nbsp; '],
            [/\\qquad\b/g, ' &nbsp;&nbsp;&nbsp;&nbsp; '],
            [/\\,/g, ' '],
            [/\\;/g, ' '],
            [/\\!/g, '']
        ];
        symbols.forEach(([pat, repl]) => {
            s = s.replace(pat, repl);
        });

        s = s.replace(/\^\{([^}]+)\}/g, (match, exp) => convertSup(exp));
        s = s.replace(/\^((?:[+-]?\d+(?:\.\d+)?(?:[+-](?![a-zA-Z0-9]))?)|(?:[+-]?[a-zA-Z])|[+-])/g, (match, exp) => convertSup(exp));
        s = s.replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
        s = s.replace(/_([0-9a-zA-Z+\-]+)/g, '<sub>$1</sub>');

        let parts = s.split(/(<\/?[a-zA-Z!][^>]*>|&[a-zA-Z0-9#]+;|@@MATHTXT\d+@@)/);
        for (let i = 0; i < parts.length; i++) {
            if (!parts[i].startsWith('<') && !parts[i].startsWith('&') && !parts[i].startsWith('@@MATHTXT')) {
                parts[i] = parts[i].replace(/(?<![a-zA-Z/])([a-zA-Z])(?![a-zA-Z/²³⁴¹⁰⁺⁻])/g, '<i>$1</i>');
            }
        }
        s = parts.join('');

        for (let key in placeholders) {
            s = s.replace(key, placeholders[key]);
        }

        s = s.replace(/ {2,}/g, ' ');
        return s;
    }

    let blockMathRegex = /\$\$(.*?)\$\$|\\\[(.*?)\\\]/gs;
    text = text.replace(blockMathRegex, (match, g1, g2) => {
        let expr = g1 || g2;
        if (!expr) return "";
        let formatted = formatMathExpr(expr);
        return `<div style="margin: 6px 0; padding: 6px 14px; background-color: rgba(0, 142, 226, 0.08); border-left: 3px solid #008ee2; border-radius: 4px; font-size: 15px; color: #1a365d;">${formatted}</div>`;
    });

    let inlineMathRegex = /\$([^\$\n]+?)\$|\\\((.*?)\\\)/g;
    text = text.replace(inlineMathRegex, (match, g1, g2) => {
        let expr = g1 || g2;
        if (!expr) return "";
        if (/^\s*\d+(\.\d+)?\s*$/.test(expr)) {
            return `$${expr}`;
        }
        let formatted = formatMathExpr(expr);
        return `<span style="font-family: inherit;">${formatted}</span>`;
    });

    // Apply bold formatting across inline tags (like <sup>, <sub>, <i>) while skipping URLs and HTML tags containing '*'
    const boldMasks = [];
    text = text.replace(/(https?:\/\/[^\s<>"']+|<\/?[a-zA-Z!][^>]*\*[^>]*>)/gi, (match) => {
        const idx = boldMasks.length;
        boldMasks.push(match);
        return `@@BOLDMASK${idx}@@`;
    });

    text = text.replace(/\*\*((?:(?!<\/?(?:div|p|table|tr|td|th|li|ul|ol|h[1-6])\b|@@PROTECTEDBLK\d+@@)[^\n])+?)\*\*/gi, '<b>$1</b>');

    boldMasks.forEach((masked, idx) => {
        text = text.replace(`@@BOLDMASK${idx}@@`, () => masked);
    });

    // Convert plain-text caret superscripts (e.g. 10^4, 10^-15, 10^n, 10^{-3}, m/s^2, Ca^2+) outside HTML tags and URLs
    const plainCaretRegex = /([a-zA-Z0-9.)\]])\^(?:\{([^{}]+)\}|((?:[+-]?\d+(?:\.\d+)?(?:[+-](?![a-zA-Z0-9]))?)|(?:[+-]?[a-zA-Z]+)|[+-]))/g;
    const supSegments = text.split(/(<\/?[a-zA-Z!][^>]*>|https?:\/\/[^\s<]+|@@PROTECTEDBLK\d+@@)/);
    for (let i = 0; i < supSegments.length; i++) {
        if (!/^<\/?[a-zA-Z!]/.test(supSegments[i]) && !/^https?:\/\//i.test(supSegments[i]) && !supSegments[i].startsWith('@@PROTECTEDBLK')) {
            supSegments[i] = supSegments[i].replace(plainCaretRegex, (match, base, bracedExp, plainExp) => {
                const exp = bracedExp !== undefined ? bracedExp : plainExp;
                return `${base}${convertSup(exp)}`;
            });
        }
    }
    text = supSegments.join('');

    protectedBlocks.forEach((blk, idx) => {
        text = text.replace(`@@PROTECTEDBLK${idx}@@`, () => blk);
    });

    return text;
}

export function formatDisplayString(str) {
    if (typeof str !== 'string') return str;

    try {
        let expanded = expandDiagramShortcodesAndTags(str);

        const trimmed = expanded.trim();
        if (trimmed.startsWith('<svg') && trimmed.endsWith('</svg>')) {
            return normalizeSvgSuperscripts(trimmed);
        }

        const svgTokens = [];
        expanded = expanded.replace(/<svg[\s\S]*?<\/svg>/gi, (m) => {
            const token = `<svg-token data-idx="${svgTokens.length}"></svg-token>`;
            svgTokens.push(normalizeSvgSuperscripts(m));
            return token;
        });

        let formatted = renderMathToHtml(expanded);

        formatted = formatted.replace(/(<\/?[a-zA-Z!][^>]*>)|_/g, (match, p1) => p1 ? p1 : ' ');

        const fracAtom = `(?:[-a-zA-Z0-9.⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]|<(?:sup|sub|i|b)>(?:[^<>]|<(?:sup|sub|i|b)>[^<>]*<\\/(?:sup|sub|i|b)>)*<\\/(?:sup|sub|i|b)>)`;
        const fractionRegex = new RegExp(
            `(<\\/?[a-zA-Z!][^>]*>|https?:\\/\\/[^\\s<]+)|(?:(?:\\(([^)()]+)\\)|(${fracAtom}+))\\/(?:\\(([^)()]+)\\)|(${fracAtom}+)))`,
            'g'
        );

        formatted = formatted.replace(fractionRegex, (match, skip, numP, numNP, denP, denNP) => {
            if (skip) return skip;

            const num = String(numP !== undefined ? numP : (numNP !== undefined ? numNP : ""));
            const den = String(denP !== undefined ? denP : (denNP !== undefined ? denNP : ""));

            if (numP === undefined && denP === undefined) {
                const stripInlineTags = (val) => val.replace(/<[^>]+>/g, '');
                const cleanNum = stripInlineTags(num).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, '');
                const cleanDen = stripInlineTags(den).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, '');
                const isNumWord = /[a-zA-Z]/.test(cleanNum) && cleanNum.length >= 2 && !/[0-9]/.test(cleanNum);
                const isDenWord = /[a-zA-Z]/.test(cleanDen) && cleanDen.length >= 2 && !/[0-9]/.test(cleanDen);

                if (isNumWord || isDenWord) {
                    return match;
                }
            }

            return `<span class="fraction"><span class="numerator">${num}</span><span class="denominator">${den}</span></span>`;
        });

        svgTokens.forEach((svgMarkup, i) => {
            formatted = formatted.replaceAll(`<svg-token data-idx="${i}"></svg-token>`, () => svgMarkup);
        });

        return formatted;
    } catch (e) {
        console.error("formatDisplayString error:", e);
        return str;
    }
}

export function formatPlainTextString(str) {
    if (typeof str !== 'string') return str;

    const supMap = {
        '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
        '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
        '+': '⁺', '-': '⁻', 'n': 'ⁿ', 'i': 'ⁱ'
    };
    const subMap = {
        '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
        '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
        '+': '₊', '-': '₋'
    };

    let html = formatDisplayString(str);

    html = html.replace(/<sup>([\s\S]*?)<\/sup>/gi, (_, inner) => {
        const plain = inner.replace(/<[^>]+>/g, '').trim();
        if (plain && plain.split('').every(c => supMap[c])) {
            return plain.split('').map(c => supMap[c]).join('');
        }
        return plain ? `^${plain}` : '';
    });

    html = html.replace(/<sub>([\s\S]*?)<\/sub>/gi, (_, inner) => {
        const plain = inner.replace(/<[^>]+>/g, '').trim();
        if (plain && plain.split('').every(c => subMap[c])) {
            return plain.split('').map(c => subMap[c]).join('');
        }
        return plain ? `_${plain}` : '';
    });

    html = html
        .replace(/&times;/gi, '×')
        .replace(/&divide;/gi, '÷')
        .replace(/&plusmn;/gi, '±')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&amp;/gi, '&');

    return html.replace(/<[^>]+>/g, '');
}