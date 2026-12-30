// Mede quanto tempo cada quadro levou. Guarda os últimos 300, cerca de 10 segundos.

const GUARDAR = 300;

export class Medidor {
  constructor() { this.zerar(); }

  zerar() {
    this.tempos = [];
    this.momentos = [];
  }

  anotar(duracao, momento) {
    this.tempos.push(duracao);
    this.momentos.push(momento);
    if (this.tempos.length > GUARDAR) {
      this.tempos.shift();
      this.momentos.shift();
    }
  }

  resumo() {
    const total = this.tempos.length;
    if (!total) return { total, mediana: 0, p95: 0, porSegundo: 0 };
    const ordem = [...this.tempos].sort((a, b) => a - b);
    const corte = (parte) => ordem[Math.min(total - 1, Math.ceil(parte * total) - 1)];
    const janela = this.momentos.at(-1) - this.momentos[0];
    return { total, mediana: corte(0.5), p95: corte(0.95), porSegundo: janela > 0 ? (1000 * (total - 1)) / janela : 0 };
  }
}
