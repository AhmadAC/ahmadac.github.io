

import { setLang, toggleTheme, showSection } from './uiControls.js';
import { initSim, setSimState, onTempChange } from './particleSim.js';
import { selectTransition } from './stateTransitions.js';
import { changeAtom, resetAtomToNeutralStable, renderAtomBuilder } from './atomBuilder.js';
import { buildPeriodicTable, resetPTFilter } from './periodicTable.js';
import { updateDensityCalc, animateBalloonDrop, resetBalloonDrop } from './densityLab.js';
import { renderQuiz } from './quiz.js';

function bindEvents() {
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.langBtn));
  });

  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  document.querySelectorAll('.nav-tab[data-section]').forEach((btn) => {
    btn.addEventListener('click', () => showSection(btn.dataset.section, btn));
  });

  document.querySelectorAll('[data-sim-state]').forEach((btn) => {
    btn.addEventListener('click', () => setSimState(btn.dataset.simState));
  });

  document.getElementById('temp-slider').addEventListener('input', (e) => {
    onTempChange(e.target.value);
  });

  document.querySelectorAll('.transition-btn[data-transition]').forEach((el) => {
    el.addEventListener('click', () => selectTransition(el.dataset.transition));
  });

  document.querySelectorAll('[data-atom-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      changeAtom(btn.dataset.atomType, Number(btn.dataset.atomDelta));
    });
  });

  document.getElementById('btn-atom-neutral').addEventListener('click', resetAtomToNeutralStable);
  document.getElementById('pt-reset-btn').addEventListener('click', resetPTFilter);
  document.getElementById('calc-mass').addEventListener('input', updateDensityCalc);
  document.getElementById('calc-vol').addEventListener('input', updateDensityCalc);
  document.getElementById('btn-drop-balloons').addEventListener('click', animateBalloonDrop);
  document.getElementById('btn-reset-balloons').addEventListener('click', resetBalloonDrop);
  document.getElementById('btn-restart-quiz').addEventListener('click', renderQuiz);
}

bindEvents();
initSim();
renderAtomBuilder();
buildPeriodicTable();
updateDensityCalc();
renderQuiz();

