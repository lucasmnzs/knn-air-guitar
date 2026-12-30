"""Desenha os processos do README em SVG, na notação BPMN. Uso: python docs/processos/desenhar.py"""
from html import escape
from pathlib import Path

COL, LIN, RAIA, TOPO = 150, 124, 44, 64
TINTA, LOOP = "#22303f", "#c2410c"
LARG, ALT, GW, EV = 126, 58, 25, 17


class Processo:
    def __init__(self, arquivo, titulo, raias, colunas):
        self.arquivo, self.titulo, self.raias, self.colunas = arquivo, titulo, raias, colunas
        self.nos, self.formas, self.linhas = {}, [], []

    def centro(self, col, lin):
        return RAIA + COL * (col + .5), TOPO + LIN * (lin + .5)

    def _no(self, nome, tipo, col, lin, texto):
        self.nos[nome] = (tipo, *self.centro(col, lin))
        self.formas.append((tipo, *self.centro(col, lin), texto))

    def inicio(self, nome, c, l, texto=""): self._no(nome, "inicio", c, l, texto)
    def fim(self, nome, c, l, texto=""): self._no(nome, "fim", c, l, texto)
    def tarefa(self, nome, c, l, texto): self._no(nome, "tarefa", c, l, texto)
    def sub(self, nome, c, l, texto): self._no(nome, "sub", c, l, texto)
    def decisao(self, nome, c, l, texto): self._no(nome, "decisao", c, l, texto)

    def borda(self, nome, lado, desvio=0):
        tipo, x, y = self.nos[nome]
        dx, dy = {"decisao": (GW, GW), "inicio": (EV, EV), "fim": (EV, EV)}.get(tipo, (LARG / 2, ALT / 2))
        return {"d": (x + dx, y + desvio), "e": (x - dx, y + desvio), "c": (x + desvio, y - dy), "b": (x + desvio, y + dy)}[lado]

    def liga(self, de, para, rotulo="", via=(), loop=False, chega=0):
        """de e para: 'nome.lado', com lado d, e, c ou b. via: pontos ('x', valor) ou ('y', valor) por onde dobrar."""
        (a, la), (b, lb) = de.split("."), para.split(".")
        p, q = self.borda(a, la), self.borda(b, lb, chega)
        pontos = [p]
        for eixo, valor in via:
            x, y = pontos[-1]
            pontos.append((valor, y) if eixo == "x" else (x, valor))
        x, y = pontos[-1]
        if x != q[0] and y != q[1]:
            pontos.append((x, q[1]) if lb in "de" else (q[0], y))
        pontos.append(q)
        self.linhas.append((pontos, rotulo, la, loop))

    def svg(self):
        larg = RAIA + COL * self.colunas + 12
        alt = TOPO + LIN * sum(n for _, n in self.raias) + 44
        s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {larg} {alt}" width="{larg}" height="{alt}" role="img" '
             f'font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="{TINTA}">',
             f"<title>{escape(self.titulo)}</title>",
             "<defs>" + "".join(f'<marker id="{i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
                                f'<path d="M0 0 10 5 0 10z" fill="{c}"/></marker>' for i, c in (("s", TINTA), ("l", LOOP))) + "</defs>",
             f'<rect width="{larg}" height="{alt}" fill="#ffffff"/>',
             f'<text x="12" y="38" font-size="20" font-weight="600">{escape(self.titulo)}</text>']
        y = TOPO
        for i, (nome, n) in enumerate(self.raias):
            h = LIN * n
            s.append(f'<rect x="8" y="{y}" width="{larg - 16}" height="{h}" fill="{"#f7f9fb" if i % 2 else "#ffffff"}" stroke="#8a97a6"/>')
            s.append(f'<rect x="8" y="{y}" width="{RAIA - 14}" height="{h}" fill="#e6ecf2" stroke="#8a97a6"/>')
            s.append(f'<text transform="translate(28 {y + h / 2}) rotate(-90)" text-anchor="middle" font-weight="600">{escape(nome)}</text>')
            y += h
        for pontos, rotulo, lado, loop in self.linhas:
            cor = LOOP if loop else TINTA
            traco = ' stroke-dasharray="7 4"' if loop else ""
            s.append(f'<polyline points="{" ".join(f"{a:g},{b:g}" for a, b in pontos)}" fill="none" stroke="{cor}" stroke-width="1.8"{traco} '
                     f'marker-end="url(#{"l" if loop else "s"})"/>')
            if rotulo:
                x, yy = pontos[0]
                dx, dy, anc = {"d": (4, -7, "start"), "e": (-4, -7, "end"), "c": (7, -6, "start"), "b": (7, 16, "start")}[lado]
                s.append(f'<text x="{x + dx}" y="{yy + dy}" text-anchor="{anc}" font-size="13" font-weight="600" fill="{cor}">{escape(rotulo)}</text>')
        for tipo, x, yy, texto in self.formas:
            linhas = texto.split("|")
            if tipo in ("tarefa", "sub"):
                fundo = "#e3f4f0" if tipo == "tarefa" else "#ece8fb"
                s.append(f'<rect x="{x - LARG / 2}" y="{yy - ALT / 2}" width="{LARG}" height="{ALT}" rx="8" fill="{fundo}" stroke="{TINTA}" '
                         f'stroke-width="{1.4 if tipo == "tarefa" else 2.2}"/>')
                meio = yy - (7 if tipo == "sub" else 0)
                for i, t in enumerate(linhas):
                    s.append(f'<text x="{x}" y="{meio + 5 + (i - (len(linhas) - 1) / 2) * 16:g}" text-anchor="middle">{escape(t)}</text>')
                if tipo == "sub":
                    s.append(f'<rect x="{x - 6}" y="{yy + 16}" width="12" height="12" fill="#fff" stroke="{TINTA}"/>'
                             f'<path d="M{x - 4} {yy + 22}h8M{x} {yy + 18}v8" stroke="{TINTA}"/>')
            elif tipo == "decisao":
                s.append(f'<path d="M{x} {yy - GW} {x + GW} {yy} {x} {yy + GW} {x - GW} {yy}z" fill="#fff3d6" stroke="{TINTA}" stroke-width="1.6"/>')
                s.append(f'<path d="M{x - 6} {yy - 6}l12 12m0-12l-12 12" stroke="{TINTA}" stroke-width="2.4"/>')
                for i, t in enumerate(linhas):
                    s.append(f'<text x="{x - 14}" y="{yy + 34 + i * 15}" text-anchor="end" font-size="13">{escape(t)}</text>')
            else:
                s.append(f'<circle cx="{x}" cy="{yy}" r="{EV}" fill="{"#dff5e1" if tipo == "inicio" else "#fde4e1"}" '
                         f'stroke="{"#2e7d32" if tipo == "inicio" else "#b3261e"}" stroke-width="{1.8 if tipo == "inicio" else 4}"/>')
                for i, t in enumerate(linhas):
                    s.append(f'<text x="{x}" y="{yy + 34 + i * 15}" text-anchor="middle" font-size="13">{escape(t)}</text>')
        y = alt - 16
        s.append(f'<g font-size="13"><circle cx="20" cy="{y - 4}" r="7" fill="#dff5e1" stroke="#2e7d32" stroke-width="1.8"/><text x="33" y="{y}">Início</text>'
                 f'<circle cx="92" cy="{y - 4}" r="7" fill="#fde4e1" stroke="#b3261e" stroke-width="3"/><text x="105" y="{y}">Fim</text>'
                 f'<path d="M150 {y - 13}l9 9-9 9-9-9z" fill="#fff3d6" stroke="{TINTA}"/><text x="165" y="{y}">Decisão</text>'
                 f'<rect x="230" y="{y - 12}" width="22" height="15" rx="3" fill="#ece8fb" stroke="{TINTA}" stroke-width="2"/><text x="259" y="{y}">Subprocesso, detalhado à parte</text>'
                 f'<path d="M466 {y - 4}h34" stroke="{LOOP}" stroke-width="2" stroke-dasharray="7 4"/><text x="508" y="{y}">Loop: volta e repete</text></g></svg>')
        return "\n".join(s) + "\n"


