// Liga e desliga a câmera, e traduz cada erro em uma orientação.

const MENSAGENS = {
  NotAllowedError: "A câmera foi bloqueada. Clique no ícone ao lado do endereço do site e permita. No Windows, confira também Configurações > Privacidade > Câmera.",
  NotFoundError: "Nenhuma câmera foi encontrada. Conecte uma webcam e tente de novo.",
  NotReadableError: "A câmera não respondeu. Feche outros programas que possam estar usando a câmera e tente de novo.",
};

export function explicarErro(erro) {
  return MENSAGENS[erro.name] ?? `Não consegui ligar a câmera (${erro.name}: ${erro.message}).`;
}

export async function ligar(video) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("o navegador só libera a câmera em HTTPS ou em localhost");
  }
  const tamanho = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: "user" };
  let fluxo;
  try {
    fluxo = await navigator.mediaDevices.getUserMedia({ video: tamanho, audio: false });
  } catch (erro) {
    if (erro.name !== "OverconstrainedError") throw erro;
    fluxo = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }
  video.srcObject = fluxo;
  await video.play();
  return fluxo;
}

export function desligar(video) {
  video.srcObject?.getTracks().forEach((faixa) => faixa.stop());
  video.srcObject = null;
}

// Chama `usar` a cada quadro novo. Um quadro que chega durante a conta é descartado, então não forma fila.
export function acompanhar(video, usar) {
  let ativo = true;
  let ultimo = -1;
  const pedir = () => (video.requestVideoFrameCallback
    ? video.requestVideoFrameCallback(passo)
    : requestAnimationFrame(passo));
  function passo() {
    if (!ativo) return;
    if (video.currentTime !== ultimo && video.videoWidth > 0) {
      ultimo = video.currentTime;
      usar();
    }
    pedir();
  }
  pedir();
  return () => { ativo = false; };
}
