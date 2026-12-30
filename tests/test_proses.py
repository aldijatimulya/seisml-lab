"""Rantai pengolahan: hasil tiap tahap harus mendekati model yang diketahui."""
import sys, json, warnings
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src" / "py"))
import proses as P

for st in ["akuisisi", "mentah", "proses", "picking", "tomografi", "kecepatan", "nmo", "stack", "migrasi", "interpretasi"]:
    r = P.run({"tahap": st})
    json.dumps(r, allow_nan=False, default=lambda o: o.item())
    print(st, r["metrics"])
    if st == "akuisisi":
        assert r["metrics"]["Fold maksimum"] == 24
    if st == "tomografi":
        assert float(r["metrics"]["RMS tomografi"].split("→")[1].split()[0]) < 10
    if st == "kecepatan":
        v = [row[1] for row in r["table"]["rows"]]
        assert len(v) == 3 and all(abs(a - b) < 120 for a, b in zip(v, [1850, 2100, 2350])), v
    if st == "interpretasi":
        rows = r["table"]["rows"]
        assert len(rows) == 3 and all(abs(row[4] - 30) < 8 for row in rows), rows
d = P.delaytime(1.0, 1.0, 1.0, 30.0, 1)
assert abs(d["v2"] - P.V2) < 100 and abs(d["v1"] - P.V1) < 50
print("LULUS")