def y_de(p, lin, desvio=0): return p.centro(0, lin)[1] + desvio
def x_de(p, col, desvio=0): return p.centro(col, 0)[0] + desvio


def ligar_camera():
    p = Processo("1-ligar-a-camera", "Processo 1. Ligar a câmera", [("Pessoa", 1), ("Site", 1)], 8)
    p.inicio("i", 0, 0, "Abre o site"); p.tarefa("aviso", 1, 0, "Ler o aviso|de privacidade"); p.decisao("aceita", 2, 0, "Aceita?")
    p.tarefa("demo", 2, 1, "Tocar as cordas|da abertura"); p.fim("f1", 1, 1, "Sem câmera")
    p.tarefa("rede", 3, 1, "Carregar|a rede (22 MB)"); p.tarefa("pedir", 4, 1, "Pedir|a câmera"); p.decisao("permite", 5, 0, "Permite?")
    p.tarefa("liberar", 4, 0, "Liberar no|navegador"); p.tarefa("ligar", 6, 1, "Ligar|a imagem"); p.fim("f2", 7, 1, "Segue para|o processo 2")
    p.liga("i.d", "aviso.e"); p.liga("aviso.d", "aceita.e"); p.liga("aceita.b", "demo.c", "não"); p.liga("demo.e", "f1.d")
    p.liga("aceita.d", "rede.c", "sim"); p.liga("rede.d", "pedir.e"); p.liga("pedir.d", "permite.b")
    p.liga("permite.e", "liberar.d", "não", loop=True); p.liga("liberar.b", "pedir.c", loop=True)
    p.liga("permite.d", "ligar.c", "sim"); p.liga("ligar.d", "f2.e")
    return p


