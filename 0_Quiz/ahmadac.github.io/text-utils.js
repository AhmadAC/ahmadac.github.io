// text-utils.js - JSON parsing, Base64 decoding, and title normalization utilities

export function safeJsonParse(text) {
    if (!text || typeof text !== 'string') return null;
    let clean = text.trim();
    if (!clean) return null;

    try {
        return JSON.parse(clean);
    } catch (e) {
        // Fall through to sanitize invalid control characters and backslashes
    }

    try {
        let inString = false;
        let escaped = false;
        let result = '';

        for (let i = 0; i < clean.length; i++) {
            let ch = clean[i];

            if (escaped) {
                if (inString) {
                    if (!/["\\/bfnrtu]/.test(ch)) {
                        result += '\\\\' + ch;
                    } else {
                        result += '\\' + ch;
                    }
                } else {
                    result += '\\' + ch;
                }
                escaped = false;
                continue;
            }

            if (ch === '\\') {
                escaped = true;
                continue;
            }

            if (ch === '"') {
                inString = !inString;
                result += ch;
                continue;
            }

            if (inString) {
                if (ch === '\n') {
                    result += '\\n';
                } else if (ch === '\r') {
                    result += '\\r';
                } else if (ch === '\t') {
                    result += '\\t';
                } else if (ch.charCodeAt(0) < 0x20) {
                    result += '\\u' + ('0000' + ch.charCodeAt(0).toString(16)).slice(-4);
                } else {
                    result += ch;
                }
            } else {
                result += ch;
            }
        }

        if (escaped) {
            result += '\\\\';
        }

        result = result.replace(/,\s*([}\]])/g, '$1');
        return JSON.parse(result);
    } catch (err) {
        console.error("safeJsonParse error:", err);
        throw err;
    }
}

export function decodeUtf8B64(b64) {
    try {
        const binString = atob(b64);
        const bytes = new Uint8Array(binString.length);
        for (let i = 0; i < binString.length; i++) {
            bytes[i] = binString.charCodeAt(i);
        }
        return new TextDecoder('utf-8').decode(bytes);
    } catch (e) {
        console.error("Error decoding base64:", e);
        return b64;
    }
}

export function recursiveDecode(data) {
    if (typeof data === 'string') {
        if (data.startsWith("b64:")) {
            return decodeUtf8B64(data.substring(4));
        }
        return data;
    } else if (Array.isArray(data)) {
        return data.map(item => recursiveDecode(item));
    } else if (data !== null && typeof data === 'object') {
        const decodedObj = {};
        for (const key in data) {
            decodedObj[key] = recursiveDecode(data[key]);
        }
        return decodedObj;
    }
    return data;
}

export function isHeaderAssignment(title) {
    if (!title || typeof title !== 'string') return false;
    return /^\[(?:HEADER|NOTICE)\]/i.test(title.trim());
}

export function cleanQuizTitle(title) {
    if (typeof title !== 'string') return title;
    let clean = title.replace(/^\[(?:HEADER|NOTICE)\]\s*/i, '');
    clean = clean.replace(/^G\d+[_ \-]*(?:[A-Za-z0-9()]+[_ \-]+)?W\d+[A-Za-z]?[_ \-]*/i, '');
    clean = clean.replace(/^W\d+[A-Za-z]?[_ \-]*/i, '');
    clean = clean.replace(/\s*-\s*W\d+[A-Za-z]?\s*$/i, '');
    clean = clean.replace(/[_ \-]+W\d+[A-Za-z]?$/i, '');
    clean = clean.replace(/\s*\[(?:HEADER|NOTICE)\]$/i, '');
    clean = clean.trim();
    if (!clean) return title;
    return clean;
}