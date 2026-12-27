import numpy as np
from common import *

def forward(x, v, h):
    """Waktu tiba pertama model lapisan horizontal (v naik ke bawah)."""
    ts = [x / v[0]]
    for n in range(1, len(v)):
        ti = sum(2*h[i]*np.sqrt(v[n]**2 - v[i]**2)/(v[n]*v[i]) for i in range(n))
        ts.append(x / v[n] + ti)
    return np.min(ts, axis=0)

def aic_pick(tr):
    """Maeda (1985): AIC(k)=k log var(x[:k]) + (N-k-1) log var(x[k:])"""
    n = len(tr); aic = np.full(n, np.inf)
    for k in range(5, n-5):
        aic[k] = k*np.log(np.var(tr[:k])+1e-12) + (n-k-1)*np.log(np.var(tr[k:])+1e-12)
    return int(np.argmin(aic))

def fit_segments(x, t, nl):
    """Cari titik patah terbaik; segmen 1 dipaksa lewat titik asal."""
    n = len(x); best = None
    def seg(i, j, origin):
        xs, ts = x[i:j], t[i:j]
        if origin:
            s = xs@ts/(xs@xs); c = 0.0
        else:
            s, c = np.polyfit(xs, ts, 1)
        return s, c, np.sum((ts - s*xs - c)**2)
    m = 3
    cuts = [(a,) for a in range(m, n-m+1)] if nl == 2 else [(a, b) for a in range(m, n-2*m+1) for b in range(a+m, n-m+1)]
    for c in cuts:
        edges = (0,) + c + (n,)
        segs = [seg(edges[k], edges[k+1], k == 0) for k in range(nl)]
        sse = sum(s[2] for s in segs)
        if all(segs[k][0] > segs[k+1][0] > 0 for k in range(nl-1)) and (best is None or sse < best[0]):
            best = (sse, c, segs)
    if best is None:
        raise ValueError("Tidak ada pembagian segmen dengan kecepatan naik terhadap kedalaman. Cek data/picking.")
    return best

def depths(v, ti):
    h = []
    for n in range(1, len(v)):
        acc = sum(2*h[i]*np.sqrt(v[n]**2-v[i]**2)/(v[n]*v[i]) for i in range(n-1))
        i = n-1
        h.append((ti[n-1]-acc) * v[n]*v[i] / (2*np.sqrt(v[n]**2-v[i]**2)))
    return h

