"""Uji picker P pada rekaman gempa ASLI (STEAD) terhadap pick manual analis."""
import numpy as np
from scipy import signal
from common import *
from cnn_picking import conv, conv_back, make

FS, W = 100.0, 512

def norm(x):
    x = x - x.mean(axis=-1, keepdims=True)
    return x/(np.abs(x).max(axis=-1, keepdims=True)+1e-12)

class CNN:
    def __init__(self, rng):
        ch, ks = [1, 8, 8, 1], [15, 11, 9]
        self.W = [rng.standard_normal((ch[i+1], ch[i], ks[i]))*np.sqrt(2/(ch[i]*ks[i])) for i in range(3)]
        self.b = [np.zeros((1, ch[i+1], 1)) for i in range(3)]; self.b[2][:] = -3.0

    def forward(self, x):
        cache, a = [], x[:, None, :]
        for i in range(3):
            z, S = conv(a, self.W[i]); z = z+self.b[i]
            cache.append((a.shape, S, z))
            a = np.maximum(z, 0) if i < 2 else 1/(1+np.exp(-z))
        return a[:, 0], cache

    def train(self, X, Y, epochs, lr, rng):
        params = self.W+self.b
        m = [np.zeros_like(q) for q in params]; v = [np.zeros_like(q) for q in params]
        step, hist = 0, []
        for _ in range(epochs):
            order, tot = rng.permutation(len(X)), 0
            for s in range(0, len(X), 32):
                idx = order[s:s+32]; x, y = X[idx], Y[idx]
                out, cache = self.forward(x); out = np.clip(out, 1e-7, 1-1e-7)
                w_ = 1+8*y
                tot += -np.mean(w_*(y*np.log(out)+(1-y)*np.log(1-out)))*len(idx)
                g = (w_*(out-y))[:, None, :]/y.size
                gW, gb = [None]*3, [None]*3
                for i in (2, 1, 0):
                    shape, S, z = cache[i]
                    if i < 2: g = g*(z > 0)
                    gb[i] = g.sum(axis=(0, 2), keepdims=True)
                    gW[i], g = conv_back(g, S, self.W[i], shape)
                step += 1
                for j, (q, gq) in enumerate(zip(params, gW+gb)):
                    m[j] = 0.9*m[j]+0.1*gq; v[j] = 0.999*v[j]+0.001*gq**2
                    q -= lr*(m[j]/(1-0.9**step))/(np.sqrt(v[j]/(1-0.999**step))+1e-8)
            hist.append(tot/len(X))
        return hist

    def pick(self, x):
        # abaikan tepi jendela (efek padding)
        P = self.forward(x[None])[0][0]
        return 20+int(np.argmax(P[20:-20])), P

def stalta_trigger(z):
    c = np.concatenate([[0], np.cumsum(z**2)])
    ns, nl = 50, 400
    i = np.arange(nl, z.size-ns)
    r = ((c[i+ns]-c[i])/ns)/((c[i]-c[i-nl])/nl+1e-12)
    above = np.where(r > 4)[0]
    return int(i[above[0] if above.size else np.argmax(r)])

def aic(x):
    n = x.size
    a = [k*np.log(np.var(x[:k])+1e-12)+(n-k-1)*np.log(np.var(x[k:])+1e-12) for k in range(10, n-10)]
    return 10+int(np.argmin(a))

