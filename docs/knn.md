# Como o KNN decide

KNN quer dizer "os K vizinhos mais próximos". Ele não treina: guarda exemplos e, diante de algo novo, procura os mais parecidos.

## 1. Dos pontos aos 42 números

O MediaPipe devolve x e y entre 0 e 1, divididos pela largura e pela altura da imagem. Para cada um dos 21 pontos:

1. **Corrigir a proporção:** `X = x × largura` e `Y = y × altura`. Sem isso, a mão fica esticada e muda com o formato da câmera.
2. **Centralizar:** subtrair o punho, que é o ponto 0.
3. **Dividir pelo tamanho:** a maior distância entre o punho e os outros pontos.
4. **Espelhar:** na mão esquerda, trocar o sinal de X.

O resultado descreve só a forma da mão. Não importa onde ela está, a que distância da câmera nem se é a direita ou a esquerda. A profundidade
(z) fica de fora. Código: [`preparo.js`](../site/js/preparo.js).

## 2. A comparação

Para a mão de agora **q** e cada exemplo gravado **e**, a distância é a euclidiana:

`d = √ Σ (q − e)²`

Os 5 exemplos com menor distância votam. No empate, ganha o acorde com menor distância média. Código: [`knn.js`](../site/js/knn.js).

## 3. Quando ele diz "não reconheci"

- O exemplo mais próximo está a mais de 0,8 de distância; ou
- o acorde vencedor tem menos de 60% dos votos, ou seja, menos de 3 em 5.

Sem essa regra, o KNN sempre escolheria algum acorde, até para uma mão coçando o rosto.

## 4. Estabilidade

A resposta só muda depois de 3 quadros seguidos concordando. Isso evita que o acorde pisque.

## 5. De onde vieram esses números

São ajustes de uso, escolhidos para a demonstração ficar boa de tocar. O [plano estatístico](estatistica.md) descreve como
escolhê-los com medição, mas ele ainda não foi executado. Ficam todos em
[`regras.json`](../site/modelo/regras.json), e dá para mudar sem mexer no código.
