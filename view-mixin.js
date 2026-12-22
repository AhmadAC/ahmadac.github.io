// view-mixin.js

import { CLASSES, getCurrentTeachingWeekInfo, getSubjectsForClass, appSettings, getClassColor, hexToRgba } from './config.js?v=2.2';
import { canvasData, checkQuizExists, ignoreData } from './quiz-data.js?v=2.2';
import { renderPdfPage } from './page-viewer.js';
import { renderResourcesPage } from './resources-page.js';
import { recursiveDecode, formatDisplayString, cleanQuizTitle, safeJsonParse, isHeaderAssignment } from './utils.js?v=2.2';

// Ctrl+0 edits Class Resources while it is showing (elsewhere it still opens the mapping manager).
// The editor is loaded only when needed, so the website never requests it.
let resourcesEditor = null;
window.addEventListener('keydown', e => {
    const editing = document.querySelector('.re-card');
    if (editing && e.key === 'Escape') {
        e.stopPropagation();
        resourcesEditor?.closeResourcesEditor();
        return;
    }
    if (!window.isOfflineMode || !e.ctrlKey || e.altKey || e.key !== '0') return;
    if (!editing && !document.querySelector('.view-document.active .res-page')) return;
    e.preventDefault();
    e.stopPropagation();
    import('./resources-editor.js').then(module => {
        resourcesEditor = module;
        module.openResourcesEditor();
    }).catch(err => alert(`Could not open the editor: ${err.message}`));
}, true);

