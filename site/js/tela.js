import { montarAbertura } from "./abertura.js";
import { acompanhar, desligar, explicarErro, ligar } from "./camera.js";
import { mostrarCusto } from "./custo.js";
import { desenhar, desenharCordas, limpar } from "./desenho.js";
import { Exemplos, PAUSA } from "./exemplos.js";
import { Gravador } from "./gravador.js";
import { reconhecer } from "./knn.js";
import * as mao from "./mao.js";
import { Medidor } from "./medidor.js";
import { atualizarAcordes, montarAcordes, mostrarVotos } from "./painel.js";
import { preparar } from "./preparo.js";
import { Som } from "./som.js";
import { Suavizador } from "./suavizar.js";
import { Cordas, mediaDasPontas, notasDo, Papeis, seguirCentro } from "./violao.js";

const $ = (id) => document.getElementById(id);
const video = $("video");
const tela = $("pontos");
const regras = await (await fetch(new URL("../modelo/regras.json", import.meta.url))).json();
const medidor = new Medidor();
const suavizador = new Suavizador(regras.quadrosSeguidos);
let exemplos = Exemplos.carregar();
let gravador = null;
let parar = null;
let ligando = false; // do clique em ligar até desligar
let vez = 0; // muda a cada liga e desliga, para um carregamento antigo não ligar a câmera de volta
const som = new Som();
const cordas = new Cordas();
let toques = Array(6).fill(-Infinity);
const papeis = new Papeis();
let centro = null; // altura das cordas na tela
let inicioDasCordas = 0;
let firme = { acorde: null, visto: 0 }; // último acorde reconhecido, para uma falha rápida não calar as cordas
let proximaTroca = 0;
let custoDe = null; // lista que a tabela de custo já mostra

const avisar = (texto, erro = false) => {
  if ($("aviso").textContent !== texto) $("aviso").textContent = texto;
  $("aviso").classList.toggle("erro", erro);
};
const contar = (texto) => { if ($("ensino").textContent !== texto) $("ensino").textContent = texto; };
const grande = (texto, tipo = "") => {
  $("resposta").textContent = texto;
  $("resposta").className = tipo;
};
const redesenhar = () => {
  atualizarAcordes(exemplos, { ligada: Boolean(parar), gravando: gravador?.classe, atual: suavizador.atual });
  if (parar) mao.quantas($("balanco").checked ? 2 : 1);
  const agora = exemplos.lista.length;
  if (agora === custoDe) return; // mede de novo só quando a quantidade de exemplos muda
  custoDe = agora;
  mostrarCusto($("custo"), exemplos, regras);
  prepararNotas();
};

// Calcula as notas dos acordes gravados antes da primeira batida.
function prepararNotas() {
  if (som.contexto) exemplos.classes().forEach((classe) => som.preparar(notasDo(classe)));
}

function quadro() {
  const inicio = performance.now();
  let maos;
  try {
    maos = mao.achar(video);
  } catch (erro) {
    encerrar();
    avisar(`O reconhecimento parou (${erro.message}). Ligue a câmera de novo.`, true);
    return;
  }
  if (tela.width !== video.videoWidth || tela.height !== video.videoHeight) {
    tela.width = video.videoWidth;
    tela.height = video.videoHeight;
  }
  const canhoto = $("canhoto").checked;
  const { acorde: achada, balanca } = papeis.separar(maos, inicio, canhoto);
  const numeros = achada && preparar(achada.pontos, achada.lado, video.videoWidth, video.videoHeight);
  const resposta = !gravador && numeros && exemplos.classes().length >= 2 ? reconhecer(numeros, exemplos.lista, regras) : null;
  const antes = suavizador.atual;
  if (!gravador) suavizador.passar(resposta?.classe ?? null);
  const violao = $("balanco").checked && !gravador ? balancar(achada, balanca, canhoto) : null;
  medidor.anotar(performance.now() - inicio, inicio);

  limpar(tela);
  maos.forEach((m) => desenhar(tela, m.pontos, $("numeros").checked));
  if (violao) desenharCordas(tela, violao);
  if (gravador) gravar(numeros);
  else mostrarResposta(achada, resposta);
  if (antes !== suavizador.atual) redesenhar();
  if (performance.now() >= proximaTroca) { // os números mudam 5 vezes por segundo, para dar para ler
    proximaTroca = performance.now() + 200;
    mostrarVotos(resposta);
    mostrarVelocidade(achada);
  }
}

