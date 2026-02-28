// script.js
// Calculator logic + keyboard support + animated background (canvas particles)

(() => {
  // ---------- Calculator logic ----------
  const mainDisplay = document.getElementById('mainDisplay');
  const subDisplay = document.getElementById('subDisplay');
  const keys = document.querySelector('.keys');

  let expr = '';        // raw expression used for calculation (with * and /)
  let shown = '0';      // what's shown in mainDisplay

  function updateDisplays() {
    mainDisplay.textContent = shown || '0';
    subDisplay.textContent = expr.replace(/\*/g, '×').replace(/\//g, '÷') || '';
  }

  function pushValue(val) {
    // avoid multiple leading zeros
    if (shown === '0' && val === '0') return;
    if (shown === '0' && val !== '.') shown = val;
    else shown += val;
    expr += val;
    updateDisplays();
  }

  function pushOperator(op) {
    // prevent consecutive operators, allow negative sign
    if (!expr) {
      if (op === '-') { expr = '-'; shown = '-'; updateDisplays(); }
      return;
    }
    if (/[+\-*/]$/.test(expr)) {
      // replace last operator (except allow - after operator)
      if (op === '-' && !/[-]$/.test(expr)) {
        expr += op; shown = op; updateDisplays(); return;
      }
      expr = expr.replace(/[+\-*/]+$/, op);
    } else {
      expr += op;
    }
    shown = op;
    updateDisplays();
  }

  function clearAll() {
    expr = '';
    shown = '0';
    updateDisplays();
  }

  function backspace() {
    if (!expr) return clearAll();
    expr = expr.slice(0, -1);
    // rebuild shown as suffix of expr or 0
    const match = expr.match(/([0-9.]+|\-)\s*$/);
    shown = match ? match[0] : (expr || '0');
    updateDisplays();
  }

  function percent() {
    try {
      // convert current expression result to percent of 1 (e.g. 50% -> 0.5)
      const val = safeEval(expr || shown);
      const p = val / 100;
      expr = String(p);
      shown = String(p);
      updateDisplays();
    } catch (e) {
      showError();
    }
  }

  function showError() {
    mainDisplay.textContent = 'Error';
    subDisplay.textContent = expr.replace(/\*/g, '×').replace(/\//g, '÷');
    expr = '';
    shown = '0';
    setTimeout(updateDisplays, 900);
  }

  // safe evaluate: allow only digits, operators, parentheses, decimal and spaces
  function safeEval(source) {
    if (!source) return 0;
    // normalization: replace any Unicode operator symbols
    source = source.replace(/×/g, '*').replace(/÷/g, '/');
    if (!/^[0-9+\-*/().\s%]+$/.test(source)) throw new Error('Invalid characters');
    // handle percent signs inside expression (convert 50% -> (50/100))
    source = source.replace(/([0-9.]+)%/g, '($1/100)');
    // Evaluate using Function (safer than eval in that we control allowed chars)
    /* eslint no-new-func: "off" */
    const fn = new Function(`return (${source})`);
    const result = fn();
    if (typeof result !== 'number' || !isFinite(result)) throw new Error('Bad result');
    // trim floating noise
    return Math.round((result + Number.EPSILON) * 1e12) / 1e12;
  }

  function evaluate() {
    try {
      const res = safeEval(expr || shown);
      subDisplay.textContent = (expr || shown).replace(/\*/g, '×').replace(/\//g, '÷');
      shown = String(res);
      expr = String(res);
      updateDisplays();
    } catch (e) {
      showError();
    }
  }

  // click handling
  keys.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const val = btn.dataset.value;
    const action = btn.dataset.action;

    if (action === 'clear') { clearAll(); return; }
    if (action === 'back') { backspace(); return; }
    if (action === 'percent') { percent(); return; }
    if (action === 'equals') { evaluate(); return; }

    if (val !== undefined) {
      if (/[\d.]/.test(val)) {
        // prevent multiple decimals in current number
        const lastNumber = expr.match(/([0-9.]+)$/);
        if (val === '.' && lastNumber && lastNumber[0].includes('.')) return;
        pushValue(val);
      } else if (/[*\/+\-]/.test(val)) {
        pushOperator(val);
      }
    }
  });

  // keyboard support
  window.addEventListener('keydown', (e) => {
    if (e.key >= '0' && e.key <= '9') { pushValue(e.key); e.preventDefault(); return; }
    if (e.key === '.' ) { pushValue('.'); e.preventDefault(); return; }
    if (e.key === 'Backspace') { backspace(); e.preventDefault(); return; }
    if (e.key === 'Escape') { clearAll(); e.preventDefault(); return; }
    if (e.key === 'Enter' || e.key === '=') { evaluate(); e.preventDefault(); return; }
    if (['+','-','*','/','%','(',')'].includes(e.key)) {
      if (e.key === '%') { percent(); } else {
        pushOperator(e.key);
      }
      e.preventDefault();
      return;
    }
  });

  // initialize
  updateDisplays();

  // ---------- animated background (canvas particles) ----------
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  let W = canvas.width = window.innerWidth;
  let H = canvas.height = window.innerHeight;
  let particles = [];
  const PARTICLE_COUNT = Math.round((W * H) / 60000); // scale by viewport
  const colors = [
    'rgba(99,102,241,0.12)',
    'rgba(16,185,129,0.08)',
    'rgba(99,102,241,0.06)'
  ];

  function rand(min, max){ return Math.random() * (max - min) + min; }

  function createParticles() {
    particles = [];
    for (let i = 0; i < (PARTICLE_COUNT || 24); i++) {
      particles.push({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(1.8, 5.5),
        vx: rand(-0.2, 0.6),
        vy: rand(-0.15, 0.15),
        hue: colors[Math.floor(rand(0, colors.length))],
        life: rand(120, 600),
        t: 0
      });
    }
  }

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    createParticles();
  }
  window.addEventListener('resize', () => {
    resize();
  });

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // gradient wash
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(10,12,23,0.25)');
    g.addColorStop(1, 'rgba(3,7,18,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // draw particles
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.t += 1;

      if (p.x < -50) p.x = W + 50;
      if (p.x > W + 50) p.x = -50;
      if (p.y < -50) p.y = H + 50;
      if (p.y > H + 50) p.y = -50;

      const alpha = 0.12 + 0.06 * Math.sin(p.t * 0.02);
      ctx.beginPath();
      ctx.fillStyle = p.hue.replace(/[\d.]+\)$/,' ' + alpha + ')').replace('rgb','rgba').replace('rgba(','rgba(');
      // fallback if color already rgba
      ctx.fillStyle = p.hue;
      ctx.globalAlpha = alpha;
      ctx.shadowColor = p.hue;
      ctx.shadowBlur = 18;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2, false);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }

    requestAnimationFrame(draw);
  }

  // initial
  resize();
  draw();

})();
