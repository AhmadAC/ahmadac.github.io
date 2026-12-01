// submission-mixin.js

import { triggerConfetti, formatDisplayString, cleanQuizTitle, hideFloatingTextPopup } from './utils.js?v=2.2';

const getQuestionText = (q) => {
    if (!q || typeof q !== 'object') return "";
    return String(
        q['question text'] ||
        q.question_text ||
        q['Question Text'] ||
        q['Question_Text'] ||
        q.question ||
        q.Question ||
        ""
    );
};

const isClassQuestion = (txt, qType) => {
    const t = (txt || "").toLowerCase();
    const type = (qType || "").toLowerCase();
    if (t.includes('class of lever') || t.includes('lever class') || t.includes('classify') || t.includes('classification')) {
        return false;
    }
    if (t.includes('select your class') || t.includes('select class') || t.includes('choose your class') || t.includes('pick your class')) {
        return true;
    }
    if ((t.includes('grade 6 class') || t.includes('g6a') || t.includes('g7a') || t.includes('g8a')) && t.includes('class')) {
        return true;
    }
    if (t.includes('your class') && (type.includes('multiple_choice') || type.includes('matching') || !type)) {
        return true;
    }
    if ((t.startsWith('class:') || t.startsWith('class :') || t === 'class') && !t.includes('classic')) {
        return true;
    }
    return false;
};

const isNameQuestion = (txt, qType) => {
    const t = (txt || "").toLowerCase();
    const type = (qType || "").toLowerCase();
    if (t.includes('english name') || t.includes('your name') || t.includes('student name') || t.includes('full name')) {
        return true;
    }
    if ((t.startsWith('name:') || t.startsWith('name :') || t === 'name') && type.includes('essay')) {
        return true;
    }
    return false;
};

