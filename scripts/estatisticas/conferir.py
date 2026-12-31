"""Confere as notas publicadas (content/estatisticas/) com o que cada fonte mostra HOJE, ficha por ficha.

Uso: python3 -I scripts/estatisticas/conferir.py veiculos|armas <saida.json>
Lê a página de cada fonte já citada no item, com 1 s entre pedidos ao mesmo site, e só relata: não muda os dados.
"""
import html, json, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

tipo, saida = sys.argv[1], sys.argv[2]
CAMPOS = {"veiculos": {"velocidade": "Speed", "aceleracao": "Acceleration", "asfalto": "Asphalt Handling", "foraDeEstrada": "Off-Road Handling", "resistencia": "Strength"},
          "armas": {"dano": "Damage", "precisao": "Accuracy", "manejo": "Handling", "alcance": "Range"}}[tipo]
itens = json.load(open(f"content/estatisticas/{tipo}.json"))["itens"]

def baixar(u):
    r = subprocess.run(["curl", "-s", "-A", "Mozilla/5.0", "--max-time", "30", "-w", "\n%{http_code}", u], capture_output=True, text=True, errors="ignore").stdout
    corpo, _, cod = r.rpartition("\n")
    return cod, corpo

def gtabase(t):
    txt = html.unescape(re.sub(r"<[^>]+>", "|", re.sub(r"<(script|style).*?</\1>", "", t, flags=re.S)))
    txt = re.sub(r"\|[ |]*", "|", re.sub(r"\s+", " ", txt))
    i = txt.find("GTA 6 Statistics"); seg = txt[i:i + 6000] if i >= 0 else ""
    return {k: float(m.group(1)) for k, lab in CAMPOS.items() if (m := re.search(r"\|" + re.escape(lab) + r"\|([\d.]+)\|", seg))}

def dexerto(t):
    s = "".join(json.loads('"' + c + '"') for c in re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)</script>', t, re.S))
    m = re.search(r'"blockType":"statsTable".*?"rows":(\[.*?\])\}', s)
    st = {r["label"]: r["value"] for r in json.loads(m.group(1))} if m else {}
    out = {}
    for k, lab in CAMPOS.items():
        n = re.search(r"[\d.]+", str(st.get(lab, "")))
        if n: out[k] = float(n.group(0))
    return out

def um_site(nome, leitor):
    res = []
    for it in itens:
        for f in it["fontes"]:
            if f["nome"] != nome: continue
            cod, corpo = baixar(f["url"])
            res.append({"id": it["id"], "fonte": nome, "codigo": cod, "notas": leitor(corpo) if cod == "200" else {}})
            time.sleep(1.0)
    return res

with ThreadPoolExecutor(2) as ex:
    a, b = ex.submit(um_site, "GTABase", gtabase), ex.submit(um_site, "Dexerto", dexerto)
    lidos = a.result() + b.result()
json.dump(lidos, open(saida, "w"), ensure_ascii=False)
por = {i["id"]: i for i in itens}
dif = [(r["id"], r["fonte"], {k: (por[r["id"]]["notas"].get(k), v) for k, v in r["notas"].items() if abs(por[r["id"]]["notas"].get(k, -1) - v) > 0.04}) for r in lidos if r["notas"]]
dif = [d for d in dif if d[2]]
print(f"{tipo}: {len(lidos)} páginas lidas, {sum(1 for r in lidos if r['notas'])} com notas, {len(dif)} diferentes")
for d in dif: print(" ", *d)
sem = [(r["id"], r["fonte"], r["codigo"]) for r in lidos if not r["notas"]]
if sem: print("sem leitura:", sem[:40])
