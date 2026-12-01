

const TRANSITION_DATA = {
  melting: {
    en: '<strong>Melting (Solid → Liquid):</strong> Adding heat gives particles energy to vibrate faster until they break out of their fixed rows. Example: Ice cream melting in the sun.',
    zh: '<strong>熔化（固体 → 液体）：</strong>吸热后粒子振动加快，挣脱固定排列开始流动。例子：太阳下融化的冰淇淋。'
  },
  freezing: {
    en: '<strong>Freezing (Liquid → Solid):</strong> Cooling removes energy. Particles slow down and lock tightly into fixed rows. Example: Water turning into ice cubes in a freezer.',
    zh: '<strong>凝固（液体 → 固体）：</strong>放热冷却使粒子减速并重新锁入整齐行列。例子：水在冰箱里结成冰块。'
  },
  vaporization: {
    en: '<strong>Vaporization — Evaporation &amp; Boiling (Liquid → Gas):</strong> Heating makes particles move fast enough to escape into the air! <em>Evaporation</em> happens slowly at the surface; <em>Boiling</em> happens everywhere in the liquid with bubbles.',
    zh: '<strong>汽化——蒸发与沸腾（液体 → 气体）：</strong>吸热让粒子快速逃逸到空气中！<em>蒸发</em>只在表面缓慢发生；<em>沸腾</em>在液体内部剧烈发生并产生气泡。'
  },
  condensation: {
    en: '<strong>Condensation (Gas → Liquid):</strong> When warm gas touches a cold surface, particles lose energy, slow down, and stick together as liquid droplets. Example: Drops on a cold drink can.',
    zh: '<strong>液化 / 凝结（气体 → 液体）：</strong>暖气体遇到冷表面时失去能量、减速并聚集成小水滴。例子：冷饮罐外壁的水珠。'
  },
  sublimation: {
    en: '<strong>Sublimation (Solid → Gas):</strong> Some solids jump straight to gas without becoming a liquid first! Example: Dry ice (solid CO₂) creating smoky gas.',
    zh: '<strong>升华（固体 → 气体）：</strong>某些固体吸热后跳过液体直接变成气体！例子：干冰（固态二氧化碳）直接变成白雾状气体。'
  },
  deposition: {
    en: '<strong>Deposition (Gas → Solid):</strong> Gas cools rapidly and turns straight into solid crystals without becoming liquid. Example: Water vapor turning into frost on a freezing window.',
    zh: '<strong>凝华（气体 → 固体）：</strong>气体急速放热，不经过液态直接变成固态晶体。例子：水蒸气在严寒窗户上直接结成霜。'
  }
};

export function selectTransition(key) {
  const box = document.getElementById('transition-detail');
  const d = TRANSITION_DATA[key];
  if (!d) return;
  box.innerHTML = `<p class="bilingual-block" style="margin:0;"><span class="en">${d.en}</span><span class="zh">${d.zh}</span></p>`;
}

