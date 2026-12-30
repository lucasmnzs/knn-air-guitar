import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { escrever, medirComparacao, tempoDeEnsinar } from "../site/js/custo.js";
import { CLASSES, Exemplos } from "../site/js/exemplos.js";
import { Gravador } from "../site/js/gravador.js";
import { DISTANCIAS, reconhecer, vizinhos } from "../site/js/knn.js";
import { preparar } from "../site/js/preparo.js";
import { Suavizador } from "../site/js/suavizar.js";

const regras = JSON.parse(readFileSync(new URL("../site/modelo/regras.json", import.meta.url), "utf8"));
const forma = Array.from({ length: 21 }, (_, i) => [Math.sin(i * 1.7) * 60, -i * 6]);
const naImagem = (xy, { dx = 200, dy = 300, e = 1, sinal = 1, l = 640, a = 480 } = {}) =>
  xy.map(([x, y]) => ({ x: (sinal * x * e + dx) / l, y: (y * e + dy) / a, z: 0 }));
const iguais = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `posição ${i}: ${v} e ${b[i]}`));

test("preparo: lugar, tamanho, proporção da câmera e lado da mão não mudam os 42 números", () => {
  const base = preparar(naImagem(forma), "Direita", 640, 480);
  assert.equal(base.length, 42);
  iguais(base, preparar(naImagem(forma, { dx: 400, dy: 200 }), "Direita", 640, 480));
  iguais(base, preparar(naImagem(forma, { e: 1.8 }), "Direita", 640, 480));
  iguais(base, preparar(naImagem(forma, { l: 1280, a: 720 }), "Direita", 1280, 720));
  iguais(base, preparar(naImagem(forma, { sinal: -1 }), "Esquerda", 640, 480));
  assert.equal(preparar(Array(21).fill({ x: 0.5, y: 0.5 }), "Direita", 640, 480), null);
});

test("distâncias conferidas à mão", () => {
  assert.equal(DISTANCIAS.euclidiana([0, 0], [3, 4]), 5);
  assert.equal(DISTANCIAS.manhattan([0, 0], [3, 4]), 7);
  assert.equal(DISTANCIAS.cosseno([1, 0], [0, 2]), 1);
});

const e = (classe, x, gravacao = 1) => ({ classe, gravacao, numeros: [x] });
const r = { k: 5, distancia: "euclidiana", corte: 1, votosMinimos: 0.6 };

test("KNN: vizinhos em ordem, maioria vence", () => {
  const lista = [e("Sol", 0.1), e("Sol", 0.2), e("Sol", 0.3), e("Ré", 0.05), e("Ré", 0.4), e("Ré", 9)];
  assert.deepEqual(vizinhos([0], lista, 3, "euclidiana").map((v) => v.distancia), [0.05, 0.1, 0.2]);
  const resposta = reconhecer([0], lista, r);
  assert.equal(resposta.classe, "Sol");
  assert.equal(resposta.votos.reduce((s, v) => s + v.votos, 0), 5);
});

test("KNN: recusa gesto longe e votação dividida, e desempata pela distância", () => {
  assert.equal(reconhecer([5], [e("Sol", 0), e("Ré", 1)], r).motivo, "nenhum exemplo parecido");
  const dividido = [e("Sol", 0.1), e("Sol", 0.2), e("Ré", 0.3), e("Ré", 0.4), e("Dó", 0.5)];
  assert.equal(reconhecer([0], dividido, r).motivo, "votação dividida");
  const empate = reconhecer([0], [e("Ré", 0.3), e("Sol", 0.1), e("Ré", 0.4), e("Sol", 0.2)], { ...r, k: 4, votosMinimos: 0.5 });
  assert.equal(empate.classe, "Sol");
  assert.equal(reconhecer([0], [], r).classe, null);
});

test("suavizador só troca depois de 3 quadros iguais", () => {
  const s = new Suavizador(3);
  assert.deepEqual(["Sol", "Sol", "Sol", "Ré", "Sol", "Ré", "Ré", "Ré"].map((c) => s.passar(c)),
    [null, null, "Sol", "Sol", "Sol", "Sol", "Sol", "Ré"]);
});

test("gravador espera 3 segundos, junta 10 exemplos espaçados e falha sem mão", () => {
  const g = new Gravador("Sol", 0);
  assert.deepEqual(g.passar([1], 100), { fase: "contagem", faltam: 3 });
  let passo;
  for (let t = 3000; t < 6000 && passo?.fase !== "pronto"; t += 33) passo = g.passar([t], t);
  assert.equal(passo.fase, "pronto");
  assert.equal(g.amostras.length, 10);
  assert.ok(g.amostras.every((a, i) => i === 0 || a[0] - g.amostras[i - 1][0] >= 200));
  const vazio = new Gravador("Sol", 0);
  assert.equal(vazio.passar(null, 8100).fase, "falhou");
});

test("exemplos: apagar, avisar parecido, guardar e recusar dado estragado", () => {
  const memoria = new Map();
  const onde = { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v), removeItem: (k) => memoria.delete(k) };
  const ponto = (v) => Array(42).fill(v);
  const x = new Exemplos();
  x.acrescentar("Sol maior", [ponto(0), ponto(0.01)]);
  assert.equal(x.parecido(x.acrescentar("Ré maior", [ponto(0.02), ponto(0.03)]), regras), "Sol maior");
  assert.equal(x.parecido(x.acrescentar("Dó maior", [ponto(1), ponto(1.01)]), regras), null);
  x.guardar(onde);
  assert.deepEqual(Exemplos.carregar(onde).lista, x.lista);
  x.apagar("Sol maior");
  assert.deepEqual(x.classes(), ["Dó maior", "Ré maior"]);
  memoria.set("ensine-sua-mao", JSON.stringify([{ classe: "Outro", gravacao: 1, numeros: ponto(0) }, { classe: "Sol", gravacao: 2, numeros: ponto(0) }]));
  assert.deepEqual(Exemplos.carregar(onde).classes(), ["Sol maior"]); // ignora o desconhecido e atualiza o nome antigo
  for (const ruim of ["{", "5", '[{"classe":"<img>","gravacao":1,"numeros":[]}]', '[{"classe":"Sol maior","gravacao":1,"numeros":[1]}]']) {
    memoria.set("ensine-sua-mao", ruim);
    assert.equal(Exemplos.carregar(onde).lista.length, 0);
  }
});

test("são 12 notas em maior e menor, mais a pausa, sem repetir", () => {
  assert.equal(CLASSES.length, 25);
  assert.equal(new Set(CLASSES).size, 25);
  assert.ok(["Sol maior", "Lá maior", "Fá# menor", "Pausa"].every((c) => CLASSES.includes(c)));
});

test("custo: tempo de ensinar e de comparar", () => {
  assert.deepEqual([1, 5, 12, 25].map(tempoDeEnsinar), ["5 s", "25 s", "1 min", "2 min 5 s"]);
  assert.deepEqual([0.03, 0.25].map(escrever), ["menos de 0,1 ms", "0,3 ms"]);
  assert.ok(medirComparacao(250, regras) >= 0);
});
