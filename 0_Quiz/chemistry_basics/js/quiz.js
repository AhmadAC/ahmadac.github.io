

const QUIZ_QUESTIONS = [
  {
    en: '1. In which state of matter are particles packed tightly in neat rows and only vibrate?',
    zh: '1. 在哪种物态下，粒子紧密排列成整齐的行，并且只能在原地振动？',
    opts: [
      { en: 'Solid', zh: '固体', ok: true },
      { en: 'Liquid', zh: '液体', ok: false },
      { en: 'Gas', zh: '气体', ok: false }
    ]
  },
  {
    en: '2. What is the name of the change from Gas directly to Liquid (like water drops on a cold glass)?',
    zh: '2. 气体变成液体（如冷杯子外壁的水珠）的过程叫什么？',
    opts: [
      { en: 'Melting', zh: '熔化', ok: false },
      { en: 'Condensation', zh: '液化 / 凝结', ok: true },
      { en: 'Sublimation', zh: '升华', ok: false }
    ]
  },
  {
    en: '3. Which subatomic particle has a POSITIVE (+) charge and decides which element an atom is?',
    zh: '3. 原子中哪一种微粒带正电 (+)，并决定它是哪种元素？',
    opts: [
      { en: 'Proton', zh: '质子', ok: true },
      { en: 'Neutron', zh: '中子', ok: false },
      { en: 'Electron', zh: '电子', ok: false }
    ]
  },
  {
    en: '4. On the Periodic Table, what does the Period number (1 to 7) tell us?',
    zh: '4. 在元素周期表中，周期数（1到7）告诉我们什么信息？',
    opts: [
      { en: 'Number of electron shells', zh: '电子层的数量', ok: true },
      { en: 'Whether it is a gas', zh: '它是否是气体', ok: false },
      { en: 'Number of neutrons', zh: '中子的数量', ok: false }
    ]
  },
  {
    en: '5. Which gas makes up about 78% of the air around us?',
    zh: '5. 我们周围的空气中大约有78%是哪种气体？',
    opts: [
      { en: 'Oxygen (O₂)', zh: '氧气', ok: false },
      { en: 'Nitrogen (N₂)', zh: '氮气', ok: true },
      { en: 'Helium (He)', zh: '氦气', ok: false }
    ]
  },
  {
    en: '6. Which has MORE mass: 1 kg of feathers or 1 kg of steel?',
    zh: '6. 1千克羽毛和1千克钢铁，哪一个质量更大？',
    opts: [
      { en: '1 kg of steel', zh: '1千克钢铁', ok: false },
      { en: '1 kg of feathers', zh: '1千克羽毛', ok: false },
      { en: 'They have the exact same mass!', zh: '它们的质量完全一样！', ok: true }
    ]
  },
  {
    en: '7. Why does a Helium (He) balloon float upward in air?',
    zh: '7. 为什么氦气球会在空气中向上飘？',
    opts: [
      { en: 'Helium has a LOWER density than air', zh: '氦气的密度比空气小', ok: true },
      { en: 'Helium has a HIGHER density than air', zh: '氦气的密度比空气大', ok: false },
      { en: 'Helium has no particles inside', zh: '氦气球里面没有粒子', ok: false }
    ]
  },
  {
    en: '8. A block has a mass of 200 g and a volume of 50 cm³. What is its density?',
    zh: '8. 一个木块质量为200克，体积为50立方厘米，它的密度是多少？',
    opts: [
      { en: '0.25 g/cm³', zh: '0.25 g/cm³', ok: false },
      { en: '4 g/cm³', zh: '4 g/cm³', ok: true },
      { en: '10,000 g/cm³', zh: '10,000 g/cm³', ok: false }
    ]
  }
];

export function renderQuiz() {
  const box = document.getElementById('quiz-container');
  box.innerHTML = '';
  QUIZ_QUESTIONS.forEach((q, qIdx) => {
    const div = document.createElement('div');
    div.className = 'quiz-q';
    div.innerHTML = `
      <div class="bilingual-block">
        <strong class="en">${q.en}</strong>
        <strong class="zh">${q.zh}</strong>
      </div>
      <div class="quiz-options" id="q-opts-${qIdx}"></div>
      <div id="q-fb-${qIdx}" style="margin-top:8px; font-weight:700; font-size:0.9rem;"></div>
    `;
    box.appendChild(div);

    const optWrap = div.querySelector(`#q-opts-${qIdx}`);
    q.opts.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt';
      btn.innerHTML = `<span class="en">${opt.en}</span> <span class="zh">${opt.zh}</span>`;
      btn.addEventListener('click', () => {
        const siblings = optWrap.querySelectorAll('button');
        siblings.forEach((b) => b.classList.remove('correct', 'wrong'));
        const fb = document.getElementById(`q-fb-${qIdx}`);
        if (opt.ok) {
          btn.classList.add('correct');
          fb.style.color = 'var(--accent)';
          fb.innerHTML = '<span class="en">Correct! Well done!</span> <span class="zh">回答正确！太棒了！</span>';
        } else {
          btn.classList.add('wrong');
          fb.style.color = 'var(--danger)';
          fb.innerHTML = '<span class="en">Not quite — try another answer!</span> <span class="zh">不太对哦，再试一个选项！</span>';
        }
      });
      optWrap.appendChild(btn);
    });
  });
}
