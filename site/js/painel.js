// Desenha na tela o que o KNN está fazendo. Todo texto entra como texto, nunca como HTML.

import { NOTAS, PAUSA } from "./exemplos.js";

const $ = (id) => document.getElementById(id);
const criar = (tipo, classe, texto = "") => {
  const e = document.createElement(tipo);
  if (classe) e.className = classe;
  e.textContent = texto;
  return e;
};

// O que está escolhido para gravar: uma nota e o modo, ou a pausa.
const escolha = { nota: "Dó", modo: "maior" };
const nome = (nota, modo) => (modo === PAUSA ? PAUSA : `${nota} ${modo}`);
const MODOS = ["maior", "menor", PAUSA];

function botao(classe, texto, clicar) {
  const b = criar("button", classe, texto);
  b.type = "button";
  b.addEventListener("click", clicar);
  return b;
}

export function montarAcordes({ gravar, ouvir, apagar, mudou }) {
  let brancas = 0;
  for (const nota of NOTAS) {
    const preta = nota.endsWith("#");
    const tecla = botao(preta ? "tecla preta" : "tecla", nota, () => {
      escolha.nota = nota;
      if (escolha.modo === PAUSA) escolha.modo = "maior";
      mudou();
    });
    tecla.dataset.nota = nota;
    if (preta) {
      tecla.style.left = `${(brancas / 7) * 100}%`; // fica em cima da divisa entre duas brancas
      tecla.setAttribute("aria-label", nota.replace("#", " sustenido"));
    } else brancas += 1;
    $("teclado").append(tecla);
  }
  for (const modo of MODOS) {
    const b = botao("modo", modo[0].toUpperCase() + modo.slice(1), () => { escolha.modo = modo; mudou(); });
    b.dataset.modo = modo;
    $("modos").append(b);
  }
  $("gravar").addEventListener("click", () => gravar(nome(escolha.nota, escolha.modo)));
  $("ouvir").addEventListener("click", () => ouvir(nome(escolha.nota, escolha.modo)));
  $("gravados").addEventListener("click", (e) => {
    const { apagar: qual, escolher } = e.target.closest("button")?.dataset ?? {};
    if (qual) {
      apagar(qual);
      $("gravar").focus();
    }
    if (escolher) {
      const [nota, modo] = escolher.split(" ");
      if (escolher === PAUSA) escolha.modo = PAUSA;
      else Object.assign(escolha, { nota, modo });
      mudou();
      $("gravar").focus();
    }
  });
}

export function atualizarAcordes(exemplos, { ligada, gravando, atual }) {
  const ocupado = Boolean(gravando);
  const pausa = escolha.modo === PAUSA;
  const classe = nome(escolha.nota, escolha.modo);
  document.querySelectorAll(".tecla").forEach((tecla) => {
    const { nota } = tecla.dataset;
    tecla.setAttribute("aria-pressed", !pausa && nota === escolha.nota);
    tecla.classList.toggle("tem", !pausa && exemplos.quantos(nome(nota, escolha.modo)) > 0);
    tecla.classList.toggle("tocando", atual?.split(" ")[0] === nota);
    tecla.disabled = ocupado;
  });
  document.querySelectorAll(".modo").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.modo === escolha.modo);
    b.disabled = ocupado;
  });
  $("gravar").textContent = ocupado ? `Gravando ${gravando}` : `Gravar ${classe}`;
  $("gravar").disabled = !ligada || ocupado;
  $("ouvir").disabled = pausa || ocupado;
  $("gravados").replaceChildren(...exemplos.classes().map((c) => {
    const etiqueta = criar("li", c === atual ? "etiqueta atual" : "etiqueta");
    const b1 = criar("button", "", `${c} · ${exemplos.quantos(c)}`);
    b1.dataset.escolher = c;
    b1.setAttribute("aria-label", `Escolher ${c}, ${exemplos.quantos(c)} exemplos`);
    const b2 = criar("button", "", "×");
    b2.dataset.apagar = c;
    b2.setAttribute("aria-label", `Apagar ${c}`);
    b1.disabled = b2.disabled = ocupado;
    etiqueta.append(b1, b2);
    return etiqueta;
  }));
}

export function mostrarVotos(resposta) {
  const barras = resposta?.votos.map((v) => {
    const linha = criar("li");
    const barra = document.createElement("progress");
    barra.max = resposta.vizinhos.length;
    barra.value = v.votos;
    barra.setAttribute("aria-label", `Votos em ${v.classe}`);
    linha.append(criar("span", "", v.classe), barra, criar("span", "", `${v.votos} de ${resposta.vizinhos.length}`));
    return linha;
  }) ?? [];
  $("votos").replaceChildren(...barras);
  const linhas = resposta?.vizinhos.map((v, i) => {
    const tr = document.createElement("tr");
    tr.append(criar("td", "", `${i + 1}º`), criar("td", "", v.classe), criar("td", "", v.distancia.toFixed(2)));
    return tr;
  }) ?? [];
  $("vizinhos").replaceChildren(...linhas);
}
