// js/atomBuilder.js
const SVG_NS = 'http://www.w3.org/2000/svg';
const CARDINAL_ANGLES = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

const ATOM_DATA = {
  1: {
    en: 'Hydrogen', zh: '氢', sym: 'H', defaultN: 0,
    isotopes: {
      0: { en: 'Protium (¹H)', zh: '氕 (¹H)', stable: true },
      1: { en: 'Deuterium (²H)', zh: '氘 (²H)', stable: true },
      2: { en: 'Tritium (³H)', zh: '氚 (³H)', stable: false }
    },
    minE: 0, maxE: 2
  },
  2: {
    en: 'Helium', zh: '氦', sym: 'He', defaultN: 2,
    isotopes: {
      1: { en: 'Helium-3 (³He)', zh: '氦-3 (³He)', stable: true },
      2: { en: 'Helium-4 (⁴He)', zh: '氦-4 (⁴He)', stable: true }
    },
    minE: 2, maxE: 2
  },
  3: {
    en: 'Lithium', zh: '锂', sym: 'Li', defaultN: 4,
    isotopes: {
      3: { en: 'Lithium-6 (⁶Li)', zh: '锂-6 (⁶Li)', stable: true },
      4: { en: 'Lithium-7 (⁷Li)', zh: '锂-7 (⁷Li)', stable: true }
    },
    minE: 2, maxE: 3
  },
  4: {
    en: 'Beryllium', zh: '铍', sym: 'Be', defaultN: 5,
    isotopes: {
      3: { en: 'Beryllium-7 (⁷Be)', zh: '铍-7 (⁷Be)', stable: false },
      5: { en: 'Beryllium-9 (⁹Be)', zh: '铍-9 (⁹Be)', stable: true },
      6: { en: 'Beryllium-10 (¹⁰Be)', zh: '铍-10 (¹⁰Be)', stable: false }
    },
    minE: 2, maxE: 4
  },
  5: {
    en: 'Boron', zh: '硼', sym: 'B', defaultN: 6,
    isotopes: {
      5: { en: 'Boron-10 (¹⁰B)', zh: '硼-10 (¹⁰B)', stable: true },
      6: { en: 'Boron-11 (¹¹B)', zh: '硼-11 (¹¹B)', stable: true }
    },
    minE: 5, maxE: 5
  },
  6: {
    en: 'Carbon', zh: '碳', sym: 'C', defaultN: 6,
    isotopes: {
      5: { en: 'Carbon-11 (¹¹C)', zh: '碳-11 (¹¹C)', stable: false },
      6: { en: 'Carbon-12 (¹²C)', zh: '碳-12 (¹²C)', stable: true },
      7: { en: 'Carbon-13 (¹³C)', zh: '碳-13 (¹³C)', stable: true },
      8: { en: 'Carbon-14 (¹⁴C)', zh: '碳-14 (¹⁴C)', stable: false }
    },
    minE: 6, maxE: 10
  },
  7: {
    en: 'Nitrogen', zh: '氮', sym: 'N', defaultN: 7,
    isotopes: {
      6: { en: 'Nitrogen-13 (¹³N)', zh: '氮-13 (¹³N)', stable: false },
      7: { en: 'Nitrogen-14 (¹⁴N)', zh: '氮-14 (¹⁴N)', stable: true },
      8: { en: 'Nitrogen-15 (¹⁵N)', zh: '氮-15 (¹⁵N)', stable: true }
    },
    minE: 7, maxE: 10
  },
  8: {
    en: 'Oxygen', zh: '氧', sym: 'O', defaultN: 8,
    isotopes: {
      7: { en: 'Oxygen-15 (¹⁵O)', zh: '氧-15 (¹⁵O)', stable: false },
      8: { en: 'Oxygen-16 (¹⁶O)', zh: '氧-16 (¹⁶O)', stable: true },
      9: { en: 'Oxygen-17 (¹⁷O)', zh: '氧-17 (¹⁷O)', stable: true },
      10: { en: 'Oxygen-18 (¹⁸O)', zh: '氧-18 (¹⁸O)', stable: true }
    },
    minE: 8, maxE: 10
  },
  9: {
    en: 'Fluorine', zh: '氟', sym: 'F', defaultN: 10,
    isotopes: {
      9: { en: 'Fluorine-18 (¹⁸F)', zh: '氟-18 (¹⁸F)', stable: false },
      10: { en: 'Fluorine-19 (¹⁹F)', zh: '氟-19 (¹⁹F)', stable: true }
    },
    minE: 9, maxE: 10
  },
  10: {
    en: 'Neon', zh: '氖', sym: 'Ne', defaultN: 10,
    isotopes: {
      10: { en: 'Neon-20 (²⁰Ne)', zh: '氖-20 (²⁰Ne)', stable: true },
      11: { en: 'Neon-21 (²¹Ne)', zh: '氖-21 (²¹Ne)', stable: true },
      12: { en: 'Neon-22 (²²Ne)', zh: '氖-22 (²²Ne)', stable: true }
    },
    minE: 10, maxE: 10
  }
};

const atomState = { p: 6, n: 6, e: 6 };

function getValidNeutrons(p) {
  return Object.keys(ATOM_DATA[p].isotopes).map(Number).sort((a, b) => a - b);
}

function findNearestValid(target, list) {
  return list.reduce((best, curr) =>
    Math.abs(curr - target) < Math.abs(best - target) ? curr : best
  , list[0]);
}

