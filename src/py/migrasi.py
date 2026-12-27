import numpy as np
from common import *

def run(p):
    rng = np.random.default_rng(int(p["seed"]))
    dt = 0.004; t = np.arange(0, 1.0, dt)
    x = np.arange(0, 1001, 10.0)
    v = p["v"]
    pts = [(350.0, p["z1"]), (650.0, p["z2"])]
    D = np.zeros((t.size, x.size))
    f = p["freq"]
    for xd, zd in pts:
        tx = 2*np.sqrt(zd**2 + (x-xd)**2)/v
        arg = (np.pi*f*(t[:, None]-tx[None, :]))**2
        D += (1-2*arg)*np.exp(-arg) * (zd/np.sqrt(zd**2+(x-xd)**2))
    D += p["noise"]*rng.standard_normal(D.shape)
    vm = p["vmig"]
    M = np.zeros_like(D)
    for i, x0 in enumerate(x):
        tt = np.sqrt(t[:, None]**2 + (2*(x-x0)/vm)**2)       # (nt, nx)
        wgt = t[:, None]/np.maximum(tt, dt)
        col = np.zeros(t.size)
        for j in range(x.size):
            col += wgt[:, j]*np.interp(tt[:, j], t, D[:, j], right=0)
        M[:, i] = col
    M /= np.abs(M).max()
    k = np.unravel_index(np.argmax(np.abs(M)), M.shape)
    lam = v/f
    metrics = {"Panjang gelombang λ (m)": round(lam, 1), "Resolusi vertikal λ/4 (m)": round(lam/4, 1),
               "Zona Fresnel pada z1 (radius, m)": round(float(np.sqrt(lam*pts[0][1]/2 + lam**2/16)), 1),
               "Fokus terkuat: x (m)": float(x[k[1]]), "Fokus terkuat: kedalaman (m)": round(float(t[k[0]]*vm/2), 1)}
    plots = [fig("Zero-offset section (hiperbola difraksi)", [heat(D, x, t, zmin=-1, zmax=1)], "x (m)", "t dua arah (s)", yrev=True),
             fig("Setelah migrasi Kirchhoff", [heat(M, x, t, zmin=-1, zmax=1)], "x (m)", "t0 (s)", yrev=True)]
    r = vm/v
    notes = ["Kecepatan migrasi tepat: hiperbola terkumpul menjadi titik." if abs(r-1) < 0.03 else
             ("Under-migration (kecepatan terlalu rendah): tersisa 'frown' (ekor melengkung ke bawah)." if r < 1 else
              "Over-migration (kecepatan terlalu tinggi): muncul 'smile' (lengkung ke atas).")]
    return result(metrics, plots, notes)
