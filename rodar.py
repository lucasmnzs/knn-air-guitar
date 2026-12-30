"""Único comando do projeto. Usa só o que já vem com o Python.

python rodar.py verificar   confere se está tudo no lugar
python rodar.py site        abre o site no próprio computador
"""
import hashlib
import json
import sys
import webbrowser
from fnmatch import fnmatch
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
SITE = RAIZ / "site"
LISTA = SITE / "terceiros" / "arquivos.json"
PORTA = 8607


class Servidor(ThreadingHTTPServer):
    request_queue_size = 64  # o padrão, 5, recusa arquivos quando o navegador pede muitos ao mesmo tempo
    # No Windows, sem isto, dois servidores conseguem usar a mesma porta sem erro.
    allow_reuse_address = sys.platform != "win32"


def ler_cabecalhos():
    """Lê site/_headers, o mesmo arquivo que a Cloudflare usa."""
    regras, caminho = [], None
    for linha in (SITE / "_headers").read_text(encoding="utf-8").splitlines():
        if linha.startswith("/"):
            caminho = linha.strip()
        elif linha.strip():
            nome, valor = linha.strip().split(": ", 1)
            regras.append((caminho, nome, valor))
    return regras


class Pagina(SimpleHTTPRequestHandler):
    extensions_map = SimpleHTTPRequestHandler.extensions_map | {
        ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm",
        ".task": "application/octet-stream",
    }

    def end_headers(self):
        for caminho, nome, valor in ler_cabecalhos():
            if nome not in ("Cache-Control", "Strict-Transport-Security") and fnmatch(self.path.split("?")[0], caminho):
                self.send_header(nome, valor)
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *_):
        pass


def verificar():
    """Diz o que falta e como resolver. Devolve True quando está tudo certo."""
    problemas = []
    if sys.version_info < (3, 11):
        problemas.append("Python antigo. Instale o 3.11 ou mais novo: https://www.python.org/downloads/")
    if not LISTA.exists():
        problemas.append("Falta site/terceiros/arquivos.json. Baixe o projeto de novo, inteiro.")
    else:
        for item in json.loads(LISTA.read_text(encoding="utf-8")):
            arquivo = SITE / item["arquivo"]
            if not arquivo.exists():
                problemas.append(f"Falta o arquivo site/{item['arquivo']}. Baixe o projeto de novo, inteiro.")
            elif hashlib.sha256(arquivo.read_bytes()).hexdigest() != item["sha256"]:
                problemas.append(f"O arquivo site/{item['arquivo']} mudou ou veio incompleto. Baixe o projeto de novo.")
    for problema in problemas:
        print("[falta] " + problema)
    if not problemas:
        print(f"[ok] Python {sys.version.split()[0]}, MediaPipe e modelo da mão conferidos.")
        print("A webcam é conferida pelo navegador, quando você ligar a câmera.")
    return not problemas


def abrir_servidor():
    for porta in range(PORTA, PORTA + 10):
        try:
            return Servidor(("127.0.0.1", porta), partial(Pagina, directory=str(SITE)))
        except OSError:
            print(f"A porta {porta} está ocupada. Tentando a próxima.")
    sys.exit("Nenhuma porta livre. Feche outros programas de teste e tente de novo.")


def site(abrir_navegador=True):
    if not verificar():
        return 1
    servidor = abrir_servidor()
    endereco = f"http://localhost:{servidor.server_port}"
    print(f"\nSite aberto em {endereco}\nPara fechar, volte aqui e aperte Ctrl+C.", flush=True)
    if abrir_navegador:
        webbrowser.open(endereco)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("Site fechado.")
    return 0


def main():
    for saida in (sys.stdout, sys.stderr):
        saida.reconfigure(encoding="utf-8", errors="replace")
    comando = sys.argv[1] if len(sys.argv) > 1 else ""
    if comando == "verificar":
        return 0 if verificar() else 1
    if comando == "site":
        return site("--sem-navegador" not in sys.argv)
    print(__doc__)
    return 0 if not comando else 2


if __name__ == "__main__":
    sys.exit(main())
