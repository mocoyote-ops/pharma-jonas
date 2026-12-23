/* ==========================================================================
   WFARM2114 — Moteur Bio-Cinématique V2 : Animations SVG + Canvas + Voix d'Alex
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "wfarm2114_vb_done_v1";
  const THEME_KEY = "wfarm2114_theme_v1";
  const FONT_KEY = "wfarm2114_font_v1";

  function applyStoredPrefs() {
    try {
      const t = localStorage.getItem(THEME_KEY) || "light";
      document.documentElement.setAttribute("data-theme", t);
      const f = parseFloat(localStorage.getItem(FONT_KEY) || "1");
      if (isFinite(f)) document.documentElement.style.setProperty("--font-scale", String(Math.max(0.85, Math.min(1.3, f))));
    } catch (_) {}
  }
  applyStoredPrefs();
  if (window.self !== window.top) {
    document.documentElement.classList.add("in-portal");
  }
  window.addEventListener("message", (e) => {
    if (!e.data || e.data.type !== "wfarm-sync") return;
    if (e.data.theme) {
      document.documentElement.setAttribute("data-theme", e.data.theme);
      try { localStorage.setItem(THEME_KEY, e.data.theme); } catch (_) {}
    }
    if (e.data.font && isFinite(e.data.font)) {
      document.documentElement.style.setProperty("--font-scale", String(e.data.font));
      try { localStorage.setItem(FONT_KEY, String(e.data.font)); } catch (_) {}
    }
    if (e.data.fontFamily) {
      document.documentElement.style.fontFamily = e.data.fontFamily;
      if (document.body) document.body.style.fontFamily = e.data.fontFamily;
    }
  });

  window.mountThemeToolbar = function (container) {
    if (!container || container.querySelector(".theme-bar")) return;
    const bar = document.createElement("div");
    bar.className = "theme-bar";
    bar.innerHTML = `
      <button class="theme-pill" type="button" data-theme-set="light" title="Mode clair">☀️ Clair</button>
      <button class="theme-pill" type="button" data-theme-set="dark" title="Mode sombre complet">🌙 Sombre</button>
      <button class="theme-pill" type="button" data-theme-set="comfort" title="Mode confort visuel (sépia chaud)">📖 Confort</button>
      <button class="theme-pill" type="button" data-font="-0.08" title="Réduire le texte">A-</button>
      <button class="theme-pill" type="button" data-font="0.08" title="Agrandir le texte">A+</button>
    `;
    container.prepend(bar);
    function syncActive() {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      bar.querySelectorAll("[data-theme-set]").forEach((b) => b.classList.toggle("active", b.dataset.themeSet === cur));
    }
    bar.addEventListener("click", (e) => {
      const tBtn = e.target.closest("[data-theme-set]");
      if (tBtn) {
        const val = tBtn.dataset.themeSet;
        document.documentElement.setAttribute("data-theme", val);
        try { localStorage.setItem(THEME_KEY, val); } catch (_) {}
        syncActive();
        return;
      }
      const fBtn = e.target.closest("[data-font]");
      if (fBtn) {
        const delta = parseFloat(fBtn.dataset.font);
        const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--font-scale")) || 1;
        const next = Math.round(Math.max(0.85, Math.min(1.3, cur + delta)) * 100) / 100;
        document.documentElement.style.setProperty("--font-scale", String(next));
        try { localStorage.setItem(FONT_KEY, String(next)); } catch (_) {}
      }
    });
    syncActive();
  };

  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.querySelector(".nav-actions");
    if (nav) window.mountThemeToolbar(nav);
  });

  function getDoneMap() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
    catch (_) { return {}; }
  }
  function setDone(chId, val) {
    const m = getDoneMap();
    if (val) m[chId] = true; else delete m[chId];
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(m)); } catch (_) {}
  }

  /** Helper d'animation SVG fluide */
  window.svgSet = function (svg, selector, opts) {
    const els = svg.querySelectorAll(selector);
    els.forEach((el) => {
      if (opts.opacity !== undefined) el.style.opacity = String(opts.opacity);
      if (opts.tx !== undefined || opts.ty !== undefined || opts.scale !== undefined || opts.rot !== undefined) {
        const tx = opts.tx || 0;
        const ty = opts.ty || 0;
        const sc = opts.scale !== undefined ? opts.scale : 1;
        const rot = opts.rot || 0;
        el.style.transform = `translate(${tx}px, ${ty}px) scale(${sc}) rotate(${rot}deg)`;
        if (opts.origin) el.style.transformOrigin = opts.origin;
      } else if (opts.resetTransform) {
        el.style.transform = "";
      }
      if (opts.fill !== undefined) el.style.fill = opts.fill;
      if (opts.stroke !== undefined) el.style.stroke = opts.stroke;
      if (opts.addClass) opts.addClass.split(" ").forEach((c) => c && el.classList.add(c));
      if (opts.removeClass) opts.removeClass.split(" ").forEach((c) => c && el.classList.remove(c));
    });
  };

  /** Transforme les palettes claires des SVG en rendu Bio-Cinématique sombre haute lisibilité */
  function applyCinematicTheme(svg) {
    if (!svg || svg.dataset.cinematic === "1") return;
    svg.dataset.cinematic = "1";

    // Injecte des filtres SVG glow
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    const glowMarkup = `
      <filter id="vbGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.2" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    `;
    defs.insertAdjacentHTML("beforeend", glowMarkup);

    const fillMap = {
      "#f8fafc": "rgba(11, 22, 41, 0.55)",
      "#ffffff": "rgba(15, 29, 52, 0.88)",
      "#f1f5f9": "rgba(30, 41, 59, 0.82)",
      "#e2e8f0": "rgba(51, 65, 85, 0.85)",
      "#eff6ff": "rgba(23, 37, 84, 0.68)",
      "#dbeafe": "rgba(30, 58, 138, 0.72)",
      "#f0fdf4": "rgba(6, 78, 59, 0.58)",
      "#dcfce7": "rgba(6, 95, 70, 0.72)",
      "#fff7ed": "rgba(124, 45, 18, 0.55)",
      "#ffedd5": "rgba(154, 52, 18, 0.68)",
      "#fffbeb": "rgba(120, 53, 15, 0.55)",
      "#fef3c7": "rgba(146, 64, 14, 0.68)",
      "#fef2f2": "rgba(127, 29, 29, 0.58)",
      "#fee2e2": "rgba(153, 27, 27, 0.72)",
      "#f5f3ff": "rgba(76, 29, 149, 0.58)",
      "#ede9fe": "rgba(91, 33, 182, 0.72)",
      "#f3e8ff": "rgba(91, 33, 182, 0.42)",
      "#cbd5e1": "rgba(71, 85, 105, 0.85)"
    };
    const textMap = {
      "#0f172a": "#f8fafc",
      "#334155": "#cbd5e1",
      "#475569": "#94a3b8",
      "#64748b": "#94a3b8",
      "#1e40af": "#93c5fd",
      "#1d4ed8": "#60a5fa",
      "#1e3a8a": "#bfdbfe",
      "#166534": "#6ee7b7",
      "#15803d": "#34d399",
      "#14532d": "#a7f3d0",
      "#c2410c": "#fdba74",
      "#9a3412": "#fed7aa",
      "#7c2d12": "#fed7aa",
      "#b45309": "#fcd34d",
      "#92400e": "#fde68a",
      "#78350f": "#fde68a",
      "#991b1b": "#fca5a5",
      "#b91c1c": "#f87171",
      "#7f1d1d": "#fecaca",
      "#dc2626": "#f87171",
      "#5b21b6": "#c4b5fd",
      "#6d28d9": "#ddd6fe",
      "#4c1d95": "#ddd6fe"
    };
    const strokeMap = {
      "#cbd5e1": "rgba(148, 163, 184, 0.32)",
      "#e2e8f0": "rgba(148, 163, 184, 0.26)",
      "#0f172a": "#94a3b8",
      "#334155": "#94a3b8",
      "#475569": "#64748b",
      "#64748b": "#64748b",
      "#2563eb": "#38bdf8",
      "#3b82f6": "#38bdf8",
      "#60a5fa": "#38bdf8",
      "#93c5fd": "#38bdf8",
      "#16a34a": "#34d399",
      "#86efac": "#34d399",
      "#4ade80": "#34d399",
      "#ea580c": "#fb923c",
      "#fb923c": "#fb923c",
      "#fdba74": "#fb923c",
      "#fed7aa": "rgba(251, 146, 60, 0.55)",
      "#dc2626": "#f87171",
      "#ef4444": "#f87171",
      "#fca5a5": "#f87171",
      "#7c3aed": "#a78bfa",
      "#a78bfa": "#a78bfa"
    };

    svg.querySelectorAll("rect, circle, ellipse, polygon, path, line").forEach((el) => {
      const f = (el.getAttribute("fill") || "").toLowerCase();
      const s = (el.getAttribute("stroke") || "").toLowerCase();
      if (fillMap[f]) el.setAttribute("fill", fillMap[f]);
      if (strokeMap[s]) el.setAttribute("stroke", strokeMap[s]);
      // Ajoute une légère lueur aux éléments phares (molécules / bloqueurs)
      if (["#ea580c", "#dc2626", "#7c3aed", "#2563eb", "#16a34a", "#0d9488", "#d97706"].includes(f)) {
        el.setAttribute("filter", "url(#vbGlow)");
      }
    });

    svg.querySelectorAll("text, tspan").forEach((el) => {
      const f = (el.getAttribute("fill") || "").toLowerCase();
      if (textMap[f]) el.setAttribute("fill", textMap[f]);
    });

    // Flèches de flux animées automatiquement sur les <path> et <line> avec marker-end
    svg.querySelectorAll("path[marker-end], line[marker-end]").forEach((el) => {
      el.classList.add("flow-dash");
    });
    // Pointes de flèches bien visibles en cyan lumineux sur fond sombre
    svg.querySelectorAll("marker path").forEach((el) => {
      const f = (el.getAttribute("fill") || "").toLowerCase();
      if (["#334155", "#475569", "#0f172a", "#2563eb"].includes(f)) {
        el.setAttribute("fill", "#38bdf8");
      } else if (f === "#dc2626") {
        el.setAttribute("fill", "#f87171");
      }
    });

    // Masque le bandeau de texte statique interne en bas s'il fait doublon avec la barre de sous-titres cinématique
    svg.querySelectorAll("text[id$='Foot']").forEach((el) => {
      el.style.opacity = "0";
      const prev = el.previousElementSibling;
      if (prev && prev.tagName.toLowerCase() === "rect") prev.style.opacity = "0";
    });
  }

  /** Moteur de particules biologiques + ondes de choc Canvas 2D temps réel */
  function createParticleEngine(canvas) {
    const ctx = canvas.getContext("2d");
    let w = 840, h = 440;
    let rafId = null;
    const ambient = [];
    const bursts = [];
    const rings = [];

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(300, rect.width || 840);
      h = Math.max(200, rect.height || 440);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    for (let i = 0; i < 34; i++) {
      ambient.push({
        x: Math.random() * 900,
        y: Math.random() * 480,
        r: 1.2 + Math.random() * 2.6,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.15 - Math.random() * 0.28,
        hue: [190, 160, 215, 265][i % 4],
        alpha: 0.16 + Math.random() * 0.28
      });
    }

    function triggerBurst(colorHex, normX, normY) {
      const cx = normX !== undefined ? w * normX : w * (0.35 + Math.random() * 0.3);
      const cy = normY !== undefined ? h * normY : h * (0.38 + Math.random() * 0.22);
      rings.push({ x: cx, y: cy, r: 6, maxR: 115, alpha: 0.78, color: colorHex || "#22d3ee" });
      rings.push({ x: cx, y: cy, r: 2, maxR: 68, alpha: 0.55, color: "#ffffff" });
      for (let i = 0; i < 26; i++) {
        const a = (Math.PI * 2 * i) / 26 + Math.random() * 0.22;
        const sp = 1.4 + Math.random() * 3.1;
        bursts.push({
          x: cx, y: cy,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r: 1.5 + Math.random() * 2.8,
          alpha: 0.95,
          color: colorHex || "#22d3ee"
        });
      }
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);

      // Particules ambiantes biologiques
      for (const p of ambient) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 72%, ${p.alpha})`;
        ctx.fill();
      }

      // Ondes de choc
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += 3.2;
        rg.alpha *= 0.93;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.strokeStyle = rg.color;
        ctx.globalAlpha = rg.alpha;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (rg.alpha < 0.03 || rg.r > rg.maxR) rings.splice(i, 1);
      }

      // Particules de burst
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.96;
        b.vy *= 0.96;
        b.alpha *= 0.94;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.globalAlpha = b.alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (b.alpha < 0.04) bursts.splice(i, 1);
      }

      rafId = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    rafId = requestAnimationFrame(frame);

    return {
      triggerBurst,
      resize,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
      }
    };
  }

  /** Initialise une page de chapitre avec Animations V2 + Voix d'Alex synchronisée */
  window.initChapter = function (data) {
    document.title = `Ch. ${data.num} — ${data.title} | Van Bambeke (WFARM2114)`;
    const root = document.getElementById("app");
    if (!root) return;

    const doneMap = getDoneMap();
    const isDoneInit = !!doneMap[data.id];
    const assetBase = window.VB_ASSET_BASE || "";
    const chapterMp3 = window.VB_LOCAL_MP3 || `${assetBase}Audio_Chapitres_MP3/Ch${data.num}_Voix_Alex.mp3`;
    const portalHref = `${assetBase}INDEX_Animations_Van_Bambeke.html`;
    const prevHref = data.prev ? `${assetBase}${data.prev}` : "";
    const nextHref = data.next ? `${assetBase}${data.next}` : "";

    root.innerHTML = `
      <header class="topbar">
        <div class="topbar-inner">
          <a class="brand" href="${portalHref}">
            <span class="brand-badge">WFARM2114</span>
            <div>
              <span class="brand-title">Pr F. Van Bambeke — Animations + Voix d'Alex</span>
              <span class="brand-sub">Retour au portail des 14 chapitres</span>
            </div>
          </a>
          <div class="nav-actions">
            ${prevHref ? `<a class="nav-btn" href="${prevHref}">◀ Ch. précédent</a>` : ""}
            <a class="nav-btn" href="${portalHref}">☰ Portail</a>
            ${nextHref ? `<a class="nav-btn primary" href="${nextHref}">Ch. suivant ▶</a>` : ""}
            <button id="doneBtn" class="nav-btn done-toggle ${isDoneInit ? "is-done" : ""}" type="button">
              ${isDoneInit ? "✓ Maîtrisé" : "○ Marquer vu"}
            </button>
          </div>
        </div>
      </header>

      <main class="container">
        <section class="chapter-header">
          <div>
            <div class="chapter-kicker">Chapitre ${data.num} · ${data.dias} · Narration Voix d'Alex</div>
            <h1 class="chapter-title">${data.title}</h1>
            <p class="chapter-desc">${data.subtitle}</p>
          </div>
          <a class="podcast-link" href="${chapterMp3}" target="_blank" title="Ouvrir ou télécharger l'audio complet de ce chapitre">
            🎧 Audio complet du chapitre (MP3)
          </a>
        </section>

        <div class="scene-tabs" id="sceneTabs"></div>

        <section class="stage-grid" id="stageGrid">
          <div class="stage-card" id="stageCard">
            <div class="svg-viewport" id="svgViewport">
              <canvas class="fx-canvas" id="fxCanvas"></canvas>
              <div class="hud-top">
                <div class="hud-pill">
                  <span>WFARM2114 · Ch. ${data.num}</span>
                </div>
                <div class="hud-pill" id="hudVoicePill">
                  <span class="voice-wave" id="voiceWave"><span></span><span></span><span></span><span></span></span>
                  <span id="hudSceneLabel">Voix d'Alex prête</span>
                </div>
              </div>
              <div class="svg-layer" id="svgLayer"></div>
              <div class="subtitle-bar" id="subtitleBar">Clique sur ▶ Lecture pour lancer l'animation commentée par ta voix.</div>
            </div>

            <div class="audio-scrub-wrap" id="scrubWrap" title="Progression audio de l'étape">
              <div class="audio-scrub-fill" id="scrubFill"></div>
            </div>

            <div class="controls-bar">
              <div class="ctrl-group">
                <button class="ctrl-btn play-btn" id="playBtn" type="button">▶ Lecture + Voix</button>
                <button class="ctrl-btn" id="prevStepBtn" type="button">◀ Préc.</button>
                <button class="ctrl-btn" id="nextStepBtn" type="button">Suiv. ▶</button>
                <button class="ctrl-btn" id="replayBtn" type="button" title="Rejouer depuis l'étape 1">↺</button>
              </div>
              <div class="step-dots" id="stepDots"></div>
              <div class="ctrl-group">
                <button class="ctrl-btn voice-on" id="voiceToggleBtn" type="button" title="Activer/couper la voix d'Alex">🔊 Voix ON</button>
                <select class="speed-select" id="speedSelect" title="Vitesse de narration">
                  <option value="0.85">0,85×</option>
                  <option value="1" selected>1,0× Normal</option>
                  <option value="1.15">1,15×</option>
                  <option value="1.3">1,3×</option>
                </select>
                <button class="ctrl-btn" id="focusBtn" type="button" title="Mode Focus : masquer le panneau latéral">◫ Focus</button>
                <button class="ctrl-btn" id="fsBtn" type="button" title="Mode plein écran">⛶</button>
              </div>
            </div>
          </div>

          <aside class="explain-card">
            <div class="step-progress-bar"><div class="step-progress-fill" id="progressFill"></div></div>
            <div class="step-badge-row">
              <div class="step-badge" id="stepBadge">Étape 1</div>
              <div class="voice-status-pill" id="voiceStatusPill">🎙️ Voix Alex_FR</div>
            </div>
            <h2 class="step-heading" id="stepHeading"></h2>
            <p class="step-body" id="stepBody"></p>
            <div class="deep-box" id="whyBox" style="display:none;">
              <div style="font-weight:800;font-size:11.5px;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px;">🧠 Pour vraiment comprendre (pas à pas)</div>
              <div id="whyText"></div>
            </div>
            <div class="slide-fig-box" id="slideFigBox">
              <div class="slide-fig-head">
                <span>🔬 Diapo officielle du cours (cliquer pour agrandir)</span>
                <span id="slideFigBadge"></span>
              </div>
              <div class="slide-fig-img-wrap" id="slideFigWrap">
                <img id="slideFigImg" alt="Structure / schéma officiel du cours">
              </div>
              <div class="slide-fig-cap" id="slideFigCap"></div>
            </div>
            <div class="exam-box" id="examBox">
              <div class="exam-box-title">🎯 À retenir pour l'examen Van Bambeke</div>
              <div id="examText"></div>
            </div>
            <div class="audio-quick-box">
              <span id="audioTimeLabel">🎙️ Cliquez pour écouter cette étape</span>
              <button class="audio-replay-mini" id="speakStepBtn" type="button">🔊 Écouter l'étape</button>
            </div>
            <div class="kbd-hint">
              Raccourcis : <span class="kbd">←</span> <span class="kbd">→</span> étapes · <span class="kbd">Espace</span> lecture/pause · <span class="kbd">M</span> muet
            </div>
          </aside>
        </section>

        ${data.molTable ? `
        <section class="panel-box mol-section">
          <div class="mol-toolbar">
            <h3 class="panel-title" style="margin:0;">💊 Tableau complet des molécules — Structures, Cibles, Spectres &amp; Pièges</h3>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <input id="molSearch" type="search" placeholder="Filtrer une molécule, cible ou pathologie..." style="padding:6px 11px;border-radius:8px;border:1px solid var(--border-strong);font-size:12.5px;min-width:220px;">
              <button id="molBlurBtn" class="nav-btn" type="button" title="Flouter les colonnes pour te tester (cliquer une case pour révéler)">👁️ Mode test (flouter)</button>
            </div>
          </div>
          <div class="mol-table-wrap">
            <table id="molTable">
              <thead>
                <tr>
                  ${data.molTable.headers.map((h) => `<th>${h}</th>`).join("")}
                </tr>
              </thead>
              <tbody id="molTbody"></tbody>
            </table>
          </div>
        </section>
        ` : ""}

        <section class="bottom-grid">
          <div class="panel-box">
            <h3 class="panel-title">📋 L'essentiel en quelques mots (grille Van Bambeke)</h3>
            <div class="card7-grid" id="card7Grid"></div>
            ${data.mnemo ? `<div class="mnemo-box"><strong>💡 Moyen mnémotechnique :</strong> ${data.mnemo}</div>` : ""}
          </div>

          <div class="panel-box">
            <h3 class="panel-title">✅ Mini-Quiz Vrai / Faux (annales &amp; pièges)</h3>
            <div class="quiz-list" id="quizList"></div>
          </div>
        </section>
      </main>
      <div class="lightbox-overlay" id="figLightbox" title="Cliquer n'importe où pour fermer">
        <img id="figLightboxImg" alt="Zoom diapo cours">
        <div class="lightbox-cap" id="figLightboxCap"></div>
      </div>
    `;

    // Theme toolbar + Done button
    window.mountThemeToolbar(root.querySelector(".nav-actions"));
    const doneBtn = document.getElementById("doneBtn");
    doneBtn.addEventListener("click", () => {
      const nowDone = !doneBtn.classList.contains("is-done");
      setDone(data.id, nowDone);
      doneBtn.classList.toggle("is-done", nowDone);
      doneBtn.textContent = nowDone ? "✓ Maîtrisé" : "○ Marquer vu";
    });

    // Card 7
    document.getElementById("card7Grid").innerHTML = data.card7
      .map(([k, v]) => `<div class="card7-row"><div class="card7-key">${k}</div><div class="card7-val">${v}</div></div>`)
      .join("");

    // Optional Full Molecule Table (active recall + search)
    if (data.molTable && document.getElementById("molTbody")) {
      const molTableEl = document.getElementById("molTable");
      const molTbody = document.getElementById("molTbody");
      const molSearch = document.getElementById("molSearch");
      const molBlurBtn = document.getElementById("molBlurBtn");
      function renderMolRows() {
        const q = (molSearch.value || "").trim().toLowerCase();
        const rows = data.molTable.rows.filter((r) => !q || r.join(" ").toLowerCase().includes(q));
        molTbody.innerHTML = rows.map((r) => `
          <tr>
            ${r.map((cell, ci) => `<td class="${ci > 0 ? "blur-cell" : ""}">${cell}</td>`).join("")}
          </tr>
        `).join("");
      }
      molTbody.addEventListener("click", (e) => {
        const td = e.target.closest(".blur-cell");
        if (td) td.classList.toggle("revealed");
      });
      molSearch.addEventListener("input", renderMolRows);
      molBlurBtn.addEventListener("click", () => {
        const on = molTableEl.classList.toggle("blur-mode");
        molBlurBtn.textContent = on ? "👁️ Tout révéler" : "👁️ Mode test (flouter)";
        if (!on) molTbody.querySelectorAll(".revealed").forEach((c) => c.classList.remove("revealed"));
      });
      renderMolRows();
    }

    // Quiz (supports both QCM opts[] and Vrai/Faux)
    const quizList = document.getElementById("quizList");
    quizList.innerHTML = data.quiz.map((item, idx) => {
      if (Array.isArray(item.opts)) {
        return `
      <div class="quiz-item" data-q="${idx}">
        <div class="quiz-q">${idx + 1}. ${item.q}</div>
        <div class="quiz-btns" style="flex-direction:column;align-items:stretch;">
          ${item.opts.map((opt, oi) => `<button class="quiz-btn" type="button" data-idx="${oi}" style="text-align:left;">${String.fromCharCode(65 + oi)}. ${opt}</button>`).join("")}
        </div>
        <div class="quiz-exp"></div>
      </div>
    `;
      }
      return `
      <div class="quiz-item" data-q="${idx}">
        <div class="quiz-q">${idx + 1}. ${item.q}</div>
        <div class="quiz-btns">
          <button class="quiz-btn" type="button" data-val="true">Vrai</button>
          <button class="quiz-btn" type="button" data-val="false">Faux</button>
        </div>
        <div class="quiz-exp"></div>
      </div>
    `;
    }).join("");

    quizList.querySelectorAll(".quiz-item").forEach((el) => {
      const item = data.quiz[Number(el.dataset.q)];
      const expEl = el.querySelector(".quiz-exp");
      const btns = el.querySelectorAll(".quiz-btn");
      btns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const ok = Array.isArray(item.opts)
            ? Number(btn.dataset.idx) === item.ans
            : (btn.dataset.val === "true") === item.ans;
          btns.forEach((b) => b.classList.remove("selected-ok", "selected-ko"));
          btn.classList.add(ok ? "selected-ok" : "selected-ko");
          expEl.className = "quiz-exp show " + (ok ? "ok" : "ko");
          expEl.innerHTML = `<strong>${ok ? "Exact !" : "Attention :"}</strong> ${item.exp}`;
        });
      });
    });

    // Particle canvas engine
    const fx = createParticleEngine(document.getElementById("fxCanvas"));
    window.fxBurst = function (svg, svgX, svgY, colorHex) {
      if (!svg) return fx.triggerBurst(colorHex);
      const vb = svg.viewBox && svg.viewBox.baseVal;
      const vw = (vb && vb.width) || 840;
      const vh = (vb && vb.height) || 420;
      const nx = Math.max(0.05, Math.min(0.95, svgX / vw));
      const ny = Math.max(0.08, Math.min(0.86, (svgY / vh) * 0.88));
      fx.triggerBurst(colorHex || "#22d3ee", nx, ny);
    };

    // State & Audio
    let sceneIdx = 0;
    let stepIdx = 0;
    let isPlaying = false;
    let voiceEnabled = true;
    let fallbackTimer = null;
    const audio = new Audio();
    audio.preload = "auto";

    const tabsEl = document.getElementById("sceneTabs");
    const svgLayer = document.getElementById("svgLayer");
    const dotsEl = document.getElementById("stepDots");
    const playBtn = document.getElementById("playBtn");
    const prevBtn = document.getElementById("prevStepBtn");
    const nextBtn = document.getElementById("nextStepBtn");
    const replayBtn = document.getElementById("replayBtn");
    const voiceToggleBtn = document.getElementById("voiceToggleBtn");
    const speakStepBtn = document.getElementById("speakStepBtn");
    const speedSel = document.getElementById("speedSelect");
    const fsBtn = document.getElementById("fsBtn");
    const stageCard = document.getElementById("stageCard");
    const progressFill = document.getElementById("progressFill");
    const scrubFill = document.getElementById("scrubFill");
    const scrubWrap = document.getElementById("scrubWrap");
    const stepBadge = document.getElementById("stepBadge");
    const stepHeading = document.getElementById("stepHeading");
    const stepBody = document.getElementById("stepBody");
    const examBox = document.getElementById("examBox");
    const examText = document.getElementById("examText");
    const whyBox = document.getElementById("whyBox");
    const whyText = document.getElementById("whyText");
    const slideFigBox = document.getElementById("slideFigBox");
    const slideFigWrap = document.getElementById("slideFigWrap");
    const slideFigImg = document.getElementById("slideFigImg");
    const slideFigCap = document.getElementById("slideFigCap");
    const slideFigBadge = document.getElementById("slideFigBadge");
    const figLightbox = document.getElementById("figLightbox");
    const figLightboxImg = document.getElementById("figLightboxImg");
    const figLightboxCap = document.getElementById("figLightboxCap");
    if (slideFigWrap && figLightbox) {
      slideFigWrap.addEventListener("click", () => {
        figLightboxImg.src = slideFigImg.src;
        figLightboxCap.textContent = slideFigCap.textContent;
        figLightbox.classList.add("open");
      });
      figLightbox.addEventListener("click", () => figLightbox.classList.remove("open"));
    }
    const subtitleBar = document.getElementById("subtitleBar");
    const voiceWave = document.getElementById("voiceWave");
    const hudSceneLabel = document.getElementById("hudSceneLabel");
    const audioTimeLabel = document.getElementById("audioTimeLabel");

    const colorMap = { red: "#f87171", orange: "#fb923c", green: "#34d399", purple: "#a78bfa", blue: "#22d3ee" };

    function audioPathFor(sIdx, stIdx) {
      return `${assetBase}audio/${data.id}_s${sIdx}_e${stIdx}.mp3`;
    }

    function stripHtml(html) {
      const tmp = document.createElement("div");
      tmp.innerHTML = html || "";
      return (tmp.textContent || tmp.innerText || "").trim();
    }

    function clearTimers() {
      if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
    }

    function setSpeakingUI(speaking) {
      voiceWave.classList.toggle("speaking", speaking);
      hudSceneLabel.textContent = speaking
        ? `🎙️ Voix d'Alex · Scène ${sceneIdx + 1}/${data.scenes.length}`
        : `Scène ${sceneIdx + 1}/${data.scenes.length} · Étape ${stepIdx + 1}/${data.scenes[sceneIdx].steps.length}`;
    }

    function stopPlayback() {
      clearTimers();
      isPlaying = false;
      audio.pause();
      setSpeakingUI(false);
      playBtn.classList.remove("playing");
      playBtn.textContent = "▶ Lecture + Voix";
    }

    function advanceAfterStep() {
      if (!isPlaying) return;
      const curSc = data.scenes[sceneIdx];
      if (stepIdx < curSc.steps.length - 1) {
        goStep(stepIdx + 1, true);
      } else if (sceneIdx < data.scenes.length - 1) {
        loadScene(sceneIdx + 1, true);
      } else {
        stopPlayback();
        audioTimeLabel.textContent = "✅ Chapitre terminé !";
      }
    }

    function playCurrentStepAudio(autoAdvance) {
      clearTimers();
      audio.pause();
      scrubFill.style.width = "0%";
      const rate = Number(speedSel.value) || 1;
      audio.playbackRate = rate;

      if (!voiceEnabled) {
        setSpeakingUI(false);
        audioTimeLabel.textContent = "🔇 Mode muet (animation seule)";
        if (autoAdvance) {
          fallbackTimer = setTimeout(advanceAfterStep, Math.round(5200 / rate));
        }
        return;
      }

      const src = audioPathFor(sceneIdx, stepIdx);
      audio.src = src;
      audio.currentTime = 0;

      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          setSpeakingUI(true);
          audioTimeLabel.textContent = "🎙️ Lecture de ta voix en cours…";
        }).catch(() => {
          setSpeakingUI(false);
          audioTimeLabel.textContent = "🎙️ Clique sur « Écouter l'étape » pour lancer l'audio";
          if (autoAdvance) {
            fallbackTimer = setTimeout(advanceAfterStep, Math.round(5500 / rate));
          }
        });
      }
    }

    audio.addEventListener("timeupdate", () => {
      if (audio.duration && isFinite(audio.duration)) {
        const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
        scrubFill.style.width = pct + "%";
        audioTimeLabel.textContent = `🎙️ Voix d'Alex : ${audio.currentTime.toFixed(1)}s / ${audio.duration.toFixed(1)}s`;
      }
    });

    audio.addEventListener("ended", () => {
      setSpeakingUI(false);
      scrubFill.style.width = "100%";
      if (isPlaying) {
        clearTimers();
        fallbackTimer = setTimeout(advanceAfterStep, 750);
      } else {
        audioTimeLabel.textContent = "✓ Étape écoutée";
      }
    });

    audio.addEventListener("error", () => {
      setSpeakingUI(false);
      audioTimeLabel.textContent = "ℹ️ Audio non trouvé pour cette étape";
      if (isPlaying) {
        clearTimers();
        fallbackTimer = setTimeout(advanceAfterStep, 5000);
      }
    });

    scrubWrap.addEventListener("click", (e) => {
      if (!audio.duration || !isFinite(audio.duration)) return;
      const r = scrubWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      audio.currentTime = ratio * audio.duration;
    });

    function startPlayback() {
      const curSc = data.scenes[sceneIdx];
      if (stepIdx >= curSc.steps.length - 1 && sceneIdx >= data.scenes.length - 1 && audio.ended) {
        loadScene(0, false);
      }
      isPlaying = true;
      playBtn.classList.add("playing");
      playBtn.textContent = "⏸ Pause";
      playCurrentStepAudio(true);
    }

    function renderTabs() {
      tabsEl.innerHTML = data.scenes.map((sc, i) => `
        <button class="scene-tab ${i === sceneIdx ? "active" : ""}" type="button" data-i="${i}">
          <span class="tab-num">${i + 1}</span> ${sc.tabTitle}
        </button>
      `).join("");
      tabsEl.querySelectorAll(".scene-tab").forEach((b) => {
        b.addEventListener("click", () => {
          stopPlayback();
          loadScene(Number(b.dataset.i), false);
        });
      });
    }

    function loadScene(idx, autoPlayNow) {
      clearTimers();
      audio.pause();
      sceneIdx = idx;
      stepIdx = 0;
      renderTabs();
      const sc = data.scenes[sceneIdx];
      svgLayer.innerHTML = sc.svg;
      const svg = svgLayer.querySelector("svg");
      if (svg) applyCinematicTheme(svg);

      dotsEl.innerHTML = sc.steps.map((_, i) => `<button class="step-dot" type="button" data-s="${i}">${i + 1}</button>`).join("");
      dotsEl.querySelectorAll(".step-dot").forEach((b) => {
        b.addEventListener("click", () => {
          const wasPlaying = isPlaying;
          goStep(Number(b.dataset.s), wasPlaying || voiceEnabled);
        });
      });
      goStep(0, !!autoPlayNow);
    }

    function goStep(idx, speakNow) {
      const sc = data.scenes[sceneIdx];
      stepIdx = Math.max(0, Math.min(idx, sc.steps.length - 1));
      const st = sc.steps[stepIdx];
      const svg = svgLayer.querySelector("svg");
      if (svg) {
        svg.setAttribute("data-step", String(stepIdx));
        if (typeof sc.reset === "function") sc.reset(svg);
        if (typeof st.apply === "function") st.apply(svg);
        // Anime les courbes dessinées quand elles deviennent visibles
        svg.querySelectorAll("path[fill='none']").forEach((p) => {
          const parent = p.closest("g");
          if (parent && parent.style.opacity === "1") {
            p.classList.remove("curve-draw");
            void p.offsetWidth;
            p.classList.add("curve-draw");
          }
        });
      }

      // Déclenche un effet particulaire lumineux thématique (ciblé si st.fx défini)
      if (st.fx && Array.isArray(st.fx)) {
        window.fxBurst(svg, st.fx[0], st.fx[1], colorMap[st.color] || "#22d3ee");
      } else {
        fx.triggerBurst(colorMap[st.color] || "#22d3ee");
      }

      progressFill.style.width = `${((stepIdx + 1) / sc.steps.length) * 100}%`;
      stepBadge.className = "step-badge " + (st.color || "");
      stepBadge.textContent = `Étape ${stepIdx + 1} / ${sc.steps.length}${st.badge ? " · " + st.badge : ""}`;
      stepHeading.textContent = st.title;
      stepBody.innerHTML = st.text;
      subtitleBar.textContent = st.subtitle || stripHtml(st.text);

      if (st.why) {
        whyBox.style.display = "block";
        whyText.innerHTML = st.why;
      } else {
        whyBox.style.display = "none";
      }

      if (st.slideImg) {
        slideFigImg.src = `${assetBase}${st.slideImg}`;
        slideFigCap.textContent = st.slideCaption || "";
        slideFigBadge.textContent = st.slideDia || "";
        slideFigBox.classList.add("show");
      } else {
        slideFigBox.classList.remove("show");
      }

      if (st.examNote) {
        examBox.style.display = "block";
        examText.innerHTML = st.examNote;
      } else {
        examBox.style.display = "none";
      }

      prevBtn.disabled = stepIdx === 0 && sceneIdx === 0;
      nextBtn.disabled = stepIdx === sc.steps.length - 1 && sceneIdx === data.scenes.length - 1;

      dotsEl.querySelectorAll(".step-dot").forEach((b, i) => {
        b.classList.toggle("active", i === stepIdx);
        b.classList.toggle("visited", i < stepIdx);
      });

      if (speakNow) {
        playCurrentStepAudio(isPlaying);
      } else {
        setSpeakingUI(false);
        scrubFill.style.width = "0%";
        audioTimeLabel.textContent = "🎙️ Cliquez sur ▶ Lecture ou « Écouter »";
      }
    }

    playBtn.addEventListener("click", () => { if (isPlaying) stopPlayback(); else startPlayback(); });
    speakStepBtn.addEventListener("click", () => {
      voiceEnabled = true;
      voiceToggleBtn.className = "ctrl-btn voice-on";
      voiceToggleBtn.textContent = "🔊 Voix ON";
      playCurrentStepAudio(isPlaying);
    });
    prevBtn.addEventListener("click", () => {
      if (stepIdx > 0) goStep(stepIdx - 1, isPlaying || voiceEnabled);
      else if (sceneIdx > 0) {
        const prevSc = data.scenes[sceneIdx - 1];
        loadScene(sceneIdx - 1, false);
        goStep(prevSc.steps.length - 1, isPlaying || voiceEnabled);
      }
    });
    nextBtn.addEventListener("click", () => {
      const curSc = data.scenes[sceneIdx];
      if (stepIdx < curSc.steps.length - 1) goStep(stepIdx + 1, isPlaying || voiceEnabled);
      else if (sceneIdx < data.scenes.length - 1) loadScene(sceneIdx + 1, isPlaying || voiceEnabled);
    });
    replayBtn.addEventListener("click", () => {
      stopPlayback();
      loadScene(sceneIdx, false);
      startPlayback();
    });
    voiceToggleBtn.addEventListener("click", () => {
      voiceEnabled = !voiceEnabled;
      voiceToggleBtn.className = "ctrl-btn " + (voiceEnabled ? "voice-on" : "voice-off");
      voiceToggleBtn.textContent = voiceEnabled ? "🔊 Voix ON" : "🔇 Muet";
      if (!voiceEnabled) {
        audio.pause();
        setSpeakingUI(false);
      } else if (isPlaying) {
        playCurrentStepAudio(true);
      }
    });
    speedSel.addEventListener("change", () => {
      audio.playbackRate = Number(speedSel.value) || 1;
    });
    const focusBtn = document.getElementById("focusBtn");
    const stageGrid = document.getElementById("stageGrid");
    focusBtn.addEventListener("click", () => {
      const on = stageGrid.classList.toggle("focus-mode");
      focusBtn.classList.toggle("active-toggle", on);
      setTimeout(() => fx.resize(), 80);
    });
    fsBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) stageCard.requestFullscreen && stageCard.requestFullscreen();
      else document.exitFullscreen && document.exitFullscreen();
    });
    document.addEventListener("fullscreenchange", () => setTimeout(() => fx.resize(), 120));

    document.addEventListener("keydown", (e) => {
      if (e.target && ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.code === "ArrowRight") nextBtn.click();
      else if (e.code === "ArrowLeft") prevBtn.click();
      else if (e.code === "Space") { e.preventDefault(); playBtn.click(); }
      else if (e.key === "m" || e.key === "M") voiceToggleBtn.click();
    });

    loadScene(0, false);
  };

  window.getDoneMapVB = getDoneMap;
})();

