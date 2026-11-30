"""Converte o export do Overpass Turbo em pontos padronizados para o Radar Sobral."""
import json, re, sys

entrada, saida = sys.argv[1], sys.argv[2]
d = json.load(open(entrada, encoding="utf-8"))

def centroide(geom):
    t = geom["type"]
    if t == "Point":
        return geom["coordinates"]
    if t == "Polygon":
        anel = geom["coordinates"][0]
    elif t == "MultiPolygon":
        anel = max((p[0] for p in geom["coordinates"]), key=len)
    else:  # LineString fechada
        anel = geom["coordinates"]
    # centróide de polígono (fórmula da área com sinal)
    a = cx = cy = 0.0
    for (x0, y0), (x1, y1) in zip(anel, anel[1:]):
        f = x0 * y1 - x1 * y0
        a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f
    if abs(a) < 1e-15:
        xs = [p[0] for p in anel]; ys = [p[1] for p in anel]
        return [sum(xs) / len(xs), sum(ys) / len(ys)]
    a *= 0.5
    return [cx / (6 * a), cy / (6 * a)]

DESCARTAR_NOME = re.compile(r"^(Prédio Principal|Bloco |Curso de |Ciências da Computação|Sala |Clínica$|Clínica cirurgia|Clínica Integrada|Clínica Multidiciplinar)")
PUBLICO_NOME = re.compile(r"^(EEEP|EEM|EEMTI|EEFM|CEJA|Centro de Educação Infantil|Colégio Sobralense de Tempo Integral|Escola de Tempo Integral|CSF|PSF|Posto de Saúde|Centro de Saúde|Unidade|UPA|SAMU|Estação Juventude|Palácio de Ciências)", re.I)
PRIVADO_NOME = re.compile(r"^(Colégio (Santana|Luciano Feijão|Farias Brito|Maria Imaculada|Coração de Jesus|Martins)|UNINTA|Faculdade Luciano|UNOPAR|Claretiano|Faculdade Ieducare|Escola Companhia|Escolinha|Ethos|Unimed|Clínica|Clinidor|Vila Clinic|São Lucas|Fertiliza|CLIZA|PRONUTRIR|Instituto Poiésis|Centro da Vida)", re.I)

def classificar(p):
    amen, hc, nome = p.get("amenity", ""), p.get("healthcare", ""), p["name"]
    n = nome.lower()
    if amen in ("school", "kindergarten", "college", "university"):
        grupo = "educacao"
        if amen == "university":
            tipo = "Ensino superior"
        elif amen == "college" or n.startswith("eeep"):
            tipo = "Ensino técnico/profissional"
        elif "educação infantil" in n and n.startswith("centro de educação infantil"):
            tipo = "Educação infantil"
        else:
            tipo = "Escola"
    else:
        grupo = "saude"
        if amen in ("pharmacy", "dentist") or hc in ("pharmacy", "dentist", "laboratory"):
            return None
        if n.startswith("samu"):
            tipo = "SAMU"
        elif "upa" in n.split() or "pronto atendimento" in n:
            tipo = "UPA"
        elif amen == "hospital" or hc == "hospital":
            tipo = "Hospital"
        elif re.search(r"sa[úu]de da fam|^csf|^psf|posto de sa[úu]de|unidade mista", n):
            tipo = "Centro de Saúde da Família"
        elif re.search(r"policl[íi]nica|reabilita|cris", n):
            tipo = "Centro especializado"
        else:
            tipo = "Clínica"
    return grupo, tipo

def rede(p):
    op = (p.get("operator", "") + " " + p.get("operator:type", "")).lower()
    nome = p["name"]
    if any(k in op for k in ("prefeitura", "governo", "sistema único", "sus", "federal", "estadual", "government", "public", "samu")):
        return "Pública"
    if "private" in op or p.get("brand") or PRIVADO_NOME.match(nome):
        return "Privada"
    if PUBLICO_NOME.match(nome) or re.search(r"de (Educação Infantil|Ensino Fundamental)", nome):
        return "Pública"
    return "Não informada"

saida_feats, descartados = [], []
for f in d["features"]:
    p = f["properties"]
    nome = (p.get("name") or "").strip()
    if not nome or DESCARTAR_NOME.match(nome) or p.get("indoor") == "room":
        descartados.append(nome or f["id"]); continue
    p = dict(p, name=nome)
    c = classificar(p)
    if not c:
        descartados.append(nome); continue
    grupo, tipo = c
    rua = p.get("addr:street", "")
    num = p.get("addr:housenumber", "")
    endereco = f"{rua}, {num}" if rua and num else rua
    lon, lat = centroide(f["geometry"])
    saida_feats.append({
        "type": "Feature",
        "properties": {
            "id": f["id"].replace("/", "-"),
            "nome": nome,
            "grupo": grupo,
            "tipo": tipo,
            "rede": rede(p),
            "bairro": p.get("addr:suburb", "").replace("Bairro ", "").replace("Brasiíal", "Brasília"),
            "endereco": endereco,
            "telefone": p.get("phone", "").split(";")[0],
            "horario": p.get("opening_hours", ""),
            "fonte": "OpenStreetMap",
        },
        "geometry": {"type": "Point", "coordinates": [round(lon, 6), round(lat, 6)]},
    })

saida_feats.sort(key=lambda f: (f["properties"]["grupo"], f["properties"]["tipo"], f["properties"]["nome"]))
json.dump({"type": "FeatureCollection", "features": saida_feats}, open(saida, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

from collections import Counter
print("unidades:", len(saida_feats), "| descartados:", len(descartados))
print(Counter((f["properties"]["grupo"], f["properties"]["tipo"]) for f in saida_feats))
print(Counter(f["properties"]["rede"] for f in saida_feats))
print("descartados:", descartados)
