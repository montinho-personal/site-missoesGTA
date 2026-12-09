"""Junta as notas da Dexerto e da GTABase em content/estatisticas/{veiculos,armas}.json.

Uso: python3 -I scripts/estatisticas/juntar.py <pasta-da-coleta> <pasta-de-saida>
A pasta da coleta tem dex_vehicles.json, dex_weapons.json e gb.json (gerados por coletar_*.py).
Regra: nota que aparece nas duas fontes com o mesmo valor = "duas_fontes"; valores diferentes = "divergem"
(mostra a da GTABase e guarda as duas); só uma fonte = "uma_fonte". Nada é calculado ou estimado.
"""
import json, re, sys, html, unicodedata

src, dst = sys.argv[1], sys.argv[2]
gb = json.load(open(f"{src}/gb.json"))
dexv = json.load(open(f"{src}/dex_vehicles.json"))
dexw = json.load(open(f"{src}/dex_weapons.json"))

def norm(s):
    s = unicodedata.normalize("NFD", html.unescape(s).lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9 ]", " ", s.replace("'", "").replace("’", "").replace("&", " and "))

def chave(nome, marcas=()):
    toks = set(norm(nome).split())
    for m in marcas:
        if not m: continue
        mt = norm(m).split()
        toks -= set(mt)
        sigla = "".join(t[0] for t in mt if t)
        if len(sigla) >= 3: toks.discard(sigla)  # sigla da marca (ADB); duas letras não, para não apagar "FF" de FF-50
    toks -= {"new", "and"}
    return " ".join(sorted(toks))

def info(r):
    toks = r.get("info", "").split("|"); out = {}
    for i, t in enumerate(toks[:-1]):
        t = t.strip()
        if t and t not in out: out[t] = toks[i + 1].strip()
    return out

def nome_dex(r):
    m = re.match(r"GTA 6 (.*?):", html.unescape(r.get("title", "")))
    return m.group(1).strip() if m else None

def slug(s): return re.sub(r"[^a-z0-9]+", "-", norm(s)).strip("-")

CLASSE_V = {"Motorcycles": "Moto", "Muscle": "Muscle car", "Coupes": "Cupê", "Pickups": "Picape", "SUVs": "SUV", "Super": "Superesportivo",
    "Vans": "Van", "Sedans": "Sedã", "Utility": "Utilitário", "Sports": "Esportivo", "Off-Road": "Fora de estrada", "Emergency": "Emergência",
    "Industrial": "Industrial", "Military": "Militar", "Commercial": "Comercial"}
CLASSE_V_DEX_URL = {"sedans": "Sedã", "suvs": "SUV", "muscle-cars": "Muscle car", "pickups": "Picape", "coupes": "Cupê", "vans": "Van",
    "sports-cars": "Esportivo", "supercars": "Superesportivo", "off-road-vehicles": "Fora de estrada", "trucks": "Caminhão",
    "emergency-vehicles": "Emergência", "transport-vehicles": "Transporte"}
CLASSE_V_DEX_TIPO = {"Muscle": "Muscle car", "SUV": "SUV", "Sedan": "Sedã", "Pickup": "Picape", "Van": "Van", "Sport": "Esportivo", "Coupe": "Cupê",
    "Super": "Superesportivo", "Truck": "Caminhão", "Scooter": "Moto", "Dirt Bike": "Moto", "Utility": "Utilitário", "Off-Road": "Fora de estrada",
    "Quad Bike": "Quadriciclo", "Chopper": "Moto", "Emergency": "Emergência"}
CLASSE_A = {"Handguns": "Pistola", "Shotguns": "Escopeta", "SMG": "Submetralhadora", "Assault Rifles": "Fuzil de assalto", "Sniper Rifles": "Rifle de precisão",
    "Tactical Rifles": "Fuzil tático", "LMG": "Metralhadora", "Launchers": "Lançador"}