export const SubmissionMixin = {
    submitQuiz() {
        let unansweredIndices = [];
        this.currentQuestions.forEach((q, idx) => {
            let type = q.type || q.question_type || "";
            let txt = getQuestionText(q).toLowerCase();
            let isAdmin = isClassQuestion(txt, type) || isNameQuestion(txt, type);
            let isComplexMatching = type === 'matching_question' && q.answers?.[0]?.text !== undefined && !isAdmin;
            
            if (type === 'atom_builder_question') {
                if (!q._isCorrect) {
                    unansweredIndices.push(idx);
                }
            } else if (isComplexMatching) {
                let state = this.matchingStates[idx];
                if (!state || state.slots.filter(s => s.current !== null).length < state.slots.length) {
                    unansweredIndices.push(idx);
                }
            } else if (type === 'multiple_choice_question') {
                if (isAdmin) {
                    if (!q._userAnswer) {
                        unansweredIndices.push(idx);
                    }
                } else if (q._selectedMcqIndex === undefined || q._selectedMcqIndex === -1) {
                    unansweredIndices.push(idx);
                }
            } else if (type === 'essay_question') {
                let val = this.root.querySelector(`[data-question-index="${idx}"] .essay-input`)?.value?.trim();
                if (!val) unansweredIndices.push(idx);
            } else {
                if (!q._userAnswer) unansweredIndices.push(idx);
            }
        });

        if (unansweredIndices.length > 0) {
            this.currentQuestions.forEach((q, idx) => {
                let btn = this.sidebarButtons[idx];
                if (btn) {
                    if (unansweredIndices.includes(idx)) {
                        btn.dataset.highlighted = "true";
                        btn.dataset.answered = "false";
                    } else {
                        btn.dataset.highlighted = "false";
                        btn.dataset.answered = "true";
                    }
                }
            });
            
            let firstUnansweredFrame = this.root.querySelector(`[data-question-index="${unansweredIndices[0]}"]`);
            if (firstUnansweredFrame && this.elements.scrollArea) {
                let scrollArea = this.elements.scrollArea;
                let offsetTop = firstUnansweredFrame.getBoundingClientRect().top - scrollArea.getBoundingClientRect().top + scrollArea.scrollTop;
                scrollArea.scrollTo({ top: offsetTop - 10, behavior: 'smooth' });
            }
            
            if (this.elements.errorMsg) {
                const hasAtomBuilder = this.currentQuestions.some(q => (q.type || q.question_type) === 'atom_builder_question');
                const fullMsg = hasAtomBuilder
                    ? "You must complete all questions and build the Atom 100% correctly before submitting!"
                    : "You must complete all questions before submitting!";
                
                this.elements.errorMsg.innerText = fullMsg;
                this.elements.errorMsg.title = fullMsg;
                this.elements.errorMsg.dataset.fullText = fullMsg;
            }
            return;
        }

        let nameAns = null, classAns = null;
        this.currentQuestions.forEach((q, idx) => {
            const txt = getQuestionText(q).toLowerCase();
            const qType = (q.type || q.question_type || "").toLowerCase();
            if (isNameQuestion(txt, qType)) {
                nameAns = this.root.querySelector(`[data-question-index="${idx}"] .essay-input`)?.value.trim();
            } else if (isClassQuestion(txt, qType)) {
                classAns = q._userAnswer;
            }
        });

        if (!nameAns) nameAns = "Unknown";
        if (!classAns) classAns = this.selectedClass || (this.isBonus ? "Bonus" : "Unknown");

        if (this.elements.errorMsg) {
            this.elements.errorMsg.innerText = "";
            this.elements.errorMsg.title = "";
            this.elements.errorMsg.dataset.fullText = "";
        }
        hideFloatingTextPopup();

        this.elements.stickyBank?.classList.add("hidden");
        let totalScore = 0, totalPossible = 0;
        let firstWrongIndex = -1;

        this.currentQuestions.forEach((q, idx) => {
            let frame = this.root.querySelector(`[data-question-index="${idx}"]`);
            if (!frame) return;
            let type = q.type || q.question_type || "", pts = parseInt(q.points || q.points_possible) || 0;
            let qIsWrong = false;
            let qIsCorrect = false;
            
            let txt = getQuestionText(q).toLowerCase();
            let isAdmin = isClassQuestion(txt, type) || isNameQuestion(txt, type);
            let isComplexMatching = type === 'matching_question' && q.answers?.[0]?.text !== undefined && !isAdmin;
            
            if (type === 'atom_builder_question') {
                totalPossible += pts;
                if (q._isCorrect) {
                    qIsCorrect = true;
                    totalScore += pts;
                } else {
                    qIsWrong = true;
                }
            } else if (isComplexMatching) {
                totalPossible += pts;
                let state = this.matchingStates[idx], correctCount = 0;
                
                const fromB64 = (str) => {
                    try { return decodeURIComponent(escape(atob(str))); }
                    catch(e) { return ""; }
                };

                if (state && state.slots) {
                    state.slots.forEach((s, sIdx) => {
                        let slotEl = frame.querySelector(`[data-slot-index="${sIdx}"]`);
                        if (slotEl) {
                            let actualCorrect = fromB64(s._c);
                            slotEl.style.pointerEvents = 'none';
                            if (s.current === actualCorrect) {
                                correctCount++; 
                                slotEl.className = "answer-slot correct";
                            } else {
                                slotEl.className = "answer-slot incorrect";
                                slotEl.innerHTML = `${s.current || 'Empty'} (Req: ${actualCorrect})`;
                            }
                        }
                    });
                    if (state.slots.length > 0) {
                        if (correctCount < state.slots.length) qIsWrong = true;
                        else if (correctCount === state.slots.length) qIsCorrect = true;
                        totalScore += Math.round((correctCount / state.slots.length) * pts);
                    }
                }
            } else if (type === 'multiple_choice_question' && !isAdmin) {
                totalPossible += pts;
                let userIdx = q._selectedMcqIndex !== undefined ? q._selectedMcqIndex : -1;
                let isCorrect = false;
                
                let actualCorrectIdx = -1;
                try {
                    actualCorrectIdx = parseInt(atob(q._cToken), 10);
                } catch(e) {}

                q._mcqElements.forEach((card, i) => {
                    card.onclick = null;
                    card.style.pointerEvents = 'none';

                    if (userIdx !== -1) {
                        if (i === userIdx) {
                            if (i === actualCorrectIdx) {
                                card.classList.add('correct');
                                isCorrect = true;
                            } else {
                                card.classList.add('incorrect');
                            }
                        }
                        
                        if (i === actualCorrectIdx && i !== userIdx) {
                            card.classList.add('correct');
                            const correctBadge = document.createElement('div');
                            correctBadge.className = 'mcq-badge-text';
                            correctBadge.innerText = '(Correct Answer)';
                            card.appendChild(correctBadge);
                        }
                    }
                });

                if (isCorrect) {
                    qIsCorrect = true;
                    totalScore += pts;
                } else {
                    qIsWrong = true;
                }
            }

            if (qIsWrong && firstWrongIndex === -1 && pts > 0) {
                firstWrongIndex = idx;
            }

            let btn = this.sidebarButtons[idx];
            if (btn) {
                btn.dataset.highlighted = "false";
                if (pts > 0) {
                    if (qIsWrong) {
                        btn.dataset.wrong = "true";
                        btn.dataset.correct = "false";
                    } else if (qIsCorrect) {
                        btn.dataset.wrong = "false";
                        btn.dataset.correct = "true";
                    }
                }
            }
        });

        this.finalStudentName = nameAns;
        this.finalStudentClass = classAns;
        this.finalScore = totalScore;
        this.finalTotalPossible = totalPossible;

        let perc = totalPossible === 0 ? 100 : Math.round((totalScore / totalPossible) * 100);
        let state = perc >= 60 ? "pass" : perc > 0 ? "warning" : "fail";

        if (perc === 100) triggerConfetti();
        
        this.saveResult(this.currentQuizName, nameAns, classAns, totalScore, totalPossible);

        const assignmentNameStr = formatDisplayString(cleanQuizTitle(this.currentQuizName)).replace(/<[^>]+>/g, '');
        const summaryMsg = `Assignment: ${assignmentNameStr}\nStudent: ${nameAns} | Class: ${classAns}\nScore: ${totalScore}/${totalPossible} (${perc}%)`;
        const isZeroScore = (totalScore === 0 && totalPossible > 0);

        let encourageMsg = "";
        if (isZeroScore) {
            encourageMsg = window.isOfflineMode
                ? "You scored 0. Please review your mistakes and try again!"
                : "You scored 0. You must do the homework and score at least 1 point to generate your result picture.";
        } else if (perc === 100) {
            encourageMsg = "Outstanding! Perfect score!";
        } else if (perc >= 80) {
            encourageMsg = "Great job! Keep up the excellent work!";
        } else if (perc >= 60) {
            encourageMsg = "Good effort! Review your mistakes and you'll do even better next time!";
        } else {
            encourageMsg = "We believe in you! Review your mistakes and try again—you've got this!";
        }

        this.elements.btnSubmit?.classList.add("hidden");
        if (this.elements.btnSubmit) this.elements.btnSubmit.disabled = true;
        this.elements.btnRedo?.classList.remove("hidden");
        
        if (this.elements.resultBox && this.elements.resultText) {
            this.elements.resultBox.dataset.status = state;
            this.elements.resultText.innerText = summaryMsg;
            this.elements.resultBox.classList.remove("hidden");
        }

        if (this.elements.quizScoreLbl) {
            this.elements.quizScoreLbl.innerText = `Name: ${nameAns}, Score: ${totalScore}/${totalPossible} (${perc}%)`;
            this.elements.quizScoreLbl.dataset.status = state;
            this.elements.quizScoreLbl.classList.remove("hidden");
        }
        if (this.elements.quizProgress) {
            this.elements.quizProgress.classList.add("hidden");
        }

        if (this._renderedResultImage?.blobUrl) {
            URL.revokeObjectURL(this._renderedResultImage.blobUrl);
        }
        this._renderedResultImage = null;
        this._isRenderingResultImage = false;
        this.elements.scrollArea?.querySelector('.quiz-result-image-box')?.remove();

        const placeInsideResultBox = Boolean(window.isOfflineMode || isZeroScore);
        this._renderEncouragementMessage(encourageMsg, state, placeInsideResultBox);

        const shouldScrollBottomOnFinish = (firstWrongIndex === -1 || isZeroScore);

        if (!window.isOfflineMode && !isZeroScore) {
            this.saveResultAsImage(shouldScrollBottomOnFinish);
        }

        if (isZeroScore || firstWrongIndex === -1) {
            this.elements.scrollArea?.scrollTo({ top: this.elements.scrollArea.scrollHeight, behavior: 'smooth' });
        } else {
            let targetFrame = this.root.querySelector(`[data-question-index="${firstWrongIndex}"]`);
            if (targetFrame && this.elements.scrollArea) {
                let scrollArea = this.elements.scrollArea;
                let offsetTop = targetFrame.getBoundingClientRect().top - scrollArea.getBoundingClientRect().top + scrollArea.scrollTop;
                scrollArea.scrollTo({ top: offsetTop - 10, behavior: 'smooth' });
            }
        }
    },

    _renderEncouragementMessage(message, state, insideResultBox = false) {
        const scrollArea = this.elements.scrollArea;
        if (!scrollArea) return;

        const existingOutsideBox = scrollArea.querySelector('.quiz-encouragement-box');
        const resultBox = this.elements.resultBox;

        if (insideResultBox && resultBox) {
            if (existingOutsideBox) {
                existingOutsideBox.remove();
            }
            let inlineMsg = resultBox.querySelector('.quiz-result-encouragement');
            if (!inlineMsg) {
                inlineMsg = document.createElement('p');
                inlineMsg.className = 'quiz-result-encouragement';
                resultBox.appendChild(inlineMsg);
            }
            inlineMsg.innerText = message;
            return;
        }

        if (resultBox) {
            resultBox.querySelector('.quiz-result-encouragement')?.remove();
        }

        let msgBox = existingOutsideBox;
        if (!msgBox) {
            msgBox = document.createElement('div');
            msgBox.className = 'quiz-encouragement-box';
            const p = document.createElement('p');
            p.className = 'quiz-encouragement-text';
            msgBox.appendChild(p);
            scrollArea.appendChild(msgBox);
        }

        msgBox.dataset.status = state;
        const textEl = msgBox.querySelector('.quiz-encouragement-text');
        if (textEl) {
            textEl.innerText = message;
        }
        msgBox.classList.remove('hidden');
    },

    resetQuiz() {
        hideFloatingTextPopup();
        this.startQuiz(this.currentQuizName, this.isBonus);
    },
    
    async submitToTencentWebhook(payload) {
        let isEnabled = true;
        let webhookUrl = "https://qyapi.weixin.qq.com/cgi-bin/wedoc/smartsheet/webhook?key=2cGDgH4Pcdag3rgX3j1BCgZ82ePKwD5S9Kcw84c7G6733Py3AHQnhgBnrqfcqYBu0e8mEpuBTkJj3HgqUstHB3zNoJdadg0y4A2TGOqElbp2";
        
        try {
            const cacheBuster = `?t=${Date.now()}`;
            const res = await fetch(`0_Quiz/autolink.json${cacheBuster}`);
            if (res.ok) {
                const autolink = await res.json();
                if (autolink.enabled !== undefined) {
                    isEnabled = autolink.enabled === true || autolink.enabled === 'true' || autolink.enabled === 1 || autolink.enabled === '1';
                }
                if (autolink.webhook_url && autolink.webhook_url.trim() !== "") {
                    webhookUrl = autolink.webhook_url.trim();
                }
            }
        } catch (e) {
            console.log("[DEBUG] autolink.json not found on web, defaulting to active default webhook.");
        }

        if (!isEnabled) {
            console.log("[DEBUG] Autolink is toggled off. Skipping webhook submission.");
            return true; 
        }

        const requestBody = {
            "add_records": [
                {
                    "values": {
                        "f04Gwj": String(payload.studentName || "Unknown"),
                        "ftQMc5": String(payload.studentClass || "Unknown"),
                        "ftk5Tx": String(payload.quizName || "Unknown"),
                        "ffFwIh": Number(payload.score || 0),
                        "fn8TJd": Number(payload.totalPossible || 0)
                    }
                }
            ]
        };

        const jsonString = JSON.stringify(requestBody);
        const textBlob = new Blob([jsonString], { type: 'text/plain;charset=UTF-8' });

        if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
            try {
                const beaconSent = navigator.sendBeacon(webhookUrl, textBlob);
                if (beaconSent) {
                    console.log("[DEBUG] Webhook dispatched via navigator.sendBeacon.");
                    return true;
                }
            } catch (e) {
                console.warn("[DEBUG] sendBeacon attempt failed, falling back to fetch:", e);
            }
        }

        try {
            await fetch(webhookUrl, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain' },
                body: textBlob
            });
            console.log("[DEBUG] Direct no-cors webhook dispatched successfully to Tencent.");
            return true;
        } catch (e) {
            console.warn("[DEBUG] Direct no-cors fetch attempt failed:", e);
        }

        return false;
    },

    saveResult(quizName, name, cls, score, total) {
        let data = JSON.parse(localStorage.getItem('quiz_results') || '{}');
        if (!data[cls]) data[cls] = {};
        if (!data[cls][name]) data[cls][name] = {};
        if (!data[cls][name][quizName]) data[cls][name][quizName] = { best: 0, attempts: [] };
        data[cls][name][quizName].attempts.push({ s: score, t: total, ts: new Date().toISOString() });
        if (score > data[cls][name][quizName].best) data[cls][name][quizName].best = score;
        localStorage.setItem('quiz_results', JSON.stringify(data));

        const payload = {
            studentName: name,
            studentClass: cls,
            quizName: quizName,
            score: score,
            totalPossible: total
        };

        try {
            window.dispatchEvent(new CustomEvent('quiz-result-updated', { detail: payload }));
        } catch (_) {}
        
        if (window.isOfflineMode) {
            fetch('/api/save_result', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            }).then(res => {
                if (!res.ok) {
                    console.warn("[DEBUG] Local API failed, falling back to Webhook.");
                    this.submitToTencentWebhook(payload).catch(err => console.error(err));
                }
            }).catch(err => {
                console.warn("[DEBUG] Local API error, falling back to Webhook.", err);
                this.submitToTencentWebhook(payload).catch(err2 => console.error(err2));
            });
        } else {
            this.submitToTencentWebhook(payload).catch(err => {
                console.error("[DEBUG] Failed to submit to Tencent webhook:", err);
            });
        }
    },

    _preloadWatermarkImage() {
        if (this._watermarkImg) return this._watermarkImg;
        const watermark = new Image();
        watermark.crossOrigin = "Anonymous";
        watermark.src = "0_Quiz/media/coopersig.png";
        this._watermarkImg = watermark;
        return watermark;
    },

    _dataUrlToBlob(dataUrl) {
        const parts = dataUrl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const binary = atob(parts[1]);
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return new Blob([bytes], { type: mime });
    },

    _canShareResultFile(file) {
        if (!file || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
            return false;
        }
        if (typeof navigator.canShare === 'function') {
            try {
                return navigator.canShare({ files: [file] });
            } catch (_) {
                return false;
            }
        }
        return true;
    },

    _triggerResultImageDownload() {
        const info = this._renderedResultImage;
        if (!info) return;

        const link = document.createElement('a');
        if ('download' in link) {
            link.href = info.blobUrl || info.dataUrl;
            link.download = info.filename;
            link.rel = 'noopener';
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else {
            window.open(info.blobUrl || info.dataUrl, '_blank', 'noopener');
        }
    },

    _triggerResultImageShareOrDownload() {
        const info = this._renderedResultImage;
        if (!info) return;

        if (!this._canShareResultFile(info.file)) {
            this._triggerResultImageDownload();
            return;
        }

        try {
            const sharePromise = navigator.share({
                files: [info.file],
                title: info.shareTitle,
                text: info.shareText
            });
            if (sharePromise && typeof sharePromise.catch === 'function') {
                sharePromise.catch((err) => {
                    if (err && err.name === 'AbortError') {
                        return;
                    }
                    console.warn("[DEBUG] Web Share failed, falling back to download:", err);
                    this._triggerResultImageDownload();
                });
            }
        } catch (err) {
            if (!err || err.name !== 'AbortError') {
                console.warn("[DEBUG] Synchronous Web Share error, falling back to download:", err);
                this._triggerResultImageDownload();
            }
        }
    },

    _renderResultImagePreview(dataUrl, filename, shouldScrollToBottom = false) {
        if (this._renderedResultImage?.blobUrl) {
            URL.revokeObjectURL(this._renderedResultImage.blobUrl);
        }

        const blob = this._dataUrlToBlob(dataUrl);
        const blobUrl = URL.createObjectURL(blob);
        let file = null;
        try {
            file = new File([blob], filename, { type: 'image/png' });
        } catch (_) {
            file = null;
        }

        const assignmentTitle = formatDisplayString(cleanQuizTitle(this.currentQuizName)).replace(/<[^>]+>/g, '');
        this._renderedResultImage = {
            dataUrl,
            blob,
            blobUrl,
            file,
            filename,
            shareTitle: `${assignmentTitle} - Result`,
            shareText: `${this.finalStudentName} (${this.finalStudentClass}) - ${this.finalScore}/${this.finalTotalPossible}`
        };

        const scrollArea = this.elements.scrollArea;
        if (!scrollArea) return;

        let imageBox = scrollArea.querySelector('.quiz-result-image-box');
        if (!imageBox) {
            imageBox = document.createElement('div');
            imageBox.className = 'quiz-result-image-box';
            if (this.elements.resultBox && this.elements.resultBox.parentNode === scrollArea) {
                this.elements.resultBox.insertAdjacentElement('afterend', imageBox);
            } else {
                scrollArea.appendChild(imageBox);
            }
        }

        imageBox.innerHTML = '';
        imageBox.classList.remove('hidden');

        const titleEl = document.createElement('div');
        titleEl.className = 'result-image-title';
        titleEl.innerText = 'Result Picture';
        imageBox.appendChild(titleEl);

        const img = document.createElement('img');
        img.className = 'quiz-result-preview-img';
        img.src = dataUrl;
        img.alt = `${this.finalStudentClass} ${this.finalStudentName} Result`;
        img.title = 'Click to Share or Save Result Picture';
        img.addEventListener('click', () => this._triggerResultImageShareOrDownload());
        imageBox.appendChild(img);

        const actionsRow = document.createElement('div');
        actionsRow.className = 'result-image-actions';

        const shareSaveBtn = document.createElement('button');
        shareSaveBtn.type = 'button';
        shareSaveBtn.className = 'btn-primary btn-result-img-action';
        shareSaveBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
                <polyline points="16 6 12 2 8 6"></polyline>
                <line x1="12" y1="2" x2="12" y2="15"></line>
            </svg>
            <span>Share / Save</span>
        `;
        shareSaveBtn.addEventListener('click', () => this._triggerResultImageShareOrDownload());
        actionsRow.appendChild(shareSaveBtn);

        imageBox.appendChild(actionsRow);

        if (shouldScrollToBottom) {
            requestAnimationFrame(() => {
                scrollArea.scrollTo({ top: scrollArea.scrollHeight, behavior: 'smooth' });
            });
        }
    },

    saveResultAsImage(shouldScrollToBottom = false) {
        if (!this.finalStudentName || !this.finalStudentClass || this._isRenderingResultImage) {
            return;
        }
        if (this.finalScore === 0 && this.finalTotalPossible > 0) {
            return;
        }
        
        const data = [
            { label: "Class", value: this.finalStudentClass },
            { label: "HW", value: formatDisplayString(cleanQuizTitle(this.currentQuizName)).replace(/<[^>]+>/g, '') },
            { label: "Name", value: this.finalStudentName },
            { label: "Score", value: `${this.finalScore} / ${this.finalTotalPossible}` }
        ];

        const filename = `${this.finalStudentClass}_${this.finalStudentName.replace(/[^a-z0-9]/gi, '_')}_${this.currentQuizName.replace(/[^a-z0-9]/gi, '_')}.png`;

        const buildBaseCanvas = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const font = "bold 22px sans-serif", rh = 50, pad = 20, bw = 2;
            ctx.font = font;

            const lw = Math.max(...data.map(d => ctx.measureText(d.label).width));
            const vw = Math.max(...data.map(d => ctx.measureText(d.value).width));
            const cw1 = lw + pad * 2, cw2 = vw + pad * 2;
            canvas.width = cw1 + cw2;
            canvas.height = rh * data.length;

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            data.forEach((row, i) => {
                const y = i * rh;
                ctx.fillStyle = "#e1f0fa";
                ctx.fillRect(0, y, cw1, rh);
                ctx.font = font;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = "#005a9e";
                ctx.fillText(row.label, cw1 / 2, y + rh / 2);
                ctx.fillStyle = "#2d3b45";
                ctx.fillText(row.value, cw1 + cw2 / 2, y + rh / 2);
            });

            ctx.strokeStyle = "#999";
            ctx.lineWidth = bw;
            ctx.beginPath();
            ctx.moveTo(cw1, 0);
            ctx.lineTo(cw1, canvas.height);
            ctx.stroke();
            for (let i = 1; i < data.length; i++) {
                ctx.beginPath();
                ctx.moveTo(0, i * rh);
                ctx.lineTo(canvas.width, i * rh);
                ctx.stroke();
            }
            ctx.strokeRect(bw / 2, bw / 2, canvas.width - bw, canvas.height - bw);
            return canvas;
        };

        const finalizeImage = (watermarkImg) => {
            this._isRenderingResultImage = false;
            const canvas = buildBaseCanvas();
            if (watermarkImg && watermarkImg.naturalWidth > 0) {
                const ctx = canvas.getContext('2d');
                ctx.globalAlpha = 0.2;
                const scale = Math.min(canvas.width / watermarkImg.width, canvas.height / watermarkImg.height) * 0.9;
                const newW = watermarkImg.width * scale;
                const newH = watermarkImg.height * scale;
                const dx = (canvas.width - newW) / 2;
                const dy = (canvas.height - newH) / 2;
                ctx.drawImage(watermarkImg, dx, dy, newW, newH);
                ctx.globalAlpha = 1.0;
            }

            let dataUrl;
            try {
                dataUrl = canvas.toDataURL('image/png');
            } catch (err) {
                console.warn("[DEBUG] Canvas export failed with watermark, retrying without watermark:", err);
                const cleanCanvas = buildBaseCanvas();
                dataUrl = cleanCanvas.toDataURL('image/png');
            }

            this._renderResultImagePreview(dataUrl, filename, shouldScrollToBottom);
        };

        const watermark = this._preloadWatermarkImage();

        if (watermark.complete) {
            if (watermark.naturalWidth > 0) {
                finalizeImage(watermark);
            } else {
                console.warn("[DEBUG] Watermark not found at 0_Quiz/media/coopersig.png, rendering image without it.");
                finalizeImage(null);
            }
            return;
        }

        this._isRenderingResultImage = true;
        const onLoaded = () => {
            watermark.removeEventListener('load', onLoaded);
            watermark.removeEventListener('error', onErrored);
            finalizeImage(watermark);
        };
        const onErrored = () => {
            watermark.removeEventListener('load', onLoaded);
            watermark.removeEventListener('error', onErrored);
            console.warn("[DEBUG] Watermark not found at 0_Quiz/media/coopersig.png, rendering image without it.");
            finalizeImage(null);
        };
        watermark.addEventListener('load', onLoaded);
        watermark.addEventListener('error', onErrored);
    }
};
