# Arquitetura

O projeto é um site de arquivos estáticos. Não há servidor próprio, banco nem chave de acesso.

## 1. Um quadro, da câmera ao som

```mermaid
flowchart TB
    A[Quadro da câmera] --> B[MediaPipe:<br>21 pontos por mão]
    B --> P{Qual mão?}
    P -- do acorde --> E[Tirar posição, tamanho<br>e lado: 42 números]
    E --> G[Distância até cada exemplo]
    G --> H[Os 5 mais próximos votam]
    H --> I{Perto e com<br>maioria clara?}
    I -- não --> X[Não reconheci]
    I -- sim --> J[Esperar 3 quadros iguais]
    J --> K[Acorde e seis cordas]
    P -- que balança --> M[Média das pontas<br>dos dedos]
    M --> N{Cruzou<br>uma corda?}
    K --> N
    N -- sim --> S[A corda soa]
```

| Etapa | Entra | Sai | Feito por |
|---|---|---|---|
| Câmera | Luz | Imagem, de preferência 640 × 480 | Navegador |
| Achar as mãos | Imagem | 21 pontos e o lado de cada mão | MediaPipe |
| Separar os papéis | As duas mãos | Mão do acorde e mão que balança | Projeto |
| Preparar | 21 pontos | 42 números | Projeto |
| Comparar e votar | 42 números e os exemplos | Acorde ou "não reconheci" | Projeto |
| Balançar | Pontas dos dedos e altura das cordas | Cordas cruzadas e força | Projeto |
| Tocar | Notas do acorde | Som | Projeto |

## 2. A rede que lida com a câmera

É o **MediaPipe Hand Landmarker**, já treinado pelo Google. São duas redes em sequência:

1. **Detector de palma:** procura a mão na imagem inteira.
2. **Rede dos pontos:** recorta a mão e devolve os 21 pontos.

No vídeo, ele usa a posição do quadro anterior. O detector de palma só volta quando falta uma mão, e é isso que permite acompanhar a câmera ao vivo.

**Atraso.** Se um quadro chega enquanto outro é processado, ele é descartado. Assim não se forma fila. O áudio roda separado da tela, então uma nota que
já começou não engasga.

## 3. O som

Cada nota começa com um chiado curto, a palhetada. Ele dá voltas em um trecho de memória do tamanho de uma vibração da corda e, a cada volta, perde brilho
e força. É o método de **Karplus-Strong**. Depois, filtros imitam o corpo do violão. As notas de cada acorde seguem formas reais, na afinação padrão.

## 4. Estados da tela

```mermaid
stateDiagram-v2
    [*] --> Abertura
    Abertura --> Abertura: tocar as cordas com o mouse
    Abertura --> Carregando: aceitou e ligou a câmera
    Carregando --> Abertura: câmera ou arquivo falhou
    Carregando --> Estudio
    Estudio --> Estudio: gravar, tocar, apagar
    Estudio --> Abertura: desligou, trocou de aba ou a câmera caiu
```

## 5. Arquivos do site

```text
site/
├── index.html            abertura e estúdio
├── privacidade.html      privacidade, limites e licenças
├── 404.html              página não encontrada
├── _headers              regras de segurança, lidas pela Cloudflare e pelo rodar.py
├── js/
│   ├── tela.js           liga tudo
│   ├── abertura.js       tampo do violão, que toca sem câmera
│   ├── camera.js         permissão, erros e quadros
│   ├── mao.js            conversa com o MediaPipe
│   ├── preparo.js        21 pontos viram 42 números
│   ├── knn.js            distância, vizinhos, votos e recusa
│   ├── suavizar.js       acorde estável
│   ├── gravador.js       contagem e 10 exemplos por gravação
│   ├── exemplos.js       acordes gravados: guardar e apagar
│   ├── violao.js         notas, papel de cada mão e cruzamento das cordas
│   ├── som.js            som de violão calculado
│   ├── painel.js         teclado de acordes e votos
│   ├── custo.js          custo de ter mais acordes, medido no aparelho
│   ├── desenho.js        pontos e cordas sobre a imagem
│   └── medidor.js        velocidade por quadro
├── modelo/               regras.json e o modelo da mão
└── terceiros/            MediaPipe, fonte Fraunces, licenças e SHA-256
```

## 6. Segurança

- A página só conversa com o próprio site e com o destino das métricas do Google. O navegador bloqueia o resto.
- A câmera é liberada só para o próprio site. Microfone e localização ficam bloqueados.
- O MediaPipe vem dentro do projeto, com versão fixa e SHA-256 conferido pelo `rodar.py`.
- Todo texto variável entra na página como texto, nunca como HTML.

## 7. O que muda de um computador para outro

A conta do KNN é sempre a mesma. Os pontos da mão **podem variar** com navegador, processador, câmera e luz.