def run(p):
    nl = int(p["layers"])
    rng = np.random.default_rng(int(p["seed"]))
    own = (p.get("picks") or "").strip()
    plots, notes, truth = [], [], None
    if own:
        rows = [r.replace(";", ",").split(",") for r in own.splitlines() if r.strip()]
        def num(r):
            try:
                return [float(r[0]), float(r[1])]
            except (ValueError, IndexError):
                return None          # baris judul dilewati
        data = np.array([v for v in map(num, rows) if v])
        if data.size == 0:
            raise ValueError("Format picking: satu baris per geofon, 'offset_m,waktu_ms'.")
        data = data[np.argsort(data[:, 0])]
        x, tp = data[:, 0], data[:, 1]/1000.0
        if len(x) < 3*nl:
            raise ValueError(f"Butuh minimal {3*nl} pasangan offset,waktu.")
        notes.append("Menggunakan picking milik Anda (offset m, waktu ms).")
    else:
        v = [p["v1"], p["v2"]] + ([p["v3"]] if nl == 3 else [])
        h = [p["h1"]] + ([p["h2"]] if nl == 3 else [])
        if any(a >= b for a, b in zip(v, v[1:])):
            raise ValueError("Data sintetik memerlukan v1 < v2 < v3 (refraksi kritis).")
        truth = (v, h)
        x = p["dx"]*np.arange(1, 49)
        tt = forward(x, v, h)
        dt = 0.00025
        t = np.arange(0, tt.max()+0.05, dt)
        _, w = ricker(60, dt)
        w = w[len(w)//2 - int(0.0083/dt):]         # onset mendekati t=0
        gather = []
        for ti in tt:
            tr = np.zeros(t.size); i = int(ti/dt); m = min(len(w), t.size-i)
            tr[i:i+m] = w[:m]
            gather.append(tr + p["noise"]*rng.standard_normal(t.size))
        G = np.array(gather)
        if p["picker"] == "stalta":
            ns, nlta = int(0.003/dt), int(0.012/dt)
            tp = []
            for tr in G:
                cf = tr**2; c = np.concatenate([[0], np.cumsum(cf)])
                r = np.zeros(t.size)
                i = np.arange(nlta, t.size-ns)
                r[i] = ((c[i+ns]-c[i])/ns) / ((c[i]-c[i-nlta])/nlta + 1e-4)
                above = np.where(r > p["threshold"])[0]
                tp.append(t[above[0]+ns//2] if above.size else t[np.argmax(r)])
            tp = np.array(tp)
        else:
            tp = []
            for tr in G:
                pk = int(np.argmax(np.abs(tr) > 0.6*np.abs(tr).max()))  # jendela sebelum puncak besar
                end = min(pk+int(0.012/dt), t.size)
                tp.append(t[aic_pick(tr[:max(end, 20)])])
            tp = np.array(tp)
        mae = np.mean(np.abs(tp-tt))*1000
        notes.append(f"Galat rata-rata picking otomatis terhadap waktu sebenarnya: {mae:.2f} ms. Periksa pick yang menyimpang sebelum mempercayai model.")
        norm = G/np.abs(G).max(axis=1, keepdims=True)
        plots.append(fig("Shot gather sintetik + pick", [heat(norm.T, x, t*1000), points(x, tp*1000, "pick", marker=dict(size=5, color="#111"))], "Offset (m)", "Waktu (ms)", yrev=True))
    sse, cuts, segs = fit_segments(x, tp, nl)
    v_est = [1/s for s, _, _ in segs]
    ti = [c for _, c, _ in segs[1:]]
    h_est = depths(v_est, ti)
    edges = (0,) + cuts + (len(x),)
    tr = [points(x, tp*1000, "waktu tiba")]
    for k, (s, c, _) in enumerate(segs):
        xx = np.array([0, x[edges[k+1]-1]]) if k else np.array([0, x[edges[1]-1]*1.2])
        tr.append(line(xx, (s*xx+c)*1000, f"V{k+1} = {v_est[k]:.0f} m/s"))
    plots.append(fig("Kurva waktu tempuh (T–X)", tr, "Offset (m)", "Waktu (ms)"))
    # bootstrap ketidakpastian
    boots = []
    for _ in range(100):
        pred = np.concatenate([segs[k][0]*x[edges[k]:edges[k+1]] + segs[k][1] for k in range(nl)])
        yb = pred + rng.choice(tp-pred, size=len(tp), replace=True)
        try:
            _, _, sg = fit_segments(x, yb, nl)
            vb = [1/s for s, _, _ in sg]
            boots.append(depths(vb, [c for _, c, _ in sg[1:]]))
        except ValueError:
            pass
    sd = np.std(boots, axis=0) if boots else np.zeros(nl-1)
    metrics = {f"V{k+1} (m/s)": round(float(v_est[k]), 1) for k in range(nl)}
    for k in range(nl-1):
        metrics[f"Waktu intersep ti{k+2} (ms)"] = round(float(ti[k]*1000), 2)
        metrics[f"Tebal h{k+1} (m)"] = f"{h_est[k]:.2f} ± {sd[k]:.2f}"
    ic = np.degrees(np.arcsin(v_est[0]/v_est[1]))
    xco = 2*h_est[0]*np.sqrt((v_est[1]+v_est[0])/(v_est[1]-v_est[0]))
    metrics["Sudut kritis θc (°)"] = round(float(ic), 2)
    metrics["Jarak crossover (m)"] = round(float(xco), 2)
    metrics["RMS misfit (ms)"] = round(float(np.sqrt(sse/len(x))*1000), 3)
    zmax = sum(h_est)*1.6 + 2
    bounds = [0] + list(np.cumsum(h_est)) + [zmax]
    cols = ["#d9c8a0", "#a9b98a", "#7d93a8"]
    shapes = [dict(type="rect", x0=0, x1=float(x.max()), y0=float(bounds[k]), y1=float(bounds[k+1]), fillcolor=cols[k], line=dict(width=0)) for k in range(nl)]
    ann = [dict(x=float(x.max())/2, y=float((bounds[k]+bounds[k+1])/2), text=f"V{k+1} = {v_est[k]:.0f} m/s", showarrow=False, font=dict(color="#111")) for k in range(nl)]
    plots.append(fig("Model kecepatan hasil interpretasi", [points([0, x.max()], [0, zmax], "", marker=dict(opacity=0), showlegend=False)], "Jarak (m)", "Kedalaman (m)", yrev=True, shapes=shapes, annotations=ann))
    if truth:
        notes.append("Model sebenarnya: V = " + ", ".join(f"{a:.0f}" for a in truth[0]) + " m/s; h = " + ", ".join(f"{a:g}" for a in truth[1]) + " m. Bandingkan dengan hasil inversi.")
    def mat(v):
        return "tanah lepas/gambut kering atau lapuk" if v < 600 else "tanah/sedimen tak jenuh" if v < 1400 else "sedimen jenuh air (≈ Vp air 1500 m/s) atau lempung padat" if v < 2200 else "batuan sedimen/lapuk" if v < 4000 else "batuan keras"
    notes += [f"Lapisan {k+1} ({v_est[k]:.0f} m/s): rentang khas {mat(v_est[k])}. Rentang antar-material tumpang tindih, konfirmasi dengan data bor/geolistrik." for k in range(nl)]
    notes.append("Asumsi: lapisan datar, homogen, kecepatan naik ke bawah. Lapisan kecepatan rendah dan lapisan tipis tersembunyi tidak terdeteksi; lapisan miring butuh penembakan bolak-balik.")
    return result(metrics, plots, notes, dict(columns=["offset_m", "waktu_ms"], rows=[[round(float(a), 2), round(float(b)*1000, 3)] for a, b in zip(x, tp)]))
