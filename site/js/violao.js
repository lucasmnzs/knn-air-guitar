// O violão sem o som: as notas de cada acorde, qual mão faz o quê e quando um dedo cruza uma corda.

// Afinação padrão, da corda mais grave para a mais aguda: Mi, Lá, Ré, Sol, Si, Mi (números MIDI).
export const AFINACAO = [40, 45, 50, 55, 59, 64];

// Casa apertada em cada corda. "x" é corda que não toca.
const FORMAS = {
  "Dó maior": "x32010", "Dó# maior": "x46664", "Ré maior": "xx0232", "Ré# maior": "x68886",
  "Mi maior": "022100", "Fá maior": "133211", "Fá# maior": "244322", "Sol maior": "320003",
  "Sol# maior": "466544", "Lá maior": "x02220", "Lá# maior": "x13331", "Si maior": "x24442",
  "Dó menor": "x35543", "Dó# menor": "x46654", "Ré menor": "xx0231", "Ré# menor": "x68876",
  "Mi menor": "022000", "Fá menor": "133111", "Fá# menor": "244222", "Sol menor": "355333",
  "Sol# menor": "466444", "Lá menor": "x02210", "Lá# menor": "x13321", "Si menor": "x24432",
};

// As 6 notas do acorde; null na corda muda. Sem acorde ou na Pausa, todas ficam mudas.
export function notasDo(acorde) {
  const forma = FORMAS[acorde] ?? "xxxxxx";
  return [...forma].map((casa, i) => (casa === "x" ? null : AFINACAO[i] + Number(casa)));
}

// As cordas saem da mão do acorde, na altura dela. Tudo em frações da tela espelhada, de 0 a 1.
const PASSO = 0.05;
export const alturaDaCorda = (i, centro) => centro + (i - 2.5) * PASSO;

// Altura das cordas: segue a mão do acorde devagar e fica sempre inteira na tela.
export function seguirCentro(centro, mao) {
  const alvo = Math.min(0.75, Math.max(0.2, mao.pontos[9].y)); // 9 é a base do dedo médio
  return centro === null ? alvo : centro + 0.2 * (alvo - centro);
}

// A média das pontas dos cinco dedos.
export function mediaDasPontas(pontos) {
  const pontas = [4, 8, 12, 16, 20].map((i) => pontos[i]);
  return { x: 1 - pontas.reduce((s, p) => s + p.x, 0) / 5, y: pontas.reduce((s, p) => s + p.y, 0) / 5 };
}

const LEMBRA = 700; // milissegundos
const longe = (a, b) => Math.hypot(a.pontos[0].x - b.pontos[0].x, a.pontos[0].y - b.pontos[0].y);

// Decide qual mão faz o acorde e qual balança. Lembra onde cada uma estava, para não trocar se uma sumir por um instante.
export class Papeis {
  constructor() { this.zerar(); }

  zerar() { this.acorde = this.balanca = null; this.visto = -Infinity; }

  separar(maos, agora, canhoto) {
    const lembra = this.acorde && this.balanca && agora - this.visto < LEMBRA;
    if (maos.length < 2) {
      const [uma = null] = maos;
      if (uma && lembra && longe(uma, this.balanca) < longe(uma, this.acorde)) {
        this.balanca = uma;
        return { acorde: null, balanca: uma };
      }
      if (uma) this.acorde = uma;
      return { acorde: uma, balanca: null };
    }
    let [a, b] = maos;
    // Na tela espelhada, o acorde fica à esquerda. Para canhoto, à direita.
    const trocar = lembra
      ? longe(a, this.acorde) + longe(b, this.balanca) > longe(b, this.acorde) + longe(a, this.balanca)
      : (a.pontos[0].x < b.pontos[0].x) !== canhoto;
    if (trocar) [a, b] = [b, a];
    Object.assign(this, { acorde: a, balanca: b, visto: agora });
    return { acorde: a, balanca: b };
  }
}

const FOLGA = PASSO * 0.15; // é preciso passar um pouco da corda; um tremor em cima dela não toca
const SUMIU = 200; // milissegundos sem ver a mão até esquecer onde ela estava

export class Cordas {
  constructor() { this.zerar(); }

  zerar() {
    this.lados = Array(6).fill(0);
    this.antes = null;
  }

  // De que lado de cada corda está a altura y. Em cima da corda, vale o lado anterior.
  ladosDe(y, centro, antes) {
    return antes.map((lado, i) => {
      const distancia = y - alturaDaCorda(i, centro);
      return Math.abs(distancia) < FOLGA ? lado : Math.sign(distancia);
    });
  }

  // Recebe a altura da mão que balança, ou null. Devolve as cordas cruzadas, na ordem do movimento.
  passar(y, centro, agora) {
    if (this.antes && agora - this.antes.agora > SUMIU) this.zerar();
    if (y === null || centro === null) return [];
    const { antes } = this;
    this.antes = { y, centro, agora };
    // Se as cordas andaram, refaz a posição antiga em relação a elas. Assim só o balanço toca.
    const velhos = antes && antes.centro !== centro ? this.ladosDe(antes.y, centro, this.lados) : this.lados;
    this.lados = this.ladosDe(y, centro, velhos);
    const cruzadas = this.lados.flatMap((lado, i) => (velhos[i] && lado !== velhos[i] ? [i] : []));
    if (!cruzadas.length) return [];
    const andou = y - antes.y;
    if (andou < 0) cruzadas.reverse();
    const tempo = Math.max(1, agora - antes.agora);
    const forca = Math.min(1, 0.45 + (Math.abs(andou) / tempo) * 1000 * 0.25);
    // A mão não cruza todas ao mesmo tempo: espalha as cordas pelo tempo do quadro, no máximo 40 ms.
    const intervalo = Math.min(tempo, 40) / 6;
    return cruzadas.map((corda, ordem) => ({ corda, forca, espera: (ordem * intervalo) / 1000 }));
  }
}
