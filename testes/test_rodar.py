import contextlib
import io
import json
import sys
import tempfile
import threading
import unittest
import urllib.request
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import rodar


def verificar_em_silencio():
    with contextlib.redirect_stdout(io.StringIO()) as saida:
        return rodar.verificar(), saida.getvalue()


class Verificar(unittest.TestCase):
    def test_projeto_inteiro(self):
        certo, texto = verificar_em_silencio()
        self.assertTrue(certo, texto)

    def test_arquivo_trocado_e_arquivo_ausente(self):
        with tempfile.TemporaryDirectory() as pasta:
            site = Path(pasta)
            (site / "a.bin").write_bytes(b"outro")
            lista = site / "lista.json"
            lista.write_text(json.dumps([{"arquivo": "a.bin", "sha256": "0"}, {"arquivo": "b.bin", "sha256": "0"}]))
            with mock.patch.object(rodar, "SITE", site), mock.patch.object(rodar, "LISTA", lista):
                certo, texto = verificar_em_silencio()
        self.assertFalse(certo)
        self.assertIn("a.bin mudou", texto)
        self.assertIn("Falta o arquivo site/b.bin", texto)


class ServidorLocal(unittest.TestCase):
    def test_cabecalhos_tipo_e_porta_ocupada(self):
        with contextlib.redirect_stdout(io.StringIO()):
            um, dois = rodar.abrir_servidor(), rodar.abrir_servidor()
        self.assertNotEqual(um.server_port, dois.server_port)
        dois.server_close()
        threading.Thread(target=um.serve_forever, daemon=True).start()
        with urllib.request.urlopen(f"http://127.0.0.1:{um.server_port}/js/tela.js") as r:
            self.assertEqual(r.headers.get_content_type(), "text/javascript")
            self.assertIn("camera=(self)", r.headers["Permissions-Policy"])
        um.shutdown()
        um.server_close()


if __name__ == "__main__":
    unittest.main()
