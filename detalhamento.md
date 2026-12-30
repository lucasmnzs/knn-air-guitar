# Detalhamento: ensine sua mão

Escrito em 30/12/2026. **Situação: o violão funciona, o Lucas testou e aprovou, e o site está pronto para publicar.** Nada foi publicado. O Lucas decidiu publicar antes do
estudo, então o site diz que o acerto ainda não foi medido. O foco é a demonstração interativa; o estudo fica como plano.
O andamento está no [diário](diario/2026-12-30.md), e o passo a passo, em [como rodar](docs/como-rodar.md).

**A ideia:** a pessoa grava alguns exemplos de gestos na webcam e, na hora, eles viram acordes de um violão no ar. Um painel mostra os exemplos
vizinhos votando, que é o KNN funcionando à vista.

| Quero saber | Onde está |
|---|---|
| Tudo o que precisa existir, custo, privacidade e falhas | [Requisitos](docs/requisitos.md) |
| Como a informação entra, passa e sai; pastas e comandos | [Arquitetura](docs/arquitetura.md) |
| Cada subprocesso, passo a passo | [Mapa dos processos, no README](README.md#mapa-dos-processos) |
| O que gravar, como escolher o k e como medir | [Plano estatístico](docs/estatistica.md) |

## 1. Resumo

| Pergunta | Resposta |
|---|---|
| Quanto custa? | **R$ 0**, inclusive no ar |
| O que o visitante instala? | Nada |
| Que rede lida com a câmera? | MediaPipe, do Google, pronto e gratuito. Acha 21 pontos na mão |
| Onde entra o KNN? | Depois da rede: compara os pontos com os exemplos da pessoa |
| A imagem sai do aparelho? | Não, segundo o Google. Métricas de uso da biblioteca vão para ele, com aviso e aceite antes |
| Quanto pesa a primeira visita? | Cerca de 22 MB, antes da compressão |
| Onde fica no ar? | Cloudflare, só arquivos estáticos |
| Qual é o acerto? | Não medido ainda |

## 2. O que muda em relação ao projeto das raças

| | Raças (CNN) | Mão (KNN) |
|---|---|---|
| Aprende | Antes, com milhares de fotos | Na hora, guardando os exemplos |
| Entrada | Uma foto | Vídeo ao vivo |
| Dados | Base pronta de Oxford | Gravados pelo Lucas |
| Maior risco de nota falsa | Fotos repetidas | Quadros quase iguais da mesma gravação |
| Contato externo | Nenhum | Métricas do MediaPipe, depois do aceite |
| Mantido igual | | Site estático, custo zero, teste único, "não reconheci", diário e publicação |

## 3. Decisões propostas

| Decisão | Proposta | Motivo |
|---|---|---|
| Aplicação | Violão no ar: uma mão faz o acorde, a outra balança | Escolhido pelo Lucas no lugar da nave. O KNN reconhece o acorde; a batida é geometria |
| Acordes no site | As 12 notas, em maior ou menor, e a Pausa | A pessoa escolhe em um teclado e grava só os que quiser. A Pausa evita acorde com a mão parada |
| Classes do estudo | Sol, Dó, Lá, Ré e Fá maiores, e a Pausa | Escolha do Lucas. Medir as 25 exigiria gravações demais |
| Quem recusar o aviso | Demonstração gravada e teclado | Os termos do Google não permitem interferir nas métricas |
| Exemplos do visitante | Somem ao fechar, salvo se ele pedir para guardar | Menos dado guardado |
| KNN | Escrito à mão em JavaScript e conferido com o scikit-learn | É o centro do projeto |
| Pontos do Lucas | Publicados para estudo e demonstração, sem imagem | Sem eles, ninguém consegue refazer as contas |

## 4. Etapas

| Etapa | O que fica pronto | Só avança se |
|---|---|---|
| **1. Prova da câmera** | Os 21 pontos ao vivo, com medição de velocidade e de rede | O destino das métricas estiver identificado e o tempo por quadro, medido |
| 2. KNN ao vivo | Ensinar, reconhecer e ver os vizinhos | Python e JavaScript derem a mesma resposta |
| 3. Gravações | Dados de desenvolvimento | Nenhuma gravação aparecer em duas partes |
| 4. Violão e escolhas | Duas mãos, cordas e som; k, distância e cortes definidos | O Lucas aprovar o equilíbrio do "não reconheci" |
| 5. Teste final | As notas, uma vez só | O resultado estiver escrito, bom ou ruim |
| 6. Acabamento | README, notebook, política e prévia no PC e no celular | Uma cópia limpa passar em `python rodar.py tudo` |
| 7. No ar | Site público | O Lucas autorizar |

**A parte do Lucas:** cerca de 51 minutos de gravação, em 5 sessões, com o teste em dois dias diferentes. Também testar no celular e aprovar
as etapas.

## 5. O que precisa de autorização

| O quê | De onde | Tamanho | Quando |
|---|---|---|---|
| MediaPipe `@mediapipe/tasks-vision` 1.5.0 | npm, publicado pelo Google | 19 MB, ou 69 MB aberto; cerca de 24 MB ficam no projeto, com o modelo e as licenças | Baixado |
| Modelo da mão (`hand_landmarker.task`) | Google | 7,82 MB | Baixado |
| NumPy, SciPy, scikit-learn, matplotlib e Jupyter | PyPI | A informar antes de baixar | Etapa 2 |
| Repositório e publicação | GitHub e Cloudflare | | Etapa 7 |

## 6. Pontos ainda abertos

| Ponto | Como será resolvido |
|---|---|
| Velocidade com duas mãos | Medir antes das cordas. Se passar do limite, usar uma linha separada (Web Worker) |
| Envio real das métricas | O destino é `odml.pa.googleapis.com`, já liberado. Falta observar um envio em uso mais longo |
| Celular | Testar na etapa 6. Não é prometido |
| Resultado igual em outro PC | Falta um segundo computador para provar |
| Política, consentimento e uso por crianças | Rascunho meu; o Lucas decide se busca revisão jurídica |
| Verificação em duas etapas no GitHub e na Cloudflare | O Lucas confirma antes de publicar |

## 7. Para explicar na entrevista

> "A CNN das raças aprende antes, com milhares de fotos. O KNN guarda exemplos e compara. Por isso a pessoa ensina um gesto novo na hora.
> Uma rede pronta transforma a mão em 21 pontos; a preparação, o KNN, a recusa e a avaliação são meus. Para a nota ser honesta,
> eu separo gravações inteiras, porque quadros vizinhos do mesmo vídeo são quase iguais."
