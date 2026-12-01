// js/periodicTable.js
const SVG_NS = 'http://www.w3.org/2000/svg';
const CARDINAL_ANGLES = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

const ELEMENTS = [
  [1,'H','Hydrogen','氢',1.008,1,1,'nonmetal','Gas'],
  [2,'He','Helium','氦',4.0026,18,1,'noble','Gas'],
  [3,'Li','Lithium','锂',6.94,1,2,'alkali','Solid'],
  [4,'Be','Beryllium','铍',9.0122,2,2,'alkaline','Solid'],
  [5,'B','Boron','硼',10.81,13,2,'metalloid','Solid'],
  [6,'C','Carbon','碳',12.011,14,2,'nonmetal','Solid'],
  [7,'N','Nitrogen','氮',14.007,15,2,'nonmetal','Gas'],
  [8,'O','Oxygen','氧',15.999,16,2,'nonmetal','Gas'],
  [9,'F','Fluorine','氟',18.998,17,2,'halogen','Gas'],
  [10,'Ne','Neon','氖',20.180,18,2,'noble','Gas'],
  [11,'Na','Sodium','钠',22.990,1,3,'alkali','Solid'],
  [12,'Mg','Magnesium','镁',24.305,2,3,'alkaline','Solid'],
  [13,'Al','Aluminum','铝',26.982,13,3,'post','Solid'],
  [14,'Si','Silicon','硅',28.085,14,3,'metalloid','Solid'],
  [15,'P','Phosphorus','磷',30.974,15,3,'nonmetal','Solid'],
  [16,'S','Sulfur','硫',32.06,16,3,'nonmetal','Solid'],
  [17,'Cl','Chlorine','氯',35.45,17,3,'halogen','Gas'],
  [18,'Ar','Argon','氩',39.948,18,3,'noble','Gas'],
  [19,'K','Potassium','钾',39.098,1,4,'alkali','Solid'],
  [20,'Ca','Calcium','钙',40.078,2,4,'alkaline','Solid'],
  [21,'Sc','Scandium','钪',44.956,3,4,'transition','Solid'],
  [22,'Ti','Titanium','钛',47.867,4,4,'transition','Solid'],
  [23,'V','Vanadium','钒',50.942,5,4,'transition','Solid'],
  [24,'Cr','Chromium','铬',51.996,6,4,'transition','Solid'],
  [25,'Mn','Manganese','锰',54.938,7,4,'transition','Solid'],
  [26,'Fe','Iron','铁',55.845,8,4,'transition','Solid'],
  [27,'Co','Cobalt','钴',58.933,9,4,'transition','Solid'],
  [28,'Ni','Nickel','镍',58.693,10,4,'transition','Solid'],
  [29,'Cu','Copper','铜',63.546,11,4,'transition','Solid'],
  [30,'Zn','Zinc','锌',65.38,12,4,'transition','Solid'],
  [31,'Ga','Gallium','镓',69.723,13,4,'post','Solid'],
  [32,'Ge','Germanium','锗',72.630,14,4,'metalloid','Solid'],
  [33,'As','Arsenic','砷',74.922,15,4,'metalloid','Solid'],
  [34,'Se','Selenium','硒',78.971,16,4,'nonmetal','Solid'],
  [35,'Br','Bromine','溴',79.904,17,4,'halogen','Liquid'],
  [36,'Kr','Krypton','氪',83.798,18,4,'noble','Gas'],
  [37,'Rb','Rubidium','铷',85.468,1,5,'alkali','Solid'],
  [38,'Sr','Strontium','锶',87.62,2,5,'alkaline','Solid'],
  [39,'Y','Yttrium','钇',88.906,3,5,'transition','Solid'],
  [40,'Zr','Zirconium','锆',91.224,4,5,'transition','Solid'],
  [41,'Nb','Niobium','铌',92.906,5,5,'transition','Solid'],
  [42,'Mo','Molybdenum','钼',95.95,6,5,'transition','Solid'],
  [43,'Tc','Technetium','锝',98,7,5,'transition','Solid'],
  [44,'Ru','Ruthenium','钌',101.07,8,5,'transition','Solid'],
  [45,'Rh','Rhodium','铑',102.91,9,5,'transition','Solid'],
  [46,'Pd','Palladium','钯',106.42,10,5,'transition','Solid'],
  [47,'Ag','Silver','银',107.87,11,5,'transition','Solid'],
  [48,'Cd','Cadmium','镉',112.41,12,5,'transition','Solid'],
  [49,'In','Indium','铟',114.82,13,5,'post','Solid'],
  [50,'Sn','Tin','锡',118.71,14,5,'post','Solid'],
  [51,'Sb','Antimony','锑',121.76,15,5,'metalloid','Solid'],
  [52,'Te','Tellurium','碲',127.60,16,5,'metalloid','Solid'],
  [53,'I','Iodine','碘',126.90,17,5,'halogen','Solid'],
  [54,'Xe','Xenon','氙',131.29,18,5,'noble','Gas'],
  [55,'Cs','Cesium','铯',132.91,1,6,'alkali','Solid'],
  [56,'Ba','Barium','钡',137.33,2,6,'alkaline','Solid'],
  [57,'La','Lanthanum','镧',138.91,3,6,'lanth','Solid',8,4],
  [58,'Ce','Cerium','铈',140.12,3,6,'lanth','Solid',8,5],
  [59,'Pr','Praseodymium','镨',140.91,3,6,'lanth','Solid',8,6],
  [60,'Nd','Neodymium','钕',144.24,3,6,'lanth','Solid',8,7],
  [61,'Pm','Promethium','钷',145,3,6,'lanth','Solid',8,8],
  [62,'Sm','Samarium','钐',150.36,3,6,'lanth','Solid',8,9],
  [63,'Eu','Europium','铕',151.96,3,6,'lanth','Solid',8,10],
  [64,'Gd','Gadolinium','钆',157.25,3,6,'lanth','Solid',8,11],
  [65,'Tb','Terbium','铽',158.93,3,6,'lanth','Solid',8,12],
  [66,'Dy','Dysprosium','镝',162.50,3,6,'lanth','Solid',8,13],
  [67,'Ho','Holmium','钬',164.93,3,6,'lanth','Solid',8,14],
  [68,'Er','Erbium','铒',167.26,3,6,'lanth','Solid',8,15],
  [69,'Tm','Thulium','铥',168.93,3,6,'lanth','Solid',8,16],
  [70,'Yb','Ytterbium','镱',173.05,3,6,'lanth','Solid',8,17],
  [71,'Lu','Lutetium','镥',174.97,3,6,'lanth','Solid',8,18],
  [72,'Hf','Hafnium','铪',178.49,4,6,'transition','Solid'],
  [73,'Ta','Tantalum','钽',180.95,5,6,'transition','Solid'],
  [74,'W','Tungsten','钨',183.84,6,6,'transition','Solid'],
  [75,'Re','Rhenium','铼',186.21,7,6,'transition','Solid'],
  [76,'Os','Osmium','锇',190.23,8,6,'transition','Solid'],
  [77,'Ir','Iridium','铱',192.22,9,6,'transition','Solid'],
  [78,'Pt','Platinum','铂',195.08,10,6,'transition','Solid'],
  [79,'Au','Gold','金',196.97,11,6,'transition','Solid'],
  [80,'Hg','Mercury','汞',200.59,12,6,'transition','Liquid'],
  [81,'Tl','Thallium','铊',204.38,13,6,'post','Solid'],
  [82,'Pb','Lead','铅',207.2,14,6,'post','Solid'],
  [83,'Bi','Bismuth','铋',208.98,15,6,'post','Solid'],
  [84,'Po','Polonium','钋',209,16,6,'post','Solid'],
  [85,'At','Astatine','砹',210,17,6,'halogen','Solid'],
  [86,'Rn','Radon','氡',222,18,6,'noble','Gas'],
  [87,'Fr','Francium','钫',223,1,7,'alkali','Solid'],
  [88,'Ra','Radium','镭',226,2,7,'alkaline','Solid'],
  [89,'Ac','Actinium','锕',227,3,7,'actin','Solid',9,4],
  [90,'Th','Thorium','钍',232.04,3,7,'actin','Solid',9,5],
  [91,'Pa','Protactinium','镤',231.04,3,7,'actin','Solid',9,6],
  [92,'U','Uranium','铀',238.03,3,7,'actin','Solid',9,7],
  [93,'Np','Neptunium','镎',237,3,7,'actin','Solid',9,8],
  [94,'Pu','Plutonium','钚',244,3,7,'actin','Solid',9,9],
  [95,'Am','Americium','镅',243,3,7,'actin','Solid',9,10],
  [96,'Cm','Curium','锔',247,3,7,'actin','Solid',9,11],
  [97,'Bk','Berkelium','锫',247,3,7,'actin','Solid',9,12],
  [98,'Cf','Californium','锎',251,3,7,'actin','Solid',9,13],
  [99,'Es','Einsteinium','锿',252,3,7,'actin','Solid',9,14],
  [100,'Fm','Fermium','镄',257,3,7,'actin','Solid',9,15],
  [101,'Md','Mendelevium','钔',258,3,7,'actin','Solid',9,16],
  [102,'No','Nobelium','锘',259,3,7,'actin','Solid',9,17],
  [103,'Lr','Lawrencium','铹',266,3,7,'actin','Solid',9,18],
  [104,'Rf','Rutherfordium','𬬻',267,4,7,'transition','Solid'],
  [105,'Db','Dubnium','𬭊',268,5,7,'transition','Solid'],
  [106,'Sg','Seaborgium','𬭳',269,6,7,'transition','Solid'],
  [107,'Bh','Bohrium','𬭛',270,7,7,'transition','Solid'],
  [108,'Hs','Hassium','𬭶',277,8,7,'transition','Solid'],
  [109,'Mt','Meitnerium','鿏',278,9,7,'transition','Solid'],
  [110,'Ds','Darmstadtium','𫟼',281,10,7,'transition','Solid'],
  [111,'Rg','Roentgenium','𬬭',282,11,7,'transition','Solid'],
  [112,'Cn','Copernicium','鿔',285,12,7,'transition','Liquid'],
  [113,'Nh','Nihonium','鿭',286,13,7,'post','Solid'],
  [114,'Fl','Flerovium','𫓧',289,14,7,'post','Solid'],
  [115,'Mc','Moscovium','镆',290,15,7,'post','Solid'],
  [116,'Lv','Livermorium','𫟷',293,16,7,'post','Solid'],
  [117,'Ts','Tennessine','鿬',294,17,7,'halogen','Solid'],
  [118,'Og','Oganesson','鿫',294,18,7,'noble','Gas']
];

