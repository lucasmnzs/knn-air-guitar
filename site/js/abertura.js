// A abertura: o tampo de um violão desenhado, com cordas que tocam com o mouse ou o dedo, sem câmera.

import { alturaDaCorda, Cordas, notasDo } from "./violao.js";

const AMOSTRAS = ["Sol maior", "Dó maior", "Lá maior", "Ré maior", "Fá maior"];
const VAO = 30; // pontos de tela entre as cordas
const VIBRA = 900;

export function montarAbertura({ tela, vao, convite, botoes, som }) {
  const cordas = new Cordas();
  const calmo = matchMedia("(prefers-reduced-motion: reduce)");
  const fundo = document.createElement("canvas");
  let acorde = AMOSTRAS[0];
  let toques = Array(6).fill(-Infinity);
  let largura = 0, altura = 0, meio = 0, pedido = 0;

  function pintarFundo() {
    const escala = Math.min(2, devicePixelRatio || 1);
    const caixa = tela.getBoundingClientRect();
    if (!caixa.width) return; // escondida enquanto a câmera está ligada
    const lugar = vao.getBoundingClientRect();
    [largura, altura] = [caixa.width, caixa.height];
    meio = lugar.top - caixa.top + lugar.height / 2;
    for (const t of [tela, fundo]) [t.width, t.height] = [largura * escala, altura * escala];
    tela.getContext("2d").scale(escala, escala);
    const c = fundo.getContext("2d");
    c.scale(escala, escala);
    const luz = c.createLinearGradient(0, 0, 0, altura);
    luz.addColorStop(0, "#f7bd5e");
    luz.addColorStop(1, "#e79f38");
    c.fillStyle = luz;
    c.fillRect(0, 0, largura, altura);
    // Veios da madeira
    c.lineWidth = 1;
    for (let y = 4, i = 0; y < altura; y += 7 + ((i * 5) % 9), i++) {
      c.strokeStyle = `rgb(140 72 12 / ${0.07 + ((i * 7) % 5) * 0.018})`;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(largura * 0.3, y + 5, largura * 0.6, y - 5, largura, y + 2);
      c.stroke();
    }
    // Boca e roseta
    const x = largura * (largura < 860 ? 0.66 : 0.73);
    const raio = largura < 860 ? 104 : Math.min(230, largura * 0.17);
    const circulo = (r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(x, meio, r, 0, 2 * Math.PI); c.fill(); };
    [[1.24, "#2a120b"], [1.215, "#fff1d2"], [1.195, "#bf3118"], [1.11, "#fff1d2"], [1.09, "#2a120b"], [1.065, "#eeb052"], [1, "#2a120b"]]
      .forEach(([r, cor]) => circulo(raio * r, cor));
    const dentro = c.createRadialGradient(x - raio * 0.2, meio + raio * 0.3, raio * 0.1, x, meio, raio);
    dentro.addColorStop(0, "#5a2d1a");
    dentro.addColorStop(1, "#1a0a06");
    circulo(raio * 0.975, dentro);
    // Braço, com os trastes
    const [topo, grosso] = [meio - VAO * 3.1, VAO * 6.2];
    const comeco = x + raio * 0.72;
    c.fillStyle = "rgb(42 18 11 / .28)";
    c.fillRect(comeco + 6, topo + 10, largura, grosso);
    c.fillStyle = "#3b1b11";
    c.fillRect(comeco, topo, largura, grosso);
    c.fillStyle = "#d8c08a";
    for (let t = comeco + 34, d = 40; t < largura; t += d, d *= 1.09) c.fillRect(t, topo, 4, grosso);
    // Cavalete
    const cavalete = largura < 860 ? 22 : largura * 0.1;
    c.fillStyle = "rgb(42 18 11 / .28)";
    c.beginPath(); c.roundRect(cavalete - 22, topo - 10, 52, grosso + 36, 10); c.fill();
    c.fillStyle = "#3b1b11";
    c.beginPath(); c.roundRect(cavalete - 26, topo - 16, 52, grosso + 32, 10); c.fill();
    c.fillStyle = "#fff1d2";
    c.fillRect(cavalete + 8, topo + 2, 6, grosso - 4);
    tela.inicio = cavalete + 11;
    pintar();
  }

  function pintar() {
    pedido = 0;
    const c = tela.getContext("2d");
    const agora = performance.now();
    c.drawImage(fundo, 0, 0, largura, altura);
    let vivas = false;
    notasDo(acorde).forEach((midi, i) => {
      const y = meio + (i - 2.5) * VAO;
      const passou = agora - toques[i];
      const viva = passou < VIBRA && !calmo.matches;
      vivas ||= viva;
      const desvio = viva ? 10 * (1 - passou / VIBRA) ** 2 * Math.sin(passou / 8 + i) : 0;
      const traco = (cor, mais, grossura) => {
        c.strokeStyle = cor;
        c.lineWidth = grossura;
        c.beginPath();
        c.moveTo(tela.inicio, y + mais);
        c.quadraticCurveTo(largura * 0.55, y + mais + 2 * desvio, largura, y + mais);
        c.stroke();
      };
      const grossura = 4.6 - i * 0.55;
      traco("rgb(42 18 11 / .4)", 5, grossura);
      traco(midi === null ? "#c89a5a" : "#fff8e6", 0, grossura);
    });
    if (vivas) pedir();
  }
  const pedir = () => { pedido ||= requestAnimationFrame(pintar); };

  function escolher(nome) {
    acorde = nome;
    botoes.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.acorde === nome));
  }

  function tocarAcorde() {
    const notas = notasDo(acorde);
    som.acorde(notas);
    toques = notas.map((n) => (n === null ? -Infinity : performance.now()));
    pedir();
  }

  const pertoDasCordas = (e) => Math.abs(e.clientY - tela.getBoundingClientRect().top - meio) < VAO * 4;

  // O navegador só libera o som depois de um clique, toque ou tecla. Passar o mouse não conta, e no celular o que vale é
  // soltar o dedo. Por isso qualquer gesto na página tenta liberar, e o primeiro nas cordas já toca o acorde.
  const GESTOS = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
  async function liberar(e) {
    const noConvite = e.target === convite;
    if (noConvite && e.type !== "click") return; // o clique vem logo depois
    const nasCordas = noConvite || (e.target === tela && e.type.startsWith("pointer") && pertoDasCordas(e));
    await som.ligar();
    if (convite.hidden) return;
    GESTOS.forEach((g) => document.removeEventListener(g, liberar));
    const focado = document.activeElement === convite;
    convite.hidden = true;
    if (focado) botoes.querySelector("button").focus({ preventScroll: true });
    if (nasCordas) tocarAcorde();
  }
  GESTOS.forEach((g) => document.addEventListener(g, liberar));
  convite.hidden = false;

  for (const nome of AMOSTRAS) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: nome.split(" ")[0] });
    b.dataset.acorde = nome;
    b.setAttribute("aria-label", `Tocar ${nome}`);
    b.addEventListener("click", async () => {
      escolher(nome);
      await som.ligar();
      tocarAcorde();
    });
    botoes.append(b);
  }

  const mexeu = (e) => {
    const y = e.clientY - tela.getBoundingClientRect().top;
    const fracao = 0.5 + ((y - meio) / VAO) * (alturaDaCorda(1, 0.5) - alturaDaCorda(0, 0.5));
    const notas = notasDo(acorde);
    for (const { corda, forca, espera } of cordas.passar(fracao, 0.5, performance.now())) {
      if (notas[corda] === null) continue;
      if (som.ligado) som.tocar(corda, notas[corda], forca, espera); // antes do primeiro gesto, só a corda treme
      toques[corda] = performance.now();
      pedir();
    }
  };
  tela.addEventListener("pointerdown", mexeu);
  tela.addEventListener("pointermove", mexeu);
  tela.addEventListener("pointerleave", () => cordas.zerar());
  // No celular, arrastar em cima das cordas toca; fora delas, a página rola.
  tela.addEventListener("touchstart", (e) => {
    const y = e.touches[0].clientY - tela.getBoundingClientRect().top;
    if (Math.abs(y - meio) < VAO * 4) e.preventDefault();
  }, { passive: false });

  escolher(acorde);
  new ResizeObserver(pintarFundo).observe(tela);
  document.fonts?.ready.then(pintarFundo);
}
