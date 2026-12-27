import numpy as np
from scipy.linalg import solve_toeplitz
from common import *

def minphase_wavelet(f, dt, n=60):
    t = np.arange(n)*dt
    return np.exp(-t*f*3)*np.sin(2*np.pi*f*t + 0.3)

def run(p):
    rng = np.random.default_rng(int(p["seed"]))
    dt = 0.002; n = 600; t = np.arange(n)*dt
    r = np.zeros(n)
    idx = rng.choice(np.arange(40, n-80), int(p["nref"]), replace=False)
    r[idx] = rng.uniform(-1, 1, idx.size)
    w = minphase_wavelet(p["freq"], dt)
    s = np.convolve(r, w)[:n] + p["noise"]*rng.standard_normal(n)
    L = int(p["oplen"])
    ac = np.correlate(s, s, "full")[n-1:n-1+L]
    col = ac.copy(); col[0] *= 1 + p["prewhite"]/100
    rhs = np.zeros(L); rhs[0] = 1
    f = solve_toeplitz(col, rhs)
    y = np.convolve(s, f)[:n]
    y *= np.abs(r).max()/(np.abs(y).max()+1e-12)
    cc = lambda a: float(np.corrcoef(a, r)[0, 1])
    fr = np.fft.rfftfreq(n, dt)
    metrics = {"Korelasi trace vs reflektivitas": round(cc(s), 3), "Korelasi hasil dekon vs reflektivitas": round(cc(y), 3), "Panjang operator (ms)": round(L*dt*1000)}
    norm = lambda a: np.abs(np.fft.rfft(a))/np.abs(np.fft.rfft(a)).max()
    plots = [fig("Model konvolusi: r → s = w*r + n → dekonvolusi", [line(t, r, "reflektivitas r"), line(t, s/np.abs(s).max(), "trace s"), line(t, y, "hasil dekon")], "t (s)", "Amplitudo"),
             fig("Spektrum ternormalisasi", [line(fr, norm(s), "trace"), line(fr, norm(y), "dekon")], "f (Hz)", "|S|"),
             fig("Wavelet (fase minimum, pendekatan)", [line(t[:60], w, "w(t)")], "t (s)", "Amplitudo")]
    notes = [f"Korelasi terhadap reflektivitas berubah dari {cc(s):.2f} menjadi {cc(y):.2f}."]
    notes.append("Spiking decon memutihkan spektrum: resolusi naik, tetapi noise pita tinggi ikut diperkuat. Prewhitening lebih besar lebih stabil namun kurang tajam.")
    notes.append("Asumsi Wiener-Levinson: wavelet fase minimum dan stasioner, reflektivitas acak (white). Jika dilanggar, hasil bisa menyesatkan.")
    return result(metrics, plots, notes)