def ensinar_e_tocar():
    p = Processo("2-ensinar-e-tocar", "Processo 2. Ensinar e tocar (repete a cada quadro da câmera)", [("Pessoa", 1), ("Site", 1), ("MediaPipe", 1), ("KNN", 2)], 8)
    p.inicio("i", 0, 1, "Câmera|ligada"); p.tarefa("quadro", 1, 1, "Pegar|um quadro"); p.sub("mp", 1, 2, "Achar os 21|pontos (3)")
    p.decisao("achou", 2, 2, "Achou|a mão?"); p.tarefa("mostre", 2, 1, "Avisar:|mostre a mão"); p.sub("prep", 2, 3, "Preparar os|pontos (4)")
    p.decisao("modo", 3, 3, "Qual|modo?"); p.tarefa("guardar", 3, 4, "Guardar|o exemplo"); p.decisao("basta", 2, 4, "Já basta?")
    p.tarefa("libera", 1, 4, "Liberar|o violão"); p.sub("knn", 4, 3, "Reconhecer|o gesto (4)"); p.decisao("rec", 5, 3, "Tem|certeza?")
    p.tarefa("exec", 5, 1, "Tocar|o acorde"); p.tarefa("nada", 5, 4, "Não trocar|de acorde"); p.tarefa("painel", 6, 1, "Mostrar vizinhos|e votos")
    p.decisao("cont", 6, 0, "Continua?"); p.tarefa("gesto", 3, 0, "Fazer o|próximo gesto"); p.tarefa("desl", 7, 0, "Desligar|a câmera"); p.fim("f", 7, 1, "Fim")
    volta = x_de(p, 1, -88)
    p.liga("i.d", "quadro.e"); p.liga("quadro.b", "mp.c"); p.liga("mp.d", "achou.e"); p.liga("achou.c", "mostre.b", "não", loop=True)
    p.liga("mostre.e", "quadro.d", loop=True); p.liga("achou.b", "prep.c", "sim"); p.liga("prep.d", "modo.e"); p.liga("modo.b", "guardar.c", "ensinar")
    p.liga("guardar.e", "basta.d"); p.liga("basta.e", "libera.d", "sim")
    p.liga("basta.b", "quadro.e", "não", via=[("y", y_de(p, 4, 50)), ("x", volta)], loop=True, chega=16)
    p.liga("libera.e", "quadro.e", via=[("x", volta)], loop=True, chega=16)
    p.liga("modo.d", "knn.e", "tocar"); p.liga("knn.d", "rec.e"); p.liga("rec.c", "exec.b", "sim"); p.liga("rec.b", "nada.c", "não")
    p.liga("exec.d", "painel.e"); p.liga("nada.d", "painel.b"); p.liga("painel.c", "cont.b")
    p.liga("cont.e", "gesto.d", "sim", loop=True); p.liga("gesto.e", "quadro.c", loop=True); p.liga("cont.d", "desl.e", "não"); p.liga("desl.b", "f.c")
    return p


