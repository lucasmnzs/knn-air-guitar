# Publicação na Cloudflare

A Cloudflare fica ligada ao GitHub. Cada `push` na branch `main` publica a pasta `site/` de novo, sozinha.

| Campo no painel | Valor |
|---|---|
| Nome do projeto | `ensine-sua-mao` |
| Comando de build | vazio |
| Comando de deploy | `npx wrangler deploy` |
| Diretório raiz | `nuvem` |

**Custo:** só arquivos estáticos, que são gratuitos e ilimitados. Não há código em servidor, banco nem cartão.

**Conferir depois de publicar:** a câmera liga, o acorde é reconhecido, o som sai, `privacidade.html` abre e um endereço errado mostra a página 404.

**Deu problema?** No painel, em **Deployments**, volte para a versão anterior. Depois corrija e envie de novo.
