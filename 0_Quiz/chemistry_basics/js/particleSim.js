const SVG_NS = 'http://www.w3.org/2000/svg';

let simState = 'solid';
let simTemp = 20;
const simParticles = [];

export function initSim() {
  const simLayer = document.getElementById('sim-particles-layer');
  simLayer.innerHTML = '';
  simParticles.length = 0;

  for (let i = 0; i < 24; i++) {
    const row = Math.floor(i / 6);
    const col = i % 6;
    const bx = 115 + col * 30;
    const by = 95 + row * 30;
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('r', '10');
    simLayer.appendChild(c);
    simParticles.push({
      el: c,
      baseX: bx,
      baseY: by,
      x: bx,
      y: by,
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3
    });
  }
  updateSimVisuals();
  requestAnimationFrame(stepSim);
}

export function setSimState(st) {
  simState = st;
  document.querySelectorAll('[data-sim-state]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.simState === st);
  });
  const slider = document.getElementById('temp-slider');
  if (st === 'solid' && simTemp > 0) {
    simTemp = -10;
    slider.value = -10;
  } else if (st === 'liquid' && (simTemp <= 0 || simTemp >= 100)) {
    simTemp = 25;
    slider.value = 25;
  } else if (st === 'gas' && simTemp < 100) {
    simTemp = 115;
    slider.value = 115;
  }
  updateSimVisuals();
}

export function onTempChange(val) {
  simTemp = Number(val);
  if (simTemp <= 0) simState = 'solid';
  else if (simTemp < 100) simState = 'liquid';
  else simState = 'gas';
  document.querySelectorAll('[data-sim-state]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.simState === simState);
  });
  updateSimVisuals();
}

function updateSimVisuals() {
  document.getElementById('sim-temp-label').textContent = `${simTemp}°C`;
  const desc = document.getElementById('sim-desc');
  let color = 'var(--solid-color)';

  if (simState === 'solid') {
    color = 'var(--solid-color)';
    desc.innerHTML = '<span class="en"><strong>Solid (Water = Ice):</strong> Particles stay locked in rows and only vibrate.</span><span class="zh"><strong>固体（冰）：</strong>粒子锁定在行列中，只能在原地振动。</span>';
  } else if (simState === 'liquid') {
    color = 'var(--liquid-color)';
    desc.innerHTML = '<span class="en"><strong>Liquid (Water):</strong> Particles stay at the bottom and slide past each other.</span><span class="zh"><strong>液体（水）：</strong>粒子停留在底部，可以相互滑动。</span>';
  } else {
    color = 'var(--gas-color)';
    desc.innerHTML = '<span class="en"><strong>Gas (Water Vapor):</strong> Particles spread everywhere and bounce very fast!</span><span class="zh"><strong>气体（水蒸气）：</strong>粒子充满整个空间并高速弹跳！</span>';
  }
  simParticles.forEach((p) => p.el.setAttribute('fill', color));
}

function stepSim() {
  const speedScale = Math.max(0.4, (simTemp + 40) / 45);
  simParticles.forEach((p) => {
    if (simState === 'solid') {
      const vib = 1.6 * speedScale;
      p.x = p.baseX + (Math.random() - 0.5) * vib;
      p.y = p.baseY + (Math.random() - 0.5) * vib;
    } else if (simState === 'liquid') {
      p.x += p.vx * 0.45 * speedScale;
      p.y += p.vy * 0.35 * speedScale;
      if (p.x < 18) { p.x = 18; p.vx = Math.abs(p.vx); }
      if (p.x > 362) { p.x = 362; p.vx = -Math.abs(p.vx); }
      if (p.y < 125) { p.y = 125; p.vy = Math.abs(p.vy); }
      if (p.y > 215) { p.y = 215; p.vy = -Math.abs(p.vy); }
      if (Math.random() < 0.03) {
        p.vx += (Math.random() - 0.5) * 1.2;
        p.vy += (Math.random() - 0.5) * 0.8;
      }
    } else {
      p.x += p.vx * 1.35 * speedScale;
      p.y += p.vy * 1.35 * speedScale;
      if (p.x < 14) { p.x = 14; p.vx = Math.abs(p.vx); }
      if (p.x > 366) { p.x = 366; p.vx = -Math.abs(p.vx); }
      if (p.y < 14) { p.y = 14; p.vy = Math.abs(p.vy); }
      if (p.y > 216) { p.y = 216; p.vy = -Math.abs(p.vy); }
    }
    p.el.setAttribute('cx', p.x.toFixed(1));
    p.el.setAttribute('cy', p.y.toFixed(1));
  });
  requestAnimationFrame(stepSim);
}

