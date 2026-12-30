import assert from "node:assert/strict";
import test from "node:test";
import { CLASSES, NOTAS, PAUSA } from "../site/js/exemplos.js";
import { corda, frequencia } from "../site/js/som.js";
import { alturaDaCorda, Cordas, mediaDasPontas, notasDo, Papeis, seguirCentro } from "../site/js/violao.js";

test("cada acorde tem só as três notas certas, com a fundamental no baixo", () => {
  for (const classe of CLASSES.filter((c) => c !== PAUSA)) {
    const [nota, modo] = classe.split(" ");
    const raiz = NOTAS.indexOf(nota);
    const certas = [raiz, raiz + (modo === "maior" ? 4 : 3), raiz + 7].map((n) => n % 12).sort((a, b) => a - b);
    const notas = notasDo(classe).filter((n) => n !== null);
    assert.deepEqual([...new Set(notas.map((n) => n % 12))].sort((a, b) => a - b), certas, classe);
    assert.equal(notas[0] % 12, raiz, classe);
  }
  assert.ok(notasDo(PAUSA).every((n) => n === null));
  assert.ok(notasDo(null).every((n) => n === null));
});

// Mede a altura procurando o atraso em que o som mais se repete.
function alturaMedida(som, taxa, perto) {
  const inicio = Math.floor(taxa * 0.3), tamanho = 8192, centro = Math.round(taxa / perto);
  const igual = (atraso) => { let s = 0; for (let i = inicio; i < inicio + tamanho; i++) s += som[i] * som[i + atraso]; return s; };
  let melhor = centro;
  for (let a = centro - 4; a <= centro + 4; a++) if (igual(a) > igual(melhor)) melhor = a;
  const [a, b, c] = [igual(melhor - 1), igual(melhor), igual(melhor + 1)];
  return taxa / (melhor + (a - c) / (2 * (a - 2 * b + c)));
}

test("as cordas soam afinadas, sem estourar, e vão se apagando", () => {
  const usadas = [...new Set(CLASSES.flatMap(notasDo).filter((n) => n !== null))];
  for (const taxa of [44100, 48000]) for (const midi of usadas) {
    const som = corda(midi, taxa);
    const erro = 1200 * Math.log2(alturaMedida(som, taxa, frequencia(midi)) / frequencia(midi));
    assert.ok(Math.abs(erro) < 6, `nota ${midi} em ${taxa}: ${erro.toFixed(1)} centésimos de semitom`);
    const forca = (de) => Math.sqrt(som.slice(de * taxa, (de + 0.2) * taxa).reduce((s, v) => s + v * v, 0));
    assert.ok(som.every((v) => Math.abs(v) <= 0.91));
    assert.ok(forca(1.5) < forca(0) * 0.6, `nota ${midi} não se apaga`);
  }
});

const C = 0.5; // altura do meio das cordas
const quais = (toques) => toques.map((t) => t.corda);
test("cordas: descer e subir tocam na ordem, tremor não toca", () => {
  const c = new Cordas();
  assert.deepEqual(c.passar(0.2, C, 0), []);
  assert.deepEqual(quais(c.passar(0.5, C, 40)), [0, 1, 2]);
  const resto = c.passar(0.8, C, 80);
  assert.deepEqual(quais(resto), [3, 4, 5]);
  assert.ok(resto[0].espera === 0 && resto[2].espera < 0.04);
  assert.deepEqual(quais(c.passar(0.2, C, 120)), [5, 4, 3, 2, 1, 0]);
  const y = alturaDaCorda(0, C);
  for (let i = 0; i < 20; i++) assert.deepEqual(c.passar(y + (i % 2 ? 0.005 : -0.005), C, 160 + i * 33), []);
});

test("cordas: mexer só a mão do acorde não toca, e o balanço seguinte toca", () => {
  const c = new Cordas();
  c.passar(0.5, 0.3, 0);
  for (let i = 1; i <= 20; i++) assert.deepEqual(c.passar(0.5, 0.3 + i * 0.02, i * 33), [], `passo ${i}`);
  assert.equal(c.passar(0.95, 0.7, 700).length, 6);
});

test("cordas: falha curta não perde a batida, sumiço longo zera", () => {
  const c = new Cordas();
  c.passar(0.2, C, 0);
  c.passar(null, C, 40);
  assert.equal(c.passar(0.8, C, 80).length, 6);
  assert.equal(c.passar(0.2, C, 500).length, 0);
});

const mao = (naTela, y = 0.5) => ({ pontos: Array(21).fill({ x: 1 - naTela, y }) });
test("papéis: acorde à esquerda, ou à direita para canhoto, em qualquer ordem", () => {
  const [e, d] = [mao(0.2), mao(0.8)];
  for (const maos of [[e, d], [d, e]]) {
    assert.deepEqual(new Papeis().separar(maos, 0, false), { acorde: e, balanca: d });
    assert.deepEqual(new Papeis().separar(maos, 0, true), { acorde: d, balanca: e });
  }
  assert.deepEqual(new Papeis().separar([d], 0, false), { acorde: d, balanca: null });
  assert.deepEqual(new Papeis().separar([], 0, false), { acorde: null, balanca: null });
});

test("papéis: não trocam quando uma mão some por um instante", () => {
  const p = new Papeis();
  p.separar([mao(0.2), mao(0.8)], 0, false);
  assert.equal(p.separar([mao(0.78)], 100, false).acorde, null);
  assert.ok(p.separar([mao(0.22)], 150, false).acorde);
  assert.ok(p.separar([mao(0.78)], 2000, false).acorde); // sozinha há muito tempo: é a mão do acorde
});

test("média das pontas e altura das cordas", () => {
  const pontos = Array.from({ length: 21 }, (_, i) => ({ x: 0.3, y: i / 20 }));
  const media = mediaDasPontas(pontos);
  assert.ok(Math.abs(media.x - 0.7) < 1e-9 && Math.abs(media.y - 0.6) < 1e-9);
  assert.equal(seguirCentro(null, mao(0.2, 0.99)), 0.75);
  assert.ok(Math.abs(seguirCentro(0.5, mao(0.2, 0.6)) - 0.52) < 1e-9);
});
