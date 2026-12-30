// Desenha os 21 pontos e as cordas. A tela é espelhada como um espelho de verdade; os números não são.

import { alturaDaCorda } from "./violao.js";

export const DEDOS = [
  { cor: "#ffb454", pontos: [1, 2, 3, 4] },
  { cor: "#5cd6c0", pontos: [5, 6, 7, 8] },
  { cor: "#8ab4ff", pontos: [9, 10, 11, 12] },
  { cor: "#d79bff", pontos: [13, 14, 15, 16] },
  { cor: "#ff8fa3", pontos: [17, 18, 19, 20] },
];
const PALMA = [[0, 1], [0, 5], [5, 9], [9, 13], [13, 17], [0, 17]];

export function limpar(tela) {
  tela.getContext("2d").clearRect(0, 0, tela.width, tela.height);
}

// As cordas vão da mão do acorde até a borda. `toques` guarda quando cada uma soou, para ela tremer por um instante.
export function desenharCordas(tela, { notas, toques, centro, inicio, canhoto, media }) {
  const c = tela.getContext("2d");
  const fim = canhoto ? 0 : tela.width;
  inicio *= tela.width;
  notas.forEach((midi, i) => {
    const y = alturaDaCorda(i, centro) * tela.height;
    const passou = performance.now() - toques[i];
    const treme = passou < 500 ? 7 * (1 - passou / 500) * Math.sin(passou / 9) : 0;
    c.strokeStyle = midi === null ? "rgb(164 180 200 / .35)" : passou < 500 ? "#f0ae48" : "#fff8e6";
    c.lineWidth = 5 - i * 0.65; // a corda mais grave é a mais grossa
    c.beginPath();
    c.moveTo(inicio, y);
    c.quadraticCurveTo((inicio + fim) / 2, y + 2 * treme, fim, y);
    c.stroke();
  });
  if (!media) return; // a bolinha é o ponto que toca as cordas
  c.fillStyle = "#ffb454";
  c.strokeStyle = "#0d1420";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(media.x * tela.width, media.y * tela.height, 12, 0, 2 * Math.PI);
  c.fill();
  c.stroke();
}

export function desenhar(tela, pontos, comNumeros) {
  const c = tela.getContext("2d");
  const lugar = (i) => [(1 - pontos[i].x) * tela.width, pontos[i].y * tela.height];
  const linha = (a, b, cor) => {
    c.strokeStyle = cor;
    c.beginPath();
    c.moveTo(...lugar(a));
    c.lineTo(...lugar(b));
    c.stroke();
  };
  const ponto = (i, cor) => {
    const [x, y] = lugar(i);
    c.fillStyle = cor;
    c.beginPath();
    c.arc(x, y, 6, 0, 2 * Math.PI);
    c.fill();
    if (!comNumeros) return;
    c.lineWidth = 4;
    c.strokeStyle = "#0d1420";
    c.strokeText(i, x + 9, y - 7);
    c.fillStyle = "#ffffff";
    c.fillText(i, x + 9, y - 7);
    c.lineWidth = 3;
  };

  c.lineWidth = 3;
  c.lineCap = "round";
  c.font = "600 14px system-ui, sans-serif";
  PALMA.forEach(([a, b]) => linha(a, b, "#ffffff"));
  DEDOS.forEach(({ cor, pontos: p }) => p.slice(1).forEach((b, i) => linha(p[i], b, cor)));
  ponto(0, "#ffffff");
  DEDOS.forEach(({ cor, pontos: p }) => p.forEach((i) => ponto(i, cor)));
}
