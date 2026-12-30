// Conversa com o MediaPipe: entra um quadro da câmera, saem os 21 pontos da mão.
// A biblioteca só é carregada quando `carregar` é chamada, depois do aceite da pessoa.

let detector = null;
let ultimoTempo = 0;
let procuradas = 1;

export async function carregar(processador = "CPU") {
  fechar();
  procuradas = 1;
  const { FilesetResolver, HandLandmarker } = await import("../terceiros/mediapipe/vision_bundle.mjs");
  const arquivos = await FilesetResolver.forVisionTasks(new URL("../terceiros/mediapipe/wasm", import.meta.url).href);
  detector = await HandLandmarker.createFromOptions(arquivos, {
    baseOptions: { modelAssetPath: new URL("../modelo/hand_landmarker.task", import.meta.url).href, delegate: processador },
    runningMode: "VIDEO",
    numHands: 1,
  });
}

export function fechar() {
  detector?.close();
  detector = null;
}

// Trocar a quantidade faz o MediaPipe procurar as mãos de novo, então só muda quando a pessoa pede.
export function quantas(numero) {
  if (!detector || numero === procuradas) return;
  procuradas = numero;
  detector.setOptions({ numHands: numero });
}

// Devolve uma lista, vazia quando não há mão. x e y vão de 0 a 1 na imagem original, sem espelho.
export function achar(video) {
  if (!detector) return [];
  ultimoTempo = Math.max(performance.now(), ultimoTempo + 1); // o MediaPipe exige tempo sempre crescente
  const resposta = detector.detectForVideo(video, ultimoTempo);
  return resposta.landmarks.map((pontos, i) => {
    const lado = resposta.handedness[i][0];
    return { pontos, lado: lado.categoryName === "Left" ? "Esquerda" : "Direita", certeza: lado.score };
  });
}
