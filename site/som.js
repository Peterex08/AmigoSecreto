// Trilha 100% sintetizada na hora (Web Audio): nenhum arquivo de áudio.
// "Jingle Bells" (1857) é domínio público.
(function () {
  const BPM = 168;
  const T = 60 / BPM;
  const nota = (m) => 440 * 2 ** ((m - 69) / 12);
  const VOGAIS = {
    a: [820, 1300, 2700], e: [500, 1900, 2600], i: [320, 2300, 3100],
    o: [480, 880, 2500], u: [350, 700, 2400],
  };

  const curva = (k) => {
    const c = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) c[i] = Math.tanh(((i - 512) / 512) * k);
    return c;
  };

  function montar(ctx, destino) {
    const saida = ctx.createGain();
    saida.gain.value = 0.62;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 12;
    comp.attack.value = 0.002;
    comp.release.value = 0.16;
    const metade = ctx.createGain();
    metade.gain.value = 0.5;
    const teto = ctx.createWaveShaper(); // limita os picos sem estalar
    teto.curve = curva(2);
    saida.connect(comp).connect(metade).connect(teto).connect(destino);

    const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const FORTE = curva(9), MEDIA = curva(3);

    const ganho = (v, para) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(para || saida);
      return g;
    };
    const filtro = (tipo, f, q, para) => {
      const b = ctx.createBiquadFilter();
      b.type = tipo; b.frequency.value = f; b.Q.value = q;
      b.connect(para);
      return b;
    };
    const sujeira = (c, para) => {
      const w = ctx.createWaveShaper();
      w.curve = c; w.connect(para);
      return w;
    };
    const osc = (tipo, f, t, dur, para) => {
      const o = ctx.createOscillator();
      o.type = tipo; o.frequency.setValueAtTime(f, t);
      o.connect(para); o.start(t); o.stop(t + dur);
      return o;
    };
    const chiado = (t, dur, para) => {
      const s = ctx.createBufferSource();
      s.buffer = ruido; s.loop = true;
      s.connect(para); s.start(t, Math.random()); s.stop(t + dur);
    };
    const envelope = (t, dur, pico, para, ataque = 0.005) => {
      const g = ganho(0, para);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(pico, t + ataque);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      return g;
    };

    function explosao(t, forca, dur) {
      const e = envelope(t, dur, forca, sujeira(MEDIA, saida));
      const lp = filtro("lowpass", 5000, 0.8, e);
      lp.frequency.setValueAtTime(5000, t);
      lp.frequency.exponentialRampToValueAtTime(90, t + dur);
      chiado(t, dur, lp);
      const s = envelope(t, dur * 0.8, forca * 1.1, saida);
      osc("sine", 130, t, dur, s).frequency.exponentialRampToValueAtTime(26, t + dur * 0.6);
    }

    // Voz: serra + sopro passando pelos formantes da vogal.
    function voz(t, dur, vol, vogal, para = saida) {
      const e = ganho(0, para);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(vol, t + 0.03);
      e.gain.setValueAtTime(vol, t + dur * 0.8);
      e.gain.linearRampToValueAtTime(0, t + dur);
      const fs = VOGAIS[vogal].map((f, i) => filtro("bandpass", f, [5, 7, 8][i], ganho([2.6, 1.8, 0.9][i], e)));
      const entrada = ganho(1);
      entrada.disconnect();
      fs.forEach((f) => entrada.connect(f));
      return { entrada, fs };
    }
    const mudarVogal = (v, vogal, t) =>
      v.fs.forEach((f, i) => f.frequency.setTargetAtTime(VOGAIS[vogal][i], t, 0.015));

    function grito(t, dur, f0, vol, pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(saida);
      const v = voz(t, dur, vol, "a", sujeira(MEDIA, p));
      v.fs.forEach((f, i) => (f.frequency.value = [1000, 1650, 3200][i]));
      const o = osc("sawtooth", f0 * 0.7, t, dur, v.entrada);
      o.frequency.exponentialRampToValueAtTime(f0 * 1.25, t + dur * 0.18);
      o.frequency.linearRampToValueAtTime(f0, t + dur * 0.7);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + dur);
      osc("sine", 8 + Math.random() * 4, t, dur, ganho(f0 * 0.05, o.frequency));
      osc("triangle", 31 + Math.random() * 20, t, dur, ganho(f0 * 0.04, o.frequency));
      chiado(t, dur, ganho(0.35, v.entrada));
    }

    // Iodelei: salto seco entre voz de peito e falsete.
    function yodel(t, passo, tom, vol) {
      const frase = [[55, 1, "o"], [64, 1, "e"], [60, 1, "a"], [67, 2, "i"], [60, 1, "o"], [67, 1, "e"], [64, 1, "a"], [72, 4, "i"], [67, 1, "u"], [72, 3, "i"]];
      const total = frase.reduce((s, n) => s + n[1], 0) * passo;
      const v = voz(t, total, vol, "o");
      const o = osc("sawtooth", nota(55 + tom), t, total, v.entrada);
      osc("sine", 6, t, total, ganho(7, o.frequency));
      let q = t;
      for (const [m, n, vogal] of frase) {
        o.frequency.setTargetAtTime(nota(m + tom), q, 0.008);
        mudarVogal(v, vogal, q);
        q += n * passo;
      }
    }

    function hohoho(t) {
      for (let i = 0; i < 4; i++) {
        const dur = i === 3 ? 0.75 : 0.26, a = t + i * 0.34;
        const v = voz(a, dur, 1.1, "o");
        osc("sawtooth", 150 - i * 9, a, dur, v.entrada).frequency.exponentialRampToValueAtTime(92, a + dur);
        chiado(a, 0.07, ganho(0.8, v.entrada));
      }
    }

    function buzina(t) {
      for (const [q, dur] of [[0, 0.12], [0.17, 0.12], [0.34, 0.12], [0.51, 0.7]]) {
        const e = ganho(0);
        e.gain.setValueAtTime(0.13, t + q);
        e.gain.setValueAtTime(0.13, t + q + dur * 0.8);
        e.gain.linearRampToValueAtTime(0, t + q + dur);
        const w = sujeira(MEDIA, e);
        for (const f of [466, 470, 587, 698]) osc("sawtooth", f, t + q, dur, ganho(0.5, w));
      }
    }

    function sino(t, m, vol, dur = 0.9) {
      for (const [h, g] of [[1, 1], [3.01, 0.35], [5.42, 0.14]])
        osc("sine", nota(m) * h, t, dur, envelope(t, dur / Math.sqrt(h), vol * g, saida, 0.003));
    }
    function bumbo(t) {
      const e = envelope(t, 0.26, 0.6, saida, 0.002);
      osc("sine", 210, t, 0.26, sujeira(FORTE, e)).frequency.exponentialRampToValueAtTime(44, t + 0.09);
    }
    function guizo(t, vol) {
      chiado(t, 0.07, filtro("bandpass", 8200, 3, envelope(t, 0.07, vol, saida, 0.002)));
    }
    function lead(t, m, dur) {
      const e = ganho(0);
      e.gain.setValueAtTime(0.17, t);
      e.gain.setTargetAtTime(0.1, t, 0.08);
      e.gain.setTargetAtTime(0, t + dur * 0.8, 0.025);
      const lp = filtro("lowpass", 5200, 1, e);
      for (const c of [-14, 0, 13]) osc("sawtooth", nota(m), t, dur + 0.1, lp).detune.value = c;
      osc("square", nota(m - 12), t, dur + 0.1, ganho(0.5, lp));
      sino(t, m + 12, 0.09, 0.5);
    }
    function baixo(t, m) {
      const e = envelope(t, T * 0.5, 0.3, saida);
      osc("sawtooth", nota(m), t, T * 0.5, filtro("lowpass", 700, 6, e));
    }

    const A = [[64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4]];
    const B = [[65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5]];
    const MELODIA = [...A, ...B, [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2], ...A, ...B, [67, 1], [67, 1], [65, 1], [62, 1], [60, 4]];
    const BAIXOS = [36, 36, 36, 36, 41, 36, 38, 43, 36, 36, 36, 36, 41, 36, 43, 36];

    // Lista de [instante, função], em segundos a partir do clique.
    const roteiro = [];
    const em = (t, f) => roteiro.push([t, f]);

    // 3… caixinha de música. 2… algo errado. 1… sirene e iodelei.
    [[0, 76], [0.17, 76], [0.34, 76], [0.6, 76], [0.77, 76], [0.94, 76]].forEach(([t, m]) => em(t, (q) => sino(q, m, 0.4)));
    for (let i = 0; i < 3; i++) em(i, (q) => { sino(q, 60 - i * 6, 0.3); explosao(q, 0.12 + i * 0.22, 0.5); });
    em(0.55, (q) => yodel(q, 0.075, 0, 0.55));
    em(1.8, (q) => yodel(q, 0.072, 5, 0.8));
    em(1, (q) => {
      const e = ganho(0);
      e.gain.setValueAtTime(0.001, q);
      e.gain.exponentialRampToValueAtTime(0.28, q + 1.95);
      e.gain.linearRampToValueAtTime(0, q + 2);
      osc("sawtooth", 90, q, 2, filtro("lowpass", 3500, 1, e)).frequency.exponentialRampToValueAtTime(1500, q + 2);
      const bp = filtro("bandpass", 400, 1, e);
      bp.frequency.exponentialRampToValueAtTime(7000, q + 2);
      chiado(q, 2, bp);
    });

    const BUM = 3, MUSICA = BUM + 1.1;
    em(BUM, (q) => {
      explosao(q, 1.5, 3);
      explosao(q + 0.12, 1, 1.6);
      explosao(q + 0.4, 0.9, 1.8);
      [[620, -0.7], [780, 0.6], [540, 0.1], [930, -0.3], [700, 0.9]].forEach(([f, p], i) => grito(q + 0.1 + i * 0.07, 1.3 + i * 0.16, f, 0.42, p));
    });
    em(BUM + 0.75, buzina);
    em(BUM + 2.2, hohoho);
    let b = 0;
    for (const [m, n] of MELODIA) { em(MUSICA + b * T, (q) => lead(q, m + 12, n * T * 0.92)); b += n; }
    for (let i = 0; i < b; i++) {
      em(MUSICA + i * T, (q) => {
        bumbo(q);
        baixo(q + T / 2, BAIXOS[Math.floor(i / 4)] + 12);
        guizo(q, 0.16); guizo(q + T / 2, 0.3);
      });
    }
    const FIM = MUSICA + b * T;
    [4.6, 6.1, 7.9, 9.8, 11.4, 13.6, 15.7, 18.2, 20.6, 23.2].forEach((t, i) => {
      em(BUM + t, (q) => explosao(q, 0.6, 1.1));
      if (i % 2) em(BUM + t + 0.1, (q) => grito(q, 0.8, 560 + i * 45, 0.28, i % 4 === 1 ? -0.8 : 0.8));
    });
    [6.8, 14.4, 20.9].forEach((t, i) => em(BUM + t, (q) => yodel(q, T / 4, [0, 5, 0][i], 0.75)));
    [10.5, 17.2].forEach((t) => em(BUM + t, buzina));
    [12.4, 22].forEach((t) => em(BUM + t, hohoho));
    em(FIM, (q) => {
      explosao(q, 1.2, 2.6);
      [72, 76, 79, 84].forEach((m) => { lead(q, m, 0.5); sino(q, m, 0.2, 2.5); });
    });
    roteiro.sort((x, y) => x[0] - y[0]);
    return { roteiro, saida, fim: FIM + 3 };
  }

  let ctx, volume, relogio, atual, mudo = false;
  window.Som = {
    montar,
    BUM: 3,
    BATIDA: T,
    // Precisa ser chamado dentro do clique, senão o navegador bloqueia o áudio.
    tocar() {
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone no silencioso
      } catch {}
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        volume = ctx.createGain();
        volume.gain.value = mudo ? 0 : 1;
        volume.connect(ctx.destination);
        document.addEventListener("visibilitychange", () => (document.hidden ? ctx.suspend() : ctx.resume()));
      }
      ctx.resume();
      clearInterval(relogio);
      if (atual) atual.saida.disconnect();
      const m = (atual = montar(ctx, volume));
      const t0 = ctx.currentTime + 0.05;
      let i = 0;
      const agendar = () => {
        while (i < m.roteiro.length && t0 + m.roteiro[i][0] < ctx.currentTime + 0.5) {
          const [t, f] = m.roteiro[i++];
          f(Math.max(t0 + t, ctx.currentTime));
        }
        if (i >= m.roteiro.length) clearInterval(relogio);
      };
      agendar();
      relogio = setInterval(agendar, 100);
    },
    silenciar(v) {
      mudo = v;
      if (volume) volume.gain.value = v ? 0 : 1;
    },
  };
})();
