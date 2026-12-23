// ─────────────────────────────────────────────────────────────
//  Único arquivo que você precisa editar.
// ─────────────────────────────────────────────────────────────
window.CONFIG = {
  // null  = modo teste: os links dos 10 sorteios funcionam.
  // 1..10 = trava nesse sorteio: só os links dele funcionam.
  sorteioOficial: null,

  // Mensagem de cada pessoa. {nome} e {link} são preenchidos sozinhos.
  mensagem:
    "🎄 Oi, {nome}! Saiu o sorteio do nosso amigo secreto!\n\n" +
    "Abre o seu link pra descobrir quem você tirou (com o som LIGADO 🔊):\n" +
    "{link}\n\n" +
    "⚠️ O link é só seu. Não mostra pra ninguém! 🤫",
};
