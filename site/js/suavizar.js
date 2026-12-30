// Só troca a resposta depois de alguns quadros seguidos concordando. Evita que o acorde fique piscando.

export class Suavizador {
  constructor(quadros) {
    this.quadros = quadros;
    this.zerar();
  }

  zerar() {
    this.atual = null;
    this.candidato = null;
    this.vezes = 0;
  }

  passar(classe) {
    this.vezes = classe === this.candidato ? this.vezes + 1 : 1;
    this.candidato = classe;
    if (this.vezes >= this.quadros) this.atual = classe;
    return this.atual;
  }
}
