// Quanto custa ter mais acordes: tempo para ensinar e tempo para o KNN comparar, medido neste aparelho.

import { reconhecer } from "./knn.js";

const SEGUNDOS = 5; // uma gravação: 3 de contagem e cerca de 2 guardando exemplos
const POR_GRAVACAO = 10;

export function tempoDeEnsinar(gravacoes) {
  const s = gravacoes * SEGUNDOS;
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`;
}

export const escrever = (ms) => (ms < 0.1 ? "menos de 0,1 ms" : `${ms.toFixed(1).replace(".", ",")} ms`);

// Mediana de 9 medidas com exemplos sorteados. O tempo depende da quantidade, não do conteúdo.
export function medirComparacao(quantos, regras) {
  const sorteio = () => Array.from({ length: 42 }, Math.random);
  const lista = Array.from({ length: quantos }, (_, i) => ({ classe: String(i % 25), gravacao: 1, numeros: sorteio() }));
  const mao = sorteio();
  const tempos = Array.from({ length: 9 }, () => {
    const inicio = performance.now();
    for (let i = 0; i < 20; i++) reconhecer(mao, lista, regras);
    return (performance.now() - inicio) / 20;
  });
  return tempos.sort((a, b) => a - b)[4];
}

export function mostrarCusto(corpo, exemplos, regras) {
  const linha = (nome, gravacoes, quantos) => {
    const tr = document.createElement("tr");
    [nome, tempoDeEnsinar(gravacoes), escrever(medirComparacao(quantos, regras))].forEach((texto) => {
      tr.append(Object.assign(document.createElement("td"), { textContent: texto }));
    });
    return tr;
  };
  const linhas = [5, 12, 25].map((n) => linha(n === 25 ? "Todos (25)" : String(n), n, n * POR_GRAVACAO));
  const gravados = exemplos.classes().length;
  if (gravados) {
    const seus = linha(`Os seus (${gravados})`, new Set(exemplos.lista.map((e) => e.gravacao)).size, exemplos.lista.length);
    seus.className = "seus";
    linhas.unshift(seus);
  }
  corpo.replaceChildren(...linhas);
}
