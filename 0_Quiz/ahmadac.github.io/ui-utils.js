// ui-utils.js - UI interaction helpers, floating popups, devtools, and feature toggles

import { appSettings } from './config.js?v=2.2';

export function applyFeatureToggles() {
    const showBonus = appSettings.show_bonus === true || appSettings.show_bonus === 'true' || appSettings.show_bonus === 1 || appSettings.show_bonus === '1';
    
    document.querySelectorAll('.btn-view-bonus').forEach(btn => {
        if (showBonus) btn.classList.remove('hidden');
        else btn.classList.add('hidden');
    });

    const template = document.getElementById("quiz-instance-template");
    if (template) {
        const templateBtn = template.content.querySelector('.btn-view-bonus');
        if (templateBtn) {
            if (showBonus) templateBtn.classList.remove('hidden');
            else templateBtn.classList.add('hidden');
        }
    }

    const showResults = appSettings.show_results === true || appSettings.show_results === 'true' || appSettings.show_results === 1 || appSettings.show_results === '1';
    
    document.querySelectorAll('.btn-view-results').forEach(btn => {
        if (showResults) btn.classList.remove('hidden');
        else btn.classList.add('hidden');
    });

    if (template) {
        const templateBtn = template.content.querySelector('.btn-view-results');
        if (templateBtn) {
            if (showResults) templateBtn.classList.remove('hidden');
            else templateBtn.classList.add('hidden');
        }
    }
}

export function initDevTools() {
    Object.defineProperty(window, 'results', {
        get: function() {
            document.querySelectorAll('.btn-view-results').forEach(btn => {
                btn.classList.remove('hidden');
            });
            
            const template = document.getElementById("quiz-instance-template");
            if (template) {
                const templateBtn = template.content.querySelector('.btn-view-results');
                if (templateBtn) templateBtn.classList.remove('hidden');
            }
            
            return "View All Results button is now visible.";
        }
    });

    Object.defineProperty(window, 'q', {
        get: function() {
            document.querySelectorAll('.btn-view-bonus').forEach(btn => {
                btn.classList.remove('hidden');
            });
            
            const template = document.getElementById("quiz-instance-template");
            if (template) {
                const templateBtn = template.content.querySelector('.btn-view-bonus');
                if (templateBtn) templateBtn.classList.remove('hidden');
            }
            
            return "Bonus button is now visible.";
        }
    });
}

export function triggerConfetti() {
    try { new Audio('sounds/pop.mp3').play().catch(()=>{}); } catch (e) {}
    if (typeof window.confetti !== 'undefined') {
        let end = Date.now() + 3000;
        (function frame() {
            window.confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 } });
            window.confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 } });
            if (Date.now() < end) requestAnimationFrame(frame);
        }());
    }
}

export function showFloatingTextPopup(targetEl, text) {
    if (!targetEl || !text || !String(text).trim()) return;
    
    let popup = document.getElementById('global-text-popup');
    if (!popup) {
        popup = document.createElement('div');
        popup.id = 'global-text-popup';
        popup.className = 'text-popup-bubble';
        document.body.appendChild(popup);
        
        popup.addEventListener('click', (e) => {
            e.stopPropagation();
            hideFloatingTextPopup();
        });
    }

    popup.innerText = String(text).trim();
    popup.style.display = 'block';
    popup.classList.remove('hidden');

    const rect = targetEl.getBoundingClientRect();
    const popupWidth = popup.offsetWidth || 280;
    const popupHeight = popup.offsetHeight || 50;

    let top = rect.top - popupHeight - 10;
    if (top < 15) {
        top = rect.bottom + 10;
    }

    let left = rect.left + (rect.width / 2) - (popupWidth / 2);
    const maxLeft = window.innerWidth - popupWidth - 15;
    if (left < 15) left = 15;
    if (left > maxLeft) left = maxLeft;

    popup.style.top = `${Math.max(12, top)}px`;
    popup.style.left = `${Math.max(12, left)}px`;
}

export function hideFloatingTextPopup() {
    const popup = document.getElementById('global-text-popup');
    if (popup) {
        popup.style.display = 'none';
        popup.classList.add('hidden');
    }
}

document.addEventListener('click', (e) => {
    const popup = document.getElementById('global-text-popup');
    if (popup && popup.style.display !== 'none') {
        if (!e.target.closest('.text-popup-bubble') && !e.target.closest('.quiz-error-msg') && !e.target.closest('.quiz-title-lbl')) {
            hideFloatingTextPopup();
        }
    }
});

window.addEventListener('scroll', () => hideFloatingTextPopup(), { passive: true });