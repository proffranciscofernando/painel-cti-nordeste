"""Build comparable science, technology and innovation indicators for the
nine states of Northeast Brazil from public sources.

Standard library only. Usage: python3 pipeline.py
Outputs: dados/indicadores.csv, dados/areas.csv, docs/dados.json
"""
import csv
import io
import json
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
YEARS = list(range(2020, 2026))
STATES = {
    "AL": (27, "Alagoas"), "BA": (29, "Bahia"), "CE": (23, "Ceará"),
    "MA": (21, "Maranhão"), "PB": (25, "Paraíba"), "PE": (26, "Pernambuco"),
    "PI": (22, "Piauí"), "RN": (24, "Rio Grande do Norte"), "SE": (28, "Sergipe"),
}
SICONFI = "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca"
OPENALEX = "https://api.openalex.org"
IBGE = "https://servicodados.ibge.gov.br/api/v3/agregados"
CAPES = "https://dadosabertos.capes.gov.br/api/3/action/package_show"
CAPES_SETS = [
    "2017-a-2021-concessao-de-bolsas-a-instituicoes-de-ensino-superior-apoiadas-pela-capes",
    "2022-a-2025-concessao-de-bolsas-a-instituicoes-de-ensino-superior-apoiadas-pela-capes",
]


def fetch(url, params=None, tries=5):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                return r.read()
        except OSError:
            if attempt == tries - 1:
                raise
            time.sleep(3 * (attempt + 1))


def fetch_json(url, params=None):
    return json.loads(fetch(url, params))


# ---- pure calculations (covered by tests) -------------------------------

def fill_population(pop):
    """2023 has no official estimate: use the mean of 2022 and 2024."""
    out = dict(pop)
    if 2023 not in out:
        out[2023] = (out[2022] + out[2024]) / 2
    return out


def deflate(value, index_year, index_base):
    return value * index_base / index_year


def specialisation(state_field, state_total, br_field, br_total):
    """Revealed specialisation: share in the state over share in Brazil."""
    return (state_field / state_total) / (br_field / br_total)


def parse_spending(items):
    """Committed spending in function 19 and total, excluding intra-budget."""
    rows = [i for i in items if i["coluna"] == "Despesas Empenhadas"]
    st = [i["valor"] for i in rows if i["conta"].startswith("19 - ")]
    total = [i["valor"] for i in rows if i["conta"] == "Despesas Exceto Intraorçamentárias"]
    if len(st) != 1 or len(total) != 1:
        raise ValueError(f"unexpected DCA layout: {len(st)} / {len(total)} rows")
    return st[0], total[0]


def parse_grants(raw):
    """Sum of grants by state. Files change encoding and separator by year."""
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("latin-1")
    sep = ";" if text.split("\n", 1)[0].count(";") > 3 else ","
    totals, years = defaultdict(int), set()
    for row in csv.DictReader(io.StringIO(text, newline=""), delimiter=sep):
        years.add(int(row["AN_REFERENCIA"]))
        totals[row["SG_UF_IES_CAPES"]] += int(float(row["QT_BOLSAS_CONCEDIDAS"].replace(",", ".")))
    if len(years) != 1:
        raise ValueError(f"expected one year per file, got {years}")
    return years.pop(), dict(totals)


# ---- sources -------------------------------------------------------------

def series(table, periods, variable, place):
    data = fetch_json(
        f"{IBGE}/{table}/periodos/{urllib.parse.quote('|'.join(map(str, periods)))}"
        f"/variaveis/{variable}?localidades={urllib.parse.quote(place)}")
    s = data[0]["resultados"][0]["series"]
    return {x["localidade"]["id"]: x["serie"] for x in s}


def population():
    codes = ",".join(str(c) for c, _ in STATES.values())
    est = series(6579, [2020, 2021, 2024, 2025], 9324, f"N3[{codes}]")
    census = series(4714, [2022], 93, f"N3[{codes}]")
    return {uf: fill_population({int(y): int(v) for y, v in
                                 {**est[str(c)], **census[str(c)]}.items()})
            for uf, (c, _) in STATES.items()}


def ipca():
    months = [f"{y}{m:02d}" for y in YEARS for m in range(1, 13)]
    s = series(1737, months, 2266, "N1[all]")["1"]
    return {y: sum(float(s[f"{y}{m:02d}"]) for m in range(1, 13)) / 12 for y in YEARS}


