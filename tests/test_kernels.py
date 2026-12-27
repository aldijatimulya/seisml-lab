"""Jalankan: python tests/test_kernels.py (butuh numpy, scipy, scikit-learn, xgboost)."""
import json, sys, time, importlib, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / "src" / "py"))
FILES = {"data": "data_lab"}
def defaults(lab):
    return {p["key"]: p.get("default") for p in lab["params"] if p["type"] != "file"}
ok = True
for lab in json.loads((root / "src" / "labs.json").read_text()):
    mod = importlib.import_module(FILES.get(lab["id"], lab["id"].replace("-", "_")))
    t = time.time()
    try:
        r = mod.run(defaults(lab))
        json.dumps(r, allow_nan=False)
        print(f"OK {lab['id']} {time.time()-t:.1f}s", r["metrics"])
        for n in r["notes"][:2]:
            print("   -", n)
    except Exception as e:
        ok = False
        print("GAGAL", lab["id"], repr(e))
sys.exit(0 if ok else 1)
