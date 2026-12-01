

let dropAnimId = null;

export function updateDensityCalc() {
  const m = Number(document.getElementById('calc-mass').value);
  const v = Number(document.getElementById('calc-vol').value);
  document.getElementById('calc-mass-val').textContent = `${m} g`;
  document.getElementById('calc-vol-val').textContent = `${v} cm³`;
  const d = (m / v).toFixed(2);
  document.getElementById('calc-result').innerHTML =
    `ρ = ${m} g ÷ ${v} cm³ = <strong>${d} g/cm³</strong>`;

  const fl = document.getElementById('calc-float');
  if (Number(d) < 1.0) {
    fl.style.color = 'var(--accent)';
    fl.innerHTML = '<span class="en">Density &lt; 1.0 g/cm³ → It FLOATS in water!</span><span class="zh">密度 &lt; 1.0 g/cm³ → 在水中会漂浮！</span>';
  } else if (Number(d) === 1.0) {
    fl.style.color = 'var(--primary)';
    fl.innerHTML = '<span class="en">Density = 1.0 g/cm³ → Same as water!</span><span class="zh">密度 = 1.0 g/cm³ → 与水密度相同！</span>';
  } else {
    fl.style.color = 'var(--danger)';
    fl.innerHTML = '<span class="en">Density &gt; 1.0 g/cm³ → It SINKS in water!</span><span class="zh">密度 &gt; 1.0 g/cm³ → 在水中会下沉！</span>';
  }
}

export function animateBalloonDrop() {
  resetBalloonDrop();
  let t = 0;
  const airG = document.getElementById('air-balloon-group');
  const waterG = document.getElementById('water-balloon-group');

  function frame() {
    t += 1;
    const waterY = Math.min(58, t * t * 0.16);
    const airY = Math.min(48, t * 0.75);
    const airX = Math.sin(t * 0.15) * 6;
    waterG.setAttribute('transform', `translate(0, ${waterY.toFixed(1)})`);
    airG.setAttribute('transform', `translate(${airX.toFixed(1)}, ${airY.toFixed(1)})`);
    if (airY < 48) {
      dropAnimId = requestAnimationFrame(frame);
    }
  }
  dropAnimId = requestAnimationFrame(frame);
}

export function resetBalloonDrop() {
  if (dropAnimId) cancelAnimationFrame(dropAnimId);
  document.getElementById('air-balloon-group').setAttribute('transform', 'translate(0,0)');
  document.getElementById('water-balloon-group').setAttribute('transform', 'translate(0,0)');
}