const ESQUECE = 700; // milissegundos sem reconhecer até as cordas ficarem mudas

function balancar(acorde, balanca, canhoto) {
  const agora = performance.now();
  if (suavizador.atual) {
    if (suavizador.atual === PAUSA && firme.acorde !== PAUSA) som.calar();
    firme = { acorde: suavizador.atual, visto: agora };
  } else if (agora - firme.visto > ESQUECE) firme.acorde = null;
  if (acorde) {
    centro = seguirCentro(centro, acorde);
    inicioDasCordas = 1 - acorde.pontos[9].x;
  }
  const notas = notasDo(firme.acorde);
  const media = balanca && mediaDasPontas(balanca.pontos);
  for (const { corda, forca, espera } of cordas.passar(media?.y ?? null, centro, agora)) {
    if (notas[corda] === null) continue;
    som.tocar(corda, notas[corda], forca, espera);
    toques[corda] = agora;
  }
  // Sem acorde ou na Pausa, as cordas somem da tela.
  return notas.some((n) => n !== null) ? { notas, toques, centro, inicio: inicioDasCordas, canhoto, media } : null;
}

function largarViolao() {
  cordas.zerar();
  papeis.zerar();
  som.calar();
  firme = { acorde: null, visto: 0 };
  centro = null;
  toques = Array(6).fill(-Infinity);
}

function mostrarResposta(achada, resposta) {
  if (firme.acorde) return grande(firme.acorde);
  if (!achada) return grande("Mostre uma mão", "fraco");
  if (exemplos.classes().length < 2) return grande("Grave pelo menos 2 acordes", "fraco");
  if (suavizador.atual) return grande(suavizador.atual);
  return grande("Não reconheci", "fraco");
}

function gravar(numeros) {
  const { classe } = gravador;
  const passo = gravador.passar(numeros, performance.now());
  if (passo.fase === "contagem") return grande(`${classe} em ${passo.faltam}`, "contagem");
  if (passo.fase === "gravando") return grande(numeros ? `Gravando ${classe}: ${passo.feitos} de ${passo.total}` : "Mostre a mão", "contagem");
  if (passo.fase === "falhou") {
    contar(`Não consegui ver a mão o bastante para gravar ${classe}. Tente de novo.`);
  } else {
    const numero = exemplos.acrescentar(classe, gravador.amostras);
    const outro = exemplos.parecido(numero, regras);
    contar(outro
      ? `Gravei ${classe}, mas ficou parecido com ${outro}. Se ele se confundir, apague e use uma posição mais diferente.`
      : `Gravei ${classe}. ${exemplos.classes().length < 2 ? "Agora grave outro acorde, com outra posição." : "Faça o acorde e balance a outra mão, ou grave mais."}`);
  }
  gravador = null;
  suavizador.zerar();
  redesenhar();
}

function mostrarVelocidade(achada) {
  const { mediana, p95, porSegundo, total } = medidor.resumo();
  $("lado").textContent = achada ? `${achada.lado} (${Math.round(achada.certeza * 100)}%)` : "–";
  $("mediana").textContent = total ? `${mediana.toFixed(1)} ms` : "–";
  $("p95").textContent = total ? `${p95.toFixed(1)} ms` : "–";
  $("atraso").textContent = $("balanco").checked && total ? `${(mediana + som.atraso()).toFixed(0)} ms, sem contar a câmera` : "–";
  $("ritmo").textContent = porSegundo ? porSegundo.toFixed(0) : "–";
}

