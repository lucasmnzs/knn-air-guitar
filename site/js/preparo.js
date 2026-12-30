// Transforma os 21 pontos em 42 números que descrevem só a forma da mão.

export function preparar(pontos, lado, largura, altura) {
  // 1. Proporção: o MediaPipe divide x pela largura e y pela altura. Aqui os dois voltam à mesma unidade.
  const xy = pontos.map((p) => [p.x * largura, p.y * altura]);
  // 2. Posição: o punho vira o ponto zero.
  const [px, py] = xy[0];
  const centrado = xy.map(([x, y]) => [x - px, y - py]);
  // 3. Tamanho: divide pela maior distância até o punho.
  const escala = Math.max(...centrado.map(([x, y]) => Math.hypot(x, y)));
  if (!(escala > 0)) return null;
  // 4. Lado: a mão esquerda é espelhada, para ficar comparável à direita.
  const sinal = lado === "Esquerda" ? -1 : 1;
  return centrado.flatMap(([x, y]) => [(sinal * x) / escala, y / escala]);
}
