// Uma gravação: contagem de 3 segundos e depois 10 exemplos espaçados, em cerca de 2 segundos.

const ESPERA = 3000, INTERVALO = 200, QUANTOS = 10, LIMITE = 5000, MINIMO = 5;

export class Gravador {
  constructor(classe, agora) {
    this.classe = classe;
    this.comeco = agora + ESPERA;
    this.proximo = this.comeco;
    this.amostras = [];
  }

  // Recebe os números do quadro, ou null sem mão. Devolve o andamento.
  passar(numeros, agora) {
    if (agora < this.comeco) return { fase: "contagem", faltam: Math.ceil((this.comeco - agora) / 1000) };
    if (numeros && agora >= this.proximo) {
      this.amostras.push(numeros);
      this.proximo = agora + INTERVALO;
    }
    const acabou = this.amostras.length >= QUANTOS || agora > this.comeco + LIMITE;
    if (!acabou) return { fase: "gravando", feitos: this.amostras.length, total: QUANTOS };
    return { fase: this.amostras.length >= MINIMO ? "pronto" : "falhou" };
  }
}
