// quiz-data.js

import { recursiveDecode, safeJsonParse } from './utils.js?v=2.2';

export let canvasData = {}; 
export let quizIndex = {};
export let ignoreData = [];

export function setCanvasData(data) {
    if (data) canvasData = recursiveDecode(data);
}

export function setIgnoreData(data) {
    if (Array.isArray(data)) ignoreData = data;
}

export async function loadCanvasData() {
    if (Object.keys(canvasData).length > 0 && canvasData["6"] && Object.keys(canvasData["6"]).length > 0) {
        return;
    }
    try {
        console.log("[DEBUG] Fetching canvas.json...");
        const response = await fetch('0_Quiz/canvas.json');
        if (!response.ok) throw new Error(`Could not find canvas.json (Status: ${response.status})`);
        const text = await response.text();
        const rawCanvas = safeJsonParse(text);
        canvasData = recursiveDecode(rawCanvas);
    } catch (e) {
        if (!canvasData || Object.keys(canvasData).length === 0) {
            canvasData = { "6": {}, "7": {}, "8": {} };
        }
    }
}

export async function loadIgnoreData() {
    if (ignoreData && ignoreData.length > 0) return;
    try {
        const res = await fetch(`0_Quiz/ignore.json?t=${Date.now()}`);
        if (res.ok) {
            const text = await res.text();
            ignoreData = safeJsonParse(text) || [];
        }
    } catch (e) {
        if (!Array.isArray(ignoreData)) {
            ignoreData = [];
        }
    }
}

export async function loadQuizIndex() {
    try {
        console.log("[DEBUG] Fetching quiz_index.json...");
        const res = await fetch(`0_Quiz/quiz_index.json?t=${Date.now()}`);
        if (res.ok) {
            const text = await res.text();
            quizIndex = safeJsonParse(text) || {};
        }
    } catch (e) {
        console.log("[DEBUG] No quiz_index.json found or failed to load. Defaulting to flat structure.");
    }
}

export async function checkQuizExists(quizName) {
    try {
        let urlPath;
        if (quizIndex && quizIndex[quizName]) {
            urlPath = encodeURI(quizIndex[quizName]);
        } else {
            urlPath = encodeURI(quizName + '.json');
        }
        
        const cacheBuster = `?t=${Date.now()}`;
        const res = await fetch(`0_Quiz/${urlPath}${cacheBuster}`);
        return res.ok;
    } catch {
        return false;
    }
}

export function normalizeQuizData(raw) {
    let items = [];
    if (Array.isArray(raw)) {
        raw.forEach(item => {
            if (Array.isArray(item)) {
                let obj = {
                    'question_name': item[0],
                    'id': item[1],
                    'type': item[2],
                    'points': item[4],
                    'question text': item[5],
                    'url': item[6],
                    'correct ans index': item[7],
                    'answers': item[8]
                };
                for (let i = 9; i < item.length; i++) {
                    if (item[i] !== undefined && item[i] !== null && String(item[i]).trim() !== "") {
                        obj[String.fromCharCode(97 + i - 9)] = item[i];
                    }
                }
                items.push(obj);
            } else {
                items.push(item);
            }
        });
    } else if (raw && typeof raw === 'object') {
        if (raw.multisheet && Array.isArray(raw.sheets)) {
            raw.sheets.forEach(sheet => {
                if (sheet.data && sheet.headers) {
                    sheet.data.forEach(row => {
                        let item = {};
                        sheet.headers.forEach((h, i) => item[h] = row[i]);
                        items.push(item);
                    });
                }
            });
        } else if (raw.data && raw.headers) {
            raw.data.forEach(row => {
                let item = {};
                raw.headers.forEach((h, i) => item[h] = row[i]);
                items.push(item);
            });
        } else {
            Object.values(raw).forEach(val => {
                if (val && typeof val === 'object') items.push(val);
            });
        }
    }

    items.forEach(item => {
        for (let key in item) {
            let val = item[key];
            if (typeof val === 'string') {
                const trimmed = val.trim();
                // Avoid attempting JSON parse on bracket shortcodes and header tags
                if (
                    trimmed.startsWith('[') && 
                    trimmed.endsWith(']') &&
                    !trimmed.startsWith('[ELEMENT') &&
                    !trimmed.startsWith('[BOHR') &&
                    !trimmed.startsWith('[LEWIS') &&
                    !trimmed.startsWith('[HEADER') &&
                    !trimmed.startsWith('[NOTICE')
                ) {
                    try {
                        let jsonStr = trimmed.replace(/'/g, '"');
                        const parsed = safeJsonParse(jsonStr);
                        if (parsed !== null) {
                            item[key] = recursiveDecode(parsed);
                        }
                    } catch(e) { }
                }
            }
        }
        
        // Detect legacy single-column shifted answer tables without stripping multi-choice variation arrays
        let arrayOrObjKeys = [];
        for (let i = 97; i <= 122; i++) {
            let k = String.fromCharCode(i);
            if (item[k] !== undefined && (Array.isArray(item[k]) || (typeof item[k] === 'object' && item[k] !== null))) {
                arrayOrObjKeys.push(k);
            }
        }

        let shifted = false;
        if (arrayOrObjKeys.length === 1 && !item['answers']) {
            let singleKey = arrayOrObjKeys[0];
            let val = item[singleKey];
            if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && val[0] !== null && (val[0].text !== undefined || val[0].answer_match_left !== undefined)) {
                shifted = true;
                item['answers'] = val;
            }
        }

        if (shifted) {
            let real_options = [];
            for (let i = 97; i <= 122; i++) {
                let k = String.fromCharCode(i);
                if (item[k] !== undefined) {
                    if (!Array.isArray(item[k]) && typeof item[k] !== 'object') {
                        real_options.push(item[k]);
                    }
                    delete item[k];
                }
            }
            real_options.forEach((opt, i) => {
                item[String.fromCharCode(97 + i)] = opt;
            });
        }
    });
    
    return items.filter(d => 
        d && typeof d === 'object' && !d.quiz_metadata &&
        (d['question text'] || d['question_text'] || 
        d['Question Text'] || d['Question_Text'] ||
        d.question || d.Question)
    );
}