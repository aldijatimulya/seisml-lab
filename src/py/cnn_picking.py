"""CNN 1-D fully convolutional untuk picking P, ditulis dengan NumPy
agar forward dan backpropagation bisa dipelajari baris demi baris."""
import numpy as np
from common import *

N = 256; FS = 100.0

def make(n, noise, rng):
    t = np.arange(N)/FS
    X = noise*rng.standard_normal((n, N)); Y = np.zeros((n, N)); T = np.zeros(n, int)
    for i in range(n):
        k = int(rng.integers(50, N-60)); tau = t[:N-k]
        f = rng.uniform(4, 12); A = rng.uniform(0.6, 1.4)
        X[i, k:] += A*np.sin(2*np.pi*f*tau + rng.uniform(-.3, .3))*np.exp(-tau*rng.uniform(1, 3))
        X[i] /= np.abs(X[i]).max()
        Y[i] = np.exp(-0.5*((np.arange(N)-k)/5.0)**2)       # label Gaussian
        T[i] = k
    return X, Y, T

def conv(x, w):
    """x: (B,Cin,N), w: (Cout,Cin,K) -> (B,Cout,N), padding 'same'."""
    K = w.shape[2]; pad = K//2
    xp = np.pad(x, ((0, 0), (0, 0), (pad, pad)))
    S = np.lib.stride_tricks.sliding_window_view(xp, K, axis=2)   # (B,Cin,N,K)
    return np.einsum("bink,oik->bon", S, w, optimize=True), S

def conv_back(g, S, w, shape):
    """Gradien terhadap bobot dan input."""
    gw = np.einsum("bon,bink->oik", g, S, optimize=True)
    K = w.shape[2]; pad = K//2; B, C, n = shape
    gx = np.zeros((B, C, n+2*pad))
    for k in range(K):
        gx[:, :, k:k+n] += np.einsum("bon,oi->bin", g, w[:, :, k], optimize=True)
    return gw, gx[:, :, pad:pad+n]

