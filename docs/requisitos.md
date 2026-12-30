# Requisitos

O que o site precisa fazer e como saber que está pronto. Tudo nesta lista está construído.

## 1. Quem usa e o que precisa ter

| Pessoa | O que faz | O que instala |
|---|---|---|
| **Visitante com câmera** | Ensina acordes e toca no ar | **Nada** |
| **Visitante sem câmera** | Toca as cordas da abertura com mouse, dedo ou teclado | **Nada** |
| **Quem quer abrir no próprio PC** | Roda o site localmente | Python 3.11 ou mais novo |
| **Quem quer rodar os testes** | Confere o código | Também o Node 22 ou mais novo |

## 2. O que o site faz

| Código | Requisito | Como saber que está pronto |
|---|---|---|
| F01 | Explicar câmera e métricas antes de ligar qualquer coisa | Antes do aceite, a aba de rede não mostra nenhum arquivo do MediaPipe nem contato com o Google |
| F02 | Ligar e desligar a câmera por um botão | Ao desligar, a luz da webcam apaga |
| F03 | Desenhar os 21 pontos sobre a mão | Os pontos acompanham a mão ao vivo, inclusive na imagem espelhada |
| F04 | Escolher o acorde em um teclado (12 notas, maior ou menor, e Pausa) e gravar com contagem regressiva | Só os gravados aparecem na lista, com a quantidade de exemplos |
| F05 | Apagar uma gravação ou recomeçar | O exemplo apagado deixa de aparecer entre os vizinhos |
| F06 | Avisar quando dois gestos ficaram parecidos | Gravar o mesmo gesto em duas classes gera o aviso |
| F07 | Reconhecer o gesto e mostrar vizinhos, distâncias e votos | A soma dos votos bate com o k |
| F08 | Dizer "não reconheci" | Um gesto não ensinado não vira acorde |
| F09 | Tocar o violão: uma mão no acorde, a outra balança sobre as cordas | O som é o do acorde reconhecido; sem acorde, as cordas ficam mudas |
| F10 | Tocar pelo teclado | Os acordes da abertura tocam com Tab e Enter, sem câmera e sem mouse |
| F11 | Tocar as cordas da abertura, sem câmera e sem MediaPipe | Funciona depois de recusar o aviso |
| F12 | Guardar os exemplos no navegador, só se a pessoa pedir | Sem o clique em "guardar", nada fica após fechar a página |
| F14 | Apagar tudo | O armazenamento do site fica vazio |
| F15 | Mostrar, em destaque, o custo de ensinar mais acordes | Tempo gravando e tempo para comparar, este medido no aparelho da pessoa |

## 3. O que acontece quando algo falha

| Situação | O que o site faz |
|---|---|
| Permissão negada | Como liberar no navegador e no Windows |
| Nenhuma câmera | Pede para conectar uma. As cordas da abertura continuam tocando |
| Câmera ocupada por outro programa | Pede para fechar o programa |
| Resolução não aceita | Tenta de novo sozinho, com qualquer resolução |
| Câmera desconectada no meio | Volta à abertura e oferece religar |
| Aba escondida | Desliga a câmera e para o som |
| Nenhuma mão na imagem | "Mostre uma mão" |
| Arquivo não carregou | Pede para conferir a internet e tentar de novo |
| Endereço sem HTTPS | Diz que o navegador só libera a câmera em HTTPS ou em localhost |

## 4. Custo zero

| Parte | O que usa | Pode cobrar? |
|---|---|---|
| Reconhecer a mão | MediaPipe, no aparelho da pessoa | Não há servidor nem chave |
| KNN, violão e tela | Código próprio | Não |
| Hospedagem | Cloudflare, plano grátis | [Arquivos estáticos são gratuitos e ilimitados](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| Código | Repositório público no GitHub | Não no uso previsto |

O limite da Cloudflare é de [25 MiB por arquivo](https://developers.cloudflare.com/workers/platform/limits/#static-assets). O maior tem 13,2 MiB.

## 5. Privacidade

| Dado | Para que serve | Onde fica | Quando some |
|---|---|---|---|
| Imagem da câmera | Achar os 21 pontos | Só na memória do aparelho | A cada quadro |
| Acordes ensinados | Comparar no KNN | Na memória; no navegador só se a pessoa pedir | Ao fechar a página ou apagar |
| Métricas do MediaPipe | O Google mede o uso da biblioteca | Google | Pela política do Google |
| Endereço de internet | Entregar o site | Cloudflare | Pela política dela |

As métricas do Google não são bloqueadas, porque os [termos das APIs](https://developers.google.com/terms) proíbem interferir no monitoramento.
Quem não quiser enviá-las usa a abertura, que não carrega o MediaPipe.

## 6. Fora desta versão

- Medir a taxa de acerto. O [plano](estatistica.md) está escrito, mas as gravações não foram feitas.
- Exportar e importar acordes em arquivo.
- Escolher entre várias câmeras.
- Reconhecer Libras.
