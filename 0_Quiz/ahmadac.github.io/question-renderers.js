// question-renderers.js - Renderers for MCQ, Class Select, Complex Matching, and Graphical SVG Options

import { CLASSES } from './config.js?v=2.2';
import { 
    formatDisplayString, 
    decodeUtf8B64, 
    createElementTileSVG, 
    createBohrModelSVG, 
    createLewisStructureSVG 
} from './utils.js?v=2.2';

function parseDiagramObjectToSVG(obj) {
    if (!obj || typeof obj !== 'object') return null;

    if (typeof obj.svg === 'string' && obj.svg.trim()) {
        return obj.svg.trim();
    }

    const t = String(obj.type || obj.diagram || "").toLowerCase();

    if (t === 'element_tile' || t === 'element' || t === 'tile' || obj.symbol !== undefined && (obj.mass !== undefined || obj.number !== undefined)) {
        return createElementTileSVG(obj);
    }

    if (t === 'bohr_model' || t === 'bohr' || obj.shells !== undefined) {
        return createBohrModelSVG(obj);
    }

    if (t === 'lewis_structure' || t === 'lewis' || (obj.symbol !== undefined && (obj.valence !== undefined || obj.dots !== undefined))) {
        return createLewisStructureSVG(obj);
    }

    return null;
}

export function extractOptionVariations(val, key, qObj) {
    let rawList = [];

    if (Array.isArray(val)) {
        rawList.push(...val);
    } else if (val && typeof val === 'object') {
        const directSvg = parseDiagramObjectToSVG(val);
        if (directSvg) {
            rawList.push(directSvg);
        } else if (Array.isArray(val.variations)) {
            rawList.push(...val.variations);
        } else if (val.text || val.answer_text) {
            const txt = val.text || val.answer_text;
            rawList.push(txt);
            if (Array.isArray(val.synonyms)) rawList.push(...val.synonyms);
        } else {
            rawList.push(...Object.values(val));
        }
    } else if (val !== undefined && val !== null) {
        let strVal = String(val).trim();
        if (strVal !== "") {
            if (strVal.includes("|||")) {
                rawList.push(...strVal.split("|||").map(s => s.trim()).filter(Boolean));
            } else if (strVal.includes(";;;")) {
                rawList.push(...strVal.split(";;;").map(s => s.trim()).filter(Boolean));
            } else {
                rawList.push(strVal);
            }
        }
    }

    if (key && qObj) {
        const suffixes = ['1', '2', '3', '_1', '_2', '_3', '_var1', '_var2', '_var3', '_variation1', '_variation2', '_variation3'];
        suffixes.forEach(suf => {
            const siblingKey = key + suf;
            if (qObj[siblingKey] !== undefined && qObj[siblingKey] !== null && String(qObj[siblingKey]).trim() !== "") {
                rawList.push(String(qObj[siblingKey]).trim());
            }
        });
        const varArrKey = key + '_variations';
        if (Array.isArray(qObj[varArrKey])) {
            rawList.push(...qObj[varArrKey]);
        }
    }

    let cleaned = [];
    rawList.forEach(item => {
        if (item === undefined || item === null) return;

        if (typeof item === 'object') {
            const svgItem = parseDiagramObjectToSVG(item);
            if (svgItem && !cleaned.includes(svgItem)) {
                cleaned.push(svgItem);
            }
            return;
        }

        let s = String(item).trim();
        if (!s) return;
        if (s.startsWith("b64:")) {
            s = decodeUtf8B64(s.substring(4));
        }
        if (s && !cleaned.includes(s)) {
            cleaned.push(s);
        }
    });

    if (cleaned.length > 3) {
        cleaned = cleaned.slice(0, 3);
    }

    return cleaned;
}

