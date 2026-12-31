import csv
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))
import pipeline as p  # noqa: E402


class Calculations(unittest.TestCase):
    def test_population_gap(self):
        self.assertEqual(p.fill_population({2022: 100, 2024: 120})[2023], 110)

    def test_deflate(self):
        self.assertAlmostEqual(p.deflate(100, 50, 75), 150)

    def test_specialisation(self):
        self.assertAlmostEqual(p.specialisation(20, 100, 10, 100), 2)

    def test_spending_uses_committed_and_excludes_intra(self):
        def row(col, acc, v):
            return {"coluna": col, "conta": acc, "valor": v}
        items = [row("Despesas Empenhadas", "19 - Ciência e Tecnologia", 5),
                 row("Despesas Empenhadas", "19.573 - Difusão", 4),
                 row("Despesas Pagas", "19 - Ciência e Tecnologia", 3),
                 row("Despesas Empenhadas", "Despesas Exceto Intraorçamentárias", 50),
                 row("Despesas Empenhadas", "Despesas Intraorçamentárias", 7)]
        self.assertEqual(p.parse_spending(items), (5, 50))
        with self.assertRaises(ValueError):
            p.parse_spending(items[1:])

    def test_grants_both_layouts(self):
        old = '"AN_REFERENCIA","A","B","C","SG_UF_IES_CAPES","QT_BOLSAS_CONCEDIDAS"\n"2020","á","","","PB","8"\n'
        new = old.replace(",", ";").replace("2020", "2025")
        self.assertEqual(p.parse_grants(old.encode("latin-1")), (2020, {"PB": 8}))
        self.assertEqual(p.parse_grants(new.encode("utf-8-sig")), (2025, {"PB": 8}))


class PublishedData(unittest.TestCase):
    def test_complete_grid(self):
        with open(ROOT / "dados" / "indicadores.csv", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        keys = {(r["uf"], r["ano"], r["indicador"]) for r in rows}
        n = len({r["indicador"] for r in rows})
        self.assertEqual(len(keys), len(rows))
        self.assertEqual(len(rows), 9 * 6 * n)
        self.assertTrue(all(float(r["valor"]) > 0 for r in rows))


if __name__ == "__main__":
    unittest.main()
