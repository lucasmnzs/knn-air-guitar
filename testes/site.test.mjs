import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { explicarErro } from "../site/js/camera.js";
import { DEDOS } from "../site/js/desenho.js";
import { Medidor } from "../site/js/medidor.js";

test("medidor calcula mediana, p95 e quadros por segundo", () => {
  const m = new Medidor();
  assert.equal(m.resumo().total, 0);
  for (let i = 1; i <= 100; i++) m.anotar(i, i * 40);
  const r = m.resumo();
  assert.deepEqual([r.mediana, r.p95, Math.round(r.porSegundo)], [50, 95, 25]);
});

test("medidor guarda só os últimos 300 quadros", () => {
  const m = new Medidor();
  for (let i = 0; i < 1000; i++) m.anotar(i, i);
  assert.equal(m.resumo().total, 300);
  assert.equal(Math.min(...m.tempos), 700);
});

test("os dedos cobrem os pontos de 1 a 20, sem repetir", () => {
  const todos = DEDOS.flatMap((d) => d.pontos).sort((a, b) => a - b);
  assert.deepEqual(todos, Array.from({ length: 20 }, (_, i) => i + 1));
});

test("cada erro de câmera tem a própria orientação", () => {
  const textos = ["NotAllowedError", "NotFoundError", "NotReadableError", "Outro"].map((name) => explicarErro({ name, message: "x" }));
  assert.equal(new Set(textos).size, 4);
});

test("a página só conversa com o próprio site e com o destino das métricas", () => {
  const regra = readFileSync(new URL("../site/_headers", import.meta.url), "utf8").match(/connect-src ([^;]+);/)[1];
  assert.equal(regra, "'self' https://odml.pa.googleapis.com");
});
