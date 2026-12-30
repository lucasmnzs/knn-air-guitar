// Som de violão feito por conta, sem nenhuma gravação.
// Método de Karplus-Strong: um chiado curto (a palhetada) dá voltas em um trecho de memória do tamanho de uma
// vibração da corda. A cada volta perde um pouco de brilho e de força, como uma corda de verdade.

const DURACAO = 3;
export const frequencia = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function corda(midi, taxa) {
  const f = frequencia(midi);
  const volta = taxa / f; // quantas amostras dura uma vibração
  const inteiro = Math.floor(volta - 0.6);
  const resto = volta - 0.5 - inteiro; // a média entre vizinhas já atrasa meia amostra
  const ajuste = (1 - resto) / (1 + resto); // filtro que completa a fração, para a nota sair afinada
  const segundos = Math.max(1.8, 4.5 - (midi - 40) * 0.07); // corda aguda morre antes
  const perda = 10 ** (-3 / (f * segundos));

  // A palhetada: chiado suavizado, sempre igual, tocado a um quinto do comprimento da corda.
  let semente = 1234 + midi;
  const sorteio = () => { semente = (semente * 16807) % 2147483647; return (semente / 2147483647) * 2 - 1; };
  let suave = 0;
  const chiado = Array.from({ length: inteiro }, () => (suave += 0.45 * (sorteio() - suave)));
  const toque = Math.max(1, Math.round(inteiro * 0.2));
  const palheta = chiado.map((v, i) => v - chiado[(i - toque + inteiro) % inteiro]);
  const media = palheta.reduce((s, v) => s + v, 0) / inteiro;

  const memoria = Float64Array.from(palheta, (v) => v - media);
  const saida = new Float32Array(Math.floor(DURACAO * taxa));
  let anterior = 0, entrou = 0, saiu = 0, maior = 0;
  for (let i = 0; i < saida.length; i++) {
    const lugar = i % inteiro;
    const agora = memoria[lugar];
    const mansa = perda * 0.5 * (agora + anterior);
    anterior = agora;
    saiu = ajuste * mansa + entrou - ajuste * saiu;
    entrou = mansa;
    memoria[lugar] = saiu;
    saida[i] = agora;
    maior = Math.max(maior, Math.abs(agora));
  }
  const some = Math.floor(0.3 * taxa);
  for (let i = 0; i < saida.length; i++) saida[i] *= (0.9 / maior) * Math.min(1, (saida.length - i) / some);
  return saida;
}

export class Som {
  constructor() {
    this.contexto = null;
    this.notas = new Map();
    this.tocando = Array(6).fill(null);
  }

  // Precisa ser chamado em um clique: o navegador só libera som depois de um gesto da pessoa.
  ligar() {
    if (!this.contexto) {
      const c = new AudioContext({ latencyHint: "interactive" });
      this.contexto = c;
      // O corpo do violão reforça alguns graves e segura o brilho.
      const filtro = (type, frequency, Q, gain) => new BiquadFilterNode(c, { type, frequency, Q, gain });
      const corpo = [filtro("peaking", 105, 1.6, 5), filtro("peaking", 210, 1.4, 4), filtro("highshelf", 3800, 0.7, -7)];
      this.entrada = corpo[0];
      const limite = new DynamicsCompressorNode(c, { threshold: -14, ratio: 6, attack: 0.002, release: 0.15 });
      [...corpo, limite, c.destination].reduce((a, b) => (a.connect(b), b));
    }
    return this.contexto.resume();
  }

  // Falso enquanto o navegador segura o som, à espera de um gesto da pessoa.
  get ligado() { return this.contexto?.state === "running"; }

  // Calcula as notas antes, para a primeira palhetada não atrasar.
  preparar(notas) {
    for (const midi of notas) {
      if (midi === null || this.notas.has(midi)) continue;
      const amostras = corda(midi, this.contexto.sampleRate);
      const memoria = this.contexto.createBuffer(1, amostras.length, this.contexto.sampleRate);
      memoria.copyToChannel(amostras, 0);
      this.notas.set(midi, memoria);
    }
  }

  tocar(qual, midi, forca = 0.8, espera = 0) {
    if (!this.contexto || midi === null) return;
    this.preparar([midi]);
    const quando = this.contexto.currentTime + espera;
    this.abafar(qual, quando); // cada corda só toca uma nota por vez
    const fonte = new AudioBufferSourceNode(this.contexto, { buffer: this.notas.get(midi) });
    const volume = new GainNode(this.contexto, { gain: 0.35 * forca });
    fonte.connect(volume).connect(this.entrada);
    fonte.start(quando);
    fonte.onended = () => volume.disconnect();
    this.tocando[qual] = { fonte, volume };
  }

  abafar(qual, quando = this.contexto?.currentTime) {
    const nota = this.tocando[qual];
    if (!nota) return;
    nota.volume.gain.setTargetAtTime(0, quando, 0.012);
    nota.fonte.stop(quando + 0.1);
    this.tocando[qual] = null;
  }

  calar() { this.tocando.forEach((_, i) => this.abafar(i)); }

  acorde(notas) {
    let ordem = 0;
    this.calar();
    notas.forEach((midi, i) => { if (midi !== null) this.tocar(i, midi, 0.8, 0.03 * ordem++); });
  }

  // Atraso do próprio áudio, em milissegundos, segundo o navegador.
  atraso() { return this.contexto ? 1000 * (this.contexto.baseLatency + (this.contexto.outputLatency || 0)) : 0; }
}
