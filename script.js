/* ============ ProfitWay — interações ============ */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const yearEl = $('#year'); if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- split text em palavras ---------- */
  function splitWords(el) {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'SUP') walk(n);
      });
    };
    walk(el);
  }
  $$('.split').forEach(splitWords);

  /* manifesto: palavras que acendem com o scroll */
  const manifesto = $('.manifesto-text');
  if (manifesto) {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(' '));
          else { const s = document.createElement('span'); s.className = 'wd'; s.textContent = p; frag.appendChild(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(manifesto);
  }
  const mWords = $$('.manifesto-text .wd');

  /* ---------- delays ---------- */
  $$('[data-delay]').forEach(el => el.style.setProperty('--d', el.dataset.delay + 'ms'));

  /* ---------- LOADER (5s) ---------- */
  const loader = $('#loader');
  const LOAD_MS = reduce ? 1200 : 5000;
  const t0 = performance.now();
  function endLoader() {
    const wait = Math.max(0, LOAD_MS - (performance.now() - t0));
    setTimeout(() => {
      loader.classList.add('done');
      document.body.classList.remove('is-loading');
      setTimeout(() => { startObservers(); }, 250);
      setTimeout(() => loader.remove(), 1200);
    }, wait);
  }
  if (document.readyState === 'complete') endLoader(); else window.addEventListener('load', endLoader);
  // segurança: nunca prende o usuário mais que 7s
  setTimeout(() => { if (document.body.classList.contains('is-loading')) { loader.classList.add('done'); document.body.classList.remove('is-loading'); startObservers(); } }, 7000);

  /* ---------- reveal / contadores ---------- */
  let started = false;
  function startObservers() {
    if (started) return; started = true;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add('in');
        setTimeout(() => el.style.setProperty('--d', '0ms'), 1100 + (+el.dataset.delay || 0));
        $$('.reveal-mask', el).forEach(m => m.classList.add('in'));
        $$('.count', el).forEach(countUp);
        if (el.classList.contains('count')) countUp(el);
        if (el.id === 'codeBox' || el.contains($('#codeBox'))) typeCode();
        io.unobserve(el);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    $$('.reveal, .split, .about-grid, .card, .about-meta, .code-win').forEach(el => io.observe(el));
    $$('.count').forEach(el => io.observe(el));
    drawChart(true);
  }

  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    const dur = reduce ? 1 : 1800, st = performance.now();
    const fmt = v => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const tick = now => {
      const p = clamp((now - st) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + fmt(to * e) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- cursor ---------- */
  const dot = $('.cursor-dot'), ring = $('.cursor-ring');
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  if (fine && !reduce) {
    document.body.classList.add('has-cursor');
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
    addEventListener('mousedown', () => document.body.classList.add('cursor-down'));
    addEventListener('mouseup', () => document.body.classList.remove('cursor-down'));
    const loop = () => { rx = lerp(rx, mx, .16); ry = lerp(ry, my, .16); ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener('mouseover', e => { if (e.target.closest('a,button,summary,.tab,.card,.plan')) document.body.classList.add('cursor-hover'); });
    document.addEventListener('mouseout', e => { if (e.target.closest('a,button,summary,.tab,.card,.plan')) document.body.classList.remove('cursor-hover'); });
  }

  /* ---------- botões magnéticos ---------- */
  if (fine && !reduce) $$('.magnetic').forEach(b => {
    const inner = b.querySelector('span');
    b.addEventListener('mousemove', e => {
      const r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      b.style.transform = `translate(${x * .25}px,${y * .35}px)`;
      if (inner) inner.style.transform = `translate(${x * .12}px,${y * .15}px)`;
    });
    b.addEventListener('mouseleave', () => { b.style.transform = ''; if (inner) inner.style.transform = ''; });
  });

  /* ---------- spotlight + tilt ---------- */
  $$('.spot').forEach(el => el.addEventListener('mousemove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--sx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
  }));
  if (fine && !reduce) $$('.tilt').forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `rotateY(${px * 9}deg) rotateX(${-py * 9}deg) translateZ(0)`;
    });
    el.addEventListener('mouseleave', () => el.style.transform = '');
  });

  /* ---------- hero: luz segue o mouse + painel 3D ---------- */
  const hero = $('.hero'), spot = $('.hero-spot'), panel = $('#heroPanel');
  if (fine && !reduce) hero.addEventListener('mousemove', e => {
    const r = hero.getBoundingClientRect();
    spot.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    spot.style.setProperty('--my', (e.clientY - r.top) + 'px');
    const px = e.clientX / innerWidth - .5, py = e.clientY / innerHeight - .5;
    panel.style.transform = `rotateX(${8 - py * 6}deg) rotateY(${px * 6}deg)`;
  });
  if (panel) panel.style.transform = 'rotateX(8deg)';

  /* ---------- scroll: nav, progresso, parallax, manifesto, steps ---------- */
  const nav = $('#nav'), prog = $('.scroll-progress');
  const parallax = $$('.parallax');
  const photoImg = $('.about-photo img');
  const stepsLine = $('.steps-line'), steps = $$('.step');
  const sections = $$('main section[id]');
  const navLinks = $$('.nav-links a');
  let lastY = scrollY, ticking = false;
  function onScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    nav.classList.toggle('scrolled', y > 40);
    if (!document.body.classList.contains('menu-open')) nav.classList.toggle('hide', y > lastY && y > 400);
    lastY = y;
    if (!reduce) {
      parallax.forEach(el => {
        const r = el.getBoundingClientRect(), c = r.top + r.height / 2 - innerHeight / 2;
        const base = el.classList.contains('about-bg') ? 'translateY(-50%) ' : '';
        el.style.transform = `${base}translateY(${c * -parseFloat(el.dataset.speed)}px)`;
      });
      if (photoImg) { const r = photoImg.parentElement.getBoundingClientRect(); photoImg.style.setProperty('--py', `${clamp((r.top + r.height / 2 - innerHeight / 2) * -.08, -60, 60) - 40}px`); }
    }
    if (mWords.length) {
      const r = manifesto.getBoundingClientRect();
      const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35), 0, 1);
      const n = Math.round(p * mWords.length);
      mWords.forEach((w, i) => w.classList.toggle('lit', i < n));
    }
    if (stepsLine) {
      const r = stepsLine.getBoundingClientRect();
      const p = clamp((innerHeight * .6 - r.top) / r.height, 0, 1);
      stepsLine.style.setProperty('--p', p);
      steps.forEach(s => { const sr = s.getBoundingClientRect(); s.classList.toggle('active', sr.top + 30 < innerHeight * .6); });
    }
    let cur = '';
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; });
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- menu mobile ---------- */
  const burger = $('.nav-burger'), mm = $('#mobileMenu');
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', open); mm.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open); document.body.style.overflow = open ? 'hidden' : '';
  });
  $$('a', mm).forEach(a => a.addEventListener('click', () => burger.click()));

  /* ---------- tabs do painel + gráfico ---------- */
  const DATA = [
    { acerto: '67%', ops: '153', res: '+8.829 pts', per: '12 meses', seed: 7, drift: .55, vol: 1.0 },
    { acerto: '66,7%', ops: '93', res: '+21.328 pts', per: '13 meses', seed: 21, drift: .7, vol: 1.25 },
    { acerto: '13/13', ops: '72', res: '+197,5 pts', per: '13 meses', seed: 3, drift: .5, vol: .6 }
  ];
  const tabs = $$('.tab'), pill = $('.tabs-pill');
  let active = 0;
  function movePill(el, pillEl) {
    pillEl.style.width = el.offsetWidth + 'px';
    pillEl.style.transform = `translateX(${el.offsetLeft - 5}px)`;
  }
  tabs.forEach(t => t.addEventListener('click', () => {
    const i = +t.dataset.i; if (i === active) return; active = i;
    tabs.forEach(x => x.classList.toggle('active', x === t)); movePill(t, pill);
    $$('.panel-stats strong').forEach((s, j) => {
      s.classList.add('swap');
      setTimeout(() => { s.textContent = DATA[i][s.dataset.k]; s.classList.remove('swap'); }, 220 + j * 60);
    });
    drawChart(true);
  }));
  requestAnimationFrame(() => movePill(tabs[0], pill));
  addEventListener('resize', () => movePill(tabs[active], pill));

  const cv = $('#heroChart'), ctx = cv.getContext('2d'), tip = $('#chartTip');
  let pts = [], drawP = 0, hoverX = null, animId;
  function series(d) {
    let s = d.seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const out = []; let v = 0;
    for (let i = 0; i < 90; i++) { v += (rnd() - .5 + d.drift * .35) * d.vol * 2 + Math.sin(i / 5) * .25; out.push(v); }
    return out;
  }
  function layout() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = series(DATA[active]); const min = Math.min(...s), max = Math.max(...s);
    const padX = 18, padT = 40, padB = 40;
    pts = s.map((v, i) => [padX + i / (s.length - 1) * (r.width - padX * 2), padT + (1 - (v - min) / (max - min || 1)) * (r.height - padT - padB)]);
    return r;
  }
  function render() {
    const r = cv.getBoundingClientRect(), W = r.width, H = r.height;
    ctx.clearRect(0, 0, W, H);
    // grade
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) { const y = H / 5 * i; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const n = Math.max(2, Math.floor(pts.length * drawP));
    const vis = pts.slice(0, n);
    const path = () => { ctx.beginPath(); vis.forEach((p, i) => { if (!i) ctx.moveTo(p[0], p[1]); else { const q = vis[i - 1], cx = (q[0] + p[0]) / 2; ctx.bezierCurveTo(cx, q[1], cx, p[1], p[0], p[1]); } }); };
    // área
    path(); ctx.lineTo(vis[vis.length - 1][0], H); ctx.lineTo(vis[0][0], H); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fill();
    // linha
    path(); ctx.strokeStyle = '#e9e9e9'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(255,255,255,.7)'; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowBlur = 0;
    // ponta
    const last = vis[vis.length - 1];
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(last[0], last[1], 3, 0, Math.PI * 2); ctx.fill();
    // hover
    if (hoverX != null && drawP >= 1) {
      let idx = 0, best = 1e9; pts.forEach((p, i) => { const d = Math.abs(p[0] - hoverX); if (d < best) { best = d; idx = i; } });
      const p = pts[idx];
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], H); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#000'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const up = idx === 0 || p[1] <= pts[idx - 1][1];
      tip.querySelector('.tip-t').textContent = `Operação ${idx + 1} de ${pts.length}`;
      tip.querySelector('.tip-v').textContent = up ? 'Alvo atingido' : 'Stop executado';
      const left = p[0] > W - 190 ? p[0] - 180 : p[0];
      tip.style.left = left + 'px'; tip.style.top = p[1] + 'px'; tip.classList.add('show');
    } else tip.classList.remove('show');
  }
  function drawChart(animate) {
    layout(); cancelAnimationFrame(animId);
    if (!animate || reduce) { drawP = 1; render(); return; }
    drawP = 0; const st = performance.now();
    const step = now => { drawP = clamp((now - st) / 1600, 0, 1); drawP = 1 - Math.pow(1 - drawP, 3); render(); if (drawP < 1) animId = requestAnimationFrame(step); };
    animId = requestAnimationFrame(step);
  }
  cv.addEventListener('mousemove', e => { hoverX = e.clientX - cv.getBoundingClientRect().left; render(); });
  cv.addEventListener('mouseleave', () => { hoverX = null; render(); });
  cv.addEventListener('touchmove', e => { hoverX = e.touches[0].clientX - cv.getBoundingClientRect().left; render(); }, { passive: true });
  addEventListener('resize', () => drawChart(false));
  drawChart(false);

  /* ---------- código digitando ---------- */
  const CODE = `// ProfitWay · MME 9x21 · WIN 15 min
input
  Alvo(700); Stop(700); Fim(1200);
var
  rapida, lenta : Float;
begin
  rapida := MediaExp(9, Close);
  lenta  := MediaExp(21, Close);

  if (Time <= Fim) and not HasPosition then
    if (rapida > lenta) and (rapida[1] <= lenta[1])
       and (Close > OpenD(0)) then
      BuyAtMarket;

  if IsBought then
  begin
    SellToCoverLimit(BuyPrice + Alvo);
    SellToCoverStop(BuyPrice - Stop);
  end;
end;`;
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function hl(line) {
    if (/^\s*\/\//.test(line)) return `<span class="tk-c">${esc(line)}</span>`;
    return esc(line)
      .replace(/\b(input|var|begin|end|if|then|and|not)\b/g, '<span class="tk-k">$1</span>')
      .replace(/\b(MediaExp|BuyAtMarket|SellToCoverLimit|SellToCoverStop|OpenD|HasPosition|IsBought|BuyPrice|Close|Time|Float)\b/g, '<span class="tk-f">$1</span>')
      .replace(/(?<![\w">])(\d+)(?![\w"])/g, '<span class="tk-n">$1</span>');
  }
  let typed = false;
  function typeCode() {
    if (typed) return; typed = true;
    const box = $('#codeBox code'); const lines = CODE.split('\n');
    if (reduce) { box.innerHTML = lines.map(l => `<span class="ln">${hl(l) || ' '}</span>`).join(''); return; }
    let li = 0, ci = 0;
    const done = [];
    const tick = () => {
      if (li >= lines.length) { box.innerHTML = done.join('') ; box.lastChild.insertAdjacentHTML('beforeend', '<span class="caret"></span>'); return; }
      const line = lines[li];
      ci = Math.min(line.length, ci + 2);
      box.innerHTML = done.join('') + `<span class="ln">${esc(line.slice(0, ci))}<span class="caret"></span></span>`;
      if (ci >= line.length) { done.push(`<span class="ln">${hl(line) || ' '}</span>`); li++; ci = 0; setTimeout(tick, 70); }
      else setTimeout(tick, 22);
    };
    tick();
  }

  /* ---------- planos: à vista / parcelado ---------- */
  const bills = $$('.bill'), bpill = $('.bill-pill');
  requestAnimationFrame(() => movePill(bills[0], bpill));
  bills.forEach(b => b.addEventListener('click', () => {
    bills.forEach(x => x.classList.toggle('active', x === b)); movePill(b, bpill);
    const parc = b.dataset.mode === 'parc';
    $$('.price[data-vista]').forEach(p => {
      const s = p.querySelector('strong'), em = p.querySelector('em');
      s.classList.add('swap');
      setTimeout(() => {
        s.textContent = parc ? p.dataset.parc : p.dataset.vista;
        p.querySelector('small').textContent = parc ? '12× R$' : 'R$';
        em.textContent = parc ? '/mês' : '';
        s.classList.remove('swap');
      }, 200);
    });
  }));
  addEventListener('resize', () => movePill($('.bill.active'), bpill));

  /* ---------- FAQ animado ---------- */
  $$('.faq details').forEach(d => {
    const sum = d.querySelector('summary');
    sum.addEventListener('click', e => {
      e.preventDefault();
      if (d.open) { d.classList.remove('opened'); setTimeout(() => d.open = false, 450); }
      else {
        $$('.faq details[open]').forEach(o => { if (o !== d) { o.classList.remove('opened'); setTimeout(() => o.open = false, 450); } });
        d.open = true; requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('opened')));
      }
    });
  });

  /* ---------- switch do bento ---------- */
  $$('.switch').forEach(s => s.addEventListener('click', () => { const on = s.classList.toggle('on'); s.setAttribute('aria-pressed', on); }));

  /* ---------- links âncora com offset suave ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = document.querySelector(id); if (!t) return;
    e.preventDefault();
    scrollTo({ top: t.getBoundingClientRect().top + scrollY - (id === '#topo' ? 0 : 40), behavior: reduce ? 'auto' : 'smooth' });
  }));
})();