CLASSE_A_DEX = {"pistols": "Pistola", "revolvers": "Revólver", "shotguns": "Escopeta", "submachine-guns": "Submetralhadora", "assault-rifles": "Fuzil de assalto",
    "sniper-rifles": "Rifle de precisão", "tactical-rifles": "Fuzil tático", "machine-guns": "Metralhadora", "launchers": "Lançador", "small-game-rifles": "Rifle de caça pequena"}
TIRO = {"Semi-Auto": "Semiautomático", "Full Auto": "Automático", "Bolt Action": "Ferrolho", "Break Action": "Basculante", "Pump Action": "Pump",
    "3-Round Burst": "Rajada de 3", "Single Shot": "Tiro único"}
TRACAO = {"RWD": "Traseira", "AWD": "Integral", "FWD": "Dianteira"}

V = [("velocidade", "Speed"), ("aceleracao", "Acceleration"), ("asfalto", "Asphalt Handling"), ("foraDeEstrada", "Off-Road Handling"), ("resistencia", "Strength")]
A = [("dano", "Damage"), ("precisao", "Accuracy"), ("manejo", "Handling"), ("alcance", "Range")]

def unir(tipo, dex, gbl, campos):
    gb_por = {}
    for r in gbl:
        if not r.get("stats"): continue
        i = info(r)
        nome = html.unescape(r.get("nome") or r.get("h1") or "")
        marca = i.get("Manufacturer")
        gb_por.setdefault(chave(nome, [marca]), []).append((nome, i, r))
    itens, usados, sobras = [], set(), []
    for r in dex:
        if not r.get("stats"): continue
        nome = nome_dex(r)
        if not nome: continue
        marca = r["specs"].get("Maker") or r["specs"].get("Brand")
        k = chave(nome, [marca])
        cand = gb_por.get(k, [])
        g = cand[0] if len(cand) == 1 else None
        if g: usados.add(id(g[2])); itens.append(montar(tipo, g[0], r, g, campos))
        else: sobras.append((nome, r))
    # Segunda volta: grafias diferentes ("1922" x "1992", marca no nome, ano na frente ou atrás). Casa só quando o nome
    # é o mesmo depois de tirar as marcas das DUAS fontes e os números, e o par é único dos dois lados. As notas iguais
    # não bastam: versão de destaque copia a nota do modelo base (Flipside Enduro x '72 Dinka Enduro).
    livres = [g for lst in gb_por.values() for g in lst if id(g[2]) not in usados]
    def sem_num(nome, marcas):
        return " ".join(t for t in chave(nome, marcas).split() if not t.isdigit())
    for nome, r in sobras:
        marca_d = r["specs"].get("Maker") or r["specs"].get("Brand")
        cand = [g for g in livres if id(g[2]) not in usados and sem_num(nome, [marca_d, g[1].get("Manufacturer")]) == sem_num(g[0], [marca_d, g[1].get("Manufacturer")]) and sem_num(nome, [marca_d, g[1].get("Manufacturer")])]
        rivais = [n for n, x in sobras if cand and sem_num(n, [x["specs"].get("Maker") or x["specs"].get("Brand"), cand[0][1].get("Manufacturer")]) == sem_num(cand[0][0], [x["specs"].get("Maker") or x["specs"].get("Brand"), cand[0][1].get("Manufacturer")])]
        if len(cand) == 1 and len(rivais) == 1:
            g = cand[0]; usados.add(id(g[2]))
            it = montar(tipo, g[0], r, g, campos)
            if norm(g[0]).split() != norm(nome).split(): it.setdefault("apelidos", []).append(html.unescape(nome))
            itens.append(it)
        else: itens.append(montar(tipo, nome, r, None, campos))
    for k, lst in gb_por.items():
        for g in lst:
            if id(g[2]) not in usados: itens.append(montar(tipo, g[0], None, g, campos))
    # ids únicos
    vistos = {}
    for it in itens:
        base = it["id"]; n = vistos.get(base, 0); vistos[base] = n + 1
        if n: it["id"] = f"{base}-{n + 1}"
    return sorted(itens, key=lambda x: x["nome"].lower())