def grants():
    out = {}
    for name in CAPES_SETS:
        for r in fetch_json(CAPES, {"id": name})["result"]["resources"]:
            if r["format"] == "CSV" and any(
                    f"{y}" in r["name"].split("IES-")[-1][:4] or r["name"].endswith(str(y))
                    for y in YEARS):
                year, totals = parse_grants(fetch(r["url"]))
                out[year] = totals
    missing = set(YEARS) - set(out)
    if missing:
        raise ValueError(f"missing grant years: {missing}")
    return out


def institutions():
    found, page = [], 1
    while True:
        res = fetch_json(f"{OPENALEX}/institutions", {
            "filter": "country_code:BR", "per-page": 200, "page": page,
            "select": "id,geo,works_count"})
        found += res["results"]
        if len(found) >= res["meta"]["count"] or not res["results"]:
            break
        page += 1
    by_state = {}
    for uf, (_, name) in STATES.items():
        ids = [i["id"].rsplit("/", 1)[-1] for i in found
               if (i["geo"] or {}).get("region") == name]
        if not 0 < len(ids) <= 100:
            raise ValueError(f"{uf}: {len(ids)} institutions, filter limit is 100")
        by_state[uf] = ids
    return by_state


def count_by(where, group):
    res = fetch_json(f"{OPENALEX}/works", {
        "filter": f"{where},type:article,publication_year:{YEARS[0]}-{YEARS[-1]}",
        "group_by": group})
    return {g["key_display_name"]: g["count"] for g in res["group_by"]}


# Journals in the CWTS core list. Without this filter, local proceedings and
# low-selectivity journals inflate counts and change the state ranking.
CORE = "primary_location.source.is_core:true"


# ---- assembly ------------------------------------------------------------

def main():
    pop, price, capes, inst = population(), ipca(), grants(), institutions()
    rows = []

    def add(uf, year, key, value):
        rows.append({"uf": uf, "ano": year, "indicador": key, "valor": round(value, 4)})

    br_fields = count_by("authorships.countries:BR," + CORE, "primary_topic.field.id")
    br_total = sum(br_fields.values())
    areas = []
    for uf, (code, _) in STATES.items():
        where = "authorships.institutions.id:" + "|".join(inst[uf])
        papers = count_by(where, "publication_year")
        core = count_by(f"{where},{CORE}", "publication_year")
        intl = count_by(f"{where},{CORE}" + ",countries_distinct_count:>1", "publication_year")
        fields = count_by(f"{where},{CORE}", "primary_topic.field.id")
        total = sum(fields.values())
        for f, n in fields.items():
            if f in br_fields and n >= 50:
                areas.append({"uf": uf, "area": f, "artigos": n,
                              "especializacao": round(specialisation(
                                  n, total, br_fields[f], br_total), 3)})
        for y in YEARS:
            st, spend = parse_spending(fetch_json(SICONFI, {
                "an_exercicio": y, "no_anexo": "DCA-Anexo I-E", "id_ente": code})["items"])
            real = deflate(st, price[y], price[YEARS[-1]])
            n, c, hab = papers[str(y)], core[str(y)], pop[uf][y]
            add(uf, y, "gasto_ct_nominal_mi", st / 1e6)
            add(uf, y, "gasto_ct_real_mi", real / 1e6)
            add(uf, y, "gasto_ct_pct_despesa", 100 * st / spend)
            add(uf, y, "gasto_ct_real_hab", real / hab)
            add(uf, y, "artigos_todos", n)
            add(uf, y, "artigos_todos_100mil_hab", 1e5 * n / hab)
            add(uf, y, "artigos_nucleo", c)
            add(uf, y, "artigos_nucleo_100mil_hab", 1e5 * c / hab)
            add(uf, y, "colab_internacional_pct", 100 * intl.get(str(y), 0) / c)
            add(uf, y, "bolsas_capes", capes[y][uf])
            add(uf, y, "bolsas_capes_100mil_hab", 1e5 * capes[y][uf] / hab)
        print(uf, "ok")

    for name, data in (("indicadores", rows), ("areas", areas)):
        with open(ROOT / "dados" / f"{name}.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(data[0]), lineterminator="\n")
            w.writeheader()
            w.writerows(data)
    (ROOT / "docs" / "dados.json").write_text(json.dumps({
        "coleta": date.today().isoformat(),
        "estados": {uf: n for uf, (_, n) in STATES.items()},
        "anos": YEARS, "indicadores": rows, "areas": areas}, ensure_ascii=False),
        encoding="utf-8")


if __name__ == "__main__":
    main()