def mediapipe():
    p = Processo("3-achar-os-pontos", "Subprocesso 3. Achar os 21 pontos (rede pronta do Google)", [("Rede 1: palma", 1), ("Rede 2: pontos", 2)], 7)
    p.inicio("i", 0, 0, "Quadro"); p.decisao("seguia", 1, 0, "Já seguia|a mão?"); p.tarefa("red", 2, 0, "Reduzir para|192 × 192"); p.tarefa("palma", 3, 0, "Procurar|palmas")
    p.tarefa("junta", 4, 0, "Juntar|repetidas"); p.decisao("cert", 5, 0, "Certeza|≥ 50%?"); p.fim("f1", 6, 0, "Sem mão")
    p.tarefa("rec", 1, 1, "Recortar a mão|224 × 224"); p.tarefa("calc", 2, 1, "Calcular pontos,|presença e lado"); p.decisao("pres", 3, 1, "Presença|≥ 50%?")
    p.tarefa("volta", 4, 1, "Levar à imagem|inteira"); p.tarefa("guarda", 5, 1, "Guardar a|posição"); p.fim("f2", 6, 1, "21 pontos")
    p.tarefa("esq", 3, 2, "Esquecer|a posição"); p.fim("f3", 4, 2, "Sem mão")
    p.liga("i.d", "seguia.e"); p.liga("seguia.d", "red.e", "não"); p.liga("red.d", "palma.e"); p.liga("palma.d", "junta.e"); p.liga("junta.d", "cert.e")
    p.liga("cert.d", "f1.e", "não"); p.liga("seguia.b", "rec.c", "sim"); p.liga("cert.b", "rec.c", "sim", via=[("y", y_de(p, 0, 72)), ("x", x_de(p, 1, 30))], chega=30)
    p.liga("rec.d", "calc.e"); p.liga("calc.d", "pres.e"); p.liga("pres.d", "volta.e", "sim"); p.liga("volta.d", "guarda.e"); p.liga("guarda.d", "f2.e")
    p.liga("pres.b", "esq.c", "não"); p.liga("esq.d", "f3.e")
    return p


def knn():
    p = Processo("4-preparar-e-reconhecer", "Subprocesso 4. Preparar os pontos e reconhecer o gesto (KNN)", [("Preparar", 1), ("Comparar", 1), ("Decidir", 2)], 6)
    p.inicio("i", 0, 0, "21 pontos"); p.tarefa("prop", 1, 0, "Corrigir a|proporção"); p.tarefa("zero", 2, 0, "Punho vira|o ponto zero"); p.tarefa("tam", 3, 0, "Dividir pelo|tamanho da mão")
    p.tarefa("esp", 4, 0, "Espelhar, se for|a esquerda"); p.tarefa("dist", 1, 1, "Medir distância|a um exemplo"); p.decisao("falta", 2, 1, "Falta|exemplo?")
    p.tarefa("k", 3, 1, "Pegar os k|mais próximos"); p.tarefa("votos", 4, 1, "Contar|os votos")
    p.decisao("perto", 1, 2, "Está|perto?"); p.decisao("maior", 2, 2, "Maioria|clara?"); p.decisao("rep", 3, 2, "Repetiu nos|quadros?"); p.tarefa("novo", 4, 2, "Trocar|de acorde"); p.fim("f", 5, 2, "Gesto")
    p.tarefa("nr", 1, 3, "Não|reconheci"); p.fim("f1", 0, 3, "Sem acorde"); p.tarefa("mant", 3, 3, "Manter o|acorde atual"); p.fim("f2", 4, 3, "Sem mudança")
    p.liga("i.d", "prop.e"); p.liga("prop.d", "zero.e"); p.liga("zero.d", "tam.e"); p.liga("tam.d", "esp.e")
    p.liga("esp.b", "dist.e", via=[("y", y_de(p, 0, 56)), ("x", x_de(p, 0, 40))]); p.liga("dist.d", "falta.e")
    p.liga("falta.c", "dist.c", "sim", via=[("y", y_de(p, 1, -46))], loop=True); p.liga("falta.d", "k.e", "não"); p.liga("k.d", "votos.e")
    p.liga("votos.b", "perto.e", via=[("y", y_de(p, 1, 54)), ("x", x_de(p, 0, 40))])
    p.liga("perto.d", "maior.e", "sim"); p.liga("maior.d", "rep.e", "sim"); p.liga("rep.d", "novo.e", "sim"); p.liga("novo.d", "f.e")
    p.liga("perto.b", "nr.c", "não"); p.liga("maior.b", "nr.d", "não"); p.liga("nr.e", "f1.d"); p.liga("rep.b", "mant.c", "não"); p.liga("mant.d", "f2.e")
    return p