const GROUP_INFO = {
  1: ['Group 1: Alkali Metals (very reactive, 1 outer electron)', '第1族：碱金属（非常活泼，最外层1个电子）'],
  2: ['Group 2: Alkaline Earth Metals (2 outer electrons)', '第2族：碱土金属（最外层2个电子）'],
  17: ['Group 17: Halogens (salt-formers, 7 outer electrons)', '第17族：卤素（易形成盐，最外层7个电子）'],
  18: ['Group 18: Noble Gases (stable, full outer shell, unreactive)', '第18族：稀有气体（稳定，最外层已满，不易反应）']
};

const SHELL_TABLE = [
  [1],[2],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],
  [2,8,1],[2,8,2],[2,8,3],[2,8,4],[2,8,5],[2,8,6],[2,8,7],[2,8,8],
  [2,8,8,1],[2,8,8,2],[2,8,9,2],[2,8,10,2],[2,8,11,2],[2,8,13,1],[2,8,13,2],[2,8,14,2],[2,8,15,2],[2,8,16,2],[2,8,18,1],[2,8,18,2],
  [2,8,18,3],[2,8,18,4],[2,8,18,5],[2,8,18,6],[2,8,18,7],[2,8,18,8],
  [2,8,18,8,1],[2,8,18,8,2],[2,8,18,9,2],[2,8,18,10,2],[2,8,18,12,1],[2,8,18,13,1],[2,8,18,13,2],[2,8,18,15,1],[2,8,18,16,1],[2,8,18,18],[2,8,18,18,1],[2,8,18,18,2],
  [2,8,18,18,3],[2,8,18,18,4],[2,8,18,18,5],[2,8,18,18,6],[2,8,18,18,7],[2,8,18,18,8],
  [2,8,18,18,8,1],[2,8,18,18,8,2],
  [2,8,18,18,9,2],[2,8,18,19,9,2],[2,8,18,21,8,2],[2,8,18,22,8,2],[2,8,18,23,8,2],[2,8,18,24,8,2],[2,8,18,25,8,2],[2,8,18,25,9,2],[2,8,18,27,8,2],[2,8,18,28,8,2],[2,8,18,29,8,2],[2,8,18,30,8,2],[2,8,18,31,8,2],[2,8,18,32,8,2],[2,8,18,32,9,2],
  [2,8,18,32,10,2],[2,8,18,32,11,2],[2,8,18,32,12,2],[2,8,18,32,13,2],[2,8,18,32,14,2],[2,8,18,32,15,2],[2,8,18,32,17,1],[2,8,18,32,18,1],[2,8,18,32,18,2],
  [2,8,18,32,18,3],[2,8,18,32,18,4],[2,8,18,32,18,5],[2,8,18,32,18,6],[2,8,18,32,18,7],[2,8,18,32,18,8],
  [2,8,18,32,18,8,1],[2,8,18,32,18,8,2],
  [2,8,18,32,18,9,2],[2,8,18,32,18,10,2],[2,8,18,32,20,9,2],[2,8,18,32,21,9,2],[2,8,18,32,22,9,2],[2,8,18,32,24,8,2],[2,8,18,32,25,8,2],[2,8,18,32,25,9,2],[2,8,18,32,27,8,2],[2,8,18,32,28,8,2],[2,8,18,32,29,8,2],[2,8,18,32,30,8,2],[2,8,18,32,31,8,2],[2,8,18,32,32,8,2],[2,8,18,32,32,8,3],
  [2,8,18,32,32,10,2],[2,8,18,32,32,11,2],[2,8,18,32,32,12,2],[2,8,18,32,32,13,2],[2,8,18,32,32,14,2],[2,8,18,32,32,15,2],[2,8,18,32,32,16,2],[2,8,18,32,32,17,2],[2,8,18,32,32,18,2],
  [2,8,18,32,32,18,3],[2,8,18,32,32,18,4],[2,8,18,32,32,18,5],[2,8,18,32,32,18,6],[2,8,18,32,32,18,7],[2,8,18,32,32,18,8]
];

