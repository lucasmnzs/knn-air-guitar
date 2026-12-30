// K vizinhos mais próximos. Não há treino: os exemplos gravados são o modelo.

export const DISTANCIAS = {
  euclidiana: (a, b) => Math.sqrt(a.reduce((soma, v, i) => soma + (v - b[i]) ** 2, 0)),
  manhattan: (a, b) => a.reduce((soma, v, i) => soma + Math.abs(v - b[i]), 0),
  cosseno: (a, b) => {
    let ab = 0, aa = 0, bb = 0;
    a.forEach((v, i) => { ab += v * b[i]; aa += v * v; bb += b[i] * b[i]; });
    return 1 - ab / Math.sqrt(aa * bb);
  },
};

export function vizinhos(numeros, exemplos, k, distancia) {
  const medir = DISTANCIAS[distancia];
  return exemplos
    .map((e) => ({ classe: e.classe, gravacao: e.gravacao, distancia: medir(numeros, e.numeros) }))
    .sort((a, b) => a.distancia - b.distancia)
    .slice(0, k);
}

// Devolve a classe vencedora, ou classe null e o motivo da recusa.
export function reconhecer(numeros, exemplos, regras) {
  const perto = vizinhos(numeros, exemplos, regras.k, regras.distancia);
  if (!perto.length) return { classe: null, motivo: "sem exemplos", vizinhos: [], votos: [] };
  const contagem = new Map();
  for (const v of perto) {
    const c = contagem.get(v.classe) ?? { classe: v.classe, votos: 0, soma: 0 };
    c.votos += 1;
    c.soma += v.distancia;
    contagem.set(v.classe, c);
  }
  // Empate: ganha quem tem a menor distância média.
  const votos = [...contagem.values()].sort((a, b) => b.votos - a.votos || a.soma / a.votos - b.soma / b.votos);
  const resposta = { classe: votos[0].classe, motivo: "", vizinhos: perto, votos };
  if (perto[0].distancia > regras.corte) return { ...resposta, classe: null, motivo: "nenhum exemplo parecido" };
  if (votos[0].votos / perto.length < regras.votosMinimos) return { ...resposta, classe: null, motivo: "votação dividida" };
  return resposta;
}
