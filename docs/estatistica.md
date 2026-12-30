# Plano estatístico

> **Situação: é um plano.** Nenhuma gravação foi feita e nenhum acerto foi medido.

Escrito em 30/12/2026, **antes de gravar qualquer dado**. As regras ficam travadas aqui para o resultado não influenciar o método.

## 1. As perguntas

1. O KNN reconhece os gestos logo depois de ensinado?
2. Continua reconhecendo em outro dia, com os mesmos exemplos?
3. Quantos exemplos por gesto bastam?
4. Ele recusa gestos que não foram ensinados?
5. É melhor que um método mais simples?

## 2. Do ponto ao número comparável

O MediaPipe devolve x e y entre 0 e 1, divididos pela largura e pela altura da imagem. Para cada ponto *i*:

1. **Corrigir a proporção:** `X = x × largura` e `Y = y × altura`. Sem isso, a mão fica esticada e muda com o formato da câmera.
2. **Centralizar:** subtrair o punho, que é o ponto 0.
3. **Dividir pela escala *s*:** a maior distância entre o punho e os outros pontos.
4. **Espelhar:** se for a mão esquerda, trocar o sinal de X. O espelho da tela é só visual e não entra na conta.

O resultado é um vetor de 42 números. A escala será comparada com outra: a distância do punho à base do dedo médio, que não muda ao
dobrar os dedos, mas encolhe quando a mão aponta para a câmera.

Não será usada a padronização por coluna. Todos os números já estão na mesma unidade, e ela daria peso demais a pontos que quase não mexem.

## 3. O KNN

Para um gesto novo **q** e cada exemplo **e**:

- **Euclidiana:** `d = √ Σ (q − e)²`
- **Manhattan:** `d = Σ |q − e|`
- **Cosseno:** `d = 1 − (q · e) / (‖q‖ ‖e‖)`

Os *k* exemplos com menor *d* votam. São comparados o voto simples e o voto com peso `1 / (d + ε)`.

**Empate:** com 6 classes, usar k ímpar não impede empate. Ganha a classe com menor distância média entre os vizinhos.

**"Não reconheci"** quando vale qualquer uma das condições:

- o vizinho mais próximo está além do **corte de distância**;
- a classe vencedora tem menos que a **parte mínima dos votos**.

O corte de distância se adapta a cada pessoa: é um múltiplo da distância típica entre os exemplos dela, medida sempre entre gravações
diferentes. O múltiplo é escolhido na validação.

## 4. A unidade de medida é a gravação, não o quadro

Uma gravação de 2 segundos tem cerca de 60 quadros quase iguais. Contar cada um como prova independente daria uma certeza falsa.

- **Quadro:** o que o KNN recebe.
- **Gravação:** um gesto feito uma vez, da mão entrando à mão saindo. É a unidade das margens de erro.
- **Sessão:** um conjunto de gravações em certo dia, lugar e luz.

Nenhuma gravação se divide entre exemplos, validação e teste. Um teste automático falha se isso acontecer.

**Resposta de uma gravação:** a decisão mais frequente do sistema completo. Se for "não reconheci", ou se a mão não for encontrada, conta
como **erro**. Assim a nota inclui as falhas do MediaPipe, e não só as do KNN.

## 5. O que gravar

O site aceita 24 acordes e a Pausa, mas o estudo mede 6 classes: Sol, Dó, Lá, Ré e Fá maiores, e a Pausa. **A nota vale para esse
conjunto.** Com mais acordes, as posições ficam mais parecidas e o acerto tende a cair.

| Parte | Conteúdo | Gravações |
|---|---|---|
| **Desenvolvimento** | 3 sessões × 6 classes × 6 gravações | 108 |
| **Desconhecidos, desenvolvimento** | 5 gestos não ensinados × 6 | 30 |
| **Ensino do teste** | Exemplos novos: 6 classes × 3 gravações | 18 |
| **Teste no mesmo dia** | 6 classes × 20 | 120 |
| **Teste em outro dia** | 6 classes × 20, com os mesmos exemplos | 120 |
| **Desconhecidos, teste** | 5 **outros** gestos × 20 | 100 |
| **Repouso contínuo** | Mão à vista, sem comandar: 5 min no desenvolvimento e 5 min no teste | Vídeo corrido, só os pontos |