def run(p):
    d = np.load(data_path("stead100.npz"))
    Z = d["x"][:, :, 2].astype(float)            # komponen vertikal
    T = d["p"].astype(int)
    sos = signal.butter(4, [1, 20], "bandpass", fs=FS, output="sos")
    Z = signal.sosfilt(sos, Z, axis=1)           # kausal, tidak memajukan onset
    rng = np.random.default_rng(int(p["seed"]))
    ntr = 60                                      # urut waktu: 60 lama untuk latih, 40 terbaru untuk uji
    Xs, Ys, _ = make(int(p["ntrain"]), 0.15, rng)
    net = CNN(rng)
    h1 = net.train(Xs, Ys, int(p["epochs"]), 0.01, rng)

    trig = np.array([stalta_trigger(z) for z in Z])
    start = np.clip(trig-W//2, 0, Z.shape[1]-W)  # jendela dipusatkan pada trigger STA/LTA
    win = [norm(Z[i, start[i]:start[i]+W]) for i in range(len(Z))]
    test = range(ntr, len(Z))
    pk = {"STA/LTA": np.array([trig[i] for i in test]),
          "STA/LTA + AIC": np.array([start[i]+aic(win[i][:min(max(trig[i]-start[i]+60, 100), W)]) for i in test]),
          "CNN (latih sintetik)": np.array([start[i]+net.pick(win[i])[0] for i in test])}
    h2 = []
    if int(p["ft"]) > 0:
        Xr, Yr = [], []
        for i in range(ntr):
            for _ in range(5):                    # augmentasi: geser jendela
                s = int(np.clip(T[i]-rng.integers(80, W-80), 0, Z.shape[1]-W))
                Xr.append(norm(Z[i, s:s+W])); Yr.append(np.exp(-0.5*((np.arange(W)-(T[i]-s))/10.0)**2))
        h2 = net.train(np.array(Xr), np.array(Yr), int(p["ft"]), 0.003, rng)
        pk["CNN (fine-tune data asli)"] = np.array([start[i]+net.pick(win[i])[0] for i in test])

    tol = p["tol"]
    truth = T[ntr:]
    errs = {k: (v-truth)/FS*1000 for k, v in pk.items()}
    rows = [[k, round(float(np.median(np.abs(e)))), round(float(np.mean(np.abs(e)))), round(float(np.mean(np.abs(e) <= tol)*100), 1)] for k, e in errs.items()]
    j = int(p["show"])-1; i = ntr+j
    lo = max(min(int(start[i]), int(T[i])-100), 0); hi = min(max(int(start[i])+W, int(T[i])+100), Z.shape[1])
    t = np.arange(lo, hi)/FS
    colors = ["#888", "#e67e22", "#2980b9", "#8e44ad"]
    shapes = [dict(type="line", x0=float(T[i]/FS), x1=float(T[i]/FS), y0=0, y1=1, yref="paper", line=dict(color="#d33", width=3))]
    marks = [line([v[j]/FS]*2, [-1, 1], k, line=dict(color=c, width=1.5, dash="dash")) for (k, v), c in zip(pk.items(), colors)]
    plots = [fig(f"Rekaman uji {j+1} (merah = pick manual analis)", [line(t, norm(Z[i, lo:hi]), "Z", line=dict(color="#33475b", width=1))]+marks, "Waktu (s)", "Amplitudo ternormalisasi", shapes=shapes),
             fig("Distribusi galat pada 40 rekaman uji", [dict(type="box", y=lst(np.clip(e, -1000, 1000)), name=k, boxpoints="all") for k, e in errs.items()], "", "Galat (ms), dipotong ±1000", showlegend=False),
             fig("Loss latihan", [line(np.arange(1, len(h1)+1), h1, "sintetik")]+([line(np.arange(len(h1)+1, len(h1)+len(h2)+1), h2, "fine-tune data asli")] if h2 else []), "Epoch", "Weighted BCE")]
    metrics = {f"Median |galat| {r[0]} (ms)": r[1] for r in rows}
    metrics["Rekaman uji asli"] = len(truth)
    best = min(rows, key=lambda r: r[1])[0]
    res = {r[0]: r[1] for r in rows}
    notes = [f"Median galat terkecil pada data asli ini: {best}."]
    if "CNN (fine-tune data asli)" in res:
        a, b = res["CNN (latih sintetik)"], res["CNN (fine-tune data asli)"]
        notes.append(f"Fine-tune mengubah median galat CNN dari {a} ms menjadi {b} ms. Selisih antara sintetik dan asli disebut domain gap.")
    notes.append("Data: STEAD (Mousavi dkk., 2019; CC BY 4.0), 100 gempa lokal dari SATU stasiun (TA.109C), sudah difilter oleh penyusunnya. Hasil tidak boleh digeneralisasi ke stasiun atau wilayah lain.")
    notes.append("Pembagian berdasarkan waktu: 60 kejadian lama untuk fine-tune, 40 terbaru untuk uji. Semua metode bekerja pada jendela yang sama dari trigger STA/LTA.")
    return result(metrics, plots, notes, dict(columns=["metode", "median_ms", "MAE_ms", f"persen_dalam_{tol:g}ms"], rows=rows))