function getShellElectronAngles(count, radius, dotRadius, isFirstShell) {
  if (isFirstShell || count > 8) {
    const angles = [];
    for (let i = 0; i < count; i++) {
      angles.push((i * 2 * Math.PI) / count - Math.PI / 2);
    }
    return angles;
  }
  const angles = [];
  const pairOffset = (dotRadius * 1.4) / radius;
  for (let slot = 0; slot < 4; slot++) {
    const base = CARDINAL_ANGLES[slot];
    const hasFirst = count > slot;
    const hasSecond = count > slot + 4;
    if (hasFirst && hasSecond) {
      angles.push(base - pairOffset, base + pairOffset);
    } else if (hasFirst) {
      angles.push(base);
    }
  }
  return angles;
}

export function changeAtom(type, delta) {
  if (type === 'p') {
    const nextP = Math.max(1, Math.min(10, atomState.p + delta));
    atomState.p = nextP;
    const data = ATOM_DATA[nextP];
    const validN = getValidNeutrons(nextP);
    if (!validN.includes(atomState.n)) {
      atomState.n = findNearestValid(atomState.n, validN);
    }
    atomState.e = Math.max(data.minE, Math.min(data.maxE, atomState.e));
  } else if (type === 'n') {
    const validN = getValidNeutrons(atomState.p);
    const idx = validN.indexOf(atomState.n);
    const nextIdx = Math.max(0, Math.min(validN.length - 1, idx + delta));
    atomState.n = validN[nextIdx];
  } else if (type === 'e') {
    const data = ATOM_DATA[atomState.p];
    atomState.e = Math.max(data.minE, Math.min(data.maxE, atomState.e + delta));
  }
  renderAtomBuilder();
}

export function resetAtomToNeutralStable() {
  const data = ATOM_DATA[atomState.p];
  atomState.n = data.defaultN;
  atomState.e = atomState.p;
  renderAtomBuilder();
}

function drawElectron(parent, x, y) {
  const c = document.createElementNS(SVG_NS, 'circle');
  c.setAttribute('cx', x.toFixed(1));
  c.setAttribute('cy', y.toFixed(1));
  c.setAttribute('r', '6');
  c.setAttribute('fill', 'var(--electron-color)');
  c.setAttribute('stroke', '#ffffff');
  c.setAttribute('stroke-width', '1.2');
  parent.appendChild(c);
}

export function renderAtomBuilder() {
  const { p, n, e } = atomState;
  const data = ATOM_DATA[p];
  const validN = getValidNeutrons(p);
  const nIdx = validN.indexOf(n);
  const isotope = data.isotopes[n];

  document.getElementById('cnt-p').textContent = p;
  document.getElementById('cnt-n').textContent = n;
  document.getElementById('cnt-e').textContent = e;

  document.getElementById('btn-p-minus').disabled = p <= 1;
  document.getElementById('btn-p-plus').disabled = p >= 10;
  document.getElementById('btn-n-minus').disabled = nIdx <= 0;
  document.getElementById('btn-n-plus').disabled = nIdx >= validN.length - 1;
  document.getElementById('btn-e-minus').disabled = e <= data.minE;
  document.getElementById('btn-e-plus').disabled = e >= data.maxE;

  document.getElementById('range-n').textContent = `${validN[0]}–${validN[validN.length - 1]}`;
  document.getElementById('range-e').textContent = data.minE === data.maxE ? `${data.minE}` : `${data.minE}–${data.maxE}`;

  const nucLayer = document.getElementById('atom-nucleus-layer');
  const elecLayer = document.getElementById('atom-electrons-layer');
  nucLayer.innerHTML = '';
  elecLayer.innerHTML = '';

  const nucleons = [];
  for (let i = 0; i < p; i++) nucleons.push('p');
  for (let i = 0; i < n; i++) nucleons.push('n');
  nucleons.forEach((t, i) => {
    const angle = i * 2.39996;
    const rad = i === 0 ? 0 : 7 + Math.sqrt(i) * 4.5;
    const x = 160 + Math.cos(angle) * rad;
    const y = 135 + Math.sin(angle) * rad;
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', x.toFixed(1));
    c.setAttribute('cy', y.toFixed(1));
    c.setAttribute('r', '6.5');
    c.setAttribute('fill', t === 'p' ? 'var(--proton-color)' : 'var(--neutron-color)');
    c.setAttribute('stroke', '#ffffff');
    c.setAttribute('stroke-width', '1');
    nucLayer.appendChild(c);
  });

  const s1 = Math.min(2, e);
  const s2 = Math.max(0, e - 2);
  getShellElectronAngles(s1, 65, 6, true).forEach((a) => {
    drawElectron(elecLayer, 160 + Math.cos(a) * 65, 135 + Math.sin(a) * 65);
  });
  getShellElectronAngles(s2, 108, 6, false).forEach((a) => {
    drawElectron(elecLayer, 160 + Math.cos(a) * 108, 135 + Math.sin(a) * 108);
  });

  const charge = p - e;
  const chargeEn = charge === 0 ? 'Neutral (0)' : (charge > 0 ? `+${charge} Cation` : `${charge} Anion`);
  const chargeZh = charge === 0 ? '电中性 (0)' : (charge > 0 ? `+${charge} 阳离子` : `${charge} 阴离子`);
  const stabilityBadge = isotope.stable
    ? '<span class="stability-pill stable"><span class="en">Stable Isotope</span><span class="zh">稳定同位素</span></span>'
    : '<span class="stability-pill radioactive"><span class="en">Radioactive Isotope</span><span class="zh">放射性同位素</span></span>';

  document.getElementById('atom-readout').innerHTML = `
    <div>
      <span class="en">${isotope.en} — Atomic #${p}, Mass ${p + n}, ${chargeEn}</span>
      <span class="zh">${isotope.zh} — 原子序数 ${p}，质量数 ${p + n}，${chargeZh}</span>
    </div>
    ${stabilityBadge}
  `;
}