def run(p):
    rng = np.random.default_rng(int(p["seed"]))
    Xtr, Ytr, _ = make(int(p["ntrain"]), p["noise"], rng)
    Xte, Yte, Tte = make(200, p["noise"], rng)
    ch = [1, 8, 8, 1]; ks = [15, 11, 9]
    W = [rng.standard_normal((ch[i+1], ch[i], ks[i]))*np.sqrt(2/(ch[i]*ks[i])) for i in range(3)]
    b = [np.zeros((1, ch[i+1], 1)) for i in range(3)]
    b[2][:] = -3.0
    params = W + b
    m = [np.zeros_like(q) for q in params]; v = [np.zeros_like(q) for q in params]

    def forward(x):
        cache = []; a = x[:, None, :]
        for i in range(3):
            z, S = conv(a, W[i]); z = z + b[i]
            cache.append((a.shape, S, z))
            a = np.maximum(z, 0) if i < 2 else 1/(1+np.exp(-z))
        return a[:, 0], cache

    lr, step, hist, val = p["lr"], 0, [], []
    pos_w = 8.0
    for ep in range(int(p["epochs"])):
        order = rng.permutation(len(Xtr)); tot = 0
        for s in range(0, len(Xtr), 32):
            idx = order[s:s+32]; x, y = Xtr[idx], Ytr[idx]
            out, cache = forward(x)
            out = np.clip(out, 1e-7, 1-1e-7)
            w_ = 1 + pos_w*y
            tot += -np.mean(w_*(y*np.log(out)+(1-y)*np.log(1-out)))*len(idx)
            g = (w_*(out-y))[:, None, :]/y.size       # dL/dz lapisan akhir
            gW = [None]*3; gb = [None]*3
            for i in (2, 1, 0):
                shape, S, z = cache[i]
                if i < 2: g = g*(z > 0)
                gb[i] = g.sum(axis=(0, 2), keepdims=True)
                gW[i], g = conv_back(g, S, W[i], shape)
            step += 1
            for j, (q, gq) in enumerate(zip(params, gW+gb)):   # Adam
                m[j] = 0.9*m[j]+0.1*gq; v[j] = 0.999*v[j]+0.001*gq**2
                q -= lr*(m[j]/(1-0.9**step))/(np.sqrt(v[j]/(1-0.999**step))+1e-8)
        hist.append(tot/len(Xtr))
        o = np.clip(forward(Xte[:64])[0], 1e-7, 1-1e-7); y = Yte[:64]
        val.append(-np.mean((1+pos_w*y)*(y*np.log(o)+(1-y)*np.log(1-o))))
    P = forward(Xte)[0]
    pk = P.argmax(1)
    err = (pk-Tte)/FS*1000
    def aic(x):
        end = min(max(int(np.argmax(np.abs(x)))+15, 30), N)   # jendela sampai puncak utama
        x = x[:end]; n = x.size
        a = [k*np.log(np.var(x[:k])+1e-12)+(n-k-1)*np.log(np.var(x[k:])+1e-12) for k in range(5, n-5)]
        return 5+int(np.argmin(a))
    def stalta(x):
        c = np.concatenate([[0], np.cumsum(x**2)]); i = np.arange(30, N-8)
        r = ((c[i+8]-c[i])/8)/((c[i]-c[i-30])/30+1e-3)
        above = np.where(r > 4)[0]
        return int(i[above[0] if above.size else np.argmax(r)]) + 4
    e_aic = np.array([(aic(x)-k)/FS*1000 for x, k in zip(Xte, Tte)])
    e_sl = np.array([(stalta(x)-k)/FS*1000 for x, k in zip(Xte, Tte)])
    tol = p["tol"]
    res = [["CNN 1-D", err], ["AIC", e_aic], ["STA/LTA", e_sl]]
    rows = [[n, round(float(np.mean(np.abs(e))), 1), round(float(np.median(np.abs(e))), 1), round(float(np.mean(np.abs(e) <= tol)*100), 1)] for n, e in res]
    t = np.arange(N)/FS
    i = int(np.argsort(np.abs(err))[len(err)//2])
    ep = np.arange(1, len(hist)+1)
    plots = [fig("Loss per epoch", [line(ep, hist, "latih"), line(ep, val, "validasi")], "Epoch", "Weighted BCE"),
             fig("Contoh data uji (galat median)", [line(t, Xte[i], "waveform"), line(t, P[i], "probabilitas P (CNN)"), line(t, Yte[i], "label", line=dict(dash="dot"))], "t (s)", "Amplitudo / probabilitas"),
             fig("Distribusi galat picking", [dict(type="histogram", x=lst(np.clip(e, -300, 300)), name=n, opacity=0.55, xbins=dict(start=-300, end=300, size=10)) for n, e in res], "Galat (ms), dipotong ±300", "Jumlah", barmode="overlay"),
             fig("Filter lapisan pertama yang dipelajari", [line(np.arange(ks[0]), W[0][c, 0], f"filter {c+1}") for c in range(4)], "Tap", "Bobot")]
    metrics = {"Jumlah parameter": int(sum(q.size for q in params)), "Loss latih akhir": round(float(hist[-1]), 4),
               "MAE CNN (ms)": rows[0][1], "MAE AIC (ms)": rows[1][1], "MAE STA/LTA (ms)": rows[2][1]}
    best = min(rows, key=lambda r: r[1])[0]
    notes = [f"Metode dengan MAE terkecil pada data uji ini: {best}."]
    if rows[0][3] < 60:
        notes.append("CNN belum konvergen dengan baik. Tambah epoch atau data latih, lalu bandingkan lagi.")
    notes.append("Data latih dan uji berasal dari pembangkit sintetik yang sama, sehingga kinerja CNN optimistis. Untuk klaim ilmiah, uji pada data nyata (mis. STEAD) dan bandingkan dengan PhaseNet.")
    return result(metrics, plots, notes, dict(columns=["metode", "MAE_ms", "median_abs_ms", f"persen_dalam_{tol:g}ms"], rows=rows))
