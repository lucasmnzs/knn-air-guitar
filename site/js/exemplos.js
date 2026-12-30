// Guarda os exemplos na memória. Só vão para o navegador se a pessoa pedir.

import { vizinhos } from "./knn.js";

export const NOTAS = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];
export const PAUSA = "Pausa";
export const CLASSES = [...["maior", "menor"].flatMap((modo) => NOTAS.map((nota) => `${nota} ${modo}`)), PAUSA];
const CHAVE = "ensine-sua-mao";
const NUMEROS = 42;
const MAXIMO = 2000;

const valido = (e) => CLASSES.includes(e?.classe) && Number.isInteger(e.gravacao)
  && Array.isArray(e.numeros) && e.numeros.length === NUMEROS && e.numeros.every(Number.isFinite);

// A primeira versão guardava "Sol" no lugar de "Sol maior".
const atualizar = (e) => (NOTAS.includes(e?.classe) ? { ...e, classe: `${e.classe} maior` } : e);

export class Exemplos {
  constructor(lista = []) { this.lista = lista; }

  acrescentar(classe, amostras) {
    const gravacao = this.lista.reduce((maior, e) => Math.max(maior, e.gravacao), 0) + 1;
    this.lista.push(...amostras.map((numeros) => ({ classe, gravacao, numeros })));
    return gravacao;
  }

  apagar(classe) { this.lista = this.lista.filter((e) => e.classe !== classe); }
  quantos(classe) { return this.lista.filter((e) => e.classe === classe).length; }
  classes() { return CLASSES.filter((c) => this.quantos(c) > 0); }

  // Com qual outro acorde esta gravação se confunde? Devolve null se estiver bem separada.
  parecido(gravacao, regras) {
    const novos = this.lista.filter((e) => e.gravacao === gravacao);
    const outros = this.lista.filter((e) => e.gravacao !== gravacao);
    const conta = new Map();
    for (const e of novos) {
      const [v] = vizinhos(e.numeros, outros.filter((o) => o.classe !== e.classe), 1, regras.distancia);
      if (v && v.distancia < regras.corte / 2) conta.set(v.classe, (conta.get(v.classe) ?? 0) + 1);
    }
    const [pior] = [...conta].sort((a, b) => b[1] - a[1]);
    return pior && pior[1] >= novos.length * 0.3 ? pior[0] : null;
  }

  guardar(onde = localStorage) { onde.setItem(CHAVE, JSON.stringify(this.lista)); }

  static carregar(onde = localStorage) {
    try {
      const lista = JSON.parse(onde.getItem(CHAVE) ?? "[]");
      return new Exemplos(Array.isArray(lista) && lista.length <= MAXIMO ? lista.map(atualizar).filter(valido) : []);
    } catch {
      return new Exemplos();
    }
  }

  static esquecer(onde = localStorage) { onde.removeItem(CHAVE); }
}