let ptFilter = { type: null, val: null };
let selectedElNum = 6;

function getShells(num) {
  return SHELL_TABLE[num - 1] || [num];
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

export function buildPeriodicTable() {
  const grid = document.getElementById('ptable-grid');
  grid.innerHTML = '';

  const corner = document.createElement('div');
  corner.className = 'pt-header';
  corner.style.cursor = 'default';
  corner.textContent = 'P\\G';
  corner.style.gridRow = 1;
  corner.style.gridColumn = 1;
  grid.appendChild(corner);

  for (let g = 1; g <= 18; g++) {
    const gh = document.createElement('div');
    gh.className = 'pt-header' + (ptFilter.type === 'group' && ptFilter.val === g ? ' selected' : '');
    gh.textContent = g;
    gh.title = `Click to highlight Group ${g}`;
    gh.style.gridRow = 1;
    gh.style.gridColumn = g + 1;
    gh.addEventListener('click', () => setPTFilter('group', g));
    grid.appendChild(gh);
  }

  for (let p = 1; p <= 7; p++) {
    const ph = document.createElement('div');
    ph.className = 'pt-header' + (ptFilter.type === 'period' && ptFilter.val === p ? ' selected' : '');
    ph.textContent = `P${p}`;
    ph.title = `Click to highlight Period ${p}`;
    ph.style.gridRow = p + 1;
    ph.style.gridColumn = 1;
    ph.addEventListener('click', () => setPTFilter('period', p));
    grid.appendChild(ph);
  }

  const p6Marker = document.createElement('div');
  p6Marker.className = 'pt-cell cat-lanth';
  p6Marker.style.gridRow = 7;
  p6Marker.style.gridColumn = 4;
  p6Marker.innerHTML = '<div class="pt-num">57-71</div><div class="pt-sym" style="font-size:0.75rem;">La-Lu</div><div class="pt-name">Period 6</div>';
  p6Marker.addEventListener('click', () => setPTFilter('period', 6));
  grid.appendChild(p6Marker);

  const p7Marker = document.createElement('div');
  p7Marker.className = 'pt-cell cat-actin';
  p7Marker.style.gridRow = 8;
  p7Marker.style.gridColumn = 4;
  p7Marker.innerHTML = '<div class="pt-num">89-103</div><div class="pt-sym" style="font-size:0.75rem;">Ac-Lr</div><div class="pt-name">Period 7</div>';
  p7Marker.addEventListener('click', () => setPTFilter('period', 7));
  grid.appendChild(p7Marker);

  const lLbl = document.createElement('div');
  lLbl.style.gridRow = 9;
  lLbl.style.gridColumn = '2 / span 2';
  lLbl.style.fontSize = '0.72rem';
  lLbl.style.display = 'flex';
  lLbl.style.alignItems = 'center';
  lLbl.style.justifyContent = 'flex-end';
  lLbl.style.paddingRight = '6px';
  lLbl.style.color = 'var(--text-muted)';
  lLbl.textContent = 'P6 (57-71) →';
  grid.appendChild(lLbl);

  const aLbl = document.createElement('div');
  aLbl.style.gridRow = 10;
  aLbl.style.gridColumn = '2 / span 2';
  aLbl.style.fontSize = '0.72rem';
  aLbl.style.display = 'flex';
  aLbl.style.alignItems = 'center';
  aLbl.style.justifyContent = 'flex-end';
  aLbl.style.paddingRight = '6px';
  aLbl.style.color = 'var(--text-muted)';
  aLbl.textContent = 'P7 (89-103) →';
  grid.appendChild(aLbl);

  ELEMENTS.forEach((el) => {
    const [num, sym, en, zh, _mass, grp, per, cat, _state, gridRowOverride, gridColOverride] = el;
    const cell = document.createElement('div');
    let dim = false;
    if (ptFilter.type === 'period' && per !== ptFilter.val) dim = true;
    if (ptFilter.type === 'group' && grp !== ptFilter.val) dim = true;

    cell.className = `pt-cell cat-${cat}${dim ? ' dimmed' : ''}${selectedElNum === num ? ' selected' : ''}`;
    cell.style.gridRow = gridRowOverride ? (gridRowOverride + 1) : (per + 1);
    cell.style.gridColumn = gridColOverride ? gridColOverride : (grp + 1);

    cell.innerHTML = `
      <div class="pt-num">${num}</div>
      <div class="pt-sym">${sym}</div>
      <div class="pt-name"><span class="en">${en}</span><span class="zh">${zh}</span></div>
    `;
    cell.addEventListener('click', () => selectElement(num));
    grid.appendChild(cell);
  });

  inspectElement(selectedElNum);
}

function setPTFilter(type, val) {
  if (ptFilter.type === type && ptFilter.val === val) {
    resetPTFilter();
    return;
  }
  ptFilter = { type, val };
  const status = document.getElementById('pt-filter-status');
  if (type === 'period') {
    status.innerHTML = `<span class="en">Highlighting <strong>Period ${val}</strong>: All elements in this row have <strong>${val} electron shell(s)</strong>!</span>
      <span class="zh">正在高亮 <strong>第 ${val} 周期</strong>：该行所有元素都拥有 <strong>${val} 个电子层</strong>！</span>`;
  } else {
    const extra = GROUP_INFO[val]
      ? `<br/><small>${GROUP_INFO[val][0]} / ${GROUP_INFO[val][1]}</small>`
      : '';
    status.innerHTML = `<span class="en">Highlighting <strong>Group ${val}</strong>: Vertical column of elements with similar properties!</span>
      <span class="zh">正在高亮 <strong>第 ${val} 族</strong>：化学性质相似的同一纵列元素！</span>${extra}`;
  }
  buildPeriodicTable();
}

export function resetPTFilter() {
  ptFilter = { type: null, val: null };
  document.getElementById('pt-filter-status').innerHTML =
    '<span class="en">Showing all 118 elements. Click any element, Period (P1–P7), or Group (1–18).</span><span class="zh">显示全部118种元素。点击任意元素、周期(P1–P7)或族(1–18)查看详情。</span>';
  buildPeriodicTable();
}

function selectElement(num) {
  selectedElNum = num;
  buildPeriodicTable();
}

function inspectElement(num) {
  const el = ELEMENTS[num - 1];
  const [n, sym, en, zh, mass, grp, per, cat, state] = el;
  const stateZh = state === 'Solid' ? '固体' : (state === 'Liquid' ? '液体' : '气体');
  const shells = getShells(n);

  document.getElementById('el-details').innerHTML = `
    <div style="display:flex; align-items:center; gap:14px; margin-bottom:10px;">
      <div class="cat-${cat}" style="width:74px; height:74px; border-radius:12px; display:flex; flex-direction:column; align-items:center; justify-content:center; border:2px solid var(--border);">
        <span style="font-size:0.78rem; font-weight:700;">${n}</span>
        <span style="font-size:1.8rem; font-weight:800; line-height:1;">${sym}</span>
      </div>
      <div>
        <h3 style="margin:0; font-size:1.45rem;">${en} <span style="color:var(--text-muted);">(${zh})</span></h3>
        <div style="font-size:0.92rem; color:var(--text-muted);">
          <span class="en">Atomic Number: <strong>${n}</strong> | Atomic Mass: <strong>${mass}</strong></span><br/>
          <span class="zh">原子序数：<strong>${n}</strong> | 相对原子质量：<strong>${mass}</strong></span>
        </div>
      </div>
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:0.92rem;">
      <div class="info-box" style="margin:0;">
        <strong><span class="en">Period:</span><span class="zh">周期：</span></strong> ${per} (${shells.length} <span class="en">shells</span><span class="zh">电子层</span>)
      </div>
      <div class="info-box accent" style="margin:0;">
        <strong><span class="en">Group:</span><span class="zh">族：</span></strong> ${grp}
      </div>
      <div class="info-box warn" style="margin:0; grid-column:span 2;">
        <strong><span class="en">State at Room Temp:</span><span class="zh">常温状态：</span></strong> ${state} (${stateZh})
      </div>
    </div>
  `;

  const svg = document.getElementById('el-bohr-svg');
  svg.innerHTML = '';
  const cx = 110;
  const cy = 110;

  const nuc = document.createElementNS(SVG_NS, 'circle');
  nuc.setAttribute('cx', cx);
  nuc.setAttribute('cy', cy);
  nuc.setAttribute('r', '18');
  nuc.setAttribute('fill', 'var(--proton-color)');
  svg.appendChild(nuc);

  const symTxt = document.createElementNS(SVG_NS, 'text');
  symTxt.setAttribute('x', cx);
  symTxt.setAttribute('y', cy + 5);
  symTxt.setAttribute('text-anchor', 'middle');
  symTxt.setAttribute('fill', '#ffffff');
  symTxt.setAttribute('font-size', '13');
  symTxt.setAttribute('font-weight', '800');
  symTxt.textContent = sym;
  svg.appendChild(symTxt);

  const maxR = 96;
  const minR = 30;
  const step = shells.length > 1 ? (maxR - minR) / (shells.length - 1) : 0;
  const dotRadius = shells.length > 4 ? 2.6 : 3.6;

  shells.forEach((count, sIdx) => {
    const r = shells.length === 1 ? 55 : (minR + sIdx * step);
    const ring = document.createElementNS(SVG_NS, 'circle');
    ring.setAttribute('cx', cx);
    ring.setAttribute('cy', cy);
    ring.setAttribute('r', r);
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', 'var(--border)');
    ring.setAttribute('stroke-width', '1.5');
    svg.appendChild(ring);

    const angles = getShellElectronAngles(count, r, dotRadius, sIdx === 0);
    angles.forEach((a) => {
      const ex = cx + Math.cos(a) * r;
      const ey = cy + Math.sin(a) * r;
      const eDot = document.createElementNS(SVG_NS, 'circle');
      eDot.setAttribute('cx', ex.toFixed(1));
      eDot.setAttribute('cy', ey.toFixed(1));
      eDot.setAttribute('r', String(dotRadius));
      eDot.setAttribute('fill', 'var(--electron-color)');
      svg.appendChild(eDot);
    });
  });

  document.getElementById('el-shells-text').innerHTML =
    `<span class="en">Electrons per shell: [${shells.join(', ')}]</span> <span class="zh">各层电子数：[${shells.join(', ')}]</span>`;
}