export function setupMultipleChoiceUI(container, q, idx) {
    const isVariationOn = q._variationOn ?? (this && this.isVariationOn) ?? false;

    let options = [];
    let correctIdx = q['correct ans index'];
    if (typeof correctIdx === 'string' && !isNaN(parseFloat(correctIdx))) {
        correctIdx = parseInt(parseFloat(correctIdx), 10) - 1;
    } else if (typeof correctIdx === 'number') {
        correctIdx = Math.floor(correctIdx) - 1;
    }

    for (let i = 0; i < 26; i++) {
        let k = String.fromCharCode(97 + i);
        let variations = extractOptionVariations(q[k], k, q);

        if (variations.length > 0) {
            let chosenText = "";
            if (isVariationOn && variations.length > 1) {
                const randIndex = Math.floor(Math.random() * variations.length);
                chosenText = variations[randIndex];
            } else {
                chosenText = variations[0];
            }

            options.push({
                text: formatDisplayString(chosenText),
                is_correct: i === correctIdx
            });
        }
    }

    if (options.length === 0 && Array.isArray(q.answers)) {
        q.answers.forEach((ans, i) => {
            let variations = [];
            let isCorr = false;
            if (typeof ans === 'string' || Array.isArray(ans)) {
                variations = extractOptionVariations(ans, null, null);
                isCorr = (i === correctIdx);
            } else if (ans && typeof ans === 'object') {
                let weight = ans.weight !== undefined ? parseFloat(ans.weight) : 0;
                isCorr = (ans.is_correct === true) || (weight > 0) || (i === correctIdx);
                if (ans.variations) {
                    variations = extractOptionVariations(ans.variations, null, null);
                } else {
                    variations = extractOptionVariations(ans.text || ans.answer_text || ans, null, null);
                }
            }

            if (variations.length > 0) {
                let chosenText = (isVariationOn && variations.length > 1)
                    ? variations[Math.floor(Math.random() * variations.length)]
                    : variations[0];

                options.push({
                    text: formatDisplayString(chosenText),
                    is_correct: isCorr
                });
            }
        });
    }

    // Dynamic Option Sampling: Limit to max_options (e.g. 6) while guaranteeing correct option inclusion
    const maxOptionsRaw = q.max_options ?? q.options_limit ?? q['max options'] ?? q._maxOptions ?? (this && this.maxOptionsPerQuiz);
    const maxLimit = (maxOptionsRaw !== undefined && maxOptionsRaw !== null) ? parseInt(maxOptionsRaw, 10) : null;

    if (maxLimit && maxLimit > 1 && options.length > maxLimit) {
        const correctOpt = options.find(o => o.is_correct);
        const incorrectOpts = options.filter(o => !o.is_correct);

        // Randomly shuffle incorrect choices so hidden options rotate in on every quiz run
        incorrectOpts.sort(() => Math.random() - 0.5);

        const sampled = incorrectOpts.slice(0, maxLimit - 1);
        if (correctOpt) {
            sampled.push(correctOpt);
        } else if (incorrectOpts[maxLimit - 1]) {
            sampled.push(incorrectOpts[maxLimit - 1]);
        }
        options = sampled;
    }

    options.sort(() => Math.random() - 0.5);

    let newCorrectIdx = options.findIndex(o => o.is_correct);
    q._cToken = btoa(newCorrectIdx.toString());
    delete q['correct ans index']; 

    q._mcqElements = [];
    q._selectedMcqIndex = -1;

    // Detect if options contain graphical diagrams (element tiles, Bohr models, Lewis structures, or general SVGs)
    const hasDiagram = options.some(opt => /<svg\b/i.test(opt.text));

    let optionsWrapper = container;
    if (hasDiagram) {
        optionsWrapper = document.createElement('div');
        optionsWrapper.className = 'mcq-diagram-grid';
        container.appendChild(optionsWrapper);
    }

    options.forEach((opt, i) => {
        let card = document.createElement('div');
        card.className = 'mcq-card';
        if (hasDiagram || /<svg\b/i.test(opt.text)) {
            card.classList.add('mcq-card-has-diagram');
        }
        card.innerHTML = opt.text;
        
        card.onclick = () => {
            q._selectedMcqIndex = i;
            q._userAnswer = opt.text; 
            
            q._mcqElements.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            
            if (typeof this.updateProgress === 'function') {
                this.updateProgress();
            }
        };

        q._mcqElements.push(card);
        optionsWrapper.appendChild(card);
    });
}

export function setupClassSelectionUI(container, q, idx) {
    let grid = document.createElement('div');
    grid.className = 'class-btn-group';
    
    // Automatically pre-select class if known from the class selection screen
    const preselectedClass = this?.selectedClass || null;

    CLASSES.forEach(opt => {
        let btn = document.createElement('div');
        btn.className = 'class-btn-radio';
        btn.innerText = opt;

        if (preselectedClass && opt === preselectedClass && !q._userAnswer) {
            btn.classList.add('checked');
            q._userAnswer = opt;
        }

        btn.onclick = () => {
            Array.from(grid.children).forEach(c => c.classList.remove('checked'));
            btn.classList.add('checked');
            q._userAnswer = opt;
            if (typeof this.updateProgress === 'function') {
                this.updateProgress();
            }
        };
        grid.appendChild(btn);
    });
    container.appendChild(grid);
}

export function setupComplexMatchingUI(container, q, idx) {
    const isVariationOn = q._variationOn ?? (this && this.isVariationOn) ?? false;

    let pairs = (q.answers || []).map(p => {
        let rightText = p.answer_text !== undefined ? p.answer_text : p.answer_match_right;
        if (p.variations || p.answer_variations) {
            let rightVars = extractOptionVariations(p.variations || p.answer_variations, null, null);
            if (rightVars.length > 0) {
                rightText = (isVariationOn && rightVars.length > 1)
                    ? rightVars[Math.floor(Math.random() * rightVars.length)]
                    : rightVars[0];
            }
        }
        return {
            ...p,
            text: p.text ? formatDisplayString(String(p.text)) : p.text,
            answer_text: rightText ? formatDisplayString(String(rightText)) : rightText
        };
    });

    let distractors = (q.distractors || []).map(d => formatDisplayString(String(d))); 
    let allAnswers = pairs.map(p => p.answer_text);
    let allWords = [...allAnswers, ...distractors];

    const uniqueWords = [...new Set(allWords)];
    const allowReuse = uniqueWords.length < allWords.length;

    const toB64 = (str) => btoa(unescape(encodeURIComponent(str || "")));

    this.matchingStates[idx] = {
        words: allowReuse ? uniqueWords.sort() : allWords.sort(() => Math.random() - 0.5),
        slots: pairs.map(p => ({ 
            _c: toB64(p.answer_text), 
            current: null 
        })),
        allowReuse: allowReuse
    };

    if (q.answers) {
        q.answers.forEach(p => {
            delete p.answer_text;
            delete p.answer_match_right;
        });
    }
    delete q.distractors;
    delete q.matching_answer_incorrect_matches;

    pairs.forEach((pair, slotIdx) => {
        let row = document.createElement('div');
        row.className = 'match-row';
        row.innerHTML = `
            <div class="match-def">${pair.text}</div>
            <div class="answer-slot" data-slot-index="${slotIdx}">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
        `;
        row.querySelector('.answer-slot').onclick = (e) => {
            if (typeof this.handleSlotClick === 'function') {
                this.handleSlotClick(idx, slotIdx, e.target);
            }
        };
        container.appendChild(row);
    });
}