// Gera ou confere site/dados.js. Precisa só do Node 20+, sem npm install.
//
//   SENHA='...' node ferramentas/sorteio.mjs gerar      cria 10 sorteios novos
//   SENHA='...' node ferramentas/sorteio.mjs conferir   valida os que existem
//
// Os nomes vêm de participantes.txt (um por linha, fora do git). Sem o arquivo,
// são reaproveitados os que já estão no cofre. Nunca imprime quem tirou quem.
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import "../site/cripto.js";

const SORTEIOS = 10;
const caminho = (p) => fileURLToPath(new URL("../" + p, import.meta.url));
const DADOS = caminho("site/dados.js");
const LISTA = caminho("participantes.txt");
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const senha = process.env.SENHA;
const modo = process.argv[2];
if (!senha || !["gerar", "conferir"].includes(modo)) {
  console.error("Uso: SENHA='...' node ferramentas/sorteio.mjs gerar|conferir");
  process.exit(1);
}

function lerDados() {
  const janela = {};
  vm.runInNewContext(readFileSync(DADOS, "utf8"), { window: janela });
  return janela.DADOS;
}

async function abrirCofre(dados) {
  try {
    return await Cripto.abrirCofre(senha, dados.cofre);
  } catch {
    console.error("Senha errada para o dados.js atual.");
    process.exit(1);
  }
}

// Embaralha e faz cada um tirar o próximo da roda: sai sempre um ciclo único,
// então ninguém tira a si mesmo e a revelação só termina na última pessoa.
function sortear(nomes) {
  const roda = [...nomes];
  for (let i = roda.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [roda[i], roda[j]] = [roda[j], roda[i]];
  }
  return new Map(roda.map((n, i) => [n, roda[(i + 1) % roda.length]]));
}

const novoCodigo = () =>
  Array.from({ length: 22 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("");

async function gerar() {
  const nomes = existsSync(LISTA)
    ? readFileSync(LISTA, "utf8").split(/\r?\n/).map((n) => n.trim()).filter(Boolean)
    : (await abrirCofre(lerDados())).nomes;
  if (nomes.length < 3) throw new Error("Precisa de pelo menos 3 pessoas.");
  if (new Set(nomes).size !== nomes.length) throw new Error("Há nomes repetidos.");

  const bilhetes = [];
  const codigos = [];
  for (let s = 1; s <= SORTEIOS; s++) {
    const pares = sortear(nomes);
    const linha = nomes.map(novoCodigo);
    codigos.push(linha);
    for (const [i, de] of nomes.entries())
      bilhetes.push(await Cripto.fecharBilhete(linha[i], { s, de, para: pares.get(de) }));
  }
  bilhetes.sort((a, b) => (a[0] < b[0] ? -1 : 1)); // ordem não diz nada sobre sorteio ou pessoa
  const dados = {
    cofre: await Cripto.fecharCofre(senha, { nomes, codigos }),
    bilhetes: Object.fromEntries(bilhetes),
  };
  writeFileSync(DADOS, "// Gerado por ferramentas/sorteio.mjs. Não edite.\nwindow.DADOS = " + JSON.stringify(dados, null, 1) + ";\n");
}

async function conferir() {
  const dados = lerDados();
  const { nomes, codigos } = await abrirCofre(dados);
  const vistos = new Set();
  if (codigos.length !== SORTEIOS) throw new Error("Número de sorteios errado.");
  for (const [k, linha] of codigos.entries()) {
    const pares = new Map();
    for (const [i, codigo] of linha.entries()) {
      const b = await Cripto.abrirBilhete(codigo, dados.bilhetes);
      if (b?.s !== k + 1 || b.de !== nomes[i]) throw new Error(`Bilhete trocado no sorteio ${k + 1}.`);
      pares.set(b.de, b.para);
    }
    let atual = nomes[0];
    const roda = [];
    do {
      roda.push(atual);
      atual = pares.get(atual);
    } while (atual !== nomes[0] && roda.length <= nomes.length);
    if (roda.length !== nomes.length || new Set(roda).size !== nomes.length)
      throw new Error(`Sorteio ${k + 1} fecha o ciclo antes da hora.`);
    vistos.add(roda.join("|"));
    console.log(`Sorteio ${k + 1}: ok, ciclo único com ${roda.length} pessoas`);
  }
  if (vistos.size !== SORTEIOS) throw new Error("Há sorteios iguais.");
  if (Object.keys(dados.bilhetes).length !== SORTEIOS * nomes.length) throw new Error("Sobram ou faltam bilhetes.");
  const cru = readFileSync(DADOS, "utf8");
  if (nomes.some((n) => cru.includes(n)) || cru.includes(senha)) throw new Error("Texto puro vazou em dados.js!");
  console.log(`${SORTEIOS} sorteios diferentes, nenhum nome ou senha legível em dados.js.`);
}

if (modo === "gerar") await gerar();
await conferir();
