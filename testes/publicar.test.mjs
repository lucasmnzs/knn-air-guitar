// Protege a publicação: links, arquivos grandes, textos obrigatórios e nada vindo de outro endereço.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("../site/", import.meta.url));
const paginas = ["index.html", "privacidade.html", "404.html"].map((nome) => [nome, readFileSync(join(SITE, nome), "utf8")]);
const arquivos = readdirSync(SITE, { recursive: true }).map((nome) => join(SITE, nome)).filter((nome) => statSync(nome).isFile());

test("todo link interno aponta para um arquivo que existe", () => {
  for (const [nome, texto] of paginas) for (const [, link] of texto.matchAll(/(?:href|src)="([^"#]+)/g)) {
    if (/^https?:/.test(link)) continue;
    const alvo = join(SITE, link);
    assert.ok(existsSync(link.endsWith("/") ? join(alvo, "index.html") : alvo), `${nome}: ${link}`);
  }
});

test("todo módulo importado existe", () => {
  for (const arquivo of arquivos.filter((a) => /site[\\/]js[\\/]/.test(a))) {
    for (const [, alvo] of readFileSync(arquivo, "utf8").matchAll(/from "(\.[^"]+)"/g)) assert.ok(existsSync(join(dirname(arquivo), alvo)), alvo);
  }
});

test("script, estilo e fonte vêm só do próprio site", () => {
  for (const [nome, texto] of paginas) assert.doesNotMatch(texto, /<(?:script|link)[^>]+(?:src|href)="https?:/, nome);
  assert.doesNotMatch(readFileSync(join(SITE, "estilo.css"), "utf8"), /https?:/);
});

test("cabe no limite da Cloudflare, de 25 MiB por arquivo", () => {
  for (const arquivo of arquivos) assert.ok(statSync(arquivo).size < 25 * 1024 * 1024, arquivo);
});

test("aviso das métricas, privacidade e licenças estão no site", () => {
  const [, inicio] = paginas[0];
  assert.match(inicio, /métricas de uso ao Google/);
  assert.match(inicio, /href="privacidade.html"/);
  assert.match(paginas[1][1], /Apache 2\.0/);
  assert.match(paginas[1][1], /Open Font License/);
});

test("direitos autorais e licença MIT aparecem no projeto e em todas as páginas", () => {
  const ler = (nome) => readFileSync(new URL(`../${nome}`, import.meta.url), "utf8");
  assert.match(ler("LICENSE"), /^MIT License\s+Copyright \(c\) 2026 Lucas Menezes/);
  assert.match(ler("README.md"), /licença-MIT/);
  for (const [nome, texto] of paginas) assert.match(texto, /© 2026 <a[^>]+>Lucas Menezes<\/a>[\s\S]+licença MIT/, nome);
});
