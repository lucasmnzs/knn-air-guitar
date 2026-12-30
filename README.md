# Ensine sua mão

**Um violão no ar, tocado pela webcam. Você inventa uma posição de mão para cada acorde, e um KNN aprende na hora.**

### [Abrir o site](https://ensine-sua-mao.lucca-menezes.workers.dev/)

Abre direto no navegador, sem instalar nada. Ao ligar a câmera, o navegador baixa cerca de 22 MB, antes da compressão, então prefira o Wi-Fi.

![Página inicial: o título Ensine sua mão sobre o tampo de um violão](site/previa.png)

![JavaScript](https://img.shields.io/badge/JavaScript-sem_framework-F7DF1E?logo=javascript&logoColor=black)
![MediaPipe](https://img.shields.io/badge/MediaPipe-no_navegador-0097A7?logo=mediapipe&logoColor=white)
![KNN](https://img.shields.io/badge/KNN-feito_do_zero-BF3118)
![Custo](https://img.shields.io/badge/custo-zero-2E7D32)
[![Licença](https://img.shields.io/badge/licença-MIT-2b2233)](LICENSE)

Tudo roda **dentro do navegador da pessoa**. A imagem não é enviada, não há servidor para pagar e o visitante não instala nada.

O projeto existe para mostrar a tecnologia de um jeito interativo, e não para disputar taxa de acerto. O acerto não foi medido ainda; há um
[plano opcional](docs/estatistica.md) de como medir.

**Índice:** [Como funciona](#como-funciona) · [Pronto e feito aqui](#o-que-é-pronto-e-o-que-foi-feito-aqui) · [Processos](#mapa-dos-processos) ·
[Como rodar](#como-rodar) · [Decisões](#decisões-de-projeto) · [Limites](#limites) · [Privacidade](#privacidade) · [Licença](#licença-e-créditos)

## Como funciona

1. A câmera entrega um quadro, com 921.600 números.
2. O **MediaPipe**, uma rede neural pronta do Google, resume cada mão em 21 pontos.
3. O projeto tira a posição, o tamanho e o lado da mão. Sobram 42 números, só com a forma do gesto.
4. O **KNN** compara esses números com os exemplos que a pessoa gravou. Os 5 mais parecidos votam no acorde.
5. Se nenhum exemplo estiver perto, ou se a votação ficar dividida, ele responde "não reconheci".
6. Com o acorde reconhecido, seis cordas saem daquela mão. A outra balança, e cada corda soa quando a média das pontas dos dedos
   passa por ela. Essa parte é geometria, sem KNN.

**O som também é feito aqui.** Não há gravação nem modelo de áudio: uma fórmula imita a corda vibrando (Karplus-Strong, de 1983).

A conta do KNN, passo a passo, está em [como o KNN decide](docs/knn.md).

## O que é pronto e o que foi feito aqui

| Pronto | Feito aqui |
|---|---|
| MediaPipe Hand Landmarker, treinado pelo Google | Câmera e tratamento de erros |
| Fonte Fraunces | Preparo dos pontos, KNN e "não reconheci" |
| | Gravação dos exemplos e estabilidade entre quadros |
| | Formas dos 24 acordes, cordas e som de violão |
| | Página, servidor local e testes |

Segundo o [artigo original](https://ar5iv.labs.arxiv.org/html/2006.10214), a rede do Google foi treinada com cerca de 16 mil fotos reais e 100 mil
imagens de uma mão em 3D feita no computador. A
[página atual](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker) fala em cerca de 30 mil fotos reais.

## Mapa dos processos

Notação BPMN. Cada raia mostra quem faz, os losangos são decisões e as linhas laranja tracejadas são loops.

| Processo | Loops |
|---|---|
| 1. Ligar a câmera | Pedir a permissão de novo |
| 2. Ensinar e tocar | Um a cada quadro; outro até ter exemplos suficientes |
| 3. Achar os 21 pontos | Nenhum interno; guarda a posição para o próximo quadro |
| 4. Preparar e reconhecer | Um para cada exemplo gravado |
| 5. Estudo (opcional, só o plano) | Por sessão, por combinação e por ajuste |
| 6. Publicar | Teste que falha ou defeito no ar |

### Ligar a câmera

![Processo 1: a pessoa aceita o aviso, o site carrega a rede e pede a câmera. Sem permissão, o pedido se repete](docs/processos/1-ligar-a-camera.svg)

### Ensinar e tocar

![Processo 2: cada quadro passa pelo MediaPipe e pelo KNN. No modo ensinar, vira exemplo. No modo tocar, vira acorde ou é recusado](docs/processos/2-ensinar-e-tocar.svg)

### Achar os 21 pontos

![Subprocesso 3: uma rede acha a palma e outra calcula os pontos. Se a mão já era seguida, a primeira rede é pulada](docs/processos/3-achar-os-pontos.svg)

### Preparar e reconhecer

![Subprocesso 4: os pontos são normalizados, comparados com cada exemplo e só viram acorde se houver vizinho perto e maioria clara](docs/processos/4-preparar-e-reconhecer.svg)

### Estudo

Complemento opcional. É só o plano, ainda não executado.

![Processo 5: Lucas grava as sessões, o programa compara 120 combinações, as regras são travadas e o teste roda uma vez](docs/processos/5-estudo.svg)

### Publicar

![Processo 6: os testes precisam passar antes do envio. A Cloudflare publica, e um defeito faz voltar à versão anterior](docs/processos/6-publicar.svg)

Os desenhos são gerados por [`desenhar.py`](docs/processos/desenhar.py). Para mudar um processo, altere o texto lá e rode de novo.

## Como rodar

Precisa do Python 3.11 ou mais novo e do Chrome ou do Edge. Para ensinar acordes, também de uma webcam. O MediaPipe já vem junto.

```powershell
python rodar.py site
```

O comando confere os arquivos e abre `http://localhost:8607`. Problemas com a câmera e testes automáticos estão no [guia](docs/como-rodar.md).

## Decisões de projeto

| Decisão | Motivo |
|---|---|
| KNN em vez de treinar uma rede | A pessoa ensina um gesto novo em segundos, sem treino: gravou, já funciona |
| Rede pronta para achar a mão | Treinar uma exigiria marcar muitas fotos. O foco do projeto é o que vem depois dela |
| KNN escrito do zero, em JavaScript | É o centro do projeto, e os votos aparecem na tela |
| Som calculado, sem gravação | Nada para baixar e nenhuma licença de áudio |
| Só arquivos estáticos | Custo zero e nenhuma imagem em servidor |
| MediaPipe só depois do aceite | Ele envia métricas ao Google. Antes disso, a página baixa cerca de 74 KB |

## Limites

- Mais acordes ficam mais fáceis de confundir. O site recomenda começar com até 5.
- Pouca luz, movimento rápido e dedos escondidos atrapalham o MediaPipe.
- Existe um pequeno atraso entre o gesto e o som, que depende do computador.
- Os exemplos valem para quem ensinou. Outra pessoa deve gravar os dela.

## Privacidade

A imagem não sai do aparelho e não é gravada. O MediaPipe envia ao Google
[métricas de desempenho e uso](https://developers.google.com/edge/mediapipe/solutions/privacy), por isso o site pede o aceite antes de carregá-lo.

## Pastas

```text
rodar.py       confere os arquivos e abre o site no computador
site/          a única pasta publicada
testes/        testes de JavaScript e Python
docs/          arquitetura, KNN, plano estatístico, requisitos, processos e guia
nuvem/         configuração da publicação na Cloudflare
diario/        o que foi feito, com os tropeços
```

[Arquitetura](docs/arquitetura.md) · [Como o KNN decide](docs/knn.md) · [Plano estatístico](docs/estatistica.md) · [Detalhamento](detalhamento.md) · [Requisitos](docs/requisitos.md) · [Publicação](nuvem/README.md)

## Licença e créditos

**Copyright (c) 2026 Lucas Menezes.** O código deste projeto está sob a [licença MIT](LICENSE): pode ser usado, copiado e modificado, desde que o
aviso de direitos autorais e a licença sejam mantidos.

Os itens de terceiros continuam com as licenças deles:

- **MediaPipe e modelo da mão:** Google, [Apache 2.0](site/terceiros/mediapipe/LICENSE).
- **Fonte Fraunces:** The Fraunces Project Authors, [SIL Open Font License 1.1](site/terceiros/fraunces/OFL.txt).