def montar(tipo, nome, d, g, campos):
    notas, div, fontes = {}, {}, []
    gi = g[1] if g else {}
    for pt, en in campos:
        a = d["stats"].get(en) if d else None
        b = g[2]["stats"].get(en) if g else None
        if a is not None and b is not None and abs(float(a) - float(b)) > 0.05: div[pt] = [float(b), float(a)]
        v = b if b is not None else a
        if v is not None: notas[pt] = round(float(v), 1)
    if g: fontes.append({"nome": "GTABase", "url": "https://www.gtabase.com" + (g[2]["url"] if "url" in g[2] else "/gta-6/vehicles/" + g[2]["slug"])})
    if d: fontes.append({"nome": "Dexerto", "url": "https://www.dexerto.com" + d["url"]})
    conf = "divergem" if div else ("duas_fontes" if d and g else "uma_fonte")
    det = []
    def add(rot, val):
        if val and val.strip() and val.strip() not in ("None", "-"): det.append({"rotulo": rot, "valor": val.strip()})
    apelidos = []
    if tipo == "veiculos":
        partes = d["url"].strip("/").split("/") if d else []
        classe = CLASSE_V.get(gi.get("Vehicle Class", ""), None) or (CLASSE_V_DEX_URL.get(partes[4]) if len(partes) > 5 and partes[3] in ("cars", "service") else None) \
            or ("Moto" if len(partes) > 3 and partes[3] == "bikes" else None) or CLASSE_V_DEX_TIPO.get((d or {}).get("specs", {}).get("Type", ""), None) or "Outros"
        marca = gi.get("Manufacturer") or (d or {}).get("specs", {}).get("Maker")
        add("Fabricante", marca)
        if gi.get("Standout Set") and gi.get("Standout Set") != "None": add("Coleção de destaque", gi["Standout Set"])
        elif len(partes) > 4 and partes[3] == "standout": pass
        add("Modelo base", gi.get("Base Model"))
        add("Tração", TRACAO.get(gi.get("Drive Train", ""), None))
        add("Lugares", gi.get("Seats"))
        add("Marchas", gi.get("Gears"))
        if gi.get("Mass / Weight"): add("Peso", gi["Mass / Weight"].replace(",", ".") + " kg")
        add("Ano do modelo", gi.get("Model Year"))
        apelidos = [x for x in [marca, gi.get("Base Model")] if x]
    else:
        partes = d["url"].strip("/").split("/") if d else []
        classe = (CLASSE_A_DEX.get(partes[3]) if len(partes) > 3 else None) or CLASSE_A.get(gi.get("Weapon Class", ""), "Outras")
        marca = gi.get("Manufacturer") or (d or {}).get("specs", {}).get("Brand")
        sp = (d or {}).get("specs", {})
        add("Fabricante", marca)
        add("Modo de tiro", TIRO.get(sp.get("Fire Style", ""), None))
        add("Munição no pente", sp.get("Mag Size") or gi.get("Ammo Capacity"))
        add("Calibre", sp.get("Caliber"))
        preco_gb = gi.get("Story Mode Price"); preco_dx = (sp.get("Price") or "").replace("$$", "$")
        if preco_gb and preco_dx and preco_gb != preco_dx: add("Preço", f"{preco_gb} ou {preco_dx} (fontes divergem)")
        else: add("Preço", preco_gb or preco_dx)
        apelidos = [x for x in [marca] if x]
    return {"id": slug(nome), "nome": html.unescape(nome), "classe": classe, "notas": notas, "conferencia": conf,
            **({"divergencias": div} if div else {}), "detalhes": det, "fontes": fontes, **({"apelidos": apelidos} if apelidos else {})}

veic = [i for i in unir("veiculos", dexv, gb["vehicles"], V) if len(i["notas"]) == 5]
armas = [i for i in unir("armas", dexw, gb["weapons"], A) if len(i["notas"]) == 4]
for nome, lst in (("veiculos", veic), ("armas", armas)):
    json.dump({"coletado_em": sys.argv[3] if len(sys.argv) > 3 else None, "itens": lst}, open(f"{dst}/{nome}.json", "w"), ensure_ascii=False, indent=1)
    from collections import Counter
    print(nome, len(lst), Counter(i["conferencia"] for i in lst))
