import numpy as np
from scipy import signal
from common import *

def stalta(x, ns, nl):
    c = np.concatenate([[0], np.cumsum(x**2)])
    r = np.zeros(x.size)
    i = np.arange(nl, x.size-ns)
    r[i] = ((c[i+ns]-c[i])/ns) / ((c[i]-c[i-nl])/nl + 1e-12)
    return r

STA = np.array([[0, 0], [60, 10], [15, 55], [-40, 30], [-20, -45]], float)  # km

def run(p):
    rng = np.random.default_rng(int(p["seed"]))
    vp, vs = p["vp"], p["vp"]/p["vpvs"]
    src = np.array([p["ex"], p["ey"], p["ez"]])
    dist = np.sqrt(((STA - src[:2])**2).sum(1) + src[2]**2)
    fs = 100.0; dt = 1/fs
    t = np.arange(0, max(dist)/vs + 20, dt)
    obs_p, obs_s, traces = [], [], []
    for i, r in enumerate(dist):
        tr = p["noise"]*rng.standard_normal((2, t.size))  # Z, horizontal
        for tt, f, a, comp in [(r/vp+5, 8.0, 1.0, 0), (r/vs+5, 4.0, 2.5, 1)]:
            tau = t - tt; m = tau >= 0
            wl = np.zeros_like(t)
            wl[m] = a*(20/r)*np.sin(2*np.pi*f*tau[m])*np.exp(-tau[m]*2.0)
            tr[comp] += wl; tr[1-comp] += 0.25*wl
        sos = signal.butter(4, [1, 20], "bandpass", fs=fs, output="sos")
        tr = signal.sosfilt(sos, tr, axis=1)      # kausal: tidak memajukan onset
        picks = []
        lo = 0
        for comp in (0, 1):
            ratio = stalta(tr[comp], int(0.2*fs), int(3*fs))
            ratio[:lo] = 0
            above = np.where(ratio > p["threshold"])[0]
            if above.size == 0:
                raise ValueError(f"Stasiun {i+1}: tidak ada trigger. Turunkan threshold atau noise.")
            k = above[0]
            # perhalus dengan AIC pada jendela sekitar trigger
            a0, a1 = max(k-int(1.0*fs), lo), min(k+int(0.4*fs), t.size)
            w = tr[comp][a0:a1]; n = w.size
            aic = [j*np.log(np.var(w[:j])+1e-12)+(n-j-1)*np.log(np.var(w[j:])+1e-12) for j in range(5, n-5)]
            k = a0 + 5 + int(np.argmin(aic))
            picks.append(t[k]); lo = k + int(0.3*fs)
        obs_p.append(picks[0]); obs_s.append(picks[1]); traces.append((tr, ratio))
    obs_p, obs_s = np.array(obs_p), np.array(obs_s)
    # Lokasi: metode Geiger (Gauss-Newton teredam), m = (x, y, z, t0)
    obs = np.concatenate([obs_p, obs_s])
    vel = np.concatenate([np.full(5, vp), np.full(5, vs)])
    S = np.vstack([STA, STA])
    def predict(m):
        d = np.sqrt(((S-m[:2])**2).sum(1) + m[2]**2)
        return m[3] + d/vel, d
    def solve(m):
        for it in range(40):
            tp, d = predict(m)
            res = obs - tp
            J = np.column_stack([(m[0]-S[:, 0])/(vel*d), (m[1]-S[:, 1])/(vel*d), m[2]/(vel*d), np.ones(10)])
            dm = np.linalg.solve(J.T@J + 1e-4*np.eye(4), J.T@res)
            m = m + dm; m[2] = max(abs(m[2]), 0.5)
            if np.linalg.norm(dm) < 1e-4: break
        return m, res, J, it
    start = np.array([STA[np.argmin(obs_p), 0], STA[np.argmin(obs_p), 1], 10.0, obs_p.min()-2])
    m, res, J, it = solve(start)
    rms = float(np.sqrt(np.mean(res**2)))
    cov = np.linalg.pinv(J.T@J)*max(np.sum(res**2)/6, dt**2)
    err = np.sqrt(np.abs(np.diag(cov)))
    # Wadati: ts - tp = (Vp/Vs - 1)(tp - t0)
    slope, inter = np.polyfit(obs_p, obs_s-obs_p, 1)
    k = vp*vs/(vp-vs)
    dsp = (obs_s - obs_p)*k
    # Magnitudo lokal (Hutton & Boore 1987), amplitudo sintetik diskalakan ke mm Wood-Anderson
    R = np.sqrt(((STA-m[:2])**2).sum(1) + m[2]**2)
    A = np.array([np.abs(tr[0][1]).max() for tr in traces])*p["amp_scale"]
    ML = np.log10(A) + 1.11*np.log10(R/100) + 0.00189*(R-100) + 3.0
    tr0, ratio0 = traces[int(np.argmin(dist))]
    i0 = int(np.argmin(dist))
    th = np.linspace(0, 2*np.pi, 100)
    circ = [line(STA[i, 0]+np.sqrt(max(dsp[i]**2-m[2]**2, 0))*np.cos(th), STA[i, 1]+np.sqrt(max(dsp[i]**2-m[2]**2, 0))*np.sin(th), f"S−P sta {i+1}", line=dict(width=1, dash="dot")) for i in range(5)]
    marks = lambda a, b: [dict(type="line", x0=float(v), x1=float(v), y0=0, y1=1, yref="paper", line=dict(color=c, width=1.5)) for v, c in ((a, "#d33"), (b, "#06c"))]
    sh = marks(obs_p[i0], obs_s[i0])
    plots = [fig(f"Stasiun {i0+1}: komponen Z (merah = pick P, biru = pick S)", [line(t, tr0[0], "Z")], "t (s)", "Amplitudo", shapes=sh),
             fig(f"Stasiun {i0+1}: komponen horizontal", [line(t, tr0[1], "H")], "t (s)", "Amplitudo", shapes=sh),
             fig("Lokasi episenter", circ + [points(STA[:, 0], STA[:, 1], "stasiun", marker=dict(symbol="triangle-up", size=12)), points([src[0]], [src[1]], "sebenarnya", marker=dict(symbol="star", size=14)), points([m[0]], [m[1]], "hasil Geiger", marker=dict(symbol="x", size=12))], "Timur (km)", "Utara (km)", yaxis=dict(scaleanchor="x", title=dict(text="Utara (km)"))),
             fig("Diagram Wadati", [points(obs_p, obs_s-obs_p, "data"), line(obs_p, slope*obs_p+inter, "regresi")], "tp (s)", "ts − tp (s)")]
    metrics = {"Episenter x (km)": f"{m[0]:.2f} ± {err[0]:.2f}", "Episenter y (km)": f"{m[1]:.2f} ± {err[1]:.2f}",
               "Kedalaman (km)": f"{m[2]:.2f} ± {err[2]:.2f}", "Galat episenter (km)": round(float(np.hypot(*(m[:2]-src[:2]))), 2),
               "RMS residual (s)": round(rms, 3), "Vp/Vs dari Wadati": round(float(slope+1), 3),
               "Magnitudo lokal ML (median)": round(float(np.median(ML)), 2), "Iterasi Geiger": it+1}
    notes = ["RMS residual besar: kemungkinan ada pick salah (mis. S terambil pada coda P)." if rms > 0.3 else "Residual kecil: pick konsisten dengan model kecepatan homogen.",
             "Kedalaman paling tidak terkontrol bila tidak ada stasiun dekat episenter (trade-off dengan waktu asal).",
             "Magnitudo di sini hanya demonstrasi rumus: amplitudo sintetik diberi faktor skala, bukan rekaman Wood-Anderson terkalibrasi."]
    rows = [[i+1, round(float(obs_p[i]), 2), round(float(obs_s[i]), 2), round(float(dsp[i]), 1), round(float(ML[i]), 2)] for i in range(5)]
    return result(metrics, plots, notes, dict(columns=["stasiun", "tp_s", "ts_s", "jarak_SP_km", "ML"], rows=rows))