/* === WFARM2114 ANIMATION STYLE SWITCHER (A/B/E/H) START === */
(function () {
  const ANIM_STYLE_KEY = "wfarm2114_anim_style_v1";
  const STYLES = [
    { id: "cinema", label: "🎬 Cinéma", title: "Style sombre original" },
    { id: "A", label: "🩺 Style A (Blanc)", title: "Manuel Médical Clair — fond blanc pur" },
    { id: "B", label: "📒 Style B (Crème)", title: "Papier Crème / GoodNotes — anti-fatigue" },
    { id: "E", label: "🌿 Style E (Sauge)", title: "Sauge Apaisante — vert très doux" },
    { id: "H", label: "🌊 Style H (Nordique)", title: "Bleu Nordique Soir — velouté sans noir pur" },
  ];

  const LIGHT_PALETTES = {
    A: {
      bg: "#ffffff", card: "#f8fafc", cardStroke: "#94a3b8",
      blueBg: "#eff6ff", blueBd: "#2563eb", blueTxt: "#1e3a8a",
      greenBg: "#ecfdf5", greenBd: "#16a34a", greenTxt: "#166534",
      amberBg: "#fffbeb", amberBd: "#d97706", amberTxt: "#92400e",
      redBg: "#fef2f2", redBd: "#dc2626", redTxt: "#991b1b",
      purpleBg: "#f5f3ff", purpleBd: "#7c3aed", purpleTxt: "#5b21b6",
      ink: "#0f172a", muted: "#475569",
    },
    B: {
      bg: "#fffdf7", card: "#fdf6e7", cardStroke: "#cbb894",
      blueBg: "#eaf4fb", blueBd: "#0369a1", blueTxt: "#0c4a6e",
      greenBg: "#e9f7ef", greenBd: "#059669", greenTxt: "#065f46",
      amberBg: "#fef3d6", amberBd: "#d97706", amberTxt: "#92400e",
      redBg: "#fdecec", redBd: "#e11d48", redTxt: "#881337",
      purpleBg: "#f3eef9", purpleBd: "#7c3aed", purpleTxt: "#4c1d95",
      ink: "#292524", muted: "#57534e",
    },
    E: {
      bg: "#f4f8f5", card: "#e8f0ea", cardStroke: "#8fb39b",
      blueBg: "#e6f2f0", blueBd: "#0f766e", blueTxt: "#134e4a",
      greenBg: "#dcf2e3", greenBd: "#2d6a4f", greenTxt: "#1b4332",
      amberBg: "#faf1df", amberBd: "#bc6c25", amberTxt: "#7c470b",
      redBg: "#f9e8e6", redBd: "#c44536", redTxt: "#7f1d1d",
      purpleBg: "#eeeaf6", purpleBd: "#6d597a", purpleTxt: "#3b2847",
      ink: "#1b4332", muted: "#406352",
    },
  };

  function getSavedStyle() {
    try { return localStorage.getItem(ANIM_STYLE_KEY) || "cinema"; }
    catch (_) { return "cinema"; }
  }
  function saveStyle(id) {
    try { localStorage.setItem(ANIM_STYLE_KEY, id); } catch (_) {}
  }

  function snapshotSvg(svg) {
    if (!svg || svg.dataset.animSnap === "1") return;
    svg.dataset.animSnap = "1";
    svg.querySelectorAll("rect, circle, ellipse, polygon, path, line, text, tspan").forEach((el) => {
      el.dataset.cFill = el.getAttribute("fill") || "";
      el.dataset.cStroke = el.getAttribute("stroke") || "";
      el.dataset.cFilter = el.getAttribute("filter") || "";
    });
  }

  function isDarkHex(c) {
    const m = (c || "").trim().toLowerCase();
    if (!m || m === "none" || m === "transparent") return false;
    if (m.startsWith("rgba(")) {
      const nums = m.match(/[\d.]+/g);
      if (nums && nums.length >= 3) {
        const lum = 0.299 * +nums[0] + 0.587 * +nums[1] + 0.114 * +nums[2];
        return lum < 120;
      }
    }
    if (m.startsWith("#") && (m.length === 7 || m.length === 4)) {
      let hex = m.slice(1);
      if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
      const r = parseInt(hex.slice(0,2),16), g = parseInt(hex.slice(2,4),16), b = parseInt(hex.slice(4,6),16);
      return (0.299*r + 0.587*g + 0.114*b) < 125;
    }
    return false;
  }

  function classifyHue(c) {
    const m = (c || "").trim().toLowerCase();
    if (!m) return "neutral";
    let r = 128, g = 128, b = 128;
    if (m.startsWith("#") && (m.length === 7 || m.length === 4)) {
      let hex = m.slice(1);
      if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
      r = parseInt(hex.slice(0,2),16); g = parseInt(hex.slice(2,4),16); b = parseInt(hex.slice(4,6),16);
    } else if (m.startsWith("rgb")) {
      const nums = m.match(/[\d.]+/g);
      if (nums && nums.length >= 3) { r = +nums[0]; g = +nums[1]; b = +nums[2]; }
    } else return "neutral";
    const max = Math.max(r,g,b), min = Math.min(r,g,b);
    if (max - min < 22) return "neutral";
    if (r >= g && r >= b) {
      if (g > b + 35) return "amber";
      if (b > g + 25) return "purple";
      return "red";
    }
    if (g >= r && g >= b) return "green";
    if (b >= r && b >= g) {
      if (r > g + 20) return "purple";
      return "blue";
    }
    return "neutral";
  }

  function applyAnimStyleToSvg(svg, styleId) {
    if (!svg) return;
    snapshotSvg(svg);

    // Restore original snapshot first
    svg.querySelectorAll("[data-c-fill]").forEach((el) => {
      if (el.dataset.cFill) el.setAttribute("fill", el.dataset.cFill);
      else el.removeAttribute("fill");
      if (el.dataset.cStroke) el.setAttribute("stroke", el.dataset.cStroke);
      else el.removeAttribute("stroke");
      if (el.dataset.cFilter) el.setAttribute("filter", el.dataset.cFilter);
      else el.removeAttribute("filter");
    });

    if (styleId === "cinema") return;

    if (styleId === "H") {
      // Style H: Bleu Nordique Soir (velouté, sans noir pur)
      svg.querySelectorAll("rect, circle, ellipse, polygon, path").forEach((el, idx) => {
        const f = (el.dataset.cFill || "").toLowerCase();
        const w = parseFloat(el.getAttribute("width") || "0");
        if (el.tagName.toLowerCase() === "rect" && w >= 780 && idx <= 2) {
          el.setAttribute("fill", "#28374d");
          return;
        }
        if (f === "#0f172a" || f === "#1e293b" || f.startsWith("rgba(11, 22, 41") || f.startsWith("rgba(15, 29, 52")) {
          el.setAttribute("fill", "#334763");
        }
        el.removeAttribute("filter");
      });
      svg.querySelectorAll("text, tspan").forEach((el) => {
        const f = (el.dataset.cFill || "").toLowerCase();
        if (f === "#f8fafc" || f === "#e2e8f0" || f === "#ffffff") {
          el.setAttribute("fill", "#f3efe6");
        }
      });
      return;
    }

    // Styles clairs A, B, E
    const pal = LIGHT_PALETTES[styleId];
    if (!pal) return;

    svg.querySelectorAll("rect, circle, ellipse, polygon, path, line").forEach((el, idx) => {
      const tag = el.tagName.toLowerCase();
      const f = el.dataset.cFill || "";
      const s = el.dataset.cStroke || "";
      const w = parseFloat(el.getAttribute("width") || "0");
      el.removeAttribute("filter");

      if (tag === "rect" && w >= 780 && idx <= 2) {
        el.setAttribute("fill", pal.bg);
        return;
      }
      if (f && f !== "none" && isDarkHex(f)) {
        const hue = classifyHue(f);
        if (hue === "blue") el.setAttribute("fill", pal.blueBg);
        else if (hue === "green") el.setAttribute("fill", pal.greenBg);
        else if (hue === "amber") el.setAttribute("fill", pal.amberBg);
        else if (hue === "red") el.setAttribute("fill", pal.redBg);
        else if (hue === "purple") el.setAttribute("fill", pal.purpleBg);
        else el.setAttribute("fill", pal.card);
      }
      if (s && s !== "none") {
        const hue = classifyHue(s);
        if (hue === "blue") el.setAttribute("stroke", pal.blueBd);
        else if (hue === "green") el.setAttribute("stroke", pal.greenBd);
        else if (hue === "amber") el.setAttribute("stroke", pal.amberBd);
        else if (hue === "red") el.setAttribute("stroke", pal.redBd);
        else if (hue === "purple") el.setAttribute("stroke", pal.purpleBd);
        else el.setAttribute("stroke", pal.cardStroke);
      }
    });

    svg.querySelectorAll("text, tspan").forEach((el) => {
      const f = el.dataset.cFill || "";
      if (!f || !isDarkHex(f)) {
        const hue = classifyHue(f);
        if (hue === "blue") el.setAttribute("fill", pal.blueTxt);
        else if (hue === "green") el.setAttribute("fill", pal.greenTxt);
        else if (hue === "amber") el.setAttribute("fill", pal.amberTxt);
        else if (hue === "red") el.setAttribute("fill", pal.redTxt);
        else if (hue === "purple") el.setAttribute("fill", pal.purpleTxt);
        else el.setAttribute("fill", pal.ink);
      }
    });
  }

  function applyGlobalStyle(styleId) {
    document.documentElement.setAttribute("data-anim-style", styleId);
    saveStyle(styleId);
    document.querySelectorAll(".anim-style-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.animStyle === styleId);
    });
    document.querySelectorAll("#svgLayer svg, .stage-viewport svg").forEach((svg) => {
      applyAnimStyleToSvg(svg, styleId);
    });
  }

  function mountAnimStyleSwitcher() {
    const stageCard = document.getElementById("stageCard");
    if (!stageCard || stageCard.querySelector(".anim-style-bar")) return;
    const bar = document.createElement("div");
    bar.className = "anim-style-bar";
    bar.innerHTML = `<span class="anim-style-label">🎨 Style d'animation :</span>` +
      STYLES.map((s) => `<button type="button" class="anim-style-btn" data-anim-style="${s.id}" title="${s.title}">${s.label}</button>`).join("");
    stageCard.prepend(bar);
    bar.addEventListener("click", (e) => {
      const btn = e.target.closest(".anim-style-btn");
      if (btn) applyGlobalStyle(btn.dataset.animStyle);
    });

    const svgLayer = document.getElementById("svgLayer");
    if (svgLayer) {
      const obs = new MutationObserver(() => {
        const st = getSavedStyle();
        svgLayer.querySelectorAll("svg").forEach((svg) => applyAnimStyleToSvg(svg, st));
      });
      obs.observe(svgLayer, { childList: true, subtree: true });
    }

    applyGlobalStyle(getSavedStyle());
  }

  function boot() {
    mountAnimStyleSwitcher();
    setTimeout(mountAnimStyleSwitcher, 120);
    setTimeout(mountAnimStyleSwitcher, 500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
/* === WFARM2114 ANIMATION STYLE SWITCHER (A/B/E/H) END === */
