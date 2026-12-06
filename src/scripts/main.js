const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.getElementById("theme")?.addEventListener("click", () => {
  const n = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = n;
  try {
    localStorage.setItem("theme", n);
  } catch (e) {}
});

if (!reduce)
  addEventListener(
    "pointermove",
    (e) => {
      root.style.setProperty("--mx", e.clientX + "px");
      root.style.setProperty("--my", e.clientY + "px");
    },
    { passive: true },
  );

const count = (el) => {
  const to = +el.dataset.to,
    suf = el.dataset.suf || "";
  if (reduce) {
    el.textContent = to + suf;
    return;
  }
  const t0 = performance.now(),
    dur = 1400;
  const tick = (t) => {
    const p = Math.min((t - t0) / dur, 1),
      e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(to * e) + suf;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const io = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-to]").forEach(count);
      if (e.target.dataset.to) count(e.target);
      io.unobserve(e.target);
    }),
  { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
);
document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

const links = [...document.querySelectorAll('.links a[href^="#"]')];
const so = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (e.isIntersecting)
        links.forEach((a) =>
          a.classList.toggle(
            "on",
            a.getAttribute("href") === "#" + e.target.id,
          ),
        );
    }),
  { rootMargin: "-45% 0px -50% 0px" },
);
document.querySelectorAll("main section[id]").forEach((s) => so.observe(s));

const bar = document.querySelector(".progress"),
  tl = document.querySelector(".tl");
const onScroll = () => {
  const h = root.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  if (tl) {
    const r = tl.getBoundingClientRect();
    tl.style.setProperty(
      "--p",
      Math.min(Math.max((innerHeight * 0.65 - r.top) / r.height, 0), 1),
    );
  }
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

document.querySelectorAll(".spot").forEach((c) =>
  c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--x", e.clientX - r.left + "px");
    c.style.setProperty("--y", e.clientY - r.top + "px");
  }),
);


document.querySelector("[data-copy]")?.addEventListener("click", async (e) => {
  const b = e.currentTarget,
    label = b.querySelector("span");
  try {
    await navigator.clipboard.writeText(b.dataset.copy);
    label.textContent = "Copied to clipboard";
  } catch (err) {
    label.textContent = b.dataset.copy;
  }
  setTimeout(() => (label.textContent = "Copy email"), 1800);
});

/* ---------- creative layer ---------- */

// 1. Network canvas: nodes drift, one gets flagged red (vulnerable), then turns green (patched)
const net = document.getElementById('net');
if (net) {
  const ctx = net.getContext('2d');
  let W, H, nodes = [], run = true;
  const m = { x: -999, y: -999 };
  const col = n => getComputedStyle(root).getPropertyValue(n).trim();
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = net.clientWidth; H = net.clientHeight;
    net.width = W * d; net.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.round(Math.min(80, Math.max(28, (W * H) / 15000)));
    nodes = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, st: 0, t: 0,
    }));
  };
  addEventListener('resize', size); size();
  addEventListener('pointermove', e => {
    const r = net.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top;
  }, { passive: true });
  new IntersectionObserver(es => (run = es[0].isIntersecting)).observe(net);
  setInterval(() => {
    if (!run || reduce) return;
    const n = nodes[(Math.random() * nodes.length) | 0];
    if (n.st === 0) { n.st = 1; n.t = performance.now(); }
  }, 1500);

  const frame = now => {
    if (!reduce) requestAnimationFrame(frame);
    if (!run) return;
    const a = col('--accent'), a2 = col('--accent2'), ok = col('--ok'), sev = col('--sev');
    ctx.clearRect(0, 0, W, H);
    for (const n of nodes) {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
      const dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy) || 1;
      if (d < 120) { n.x += (dx / d) * 0.8; n.y += (dy / d) * 0.8; }
      if (n.st === 1 && now - n.t > 1400) { n.st = 2; n.t = now; }
      else if (n.st === 2 && now - n.t > 1600) n.st = 0;
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const p = nodes[i], q = nodes[j], d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < 140) {
        const bad = p.st === 1 || q.st === 1;
        ctx.globalAlpha = (1 - d / 140) * (bad ? 0.7 : 0.28);
        ctx.strokeStyle = bad ? sev : a;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
    }
    for (const n of nodes) {
      const d = Math.hypot(n.x - m.x, n.y - m.y);
      if (d < 170) {
        ctx.globalAlpha = (1 - d / 170) * 0.6; ctx.strokeStyle = a2;
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
      }
    }
    for (const n of nodes) {
      const c = n.st === 1 ? sev : n.st === 2 ? ok : a;
      ctx.globalAlpha = n.st ? 1 : 0.7; ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.st ? 3.5 : 2, 0, 7); ctx.fill();
      if (n.st) {
        const age = (now - n.t) / (n.st === 1 ? 1400 : 1600);
        ctx.globalAlpha = Math.max(0, 1 - age) * 0.6; ctx.strokeStyle = c;
        ctx.beginPath(); ctx.arc(n.x, n.y, 4 + age * 26, 0, 7); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  };
  frame(performance.now());
}

