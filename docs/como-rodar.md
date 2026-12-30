# Como rodar

Precisa do [Python](https://www.python.org/downloads/) 3.11 ou mais novo, uma webcam e o Chrome ou o Edge. Nada mais: o MediaPipe e o
modelo da mão já vêm no projeto, e não é preciso internet para abrir.

1. Abra o terminal na pasta do projeto, a que tem o `rodar.py`.
2. Rode:

```powershell
python rodar.py site
```

3. O navegador abre em `http://localhost:8607`. Marque o aceite, clique em **Ligar a câmera** e permita.
4. Escolha a nota no teclado e o tipo (maior, menor ou pausa), clique em **Gravar**, faça a posição e espere os 10 exemplos. Repita com outro acorde e mostre a mão para testar.
   Com 2 acordes gravados, as cordas aparecem sozinhas: faça o acorde e balance a outra mão sobre elas.
5. Para fechar, volte ao terminal e aperte `Ctrl+C`.

O comando confere os arquivos antes de abrir. Se faltar algo, ele diz o quê e como resolver. Só para conferir: `python rodar.py verificar`.

**A câmera não abre?**

- Use o endereço `localhost`. Abrir o `index.html` com dois cliques não funciona.
- No Windows, veja **Configurações > Privacidade e segurança > Câmera**.
- Feche programas de reunião que estejam usando a câmera.

**Testes automáticos.** O segundo precisa do [Node](https://nodejs.org/) 22 ou mais novo:

```powershell
python -m unittest discover testes
```

```powershell
node --test testes/
```