export const ViewMixin = {
    initClassGrid() {
        if (!this.elements.classGrid) return;
        this.elements.classGrid.innerHTML = "";
        CLASSES.forEach(cls => {
            const btn = document.createElement("button");
            btn.className = "btn-class";
            btn.innerText = cls;

            const colorHex = getClassColor(cls);
            if (colorHex) {
                const overlayColor = hexToRgba(colorHex, 0.2);
                btn.style.background = `linear-gradient(${overlayColor}, ${overlayColor}), var(--card-bg)`;
                btn.style.borderColor = colorHex;
                btn.onmouseenter = () => {
                    btn.style.background = colorHex;
                    btn.style.color = "#ffffff";
                };
                btn.onmouseleave = () => {
                    btn.style.background = `linear-gradient(${overlayColor}, ${overlayColor}), var(--card-bg)`;
                    btn.style.color = "var(--text-dark)";
                };
            }

            btn.onclick = () => {
                console.log(`[DEBUG][Inst ${this.instanceId}] Class selected: ${cls}`);
                this.selectedClass = cls;
                const subjects = getSubjectsForClass(cls);
                if (subjects && subjects.length > 1) {
                    this.loadAssignmentsSplit(cls, subjects);
                } else {
                    const singleSub = (subjects && subjects.length === 1) ? subjects[0] : null;
                    this.loadAssignments(cls, singleSub);
                }
            };
            this.elements.classGrid.appendChild(btn);
        });
    },

    showSubjectSelection(classCode) {
        this.selectedClass = classCode;
        this.selectedSubject = null;
        
        const subjects = getSubjectsForClass(classCode);
        if (this.elements.subjectViewTitle) {
            this.elements.subjectViewTitle.innerText = `Select Subject for ${classCode}`;
        }
        
        const grid = this.elements.subjectGrid;
        if (!grid) return;
        grid.innerHTML = "";

        subjects.forEach(subject => {
            const btn = document.createElement("button");
            btn.className = "btn-subject";
            btn.innerText = subject;

            const colorHex = getClassColor(classCode, subject);
            if (colorHex) {
                const overlayColor = hexToRgba(colorHex, 0.2);
                btn.style.background = `linear-gradient(${overlayColor}, ${overlayColor}), var(--card-bg)`;
                btn.style.borderColor = colorHex;
                btn.onmouseenter = () => {
                    btn.style.background = colorHex;
                    btn.style.color = "#ffffff";
                };
                btn.onmouseleave = () => {
                    btn.style.background = `linear-gradient(${overlayColor}, ${overlayColor}), var(--card-bg)`;
                    btn.style.color = "var(--text-dark)";
                };
            }

            btn.onclick = () => {
                console.log(`[DEBUG][Inst ${this.instanceId}] Subject selected: ${subject} for ${classCode}`);
                this.loadAssignments(classCode, subject);
            };
            grid.appendChild(btn);
        });

        this.switchView("view-subject-select");
    },

    createAssignmentButton(title, exists) {
        let card = document.createElement("div");
        card.className = "assignment-card";
        card.dataset.rawTitle = title;

        const isHeader = isHeaderAssignment(title);

        let weekStr = "Start";
        let wkNumStr = null;
        
        const weekMatch = title.match(/\bW(\d+)([A-Za-z]?)\b/i) || title.match(/_W(\d+)([A-Za-z]?)_/i) || title.match(/W(\d+)([A-Za-z]?)/i);
        if (weekMatch) {
            const wkNum = parseInt(weekMatch[1], 10);
            const suffix = (weekMatch[2] || "").toUpperCase();
            weekStr = `W${wkNum}${suffix}`;
            wkNumStr = String(wkNum);
        } else if (isHeader) {
            weekStr = "Notice";
        }
        
        let displayTitle = cleanQuizTitle(title);
        let formattedTitle = formatDisplayString(displayTitle);

        const weekInfo = getCurrentTeachingWeekInfo();
        const currentWkNum = weekInfo.weekNum;
        const dueWkNum = currentWkNum - 1;
        
        let statusLbl = null;

        if (!isHeader && wkNumStr) {
            const wk = parseInt(wkNumStr, 10);
            if (wk === currentWkNum) {
                card.classList.add('highlight-current');
                statusLbl = document.createElement("div");
                statusLbl.className = "assignment-status-lbl current-status";
                statusLbl.innerText = "This weeks HW";
            } else if (wk === dueWkNum) {
                card.classList.add('highlight-due');
                statusLbl = document.createElement("div");
                statusLbl.className = "assignment-status-lbl due-status";
                statusLbl.innerText = "HW due this Monday 8:30am";
            }
        }
        
        let rearrangeCtrl = document.createElement("div");
        rearrangeCtrl.className = "rearrange-controls";
        
        let handleBtn = document.createElement("span");
        handleBtn.innerText = "☰";
        handleBtn.style.color = "var(--primary)";
        handleBtn.style.fontWeight = "bold";
        handleBtn.style.marginRight = "6px";
        
        let btnUp = document.createElement("button"); 
        btnUp.className = "btn-up"; btnUp.innerText = "▲";
        let btnDown = document.createElement("button"); 
        btnDown.className = "btn-down"; btnDown.innerText = "▼";
        
        btnUp.onclick = (e) => {
            e.stopPropagation();
            if (card.previousElementSibling && !card.previousElementSibling.classList.contains('btn-show-previous')) {
                card.parentNode.insertBefore(card, card.previousElementSibling);
                this.saveCurrentOrder();
            }
        };
        btnDown.onclick = (e) => {
            e.stopPropagation();
            if (card.nextElementSibling) {
                card.parentNode.insertBefore(card.nextElementSibling, card);
                this.saveCurrentOrder();
            }
        };
        
        rearrangeCtrl.appendChild(handleBtn);
        rearrangeCtrl.appendChild(btnUp);
        rearrangeCtrl.appendChild(btnDown);

        let infoWrap = document.createElement("div");
        infoWrap.className = "assignment-info-wrap";

        let titleLbl = document.createElement("div");
        titleLbl.className = "assignment-title-lbl";
        
        let actionBtn = document.createElement("button");
        actionBtn.className = "btn-week-action";
        
        if (isHeader) {
            card.classList.add("header-card");
            titleLbl.innerHTML = formattedTitle;
            titleLbl.classList.add("header-text");
            actionBtn.innerText = weekStr;
            actionBtn.classList.add("header-week-btn");
            actionBtn.disabled = true;
        } else if (!exists) {
            titleLbl.innerHTML = `${formattedTitle} (File Missing)`;
            titleLbl.classList.add('missing-text');
            card.classList.add('missing-card');
            actionBtn.innerText = weekStr;
            actionBtn.disabled = true;
        } else {
            titleLbl.innerHTML = formattedTitle;
            actionBtn.innerText = weekStr;
            
            card.onclick = (e) => {
                if(e.target !== actionBtn && !rearrangeCtrl.contains(e.target) && !document.body.classList.contains('rearrange-active')) {
                    this.startQuiz(title);
                }
            };
            actionBtn.onclick = () => {
                if(!document.body.classList.contains('rearrange-active')) {
                    this.startQuiz(title);
                }
            };
        }
        
        infoWrap.appendChild(titleLbl);
        if (statusLbl) {
            infoWrap.appendChild(statusLbl);
        }

        card.appendChild(rearrangeCtrl);
        card.appendChild(infoWrap);
        card.appendChild(actionBtn);
        
        return card;
    },

    saveCurrentOrder() {
        const list = this.elements.assignmentList;
        if (!list) return;

        if (!window.appConfig) window.appConfig = {};
        if (!window.appConfig.order) window.appConfig.order = {};

        if (list.classList.contains('split-container')) {
            const cols = list.querySelectorAll('.split-col');
            cols.forEach(col => {
                const subTitle = col.querySelector('.split-title').innerText;
                const orderKey = `${this.selectedClass}__${subTitle}`;
                const btnPrev = col.querySelector('.btn-show-previous');
                const collapsed = (btnPrev && btnPrev._collapsedTitles) ? btnPrev._collapsedTitles : [];
                const cards = col.querySelectorAll('.assignment-card');
                const newOrder = [...collapsed];
                cards.forEach(c => {
                    if (c.dataset.rawTitle) {
                        newOrder.push(c.dataset.rawTitle);
                    }
                });
                window.appConfig.order[orderKey] = newOrder;
            });
        } else {
            const btnPrev = list.querySelector('.btn-show-previous');
            const collapsed = (btnPrev && btnPrev._collapsedTitles) ? btnPrev._collapsedTitles : [];
            const cards = list.querySelectorAll('.assignment-card');
            const newOrder = [...collapsed];
            cards.forEach(c => {
                if (c.dataset.rawTitle) {
                    newOrder.push(c.dataset.rawTitle);
                }
            });
            
            const orderKey = this.selectedSubject ? `${this.selectedClass}__${this.selectedSubject}` : this.selectedClass;
            window.appConfig.order[orderKey] = newOrder;
        }
        
        if (window.isOfflineMode) {
            fetch('/api/config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ order: window.appConfig.order })
            });
        }
    },

    async renderPreviousAssignments(titles, buttonToRemove) {
        const targetContainer = buttonToRemove.parentNode || this.elements.assignmentList;
        if (!targetContainer) return;

        const existenceChecks = titles.map(async (title) => {
            if (isHeaderAssignment(title)) return { title, exists: true };
            const exists = await checkQuizExists(title);
            return { title, exists };
        });

        const results = await Promise.all(existenceChecks);

        const fragment = document.createDocumentFragment();
        results.forEach(result => {
            let card = this.createAssignmentButton(result.title, result.exists);
            fragment.appendChild(card);
        });
        
        targetContainer.insertBefore(fragment, buttonToRemove);
        buttonToRemove.remove();
    },

    customWeekSort(titleA, titleB) {
        const getWeek = (str) => {
            const match = str.match(/- W(\d+) -/i) || str.match(/_W(\d+)_/i) || str.match(/\bW(\d+)\b/i) || str.match(/W(\d+)/i);
            return match ? parseInt(match[1], 10) : 0;
        };
        const weekA = getWeek(titleA);
        const weekB = getWeek(titleB);
        
        if (weekA !== weekB) {
            return weekA - weekB; 
        }
        return titleA.localeCompare(titleB, undefined, { numeric: true, sensitivity: 'base' });
    },

    async loadAssignmentsSplit(classCode, subjects) {
        this.isBonus = false; 
        this.selectedClass = classCode;
        this.selectedSubject = null; 

        if (this.elements.assignmentsTitle) {
            this.elements.assignmentsTitle.innerText = `Assignments for ${classCode}`;
        }
        
        const weekInfo = getCurrentTeachingWeekInfo();
        if (this.elements.currentWeekLbl) {
            this.elements.currentWeekLbl.innerText = `Current Teaching Week: W${weekInfo.weekNum} (${weekInfo.dateString})`;
        }
        
        const list = this.elements.assignmentList;
        if (!list) return;
        list.innerHTML = "Loading...";
        list.className = "assignment-list split-container"; 
        
        const colorHex = getClassColor(classCode);
        if (this.views.assignments) {
            if (colorHex) {
                const overlayColor = hexToRgba(colorHex, 0.15);
                this.views.assignments.style.background = `linear-gradient(${overlayColor}, ${overlayColor}), var(--bg-quiz)`;
            } else {
                this.views.assignments.style.background = "";
            }
        }

        this.switchView("view-assignments");

        list.innerHTML = "";

        const cols = {};
        
        let sortedSubjects = [...subjects];
        sortedSubjects.sort((a, b) => {
            let aIsSteam = /steam/i.test(a);
            let bIsSteam = /steam/i.test(b);
            let aIsCS = /cs|computer/i.test(a);
            let bIsCS = /cs|computer/i.test(b);
            
            if (aIsSteam && !bIsSteam) return -1;
            if (!aIsSteam && bIsSteam) return 1;
            if (aIsCS && !bIsCS) return 1; 
            if (!aIsCS && bIsCS) return -1;
            return 0;
        });

        sortedSubjects.forEach((sub, i) => {
            let col = document.createElement("div");
            col.className = "split-col";
            if (i < sortedSubjects.length - 1) {
                col.classList.add("split-left");
            } else {
                col.classList.add("split-right");
            }
            
            let title = document.createElement("h3");
            title.className = "split-title";
            title.innerText = sub;
            col.appendChild(title);
            
            let subList = document.createElement("div");
            subList.className = "split-list list-container";
            col.appendChild(subList);
            
            cols[sub] = subList;
            list.appendChild(col);
        });

        let grade = classCode[1];

        for (const subject of sortedSubjects) {
            let assignmentsDict = {};
            if (canvasData && canvasData[grade]) {
                let gradeData = canvasData[grade];

                Object.keys(gradeData).forEach(title => {
                    if (typeof gradeData[title] !== 'object' && gradeData[title] !== null) {
                        assignmentsDict[title] = gradeData[title];
                    }
                });

                if (gradeData[classCode] && typeof gradeData[classCode] === 'object') {
                    Object.keys(gradeData[classCode]).forEach(title => {
                        if (typeof gradeData[classCode][title] !== 'object' && gradeData[classCode][title] !== null) {
                            assignmentsDict[title] = gradeData[classCode][title];
                        }
                    });
                }

                if (gradeData[subject] && typeof gradeData[subject] === 'object') {
                    Object.keys(gradeData[subject]).forEach(title => {
                        if (typeof gradeData[subject][title] !== 'object' && gradeData[subject][title] !== null) {
                            assignmentsDict[title] = gradeData[subject][title];
                        }
                    });
                    if (gradeData[subject][classCode] && typeof gradeData[subject][classCode] === 'object') {
                        Object.keys(gradeData[subject][classCode]).forEach(title => {
                            if (typeof gradeData[subject][classCode][title] !== 'object' && gradeData[subject][classCode][title] !== null) {
                                assignmentsDict[title] = gradeData[subject][classCode][title];
                            }
                        });
                    }
                }

                if (gradeData[classCode] && typeof gradeData[classCode] === 'object' && gradeData[classCode][subject] && typeof gradeData[classCode][subject] === 'object') {
                    Object.keys(gradeData[classCode][subject]).forEach(title => {
                        if (typeof gradeData[classCode][subject][title] !== 'object' && gradeData[classCode][subject][title] !== null) {
                            assignmentsDict[title] = gradeData[classCode][subject][title];
                        }
                    });
                }
            }

            const ignoredList = (window.appConfig && Array.isArray(window.appConfig.ignore)) 
                ? window.appConfig.ignore 
                : (Array.isArray(ignoreData) ? ignoreData : []);
                
            let validTitles = Object.keys(assignmentsDict).filter(t => !ignoredList.includes(t));
            validTitles.sort((a, b) => this.customWeekSort(a, b));

            const orderKey = `${classCode}__${subject}`;
            if (window.appConfig && window.appConfig.order) {
                const customList = window.appConfig.order[orderKey];
                if (Array.isArray(customList)) {
                    const existingCustom = customList.filter(t => validTitles.includes(t));
                    const remaining = validTitles.filter(t => !existingCustom.includes(t));
                    validTitles = [...existingCustom, ...remaining];
                }
            }

            const subListElement = cols[subject];

            if (validTitles.length === 0) {
                subListElement.innerHTML = `<p style='color:var(--text-muted); font-style:italic; padding: 20px; text-align:center;'>No assignments found for ${subject}.</p>`;
                continue;
            }

            // Only show the last 4 assignments by default; collapse preceding ones
            let previousTitles = [];
            let recentTitles = validTitles;

            if (validTitles.length > 4) {
                previousTitles = validTitles.slice(0, validTitles.length - 4);
                recentTitles = validTitles.slice(validTitles.length - 4);
            }

            if (previousTitles.length > 0) {
                const btnPrevious = document.createElement("button");
                btnPrevious.className = "btn-show-previous";
                btnPrevious.innerText = `▲ Show Previous Assignments (${previousTitles.length})`;
                btnPrevious._collapsedTitles = previousTitles;
                btnPrevious.onclick = () => {
                    btnPrevious.disabled = true;
                    btnPrevious.innerText = "Loading previous assignments...";
                    this.renderPreviousAssignments(previousTitles, btnPrevious);
                };
                subListElement.appendChild(btnPrevious);
            }

            const existenceChecks = recentTitles.map(async (title) => {
                if (isHeaderAssignment(title)) return { title, exists: true };
                const exists = await checkQuizExists(title);
                return { title, exists };
            });

            const results = await Promise.all(existenceChecks);
            results.forEach(result => {
                let card = this.createAssignmentButton(result.title, result.exists);
                subListElement.appendChild(card);
            });
        }
    },

    async loadAssignments(classCode, subject = null) {
        this.isBonus = false; 
        this.selectedClass = classCode;
        this.selectedSubject = subject;

        const subjectLabel = subject ? ` - ${subject}` : '';
        if (this.elements.assignmentsTitle) {
            this.elements.assignmentsTitle.innerText = `Assignments for ${classCode}${subjectLabel}`;
        }
        
        const weekInfo = getCurrentTeachingWeekInfo();
        if (this.elements.currentWeekLbl) {
            this.elements.currentWeekLbl.innerText = `Current Teaching Week: W${weekInfo.weekNum} (${weekInfo.dateString})`;
        }
        
        const list = this.elements.assignmentList;
        if (!list) return;
        list.innerHTML = "Loading...";
        list.className = "assignment-list list-container";
        
        const colorHex = getClassColor(classCode, subject);
        if (this.views.assignments) {
            if (colorHex) {
                const overlayColor = hexToRgba(colorHex, 0.2);
                this.views.assignments.style.background = `linear-gradient(${overlayColor}, ${overlayColor}), var(--bg-quiz)`;
            } else {
                this.views.assignments.style.background = "";
            }
        }

        this.switchView("view-assignments");

        let grade = classCode[1];
        let assignmentsDict = {};

        if (canvasData && canvasData[grade]) {
            let gradeData = canvasData[grade];

            Object.keys(gradeData).forEach(title => {
                if (typeof gradeData[title] !== 'object' && gradeData[title] !== null) {
                    assignmentsDict[title] = gradeData[title];
                }
            });

            if (gradeData[classCode] && typeof gradeData[classCode] === 'object') {
                Object.keys(gradeData[classCode]).forEach(title => {
                    if (typeof gradeData[classCode][title] !== 'object' && gradeData[classCode][title] !== null) {
                        assignmentsDict[title] = gradeData[classCode][title];
                    }
                });
            }

            if (subject) {
                if (gradeData[subject] && typeof gradeData[subject] === 'object') {
                    Object.keys(gradeData[subject]).forEach(title => {
                        if (typeof gradeData[subject][title] !== 'object' && gradeData[subject][title] !== null) {
                            assignmentsDict[title] = gradeData[subject][title];
                        }
                    });
                    if (gradeData[subject][classCode] && typeof gradeData[subject][classCode] === 'object') {
                        Object.keys(gradeData[subject][classCode]).forEach(title => {
                            if (typeof gradeData[subject][classCode][title] !== 'object' && gradeData[subject][classCode][title] !== null) {
                                assignmentsDict[title] = gradeData[subject][classCode][title];
                            }
                        });
                    }
                }

                if (gradeData[classCode] && typeof gradeData[classCode] === 'object' && gradeData[classCode][subject] && typeof gradeData[classCode][subject] === 'object') {
                    Object.keys(gradeData[classCode][subject]).forEach(title => {
                        if (typeof gradeData[classCode][subject][title] !== 'object' && gradeData[classCode][subject][title] !== null) {
                            assignmentsDict[title] = gradeData[classCode][subject][title];
                        }
                    });
                }
            }
        }

        const ignoredList = (window.appConfig && Array.isArray(window.appConfig.ignore)) 
            ? window.appConfig.ignore 
            : (Array.isArray(ignoreData) ? ignoreData : []);
            
        let validTitles = Object.keys(assignmentsDict).filter(t => !ignoredList.includes(t));
        validTitles.sort((a, b) => this.customWeekSort(a, b));

        const orderKey = subject ? `${classCode}__${subject}` : classCode;
        if (window.appConfig && window.appConfig.order) {
            const customList = window.appConfig.order[orderKey] || window.appConfig.order[classCode];
            if (Array.isArray(customList)) {
                const existingCustom = customList.filter(t => validTitles.includes(t));
                const remaining = validTitles.filter(t => !existingCustom.includes(t));
                validTitles = [...existingCustom, ...remaining];
            }
        }

        list.innerHTML = "";

        if (validTitles.length === 0) {
            list.innerHTML = `<p style='color:var(--text-muted); font-style:italic; padding: 20px; text-align:center;'>No assignments found for ${classCode}${subjectLabel}.</p>`;
            return;
        }

        // Only show the last 4 assignments by default; collapse preceding ones
        let previousTitles = [];
        let recentTitles = validTitles;

        if (validTitles.length > 4) {
            previousTitles = validTitles.slice(0, validTitles.length - 4);
            recentTitles = validTitles.slice(validTitles.length - 4);
        }

        if (previousTitles.length > 0) {
            const btnPrevious = document.createElement("button");
            btnPrevious.className = "btn-show-previous";
            btnPrevious.innerText = `▲ Show Previous Assignments (${previousTitles.length})`;
            btnPrevious._collapsedTitles = previousTitles;
            btnPrevious.onclick = () => {
                btnPrevious.disabled = true;
                btnPrevious.innerText = "Loading previous assignments...";
                this.renderPreviousAssignments(previousTitles, btnPrevious);
            };
            list.appendChild(btnPrevious);
        }

        const existenceChecks = recentTitles.map(async (title) => {
            if (isHeaderAssignment(title)) return { title, exists: true };
            const exists = await checkQuizExists(title);
            return { title, exists };
        });

        const results = await Promise.all(existenceChecks);
        results.forEach(result => {
            let card = this.createAssignmentButton(result.title, result.exists);
            list.appendChild(card);
        });
    },

    async loadBonusQuizzes() {
        this.selectedClass = "Bonus";
        this.selectedSubject = null;
        this.isBonus = true;
        
        if (this.views.assignments) {
            this.views.assignments.style.background = "";
        }

        if (this.elements.assignmentsTitle) this.elements.assignmentsTitle.innerText = `Bonus Quizzes`;
        if (this.elements.currentWeekLbl) this.elements.currentWeekLbl.innerText = `Special Bonus Quizzes!`;
        
        const list = this.elements.assignmentList;
        if (!list) return;
        list.innerHTML = "Loading bonus quizzes...";
        list.className = "assignment-list list-container";
        
        this.switchView("view-assignments");

        try {
            const res = await fetch('0_Quiz/bonus/bonus_list.json');
            if (!res.ok) throw new Error("File missing");
            const text = await res.text();
            const bonusList = safeJsonParse(text) || [];
            
            list.innerHTML = "";
            if (bonusList.length === 0) {
                list.innerHTML = "<p style='color:#666; font-style:italic;'>No bonus quizzes found.</p>";
                return;
            }

            bonusList.forEach(title => {
                let card = document.createElement("div");
                card.className = "assignment-card highlight-current"; 
                
                let infoWrap = document.createElement("div");
                infoWrap.className = "assignment-info-wrap";

                let titleLbl = document.createElement("div");
                titleLbl.className = "assignment-title-lbl";
                titleLbl.innerHTML = formatDisplayString(cleanQuizTitle(title));
                infoWrap.appendChild(titleLbl);
                
                let actionBtn = document.createElement("button");
                actionBtn.className = "btn-week-action";
                actionBtn.innerText = "Start";
                
                card.onclick = (e) => {
                    if(e.target !== actionBtn) {
                        this.startQuiz(title, true);
                    }
                };
                actionBtn.onclick = () => {
                    this.startQuiz(title, true);
                };
                
                card.appendChild(infoWrap);
                card.appendChild(actionBtn);
                list.appendChild(card);
            });

        } catch (e) {
            console.error(e);
            list.innerHTML = `<p style='color:#e74c3c; font-weight:bold; padding: 20px;'>Failed to load bonus quizzes.</p>`;
        }
    },

    async loadResources() {
        this.documentBackTarget = 'view-class-select';
        
        if (this.elements.documentTitle) this.elements.documentTitle.innerHTML = "Class Resources";
        if (this.elements.documentContent) this.elements.documentContent.innerHTML = "Loading...";
        
        this.switchView("view-document");

        try {
            const res = await fetch(`0_Quiz/media/Resources.json`);
            if (!res.ok) throw new Error(`File missing or server error (${res.status})`);
            
            const text = await res.text();
            const rawDataRaw = safeJsonParse(text);
            const rawData = recursiveDecode(rawDataRaw);
            
            if (rawData.metadata && rawData.metadata.type === 'document') {
                // Table layout; anything it cannot show faithfully falls back to the plain document
                if (!renderResourcesPage(this.elements.documentContent, rawData)) {
                    this.renderDocument("Class Resources", rawData);
                }
            } else {
                throw new Error("Resources file is not a valid document format.");
            }
        } catch (e) {
            if (this.elements.documentContent) {
                this.elements.documentContent.innerHTML = `<p style="color:red; font-weight:bold; padding:20px; text-align:center;">Failed to load resources: ${e.message}</p>`;
            }
        }
    },

    renderDocument(docName, rawData) {
        if (this.elements.documentTitle) this.elements.documentTitle.innerHTML = formatDisplayString(cleanQuizTitle(docName));
        
        const container = this.elements.documentContent;
        if (rawData.metadata?.kind === 'pdf_page' && container) {
            this.switchView("view-document");
            renderPdfPage(container, rawData);
            return;
        }
        if (container) {
            container.innerHTML = "";
            const iframe = document.createElement('iframe');
            iframe.className = "document-iframe";
            
            iframe.sandbox = "allow-same-origin allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox";
            
            let htmlContent = rawData.data || "<p style='padding:20px; text-align:center;'>No document content available.</p>";
            
            htmlContent = htmlContent.replace(/color:\s*#e0e0e0;?/gi, '');
            htmlContent = htmlContent.replace(/color:\s*#ffffff;?/gi, '');

            if (htmlContent.toLowerCase().includes('<head>')) {
                htmlContent = htmlContent.replace(/<head>/i, '<head><base href="0_Quiz/">');
            } else {
                htmlContent = `<head><base href="0_Quiz/"></head>` + htmlContent;
            }

            const dynamicIframeStyle = `
                <style>
                    body.dark-theme { background-color: #26323c !important; color: #f8fafc !important; }
                    body.dark-theme a { color: #42a5f5 !important; }
                    body.dark-theme table, body.dark-theme tr, body.dark-theme td, body.dark-theme th { border-color: #4a5b6a !important; color: #f8fafc !important; }
                </style>
            `;
            htmlContent = dynamicIframeStyle + htmlContent;

            iframe.srcdoc = htmlContent;
            
            iframe.onload = () => {
                try {
                    const doc = iframe.contentDocument;
                    if (!doc) return;
                    if (document.body.classList.contains('dark-theme') && doc.body) {
                        doc.body.classList.add('dark-theme');
                    }

                    doc.querySelectorAll('a').forEach(a => {
                        const rawHref = a.getAttribute('href');
                        if (!rawHref) return;

                        const isExternal = /^https?:\/\//i.test(rawHref) || /^mailto:/i.test(rawHref);
                        if (isExternal) {
                            a.target = "_blank";
                            a.rel = "noopener noreferrer";
                            return;
                        }

                        const isHtml = /\.html?\b/i.test(rawHref);
                        if (isHtml) {
                            a.target = "_blank";
                            return;
                        }

                        let cleanPath = rawHref.replace(/\\/g, '/');
                        let rawFilename = cleanPath.split('/').pop() || "document.pdf";
                        try { rawFilename = decodeURIComponent(rawFilename); } catch(_) {}

                        let filename = rawFilename;
                        if (cleanPath.toLowerCase().endsWith('.pdf') && !filename.toLowerCase().endsWith('.pdf')) {
                            filename += '.pdf';
                        } else if (!filename.includes('.')) {
                            filename += '.pdf';
                        }

                        a.setAttribute('download', filename);

                        a.addEventListener('click', async (e) => {
                            e.preventDefault();
                            let targetUrl = cleanPath.startsWith('0_Quiz/') ? cleanPath : `0_Quiz/${cleanPath}`;

                            try {
                                const response = await fetch(encodeURI(targetUrl));
                                if (!response.ok) throw new Error(`HTTP error ${response.status}`);
                                const blob = await response.blob();
                                const blobUrl = URL.createObjectURL(blob);
                                const downloadLink = document.createElement('a');
                                downloadLink.href = blobUrl;
                                downloadLink.download = filename;
                                document.body.appendChild(downloadLink);
                                downloadLink.click();
                                document.body.removeChild(downloadLink);
                                setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
                            } catch (err) {
                                console.warn("[DEBUG] Blob download failed, falling back to window.open", err);
                                window.open(encodeURI(targetUrl), '_blank');
                            }
                        });
                    });
                } catch(e) {
                    console.error("[DEBUG] Error configuring iframe links:", e);
                }
            };
            
            container.appendChild(iframe);
        }
        
        this.switchView("view-document");
    },

    stopResultsPolling() {
        if (this._resultsPollTimer) {
            clearInterval(this._resultsPollTimer);
            this._resultsPollTimer = null;
        }
    },

    async fetchAndRenderResults() {
        const container = this.elements.resultsList;
        if (!container) return;

        let localData = {};
        try {
            localData = JSON.parse(localStorage.getItem('quiz_results') || '{}');
        } catch (e) {
            localData = {};
        }

        // Fetch latest server results from active endpoint or static fallback file
        try {
            let fetchedData = null;
            const res = await fetch(`/api/results?t=${Date.now()}`);
            if (res.ok) {
                fetchedData = await res.json();
            } else {
                const resFallback = await fetch(`0_Quiz/QuizResults.json?t=${Date.now()}`);
                if (resFallback.ok) {
                    fetchedData = await resFallback.json();
                }
            }

            if (fetchedData && typeof fetchedData === 'object') {
                // Two-way non-destructive merge of server records into local memory
                Object.entries(fetchedData).forEach(([cls, students]) => {
                    if (typeof students !== 'object' || !students) return;
                    if (!localData[cls]) localData[cls] = {};
                    Object.entries(students).forEach(([name, quizzes]) => {
                        if (typeof quizzes !== 'object' || !quizzes) return;
                        if (!localData[cls][name]) localData[cls][name] = {};
                        Object.entries(quizzes).forEach(([qName, qData]) => {
                            if (!qData || typeof qData !== 'object') return;
                            if (!localData[cls][name][qName]) {
                                localData[cls][name][qName] = qData;
                            } else {
                                const target = localData[cls][name][qName];
                                target.best = Math.max(target.best || 0, qData.best || 0);
                                const existingAttempts = target.attempts || [];
                                const newAttempts = qData.attempts || [];
                                newAttempts.forEach(na => {
                                    if (!existingAttempts.some(ea => ea.ts === na.ts && ea.s === na.s)) {
                                        existingAttempts.push(na);
                                    }
                                });
                                target.attempts = existingAttempts;
                            }
                        });
                    });
                });
                try {
                    localStorage.setItem('quiz_results', JSON.stringify(localData));
                } catch (_) {}
            }
        } catch (_) {
            // Server fetch unreached, proceed with existing local memory state
        }

        let resultsFlat = [];
        Object.entries(localData).forEach(([cls, students]) => {
            if (!students || typeof students !== 'object') return;
            Object.entries(students).forEach(([name, quizzes]) => {
                if (!quizzes || typeof quizzes !== 'object') return;
                Object.entries(quizzes).forEach(([qName, data]) => {
                    if (!data) return;
                    let last = Array.isArray(data.attempts) ? data.attempts.at(-1) : null;
                    resultsFlat.push({
                        cls,
                        name,
                        assignment: qName,
                        best: data.best !== undefined ? data.best : 0,
                        total: last?.t || 0,
                        ts: last?.ts || ''
                    });
                });
            });
        });

        const stateSignature = JSON.stringify(resultsFlat);
        if (this._lastResultsSignature === stateSignature) {
            return; // Data has not changed; skip redundant DOM re-renders to prevent flickering
        }
        this._lastResultsSignature = stateSignature;

        if (resultsFlat.length === 0) {
            container.innerHTML = "<p style='color:#666; font-style:italic;'>No results found yet.</p>";
            return;
        }

        resultsFlat.sort((a, b) => a.cls.localeCompare(b.cls) || a.name.localeCompare(b.name) || a.assignment.localeCompare(b.assignment));

        const scrollParent = container.closest('.scroll-area');
        const prevScrollTop = scrollParent ? scrollParent.scrollTop : 0;

        container.innerHTML = "";
        resultsFlat.forEach(res => {
            let card = document.createElement("div");
            card.className = "result-card";
            card.innerHTML = `<div><p class="res-title">${res.name} (${res.cls})</p><p class="res-detail">${formatDisplayString(cleanQuizTitle(res.assignment))}</p></div><div><p class="res-score">${res.best}/${res.total}</p></div>`;
            container.appendChild(card);
        });

        if (scrollParent) {
            scrollParent.scrollTop = prevScrollTop;
        }
    },

    showResultsPage() {
        this.switchView("view-results");
        this._lastResultsSignature = null;
        this.fetchAndRenderResults();

        this.stopResultsPolling();
        this._resultsPollTimer = setInterval(() => {
            if (this.views.results?.classList.contains('active')) {
                this.fetchAndRenderResults();
            } else {
                this.stopResultsPolling();
            }
        }, 2500);
    }
};