// 2. Rotating role typewriter
const startRole = () => {
  const el = document.getElementById('role');
  if (!el) return;
  const roles = ['penetration tester', 'secure code reviewer', 'cloud security auditor', 'DevSecOps builder', 'bug bounty hunter'];
  if (reduce) { el.textContent = roles[0]; return; }
  let i = 0, j = 0, del = false;
  (function step() {
    const w = roles[i];
    j += del ? -1 : 1; el.textContent = w.slice(0, j);
    let d = del ? 35 : 70;
    if (!del && j === w.length) { del = true; d = 1400; }
    else if (del && j === 0) { del = false; i = (i + 1) % roles.length; d = 300; }
    setTimeout(step, d);
  })();
};

// 3. Decode-style scramble on section headings
const glyphs = '!<>-_\\/[]{}=+*^?#%$';
const scramble = el => {
  const t = el.dataset.t || (el.dataset.t = el.textContent);
  el.setAttribute('aria-label', t);
  let f = 0;
  const id = setInterval(() => {
    f++;
    el.textContent = [...t].map((ch, k) => ch === ' ' || f > k * 0.9 + 6 ? ch : glyphs[(Math.random() * glyphs.length) | 0]).join('');
    if (f > t.length * 0.9 + 8) { el.textContent = t; clearInterval(id); }
  }, 32);
};
if (!reduce) {
  const so2 = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { scramble(e.target); so2.unobserve(e.target); }
  }), { threshold: 0.8 });
  document.querySelectorAll('main h2').forEach(h => so2.observe(h));
}

// 4. Magnetic buttons and links
if (!reduce && matchMedia('(hover: hover)').matches) {
  document.querySelectorAll('.btn, .socials a, .hire').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  });

  // 5. Trailing cursor ring
  const cur = document.createElement('div');
  cur.className = 'cur'; document.body.append(cur);
  let x = 0, y = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => {
    tx = e.clientX; ty = e.clientY;
    cur.classList.add('on');
    cur.classList.toggle('big', !!e.target.closest('a, button'));
  }, { passive: true });
  (function loop() {
    x += (tx - x) * 0.18; y += (ty - y) * 0.18;
    cur.style.transform = `translate(${x}px, ${y}px)`;
    requestAnimationFrame(loop);
  })();
}

// 6. Boot sequence (once per session), then release hero animations
const ready = () => { root.classList.add('ready'); startRole(); };
let booted = false;
try { booted = sessionStorage.getItem('booted'); } catch (e) {}
if (reduce || booted) ready();
else {
  const b = document.createElement('div');
  b.className = 'boot'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = '<div class="boot-in"><p><span id="bt">Initializing scan</span><em id="bp">0%</em></p><div class="bar"><i></i></div></div>';
  document.body.append(b);
  const msgs = ['Initializing scan', 'Checking headers', 'Auditing IAM policies', '0 critical issues'];
  const bt = b.querySelector('#bt'), bp = b.querySelector('#bp'), bi = b.querySelector('i');
  const t0 = performance.now(), dur = 1500;
  (function tick(t) {
    const p = Math.min((t - t0) / dur, 1);
    bi.style.width = p * 100 + '%'; bp.textContent = Math.round(p * 100) + '%';
    bt.textContent = msgs[Math.min(Math.floor(p * msgs.length), msgs.length - 1)];
    if (p < 1) requestAnimationFrame(tick);
    else {
      b.classList.add('out'); ready();
      setTimeout(() => b.remove(), 1000);
      try { sessionStorage.setItem('booted', '1'); } catch (e) {}
    }
  })(t0);
}
