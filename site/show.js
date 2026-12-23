(function () {
  const $ = (id) => document.getElementById(id);
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sorte = (a, b) => a + Math.random() * (b - a);
  const semParenteses = (n) => n.replace(/\s*\(.*\)\s*/, "").trim();
  let bilhete;

  // ── partículas ─────────────────────────────────────────────
  const tela = $("tela");
  const c = tela.getContext("2d");
  let L, A, bichos = [], flocos = [], vento = 0, nevasca = 0;
  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    L = innerWidth; A = innerHeight;
    tela.width = L * dpr; tela.height = A * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!$("festa").hidden) ajustarNome();
  }
  const floco = () => ({ x: sorte(0, L), y: sorte(-A, A), r: sorte(1, 3.6), v: sorte(24, 70), f: sorte(0, 6) });

  const CORES = ["#ffe600", "#fff", "#ff8a00", "#00a651", "#ff2d43"];
  function estourar(x, y, forca) {
    if (calmo) forca *= 0.5;
    bichos.push({ t: "bola", x, y, vx: 0, vy: 0, r: 190 * forca, vida: 0.55, total: 0.55 });
    for (let i = 0; i < 3 * forca; i++) bichos.push({ t: "anel", x, y, vx: 0, vy: 0, r: (300 + i * 260) * forca, vida: 0.7 + i * 0.15, total: 0.7 + i * 0.15 });
    for (let i = 0; i < 110 * forca; i++) {
      const a = sorte(0, 6.283), v = sorte(100, 1000) * Math.sqrt(forca), vida = sorte(0.6, 1.9);
      bichos.push({ t: Math.random() < 0.5 ? "faisca" : "papel", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, r: sorte(4, 11), g: sorte(0, 6), cor: CORES[i % 5], vida, total: vida });
    }
    for (let i = 0; i < 14 * forca; i++) {
      const a = sorte(0, 6.283), v = sorte(30, 260), vida = sorte(0.8, 1.7);
      bichos.push({ t: "fumaca", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: sorte(24, 70) * forca, vida, total: vida });
    }
    if (bichos.length > 700) bichos.splice(0, bichos.length - 700);
  }

  let antes = performance.now();
  function quadro(agora) {
    const dt = Math.min((agora - antes) / 1000, 0.05);
    antes = agora;
    c.clearRect(0, 0, L, A);
    for (const p of bichos) {
      const k = p.vida / p.total; // 1 → 0
      if (p.t === "fumaca") {
        c.globalAlpha = k * 0.25; c.fillStyle = "#2a1418";
        c.beginPath(); c.arc(p.x, p.y, p.r * (1.7 - k), 0, 7); c.fill();
      } else if (p.t === "bola") {
        const r = p.r * (1.5 - k), g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, "#fff"); g.addColorStop(0.35, "#ffe600"); g.addColorStop(0.7, "#ff6a00"); g.addColorStop(1, "#ff6a0000");
        c.globalAlpha = k; c.fillStyle = g;
        c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill();
      } else if (p.t === "anel") {
        c.globalAlpha = k; c.strokeStyle = "#fff"; c.lineWidth = 16 * k;
        c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k * k), 0, 7); c.stroke();
      } else if (p.t === "faisca") {
        c.globalAlpha = k; c.strokeStyle = p.cor; c.lineWidth = p.r / 2.5;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); c.stroke();
      } else {
        c.globalAlpha = Math.min(1, k * 2); c.fillStyle = p.cor;
        c.save(); c.translate(p.x, p.y); c.rotate(p.g + p.vida * 7); c.scale(1, Math.cos(p.vida * 11));
        c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); c.restore();
      }
      p.vida -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt;
      if (p.t === "faisca" || p.t === "papel") p.vy += 620 * dt;
    }
    bichos = bichos.filter((p) => p.vida > 0);

    const quantos = nevasca ? 240 : 80;
    while (flocos.length < quantos) flocos.push(floco());
    if (flocos.length > quantos) flocos.length = quantos;
    vento += ((nevasca ? Math.sin(agora / 900) * 420 : 12) - vento) * dt * 2;
    c.fillStyle = "#fff"; c.globalAlpha = 0.9;
    c.beginPath();
    for (const f of flocos) {
      f.y += f.v * (nevasca ? 5 : 1) * dt;
      f.x += (vento + Math.sin(agora / 800 + f.f) * 14) * dt;
      if (f.y > A + 5) { f.y = -5; f.x = sorte(0, L); }
      if (f.x > L + 5) f.x = -5; else if (f.x < -5) f.x = L + 5;
      const r = f.r * (nevasca ? 1.5 : 1);
      c.moveTo(f.x + r, f.y); c.arc(f.x, f.y, r, 0, 7);
    }
    c.fill();
    c.globalAlpha = 1;
    requestAnimationFrame(quadro);
  }

  // ── bagunça ────────────────────────────────────────────────
  function sacudir(forca, dur) {
    if (calmo) return;
    const q = [];
    for (let i = 0; i < 14; i++) {
      const f = forca * (1 - i / 14);
      q.push({ transform: `translate(${sorte(-f, f)}px, ${sorte(-f, f)}px) rotate(${sorte(-f, f) / 12}deg) scale(1.03)` });
    }
    q.push({ transform: "none" });
    $("palco").animate(q, { duration: dur });
  }
  function clarao() {
    if (!calmo) $("clarao").animate([{ opacity: 1 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 900, easing: "ease-out" });
  }

  const FRASES = ["Com passas!!!", "É pavê ou pacumê?", "Tung tung tung Natal", "Brr brr panetone", "+9999 de aura", "Tralalero trenó lá lá", "O peru tá solto!", "Chama o SAMU", "Duendes em greve", "Renas sem freio"];
  let fila = 0, voltas = 0;
  function gritar() {
    const el = document.createElement("div");
    const n = fila++;
    // Alterna de lado para nunca tampar o nome.
    el.className = `grito c${n % 3} ${n % 2 ? "baixo" : "cima"}`;
    el.textContent = FRASES[n % FRASES.length];
    $("voadores").append(el);
    const g = sorte(-5, 5);
    const base = (s, r) => `scale(${s}) rotate(${r}deg)`;
    el.animate(calmo ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: base(4, g * 5), opacity: 0 }, { transform: base(1, g), opacity: 1 }], { duration: calmo ? 200 : 180, fill: "both", easing: "ease-in" });
    setTimeout(() => el.remove(), 1500);
  }
  function arremessar() {
    if (calmo) return;
    const el = document.createElement("div");
    el.className = "voa";
    el.innerHTML = voltas++ % 2 ? Arte.panetone : Arte.peru;
    $("voadores").append(el);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const y = Math.random() < 0.5 ? sorte(0.02, 0.16) : sorte(0.72, 0.84);
    const x0 = dir > 0 ? -200 : L + 40, x1 = dir > 0 ? L + 40 : -200;
    el.animate(
      [{ transform: `translate(${x0}px, ${y * A}px) rotate(0)` }, { transform: `translate(${x1}px, ${(y + sorte(-0.06, 0.06)) * A}px) rotate(${dir * 900}deg)` }],
      { duration: sorte(900, 1500) }
    ).onfinish = () => el.remove();
  }

  // ── nome dentro da estrela ─────────────────────────────────
  function pontas(n, fora, dentro) {
    return Array.from({ length: n * 2 }, (_, i) => {
      const r = i % 2 ? dentro : fora, a = (i * Math.PI) / n;
      return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
    }).join(" ");
  }
  function ajustarNome() {
    const nome = $("nome"), tam = $("estrela").offsetWidth;
    let px = tam * 0.24;
    do nome.style.fontSize = px + "px";
    while ((nome.offsetWidth > tam * 0.72 || nome.offsetHeight > tam * 0.44) && (px *= 0.95) > 14);
  }

  // ── roteiro ────────────────────────────────────────────────
  let agenda = [];
  const daqui = (ms, f) => agenda.push(setTimeout(f, ms));
  const cena = (n) => (document.body.dataset.cena = n);
  const numero = (n) => { cena(n); $("numero").textContent = n; };

  function comecar() {
    agenda.forEach(clearTimeout);
    agenda = [];
    $("festa").hidden = $("controles").hidden = true;
    $("voadores").textContent = "";
    document.body.classList.remove("calma");
    bichos = []; nevasca = 0;
    try { Som.tocar(); } catch (e) { console.warn("Sem áudio:", e); } // sem som, o nome aparece igual
    numero("3");
    daqui(1000, () => { numero("2"); sacudir(7, 900); });
    daqui(2000, () => { numero("1"); sacudir(18, 1000); });
    daqui(Som.BUM * 1000, explodir);
  }

  function explodir() {
    $("numero").textContent = "";
    cena("festa");
    $("nome").textContent = semParenteses(bilhete.para).split(" ").join("\n");
    $("nome").style.whiteSpace = "pre";
    $("apelido").textContent = (bilhete.para.match(/\(.*\)/) || [""])[0];
    $("festa").hidden = false;
    ajustarNome();
    nevasca = 1;
    clarao();
    sacudir(46, 1300);
    estourar(L / 2, A / 2, 1.8);
    if (navigator.vibrate) navigator.vibrate([500, 80, 200, 60, 200, 60, 400]);
    daqui(150, () => estourar(L * 0.2, A * 0.25, 1));
    daqui(400, () => { estourar(L * 0.82, A * 0.7, 1.1); sacudir(26, 700); });

    const fim = 24500;
    for (let t = 1500; t < fim; t += 1700) daqui(t, gritar);
    for (let t = 1000; t < fim; t += 900) daqui(t, arremessar);
    for (let t = 1300; t < fim; t += sorte(800, 1500))
      daqui(t, () => { estourar(sorte(0, L), Math.random() < 0.5 ? sorte(0, A * 0.22) : sorte(A * 0.8, A), sorte(0.5, 0.9)); sacudir(9, 350); });
    daqui(4000, () => ($("controles").hidden = false));
    daqui(fim, () => { nevasca = 0; document.body.classList.add("calma"); });
  }

  // ── abertura do link ───────────────────────────────────────
  function mostrar(saudacao, titulo, recado) {
    $("saudacao").textContent = saudacao;
    $("quem").textContent = titulo;
    $("recado").textContent = recado;
  }

  async function abrirLink() {
    const codigo = decodeURIComponent(location.hash.slice(1)).trim();
    if (!codigo) return mostrar("Amigo secreto da família", "Cadê o link?", "Cada pessoa tem um link só seu. Abra o que você recebeu na mensagem.");
    // #teste mostra o show inteiro com um nome de mentira.
    if (codigo === "teste") bilhete = { de: "Fulano", para: "Beltrana de Tal" };
    else {
      bilhete = await Cripto.abrirBilhete(codigo, DADOS.bilhetes);
      if (!bilhete) return mostrar("Ops", "Link quebrado", "Confira se você copiou o endereço inteiro da mensagem.");
      if (CONFIG.sorteioOficial !== null && bilhete.s !== CONFIG.sorteioOficial)
        return mostrar("Ops", "Link antigo", "Este link é de um sorteio de teste. Peça o seu link novo a quem organizou.");
    }
    mostrar("Noite feliz,", semParenteses(bilhete.de), "deixaram um presentinho na neve para você.");
    $("abrir").hidden = $("aviso").hidden = false;
  }

  $("papai").innerHTML = Arte.papai;
  document.querySelectorAll(".duende").forEach((d) => (d.innerHTML = Arte.duende));
  $("pontas").setAttribute("points", pontas(20, 97, 80));
  $("pontas2").setAttribute("points", pontas(20, 102, 84));
  document.documentElement.style.setProperty("--batida", Som.BATIDA + "s");
  $("abrir").onclick = $("denovo").onclick = comecar;
  $("mudo").onclick = (e) => {
    const v = e.target.getAttribute("aria-pressed") !== "true";
    Som.silenciar(v);
    e.target.setAttribute("aria-pressed", v);
    e.target.textContent = v ? "Ligar o som" : "Silenciar";
  };
  addEventListener("resize", medir);
  addEventListener("hashchange", () => location.reload());
  medir();
  requestAnimationFrame(quadro);
  document.fonts.load("40px Bowlby");
  abrirLink().catch((e) => {
    console.error(e);
    mostrar("Ops", "Link quebrado", "Não deu para abrir. Tente em outro navegador, como Chrome ou Safari.");
  });
})();
