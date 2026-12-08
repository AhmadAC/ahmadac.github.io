// atom-builder-ui.js - Dynamic Atom Builder Widget supporting Hydrogen, Helium, Lithium, and other elements

export function setupAtomBuilderUI(container, q, idx) {
    const quizInstance = this;

    q._isCorrect = false;
    q._userAnswer = null;

    let draggedItems = [];
    let selectedItems = [];
    let selectedZone = null;

    // --- Dynamic Question Configuration Resolution ---
    const targetElement = String(q.target_element || q.symbol || (q.answers && q.answers[0] && q.answers[0].text) || "Li").trim();
    const atomicNumber = parseInt(q.atomic_number ?? q.protons ?? 3, 10);
    const massNumber = parseInt(q.mass_number ?? (atomicNumber + (q.neutrons !== undefined ? parseInt(q.neutrons, 10) : (atomicNumber === 1 ? 0 : atomicNumber))), 10);
    const targetProtons = parseInt(q.protons ?? atomicNumber, 10);
    const targetNeutrons = parseInt(q.neutrons ?? (massNumber - targetProtons), 10);
    const targetShell1 = parseInt(q.shell1 ?? Math.min(targetProtons, 2), 10);
    const targetShell2 = parseInt(q.shell2 ?? Math.max(0, targetProtons - targetShell1), 10);

    const targetConfig = String(
        q.config ||
        (targetShell2 > 0 ? `(${targetShell1}, ${targetShell2})` : `(${targetShell1})`)
    ).trim();

    const hasShell2 = targetShell2 > 0;
    const numLabelsExpected = 3 + (hasShell2 ? 2 : 1);

    // Build nucleus slot layout: protons separated with neutrons in-between
    const totalNucleons = targetProtons + targetNeutrons;
    const nucleusSlots = [];

    if (totalNucleons === 1) {
        nucleusSlots.push({ accept: targetProtons > 0 ? 'proton' : 'neutron', left: 39, top: 39 });
    } else if (totalNucleons === 2) {
        nucleusSlots.push({ accept: 'proton', left: 26, top: 39 });
        nucleusSlots.push({ accept: targetNeutrons > 0 ? 'neutron' : 'proton', left: 52, top: 39 });
    } else if (totalNucleons === 3) {
        nucleusSlots.push({ accept: 'proton', left: 39, top: 22 });
        nucleusSlots.push({ accept: 'neutron', left: 22, top: 52 });
        nucleusSlots.push({ accept: 'proton', left: 56, top: 52 });
    } else if (totalNucleons === 4) {
        // Diamond configuration for Helium-4: Protons Top & Bottom, Neutrons Right & Left
        nucleusSlots.push({ accept: 'proton',  left: 39, top: 15 }); // Top (Proton)
        nucleusSlots.push({ accept: 'neutron', left: 63, top: 39 }); // Right (Neutron)
        nucleusSlots.push({ accept: 'proton',  left: 39, top: 63 }); // Bottom (Proton)
        nucleusSlots.push({ accept: 'neutron', left: 15, top: 39 }); // Left (Neutron)
    } else if (totalNucleons === 7) {
        // Lithium-7: 1 center neutron + 6 outer ring slots alternating P-N-P-N-P-N
        nucleusSlots.push({ accept: 'neutron', left: 39, top: 39 }); // Center (Neutron)
        const ringSlots = [
            { accept: 'proton',  left: 39, top: 15 }, // Top (0 deg)
            { accept: 'neutron', left: 60, top: 27 }, // Top-Right (60 deg)
            { accept: 'proton',  left: 60, top: 51 }, // Bottom-Right (120 deg)
            { accept: 'neutron', left: 39, top: 63 }, // Bottom (180 deg)
            { accept: 'proton',  left: 18, top: 51 }, // Bottom-Left (240 deg)
            { accept: 'neutron', left: 18, top: 27 }  // Top-Left (300 deg)
        ];
        ringSlots.forEach(s => nucleusSlots.push(s));
    } else {
        // General fallback: alternate slots
        const positions = [
            { left: 39, top: 39 },
            { left: 39, top: 15 },
            { left: 60, top: 27 },
            { left: 60, top: 51 },
            { left: 39, top: 63 },
            { left: 18, top: 51 },
            { left: 18, top: 27 },
            { left: 22, top: 16 },
            { left: 56, top: 16 },
            { left: 56, top: 60 },
            { left: 22, top: 60 }
        ];
        for (let i = 0; i < totalNucleons; i++) {
            const pos = positions[i] || { left: 39 + ((i % 3) - 1) * 20, top: 39 + (Math.floor(i / 3) - 1) * 20 };
            const acceptType = (i % 2 === 0) ? (targetProtons > 0 ? 'proton' : 'neutron') : 'neutron';
            nucleusSlots.push({ accept: acceptType, left: pos.left, top: pos.top });
        }
    }

    // Shell 1 slots (North & South)
    const shell1Slots = [
        { left: 246, top: 91 },
        { left: 246, top: 261 }
    ];

    // Shell 2 slots (up to 8 positions)
    const shell2Slots = [
        { left: 246, top: 26 },
        { left: 246, top: 326 },
        { left: 96, top: 176 },
        { left: 396, top: 176 },
        { left: 140, top: 70 },
        { left: 352, top: 70 },
        { left: 140, top: 282 },
        { left: 352, top: 282 }
    ];

    const widgetWrapper = document.createElement('div');
    widgetWrapper.className = 'atom-builder-widget-wrapper';

    widgetWrapper.innerHTML = `
        <div class="atom-builder-container">
            <div class="atom-builder-left">
                <div>
                    <h3>Particle Bank</h3>
                    <div class="ab-bank-zone p-bank" data-zone-type="bank"></div>
                </div>
                <div>
                    <h3>Label Bank</h3>
                    <div class="ab-bank-zone l-bank" data-zone-type="bank"></div>
                </div>
                <div>
                    <h3>Interactive Key</h3>
                    <div class="ab-static-key">
                        <div class="ab-key-header">
                            <span class="ab-key-title">Key Legend</span>
                            <span class="ab-badge ab-key-badge pending">0/3</span>
                        </div>
                        <div class="ab-key-row">
                            <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#E74C3C" stroke="#C0392B" stroke-width="2"/><path d="M 7 12 H 17 M 12 7 V 17" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>
                            <div class="ab-drop-zone ab-label-zone" data-zone-type="label" data-accept="label-proton"></div>
                        </div>
                        <div class="ab-key-row">
                            <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#95A5A6" stroke="#7F8C8D" stroke-width="2"/></svg>
                            <div class="ab-drop-zone ab-label-zone" data-zone-type="label" data-accept="label-neutron"></div>
                        </div>
                        <div class="ab-key-row">
                            <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#3498DB" stroke="#2980B9" stroke-width="2"/><path d="M 7 12 H 17" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>
                            <div class="ab-drop-zone ab-label-zone" data-zone-type="label" data-accept="label-electron"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="atom-builder-right">
                <div class="ab-live-tracker">
                    <div class="ab-tracker-item">Protons: <span class="ab-badge ab-proton-badge pending">0/${targetProtons}</span></div>
                    <div class="ab-tracker-item">Neutrons: <span class="ab-badge ab-neutron-badge pending">0/${targetNeutrons}</span></div>
                    <div class="ab-tracker-item">Shell 1: <span class="ab-badge ab-s1-badge pending">0/${targetShell1} e⁻</span></div>
                    ${hasShell2 ? `<div class="ab-tracker-item">Shell 2: <span class="ab-badge ab-s2-badge pending">0/${targetShell2} e⁻</span></div>` : ''}
                </div>

                <div class="ab-visual-wrapper">
                    <div class="ab-atom-visual">
                        <svg class="ab-svg-bg" width="550" height="380" viewBox="0 0 550 380">
                            ${hasShell2 ? `<!-- Shell 2 (Outer) --><circle cx="260" cy="190" r="150" fill="none" stroke="#BDC3C7" stroke-width="2" stroke-dasharray="8,8" />` : ''}
                            <!-- Shell 1 (Inner) -->
                            <circle cx="260" cy="190" r="85" fill="none" stroke="#BDC3C7" stroke-width="2" stroke-dasharray="8,8" />
                            
                            <!-- Pointer lines for diagram labels -->
                            ${hasShell2 ? `<line x1="440" y1="58" x2="330" y2="58" stroke="#95A5A6" stroke-width="2" stroke-dasharray="4,4" />` : ''}
                            <line x1="440" y1="138" x2="320" y2="138" stroke="#95A5A6" stroke-width="2" stroke-dasharray="4,4" />
                        </svg>

                        <div class="ab-drop-zone ab-nucleus" data-zone-type="nucleus">
                            ${nucleusSlots.map(s => `<div class="ab-nucleus-slot" data-accept="${s.accept}" style="left:${s.left}px; top:${s.top}px;"></div>`).join('')}
                        </div>

                        <!-- Shell 1 Slots -->
                        ${shell1Slots.map(s => `<div class="ab-drop-zone ab-shell-slot ab-shell1" data-zone-type="shell1" style="left:${s.left}px; top:${s.top}px;"></div>`).join('')}

                        <!-- Shell 2 Slots -->
                        ${hasShell2 ? shell2Slots.slice(0, Math.max(4, targetShell2)).map(s => `<div class="ab-drop-zone ab-shell-slot ab-shell2" data-zone-type="shell2" style="left:${s.left}px; top:${s.top}px;"></div>`).join('') : ''}

                        <!-- Drop Zones for Shell Labels -->
                        ${hasShell2 ? `<div class="ab-drop-zone ab-label-zone" data-zone-type="label" data-accept="label-shell2" style="left:440px; top:42px;"></div>` : ''}
                        <div class="ab-drop-zone ab-label-zone" data-zone-type="label" data-accept="label-shell1" style="left:440px; top:122px;"></div>
                    </div>
                </div>

                <div class="ab-extra-tasks">
                    <div class="ab-task-box">
                        <div class="ab-task-header">
                            <h4>1. Select Element Symbol</h4>
                            <span class="ab-badge ab-symbol-badge pending">Pending</span>
                        </div>
                        <div class="ab-symbol-options"></div>
                    </div>
                    <div class="ab-task-box">
                        <div class="ab-task-header">
                            <h4>2. Electron Configuration</h4>
                            <span class="ab-badge ab-config-badge pending">Pending</span>
                        </div>
                        <input type="text" class="ab-config-input" placeholder="${targetConfig}">
                    </div>
                </div>
            </div>
        </div>
    `;

    container.appendChild(widgetWrapper);

    const visualWrapper = widgetWrapper.querySelector('.ab-visual-wrapper');
    const visual = widgetWrapper.querySelector('.ab-atom-visual');

    const fitVisual = (providedWidth) => {
        if (!visualWrapper || !visual) return;

        let availableWidth = providedWidth;
        if (!availableWidth || availableWidth <= 0) {
            const rightCol = visualWrapper.closest('.atom-builder-right');
            if (rightCol && rightCol.clientWidth > 0) {
                availableWidth = rightCol.clientWidth;
            } else {
                availableWidth = visualWrapper.clientWidth;
            }
        }

        if (availableWidth > 0 && availableWidth < 550) {
            const scale = availableWidth / 550;
            visual.style.transform = `scale(${scale})`;
            visual.style.transformOrigin = 'top left';
            visualWrapper.style.width = '100%';
            visualWrapper.style.height = `${Math.ceil(380 * scale)}px`;
        } else {
            visual.style.transform = 'none';
            visualWrapper.style.width = '100%';
            visualWrapper.style.height = '380px';
        }
    };

    if (window.ResizeObserver && visualWrapper) {
        const ro = new ResizeObserver((entries) => {
            for (let entry of entries) {
                const crWidth = entry.contentRect ? entry.contentRect.width : 0;
                fitVisual(crWidth);
            }
        });
        ro.observe(visualWrapper);
        const rightCol = visualWrapper.closest('.atom-builder-right');
        if (rightCol) ro.observe(rightCol);
    } else {
        window.addEventListener('resize', () => fitVisual());
    }

    setTimeout(() => fitVisual(), 50);
    setTimeout(() => fitVisual(), 250);

    const pBank = widgetWrapper.querySelector('.p-bank');
    const lBank = widgetWrapper.querySelector('.l-bank');

    const particleConfig = {
        proton: { color: '#E74C3C', stroke: '#C0392B', svg: '<path d="M 7 12 H 17 M 12 7 V 17" stroke="white" stroke-width="2" stroke-linecap="round"/>' },
        neutron: { color: '#95A5A6', stroke: '#7F8C8D', svg: '' },
        electron: { color: '#3498DB', stroke: '#2980B9', svg: '<path d="M 7 12 H 17" stroke="white" stroke-width="2" stroke-linecap="round"/>' }
    };

    const labels = [
        { id: 'label-proton', text: 'Protons' },
        { id: 'label-neutron', text: 'Neutrons' },
        { id: 'label-electron', text: 'Electrons' },
        { id: 'label-shell1', text: 'Shell 1' }
    ];
    if (hasShell2) {
        labels.push({ id: 'label-shell2', text: 'Shell 2' });
    }

    const elementsList = [
        "H","He","Li","Be","B","C","N","O","F","Ne","Na","Mg","Al","Si","P","S","Cl","Ar","K","Ca",
        "Sc","Ti","V","Cr","Mn","Fe","Co","Ni","Cu","Zn","Ga","Ge","As","Se","Br","Kr","Rb","Sr","Y","Zr"
    ];

    const deselectAll = () => {
        selectedItems.forEach(item => item.classList.remove('selected'));
        selectedItems = [];
        if (selectedZone) {
            selectedZone.classList.remove('selected-zone');
            selectedZone = null;
        }
    };

    widgetWrapper.addEventListener('click', deselectAll);

    const createParticleEl = (type) => {
        const el = document.createElement('div');
        el.className = 'ab-particle';
        el.dataset.type = type;
        el.draggable = true;
        const c = particleConfig[type];
        el.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${c.color}" stroke="${c.stroke}" stroke-width="2"/>${c.svg}</svg>`;
        return el;
    };

    const bankProtonCount = Math.max(6, targetProtons + 3);
    const bankNeutronCount = Math.max(6, targetNeutrons + 3);
    const bankElectronCount = Math.max(6, (targetShell1 + targetShell2) + 3);

    for (let i = 0; i < bankProtonCount; i++) pBank.appendChild(createParticleEl('proton'));
    for (let i = 0; i < bankNeutronCount; i++) pBank.appendChild(createParticleEl('neutron'));
    for (let i = 0; i < bankElectronCount; i++) pBank.appendChild(createParticleEl('electron'));

    labels.forEach(l => {
        const el = document.createElement('div');
        el.className = 'ab-label-item';
        el.dataset.type = l.id;
        el.draggable = true;
        el.innerText = l.text;
        lBank.appendChild(el);
    });

    const symContainer = widgetWrapper.querySelector('.ab-symbol-options');
    let symOpts = [{ z: atomicNumber, a: massNumber, sym: targetElement }];

    while (symOpts.length < 4) {
        let rZ = Math.floor(Math.random() * 20) + 1;
        if (symOpts.find(o => o.z === rZ)) continue;
        let mass = rZ === 1 ? 1 : rZ === 2 ? 4 : (rZ === 3 ? 7 : Math.round(rZ * 2.1));
        symOpts.push({ z: rZ, a: mass, sym: elementsList[rZ - 1] });
    }
    symOpts.sort(() => Math.random() - 0.5);

    symOpts.forEach(opt => {
        const card = document.createElement('div');
        card.className = 'ab-symbol-card';
        card.dataset.z = opt.z;
        card.innerHTML = `<div class="ab-mass">${opt.a}</div><div class="ab-num">${opt.z}</div><div>${opt.sym}</div>`;
        card.onclick = (e) => {
            e.stopPropagation();
            widgetWrapper.querySelectorAll('.ab-symbol-card').forEach(c => c.classList.remove('selected-symbol'));
            card.classList.add('selected-symbol');
            autoCheck();
        };
        symContainer.appendChild(card);
    });

    const cfgInput = widgetWrapper.querySelector('.ab-config-input');
    let prevVal = "";
    cfgInput.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.key.length > 1) return;
        if (!/^\d$/.test(e.key)) e.preventDefault();
    });
    cfgInput.addEventListener('input', function(e) {
        let digits = this.value.replace(/\D/g, '');
        if (e.inputType === 'deleteContentBackward' && digits === prevVal) digits = digits.slice(0, -1);
        prevVal = digits;
        this.value = digits.length > 0 ? '(' + digits.split('').join(', ') + ')' : '';
        autoCheck();
    });

    const updateBadgeEl = (badge, curr, target, textPending, textSuccess) => {
        if (!badge) return;
        if (curr === target) {
            badge.classList.remove('pending', 'incorrect');
            badge.classList.add('correct');
            badge.innerText = textSuccess || `${textPending} OK`;
        } else if (curr > target) {
            badge.classList.remove('pending', 'correct');
            badge.classList.add('incorrect');
            badge.innerText = `${curr}/${target}`;
        } else {
            badge.classList.remove('correct', 'incorrect');
            badge.classList.add('pending');
            badge.innerText = textPending;
        }
    };

    const autoCheck = () => {
        const protons = widgetWrapper.querySelectorAll('.ab-nucleus .ab-particle[data-type="proton"]').length;
        const neutrons = widgetWrapper.querySelectorAll('.ab-nucleus .ab-particle[data-type="neutron"]').length;
        const s1 = widgetWrapper.querySelectorAll('.ab-shell1 .ab-particle[data-type="electron"]').length;
        const s2 = hasShell2 ? widgetWrapper.querySelectorAll('.ab-shell2 .ab-particle[data-type="electron"]').length : 0;

        updateBadgeEl(widgetWrapper.querySelector('.ab-proton-badge'), protons, targetProtons, `${protons}/${targetProtons}`);
        updateBadgeEl(widgetWrapper.querySelector('.ab-neutron-badge'), neutrons, targetNeutrons, `${neutrons}/${targetNeutrons}`);
        updateBadgeEl(widgetWrapper.querySelector('.ab-s1-badge'), s1, targetShell1, `${s1}/${targetShell1} e⁻`);
        if (hasShell2) {
            updateBadgeEl(widgetWrapper.querySelector('.ab-s2-badge'), s2, targetShell2, `${s2}/${targetShell2} e⁻`);
        }

        let keyCorrect = 0;
        widgetWrapper.querySelectorAll('.ab-static-key .ab-label-zone').forEach(z => {
            const child = z.children[0];
            if (child && child.dataset.type === z.dataset.accept) {
                keyCorrect++;
                z.classList.add('correct-drop'); z.classList.remove('incorrect-drop');
            } else if (child) {
                z.classList.add('incorrect-drop'); z.classList.remove('correct-drop');
            } else z.classList.remove('correct-drop', 'incorrect-drop');
        });
        updateBadgeEl(widgetWrapper.querySelector('.ab-key-badge'), keyCorrect, 3, `${keyCorrect}/3`, "Complete");

        let diagramLabels = 0;
        const expectedDiagramLabels = hasShell2 ? 2 : 1;
        widgetWrapper.querySelectorAll('.ab-atom-visual > .ab-label-zone').forEach(z => {
            const child = z.children[0];
            if (child && child.dataset.type === z.dataset.accept) {
                diagramLabels++;
                z.classList.add('correct-drop'); z.classList.remove('incorrect-drop');
            } else if (child) {
                z.classList.add('incorrect-drop'); z.classList.remove('correct-drop');
            } else z.classList.remove('correct-drop', 'incorrect-drop');
        });

        const selSym = widgetWrapper.querySelector('.ab-symbol-card.selected-symbol');
        const symBadge = widgetWrapper.querySelector('.ab-symbol-badge');
        let isSymCorrect = false;
        widgetWrapper.querySelectorAll('.ab-symbol-card').forEach(c => c.classList.remove('correct-card', 'incorrect-card'));
        if (selSym) {
            if (parseInt(selSym.dataset.z, 10) === atomicNumber) {
                isSymCorrect = true; selSym.classList.add('correct-card');
                symBadge.classList.remove('pending', 'incorrect');
                symBadge.classList.add('correct');
                symBadge.innerText = 'Correct';
            } else {
                selSym.classList.add('incorrect-card');
                symBadge.classList.remove('pending', 'correct');
                symBadge.classList.add('incorrect');
                symBadge.innerText = 'Incorrect';
            }
        } else {
            symBadge.classList.remove('correct', 'incorrect');
            symBadge.classList.add('pending');
            symBadge.innerText = 'Pending';
        }

        const cfgVal = cfgInput.value.replace(/\s+/g, '');
        const normTargetCfg = targetConfig.replace(/\s+/g, '');
        const cfgBadge = widgetWrapper.querySelector('.ab-config-badge');
        let isCfgCorrect = false;
        cfgInput.classList.remove('correct-input', 'incorrect-input');
        if (cfgVal === normTargetCfg) {
            isCfgCorrect = true; cfgInput.classList.add('correct-input');
            cfgBadge.classList.remove('pending', 'incorrect');
            cfgBadge.classList.add('correct');
            cfgBadge.innerText = 'Correct';
        } else if (cfgVal.length > 0) {
            cfgInput.classList.add('incorrect-input');
            cfgBadge.classList.remove('pending', 'correct');
            cfgBadge.classList.add('incorrect');
            cfgBadge.innerText = 'Incorrect';
        } else {
            cfgBadge.classList.remove('correct', 'incorrect');
            cfgBadge.classList.add('pending');
            cfgBadge.innerText = 'Pending';
        }

        const isShell2Valid = hasShell2 ? (s2 === targetShell2) : true;
        const isAllCorrect = protons === targetProtons &&
            neutrons === targetNeutrons &&
            s1 === targetShell1 &&
            isShell2Valid &&
            keyCorrect === 3 &&
            diagramLabels === expectedDiagramLabels &&
            isSymCorrect &&
            isCfgCorrect;

        q._isCorrect = isAllCorrect;
        q._userAnswer = isAllCorrect ? `Completed ${targetElement} Atom` : null;

        if (quizInstance && typeof quizInstance.updateProgress === 'function') {
            quizInstance.updateProgress();
        }
    };

    const returnToBank = (item) => {
        if (item.dataset.type.startsWith('label')) widgetWrapper.querySelector('.l-bank').appendChild(item);
        else widgetWrapper.querySelector('.p-bank').appendChild(item);
        item.classList.remove('selected');
        autoCheck();
    };

    const tryPlace = (item, type, zone) => {
        if (item.parentElement === zone) {
            item.classList.remove('selected');
            return;
        }

        let slot = null, ok = false;
        const zType = zone.dataset.zoneType;

        if (zType === 'nucleus') {
            const empty = Array.from(zone.querySelectorAll(`.ab-nucleus-slot[data-accept="${type}"]`)).filter(s => s.children.length === 0);
            if (empty.length > 0) { slot = empty[0]; ok = true; }
        } else if (zType === 'shell1' || zType === 'shell2') {
            if (type === 'electron' && zone.children.length === 0) { slot = zone; ok = true; }
        } else if (zType === 'label') {
            if (type === zone.dataset.accept && zone.children.length === 0) { slot = zone; ok = true; }
        } else if (zType === 'bank') {
            ok = true;
            slot = type.startsWith('label') ? widgetWrapper.querySelector('.l-bank') : widgetWrapper.querySelector('.p-bank');
        }

        if (ok && slot) {
            slot.appendChild(item);
            item.classList.remove('selected');
            autoCheck();
        } else {
            zone.appendChild(item);
            item.classList.add('flashing-red');
            item.style.pointerEvents = 'none';
            setTimeout(() => {
                item.classList.remove('flashing-red');
                item.style.pointerEvents = 'auto';
                returnToBank(item);
            }, 1500);
        }
    };

    widgetWrapper.querySelectorAll('.ab-particle, .ab-label-item').forEach(item => {
        item.addEventListener('dragstart', (e) => {
            if (!selectedItems.includes(item)) {
                deselectAll();
                selectedItems = [item];
                item.classList.add('selected');
            }

            draggedItems = [...selectedItems];
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', item.dataset.type);
            draggedItems.forEach(i => i.style.opacity = '0.4');
        });

        item.addEventListener('dragend', () => {
            draggedItems.forEach(i => i.style.opacity = '1');
            draggedItems = [];
            deselectAll();
        });

        item.addEventListener('click', function(e) {
            e.stopPropagation();
            const isInBank = this.parentElement.classList.contains('ab-bank-zone');

            if (selectedZone) {
                tryPlace(this, this.dataset.type, selectedZone);
                return;
            }

            if (!isInBank) {
                if (selectedItems.length === 0) {
                    returnToBank(this);
                    deselectAll();
                    return;
                }
            }

            const itemIdx = selectedItems.indexOf(this);
            if (itemIdx > -1) {
                this.classList.remove('selected');
                selectedItems.splice(itemIdx, 1);
            } else {
                this.classList.add('selected');
                selectedItems.push(this);
            }
        });
    });

    widgetWrapper.querySelectorAll('.ab-drop-zone, .ab-bank-zone').forEach(zone => {
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            zone.classList.add('drag-over');
        });

        zone.addEventListener('dragleave', () => {
            zone.classList.remove('drag-over');
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.classList.remove('drag-over');

            if (draggedItems.length > 0) {
                const itemsToDrop = [...draggedItems];
                itemsToDrop.forEach(item => {
                    tryPlace(item, item.dataset.type, zone);
                });
                draggedItems = [];
            }
            deselectAll();
        });

        zone.addEventListener('click', function(e) {
            e.stopPropagation();

            if (selectedItems.length > 0) {
                const itemsToPlace = [...selectedItems];
                itemsToPlace.forEach(item => {
                    tryPlace(item, item.dataset.type, this);
                });
                deselectAll();
                return;
            }

            if (selectedZone === this) {
                deselectAll();
            } else {
                deselectAll();
                selectedZone = this;
                this.classList.add('selected-zone');
            }
        });
    });

    autoCheck();
}