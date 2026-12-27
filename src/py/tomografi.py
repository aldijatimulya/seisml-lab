import numpy as np
from common import *

NX, NZ, D = 20, 10, 2.0   # sel 2 m, model 40 x 20 m

def ray_row(a, b):
    """Panjang sinar lurus di tiap sel (diskretisasi halus)."""
    n = 800
    s = (np.arange(n)+.5)/n
    pts = a + s[:, None]*(b-a)
    ix = np.clip((pts[:, 0]/D).astype(int), 0, NX-1)
    iz = np.clip((pts[:, 1]/D).astype(int), 0, NZ-1)
    row = np.zeros(NX*NZ)
    np.add.at(row, iz*NX+ix, np.linalg.norm(b-a)/n)
    return row

def run(p):
    rng = np.random.default_rng(int(p["seed"]))
    v0 = p["v_bg"]
    true = np.full((NZ, NX), v0, float)
    true[3:7, 6:10] = v0*(1+p["anomali"]/100)
    true[3:7, 13:16] = v0*(1-p["anomali"]/100)
    zs = np.linspace(1, 19, 10); xs = np.linspace(1, 39, 14)
    pairs = [(np.array([0., a]), np.array([40., b])) for a in zs for b in zs]
    pairs += [(np.array([a, 0.]), np.array([b, 20.])) for a in xs for b in xs]
    G = np.array([ray_row(a, b) for a, b in pairs])
    s_true = 1/true.ravel()
    d = G@s_true + rng.normal(0, p["noise"]/1000, len(pairs))
    # Regularisasi Tikhonov orde-1
    rows = []
    for iz in range(NZ):
        for ix in range(NX):
            k = iz*NX+ix
            if ix < NX-1: r = np.zeros(NX*NZ); r[k], r[k+1] = -1, 1; rows.append(r)
            if iz < NZ-1: r = np.zeros(NX*NZ); r[k], r[k+NX] = -1, 1; rows.append(r)
    L = np.array(rows)
    m0 = np.full(NX*NZ, 1/v0)
    r0 = d - G@m0
    def solve(lam):
        dm = np.linalg.solve(G.T@G + lam**2*(L.T@L) + 1e-6*np.eye(NX*NZ), G.T@r0)
        return m0+dm
    m = solve(p["lam"])
    lams = np.logspace(-1, 2.5, 20)
    misfit, rough = [], []
    for l in lams:
        mm = solve(l)
        misfit.append(np.linalg.norm(G@mm-d)*1000); rough.append(np.linalg.norm(L@(mm-m0)))
    est = (1/m).reshape(NZ, NX)
    xc = (np.arange(NX)+.5)*D; zc = (np.arange(NZ)+.5)*D
    rms = np.sqrt(np.mean((G@m-d)**2))*1000
    cov = (G > 0).sum(0).reshape(NZ, NX)
    vr = dict(zmin=float(v0*(1-p["anomali"]/100)), zmax=float(v0*(1+p["anomali"]/100)), colorscale="Jet")
    plots = [fig("Model sebenarnya", [heat(true, xc, zc, **vr)], "x (m)", "z (m)", yrev=True),
             fig("Hasil inversi", [heat(est, xc, zc, **vr)], "x (m)", "z (m)", yrev=True),
             fig("Cakupan sinar (jumlah sinar per sel)", [heat(cov, xc, zc, colorscale="Viridis")], "x (m)", "z (m)", yrev=True),
             fig("Kurva-L", [line(misfit, rough, "λ", mode="lines+markers"), points([rms*np.sqrt(len(d))], [np.linalg.norm(L@(m-m0))], "λ dipilih", marker=dict(size=12))], "‖Gm − d‖ (ms)", "‖L(m − m0)‖")]
    err = np.mean(np.abs(est-true)/true)*100
    metrics = {"Jumlah sinar": len(pairs), "Jumlah sel": NX*NZ, "RMS misfit (ms)": round(float(rms), 3),
               "Galat model rata-rata (%)": round(float(err), 2), "Condition number G": f"{np.linalg.cond(G):.1e}"}
    notes = []
    if p["noise"] > 0 and rms < 0.8*p["noise"]:
        notes.append("Misfit jauh di bawah level noise: model sedang mencocokkan noise (under-regularized). Naikkan λ.")
    elif p["noise"] > 0 and rms > 1.5*p["noise"]:
        notes.append("Misfit jauh di atas level noise: model terlalu halus (over-regularized). Turunkan λ.")
    else:
        notes.append("Misfit sebanding dengan level noise (prinsip diskrepansi Morozov): pilihan λ masuk akal.")
    notes.append("Anomali hasil inversi biasanya teredam dan 'menjalar' searah sinar. Interpretasikan hanya daerah dengan cakupan sinar memadai.")
    notes.append("Penyederhanaan: sinar dianggap LURUS. Tomografi nyata melakukan ray tracing/eikonal ulang tiap iterasi karena sinar membelok.")
    return result(metrics, plots, notes)
