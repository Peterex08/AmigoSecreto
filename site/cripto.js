// Criptografia usada pelo site e pelo gerador (Web Crypto, sem bibliotecas).
//
// Cada link leva um código aleatório de ~128 bits. SHA-512(código) vira:
//   - 8 bytes: em qual registro de dados.js procurar
//   - 32 bytes: a chave AES-256-GCM que abre só aquele registro
// Sem o código do link, dados.js é ruído. A senha do admin abre apenas um cofre
// com os códigos; ela não está escrita em lugar nenhum.
(function (g) {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const sub = g.crypto.subtle;
  const TAM = 192; // todo registro tem o mesmo tamanho: nome curto ou longo não vaza

  const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  const paraB64 = (b) => {
    let s = "";
    for (const x of b) s += String.fromCharCode(x);
    return btoa(s);
  };
  const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function cifrar(chave, bytes) {
    const iv = g.crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await sub.encrypt({ name: "AES-GCM", iv }, chave, bytes));
    const tudo = new Uint8Array(12 + c.length);
    tudo.set(iv);
    tudo.set(c, 12);
    return paraB64(tudo);
  }
  async function decifrar(chave, texto) {
    const b = deB64(texto);
    return new Uint8Array(
      await sub.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, chave, b.slice(12))
    );
  }

  async function doCodigo(codigo) {
    const h = new Uint8Array(await sub.digest("SHA-512", enc.encode("amigo-secreto|" + codigo)));
    const chave = await sub.importKey("raw", h.slice(32), "AES-GCM", false, ["encrypt", "decrypt"]);
    return { id: hex(h.slice(0, 8)), chave };
  }

  async function daSenha(senha, sal, voltas) {
    const base = await sub.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveKey"]);
    return sub.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt: deB64(sal), iterations: voltas },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  g.Cripto = {
    async fecharBilhete(codigo, obj) {
      const dados = enc.encode(JSON.stringify(obj));
      if (dados.length > TAM) throw new Error("Nome comprido demais");
      const bloco = new Uint8Array(TAM).fill(32);
      bloco.set(dados);
      const { id, chave } = await doCodigo(codigo);
      return [id, await cifrar(chave, bloco)];
    },
    // Devolve {s: nº do sorteio, de, para} ou null se o link não existir.
    async abrirBilhete(codigo, bilhetes) {
      const { id, chave } = await doCodigo(codigo);
      if (!Object.hasOwn(bilhetes, id)) return null;
      return JSON.parse(dec.decode(await decifrar(chave, bilhetes[id])));
    },
    async fecharCofre(senha, obj) {
      const sal = paraB64(g.crypto.getRandomValues(new Uint8Array(16)));
      const voltas = 1000000;
      return { sal, voltas, dados: await cifrar(await daSenha(senha, sal, voltas), enc.encode(JSON.stringify(obj))) };
    },
    // Lança erro se a senha estiver errada.
    async abrirCofre(senha, cofre) {
      return JSON.parse(dec.decode(await decifrar(await daSenha(senha, cofre.sal, cofre.voltas), cofre.dados)));
    },
  };
})(globalThis);
