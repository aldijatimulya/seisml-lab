import numpy as np
from common import *

def run(p):
    rng = np.random.default_rng(int(p["seed"]))
    dt = 0.002; t = np.arange(0, 1.6, dt)
    h = [p["h1"], p["h2"], p["h3"]]
    vi = [p["v1"], p["v2"], p["v3"]]
    dtau = [2*a/b for a, b in zip(h, vi)]
    t0 = np.cumsum(dtau)
    vrms = np.sqrt(np.cumsum([v**2*d for v, d in zip(vi, dtau)])/t0)
    offs = np.arange(50, 1250, 50.0)
    _, w = ricker(p["freq"], dt)
    G = np.zeros((offs.size, t.size))
    for j, x in enumerate(offs):
        for a, tz, v in zip([1.0, -0.7, 0.8], t0, vrms):
            tx = np.sqrt(tz**2 + (x/v)**2)
            if tx < t[-1]:
                arg = (np.pi*p["freq"]*(t-tx))**2
                G[j] += a*(1-2*arg)*np.exp(-arg)
    G += p["noise"]*rng.standard_normal(G.shape)
    vels = np.arange(1300, 4001, 40.0)
    half = int(0.016/dt)
    def nmo(v, stretch_max=None):
        out = np.zeros((offs.size, t.size))
        for j, x in enumerate(offs):
            tx = np.sqrt(t**2 + (x/v)**2)
            out[j] = np.interp(tx, t, G[j], right=0)
            if stretch_max is not None:
                st = (tx - t)/np.maximum(t, dt)
                out[j][st > stretch_max] = 0
        return out
    S = np.zeros((t.size, vels.size))
    ker = np.ones(2*half+1)
    N = offs.size
    for k, v in enumerate(vels):
        c = nmo(v)
        num = np.convolve(c.sum(0)**2, ker, "same")
        den = np.convolve((c**2).sum(0), ker, "same")*N
        S[:, k] = num/(den+1e-9)
    E = np.convolve((G**2).mean(0), ker, "same")
    picks = []
    Sm = np.where((t[:, None] > 0.1), S, 0).copy()
    Sm[E < 0.05*E.max()] = 0
    for _ in range(3):
        i, k = np.unravel_index(np.argmax(Sm), Sm.shape)
        picks.append((t[i], vels[k], Sm[i, k]))
        Sm[max(i-int(0.08/dt), 0):i+int(0.08/dt)] = 0
    picks.sort()
    tp = np.array([a for a, _, _ in picks]); vp = np.array([b for _, b, _ in picks])
    vfun = np.interp(t, tp, vp)
    nmo_g = np.zeros_like(G)
    stretch = p["stretch"]/100
    for j, x in enumerate(offs):
        tx = np.sqrt(t**2+(x/vfun)**2)
        nmo_g[j] = np.interp(tx, t, G[j], right=0)
        nmo_g[j][(tx-t)/np.maximum(t, dt) > stretch] = 0
    fold = np.maximum((nmo_g != 0).sum(0), 1)
    stack = nmo_g.sum(0)/fold
    # Dix
    rows, vint = [], []
    prev_t = prev_v = 0
    z = 0
    for i, (a, b) in enumerate(zip(tp, vp)):
        arg = (b**2*a - prev_v**2*prev_t)/(a-prev_t)
        vv = np.sqrt(arg) if arg > 0 else float("nan")
        z += vv*(a-prev_t)/2
        vint.append(vv)
        rows.append([i+1, round(float(a), 3), round(float(b)), None if vv != vv else round(float(vv)), None if z != z else round(float(z), 1), round(float(picks[i][2]), 2)])
        prev_t, prev_v = a, b
    raw_stack = G.mean(0)
    def snr(s):
        mask = np.zeros(t.size, bool)
        for a in t0: mask |= np.abs(t-a) < 0.03
        return 10*np.log10(np.mean(s[mask]**2)/(np.mean(s[~mask]**2)+1e-12))
    metrics = {"Fold CMP": int(N), "SNR stack tanpa NMO (dB)": round(float(snr(raw_stack)), 1), "SNR stack dengan NMO (dB)": round(float(snr(stack)), 1)}
    for i, v in enumerate(vint):
        metrics[f"Vint lapisan {i+1} (m/s)"] = None if v != v else round(float(v))
    plots = [fig("CMP gather", [heat(G.T, offs, t, zmin=-1, zmax=1)], "Offset (m)", "t (s)", yrev=True),
             fig("Spektrum kecepatan (semblance)", [heat(S, vels, t, colorscale="Viridis"), points(vp, tp, "pick", marker=dict(size=10, color="white", symbol="x"))], "Vstack (m/s)", "t0 (s)", yrev=True),
             fig("Setelah koreksi NMO (dengan stretch mute)", [heat(nmo_g.T, offs, t, zmin=-1, zmax=1)], "Offset (m)", "t0 (s)", yrev=True),
             fig("Trace stack", [line(raw_stack, t, "tanpa NMO"), line(stack, t, "dengan NMO")], "Amplitudo", "t0 (s)", yrev=True)]
    notes = ["Kecepatan stack yang benar meratakan hiperbola sehingga refleksi menjumlah koheren.",
             "Vrms sebenarnya: " + ", ".join(f"{v:.0f}" for v in vrms) + " m/s pada t0 = " + ", ".join(f"{a:.3f}" for a in t0) + " s.",
             "Interpretasi Dix peka terhadap kesalahan kecil Vrms, terutama bila selang waktu antar-reflektor tipis. Cocokkan dengan sumur/log."]
    if any(v != v for v in vint):
        notes.append("Akar Dix bernilai negatif: pick kecepatan tidak konsisten secara fisis, periksa ulang semblance.")
    return result(metrics, plots, notes, dict(columns=["reflektor", "t0_s", "Vrms_m_s", "Vint_m_s", "kedalaman_m", "semblance"], rows=rows))