def estudo():
    p = Processo("5-estudo", "Processo 5. Estudo que escolhe as regras", [("Lucas", 1), ("Programa", 2)], 8)
    p.inicio("i", 0, 0, "Plano pronto"); p.tarefa("grava", 1, 0, "Gravar uma|sessão"); p.decisao("cinco", 2, 0, "Fez as 5|sessões?"); p.tarefa("sep", 2, 1, "Separar por|gravação inteira")
    p.tarefa("comb", 3, 1, "Medir uma|combinação"); p.decisao("todas", 4, 1, "Fez as|120?"); p.tarefa("esc", 5, 1, "Escolher|regras e cortes"); p.decisao("ap", 6, 0, "Aprova?")
    p.tarefa("aj", 5, 0, "Pedir ajuste|dos cortes"); p.tarefa("trava", 7, 1, "Travar|as regras"); p.tarefa("teste", 7, 2, "Teste final,|uma única vez"); p.fim("f", 6, 2, "Notas e|margens de erro")
    p.liga("i.d", "grava.e"); p.liga("grava.d", "cinco.e"); p.liga("cinco.c", "grava.c", "não", via=[("y", y_de(p, 0, -46))], loop=True); p.liga("cinco.b", "sep.c", "sim")
    p.liga("sep.d", "comb.e"); p.liga("comb.d", "todas.e"); p.liga("todas.c", "comb.c", "não", via=[("y", y_de(p, 1, -46))], loop=True); p.liga("todas.d", "esc.e", "sim")
    p.liga("esc.d", "ap.b"); p.liga("ap.e", "aj.d", "não", loop=True); p.liga("aj.b", "esc.c", loop=True); p.liga("ap.d", "trava.c", "sim"); p.liga("trava.b", "teste.c"); p.liga("teste.e", "f.d")
    return p


def publicar():
    p = Processo("6-publicar", "Processo 6. Publicar", [("Projeto", 1), ("Lucas", 1), ("Cloudflare", 1)], 8)
    p.inicio("i", 0, 0, "Mudança"); p.tarefa("cod", 1, 0, "Alterar|o código"); p.tarefa("t", 2, 0, "Rodar|os testes"); p.decisao("ok", 3, 0, "Passou?")
    p.tarefa("envia", 4, 0, "Enviar|ao GitHub"); p.tarefa("ar", 4, 2, "Publicar|a pasta site"); p.tarefa("usa", 5, 1, "Testar no PC|e no celular")
    p.decisao("def", 6, 1, "Defeito?"); p.tarefa("volta", 6, 2, "Voltar à|versão anterior"); p.fim("f", 7, 1, "No ar")
    p.liga("i.d", "cod.e"); p.liga("cod.d", "t.e"); p.liga("t.d", "ok.e"); p.liga("ok.c", "cod.c", "não", via=[("y", y_de(p, 0, -46))], loop=True)
    p.liga("ok.d", "envia.e", "sim"); p.liga("envia.b", "ar.c"); p.liga("ar.d", "usa.b"); p.liga("usa.d", "def.e"); p.liga("def.d", "f.e", "não")
    p.liga("def.b", "volta.c", "sim", loop=True)
    p.liga("volta.b", "cod.b", via=[("y", y_de(p, 2, 46))], loop=True)
    return p


if __name__ == "__main__":
    for fazer in (ligar_camera, ensinar_e_tocar, mediapipe, knn, estudo, publicar):
        p = fazer()
        (Path(__file__).parent / f"{p.arquivo}.svg").write_text(p.svg(), encoding="utf-8", newline="\n")
        print(p.arquivo)
