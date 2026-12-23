(function () {
  const $ = (id) => document.getElementById(id);
  const oficial = CONFIG.sorteioOficial;
  let cofre, atual = null;

  // Só lembra o número do sorteio e quem já recebeu; nunca a senha.
  const memoria = {
    ler(k, padrao) { try { return JSON.parse(localStorage.getItem("amigo-" + k)) ?? padrao; } catch { return padrao; } },
    gravar(k, v) { try { localStorage.setItem("amigo-" + k, JSON.stringify(v)); } catch {} },
  };

  $("entrada").onsubmit = async (e) => {
    e.preventDefault();
    const botao = e.target.querySelector("button");
    botao.disabled = true;
    botao.textContent = "Abrindo…";
    $("erro").textContent = "";
    try {
      cofre = await Cripto.abrirCofre($("senha").value, DADOS.cofre);
      $("entrada").remove();
      iniciar();
    } catch {
      $("erro").textContent = "Senha errada.";
      botao.disabled = false;
      botao.textContent = "Entrar";
      $("senha").select();
    }
  };

  function iniciar() {
    $("oficina").hidden = false;
    const total = cofre.codigos.length;
    const valido = Number.isInteger(oficial) && oficial >= 1 && oficial <= total;
    const travado = oficial !== null;
    if (travado && !valido) {
      $("estado").textContent = `O sorteioOficial em config.js está como ${JSON.stringify(oficial)}. Use um número de 1 a ${total}, sem aspas, ou null.`;
      $("maquina").hidden = $("travar").hidden = true;
      return;
    }
    $("estado").textContent = travado
      ? `O sorteio ${oficial} é o oficial. Os links dos outros não abrem mais.`
      : "Modo teste: os links dos 10 sorteios funcionam. O resultado nunca aparece aqui, para não estragar a sua surpresa.";
    $("travar").hidden = travado;
    $("sortear").disabled = travado;
    for (let n = 1; n <= total; n++) {
      const b = document.createElement("button");
      b.textContent = n;
      b.disabled = travado && n !== oficial;
      b.onclick = () => escolher(n);
      $("opcoes").append(b);
    }
    const salvo = travado ? oficial : memoria.ler("sorteio", null);
    if (salvo >= 1 && salvo <= total) escolher(salvo);
  }

  $("sortear").onclick = async () => {
    const total = cofre.codigos.length;
    const botoes = document.querySelectorAll("#maquina button");
    botoes.forEach((b) => (b.disabled = true));
    let n;
    do n = 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % total); while (n === atual);
    for (let i = 0; i < 18; i++) {
      $("visor").textContent = 1 + (i % total);
      await new Promise((r) => setTimeout(r, 40 + i * 6));
    }
    botoes.forEach((b) => (b.disabled = false));
    escolher(n);
  };

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const t = document.createElement("textarea");
      t.value = texto;
      document.body.append(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      if (!ok) throw new Error("copiar");
    }
  }

  function escolher(n) {
    atual = n;
    memoria.gravar("sorteio", n);
    $("visor").textContent = n;
    [...$("opcoes").children].forEach((b, i) => b.setAttribute("aria-pressed", i + 1 === n));
    $("linha").textContent = `sorteioOficial: ${n},`;
    $("titulo").textContent = `Mensagens do sorteio ${n}`;
    $("mensagens").hidden = false;

    // A chave inclui um código para zerar o placar se dados.js for regerado.
    const chave = "copiados-" + DADOS.cofre.sal + n;
    const feitos = new Set(memoria.ler(chave, []));
    const placar = () => ($("placar").textContent = `(${feitos.size} de ${cofre.nomes.length} copiadas)`);
    placar();
    $("lista").replaceChildren(...cofre.nomes.map((nome, i) => {
      const link = new URL("../", location.href).href + "#" + cofre.codigos[n - 1][i];
      const curto = nome.replace(/\s*\(.*\)\s*/, "").trim();
      const texto = CONFIG.mensagem.replaceAll("{nome}", curto).replaceAll("{link}", link);
      const li = document.createElement("li");
      const topo = document.createElement("div");
      const forte = document.createElement("strong");
      const b = document.createElement("button");
      const p = document.createElement("p");
      topo.className = "topo";
      p.className = "texto";
      forte.textContent = nome;
      p.textContent = texto;
      const pintar = () => {
        li.classList.toggle("feito", feitos.has(i));
        b.textContent = feitos.has(i) ? "Copiada ✓" : "Copiar";
      };
      b.onclick = async () => {
        try {
          await copiar(texto);
          feitos.add(i);
          memoria.gravar(chave, [...feitos]);
          pintar();
          placar();
        } catch {
          b.textContent = "Copie à mão ↓";
        }
      };
      pintar();
      topo.append(forte, b);
      li.append(topo, p);
      return li;
    }));
  }
})();