async function comecar() {
  const minha = ++vez;
  som.ligar().then(prepararNotas); // aproveita o clique: sem ele, o navegador bloqueia o som
  $("ligar").disabled = true;
  ligando = true;
  try {
    avisar("Carregando o MediaPipe. Na primeira vez são cerca de 22 MB.");
    await mao.carregar($("processador").value).catch((erro) => {
      console.error(erro);
      throw new Error("não consegui carregar o reconhecimento de mãos. Confira a internet e tente de novo");
    });
    if (minha !== vez) return;
    avisar("Permita o uso da câmera no aviso do navegador.");
    await ligar(video);
    if (minha !== vez) return desligar(video);
    medidor.zerar();
    video.srcObject.getVideoTracks()[0].addEventListener("ended", () => {
      encerrar();
      avisar("A câmera foi desconectada. Conecte de novo e ligue a câmera.", true);
    });
    trocarTela(true);
    avisar("Câmera ligada.");
    parar = acompanhar(video, quadro);
    redesenhar();
  } catch (erro) {
    if (minha !== vez) return;
    encerrar();
    avisar(explicarErro(erro), true);
  }
}

// A abertura dá lugar ao estúdio quando a câmera liga, e volta quando ela desliga.
function trocarTela(comCamera) {
  const mudou = $("estudio").hidden === comCamera;
  $("abertura").hidden = comCamera;
  $("estudio").hidden = !comCamera;
  if (!mudou) return;
  scrollTo(0, 0);
  (comCamera ? $("marca") : $("ligar")).focus({ preventScroll: true });
}

function encerrar() {
  ligando = false;
  vez++;
  largarViolao();
  parar?.();
  parar = null;
  gravador = null;
  suavizador.zerar();
  desligar(video);
  mao.fechar();
  limpar(tela);
  grande("");
  mostrarVotos(null);
  $("ligar").disabled = !$("aceite").checked;
  trocarTela(false);
  redesenhar();
}

montarAcordes({
  mudou: redesenhar,
  ouvir(classe) {
    som.ligar().then(() => som.acorde(notasDo(classe)));
  },
  gravar(classe) {
    largarViolao();
    gravador = new Gravador(classe, performance.now());
    contar(`Prepare a posição de ${classe}. Durante a gravação, mexa a mão bem devagar.`);
    redesenhar();
  },
  apagar(classe) {
    exemplos.apagar(classe);
    largarViolao();
    suavizador.zerar();
    contar(`Apaguei ${classe}.`);
    redesenhar();
  },
});

$("guardar").addEventListener("click", () => {
  try {
    exemplos.guardar();
    contar("Acordes guardados neste navegador.");
  } catch {
    contar("O navegador não deixou guardar os acordes.");
  }
});
$("esquecer").addEventListener("click", () => {
  largarViolao();
  exemplos = new Exemplos();
  Exemplos.esquecer();
  gravador = null;
  suavizador.zerar();
  contar("Tudo apagado, inclusive o que estava guardado neste navegador.");
  redesenhar();
});
$("aceite").addEventListener("change", (e) => {
  if (!e.target.checked && ligando) encerrar();
  $("ligar").disabled = !e.target.checked || ligando;
  if (!ligando) avisar(e.target.checked ? "Tudo certo. Agora ligue a câmera." : "Marque o aceite para liberar a câmera.");
});
$("ligar").addEventListener("click", comecar);
$("balanco").addEventListener("change", () => { largarViolao(); medidor.zerar(); redesenhar(); });
$("canhoto").addEventListener("change", largarViolao);
$("desligar").addEventListener("click", () => { encerrar(); avisar("Câmera desligada."); });
$("imagem").addEventListener("change", (e) => $("palco").classList.toggle("so-pontos", !e.target.checked));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && ligando) {
    encerrar();
    avisar("A câmera foi desligada porque você saiu desta aba.");
  }
});
montarAbertura({ tela: $("tampo"), vao: $("vao"), convite: $("convite"), botoes: $("amostras"), som });
// O navegador pode restaurar as caixas marcadas de uma visita anterior. O aceite sempre começa vazio.
$("aceite").checked = false;
$("ligar").disabled = true;
if (exemplos.lista.length) contar("Encontrei os acordes que você guardou neste navegador.");
redesenhar();