São 496 gravações. A cerca de 5 segundos cada, contando a troca de gesto, dá uns 41 minutos. Com os 10 minutos de
repouso, são **cerca de 51 minutos** de gravação, divididos em 5 sessões, fora as pausas.
As sessões variam luz, distância e posição. A tela de coleta sorteia a ordem, para cansaço e hábito não caírem sempre no mesmo gesto.

De cada gravação de ensino saem até 10 exemplos espaçados. Dá no máximo 30 por classe e 180 no total, com a mesma quantidade em cada classe.

**Por que 120 gravações de teste?** É o que cabe em poucos minutos e ainda dá uma margem útil:

| Acertos | Intervalo de 95% (Wilson) |
|---|---|
| 114 de 120 | 89,5% a 97,7% |
| 108 de 120 | 83,3% a 94,2% |
| 19 de 20, em um só gesto | 76,4% a 99,1% |

Por gesto, a margem é larga. Servirá para achar problemas, não para dizer que um gesto é melhor que outro.

## 6. Como escolher as regras

**Validação cruzada por sessão:** ensina com uma sessão de desenvolvimento e mede nas outras duas, em rodízio. Imita o uso real.

| O que escolher | Opções |
|---|---|
| k | 1, 3, 5, 7, 9 |
| Distância | euclidiana, Manhattan, cosseno |
| Voto | simples, com peso |
| Entrada | x e y; x, y e z |
| Escala | maior distância; punho ao dedo médio |

São 120 combinações. Testar tantas pode premiar a sorte. Por isso vale a regra de **um erro padrão**: entre as opções estatisticamente
próximas da melhor, fica a mais simples. A ordem de simplicidade é: x e y, escala pela maior distância, euclidiana, voto simples e k maior.

Depois são escolhidos os cortes do "não reconheci" e, por fim, a suavização. O Lucas aprova o equilíbrio entre recusar demais e errar demais.

## 7. O que será medido

| Medida | O que mostra |
|---|---|
| **Acerto por gravação, no mesmo dia** (principal) | A resposta à pergunta 1 |
| Acerto por gravação, em outro dia | Se os exemplos envelhecem |
| Precisão, cobertura e F1 por gesto, e matriz de confusão | Quais gestos se confundem |
| Desconhecidos barrados | Se o "não reconheci" funciona |
| Acordes falsos por minuto, com a mão em repouso | Se o acorde não troca sozinho |
| Quadros sem mão | A parte do erro que vem do MediaPipe |
| Curva com 1, 3, 5, 10, 20 e 30 exemplos por classe | Quanto a pessoa precisa ensinar |
| Tempo por etapa: mediana e percentil 95 | Onde está o gargalo |

**Margens de erro:** Wilson nas proporções e reamostragem por gravação (*bootstrap*, 2.000 sorteios) no F1 e nas diferenças. Os comandos falsos
são mostrados como contagem e taxa por minuto, com intervalo de Poisson.

**Comparações nas mesmas gravações, com teste de McNemar:**

- KNN contra a **média de cada gesto** (centroide mais próximo), a referência simples;
- KNN contra regressão logística;
- KNN com e sem cada passo do preparo.

A comparação principal é a primeira. As outras são exploratórias, com correção de Holm para vários testes. Se a referência simples
empatar com o KNN, o README conta.

## 8. Regras do teste final

1. Código, regras e cortes travados antes, com a versão registrada.
2. Os dois testes rodam **uma vez**.
3. O resultado sai como vier.
4. Mudou a regra depois? A nota antiga não vale, e o novo teste exige gravações novas.
5. Gravação só é descartada por defeito técnico, com o motivo escrito antes de ver a resposta do modelo.

## 9. Até onde a conclusão vai

- As gravações são de **uma pessoa**. A nota vale para o Lucas, com a câmera e os lugares dele. Não prova funcionamento para todos.
- As 120 gravações de um teste vêm da mesma mão e do mesmo dia. O intervalo não inclui a diferença entre pessoas e pode ser otimista.
- O modelo do Google tem [erros diferentes entre grupos de pessoas](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full)
  e piora com borrão, pouca luz e dedos escondidos.
- Uma segunda etapa pode incluir voluntários adultos, com autorização por escrito. Seriam publicados só os pontos.
