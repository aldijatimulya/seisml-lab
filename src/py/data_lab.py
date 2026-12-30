import numpy as np
from scipy import signal
from common import *
from seisio import read_segy, read_mseed

def demo():
    dt = 0.002; t = np.arange(0, 1, dt); rng = np.random.default_rng(1)
    D = []
    for x in np.arange(24)*10.0:
        tx = np.sqrt(0.3**2 + (x/1800)**2); a = (np.pi*30*(t-tx))**2
        D.append((1-2*a)*np.exp(-a) + 0.1*rng.standard_normal(t.size))
    return np.array(D), dict(format="contoh sintetik", dt_s=dt, ns=t.size, ntraces=24)

def run(p):
    path, name = p.get("file_path"), (p.get("file_name") or "").lower()
    contoh = p.get("contoh", "sintetik")
    if not path and contoh != "sintetik":
        path, name = data_path(contoh), contoh
    if path:
        buf = open(path, "rb").read()
        if name.endswith((".sgy", ".segy")):
            data, meta = read_segy(buf)
        elif name.endswith((".mseed", ".miniseed", ".msd")):
            data, meta = read_mseed(buf)
        elif name.endswith((".csv", ".txt")):
            rows = [r for r in buf.decode().splitlines() if r.strip()]
            try: float(rows[0].split(",")[0])
            except ValueError: rows = rows[1:]
            a = np.array([[float(v) for v in r.split(",")] for r in rows])
            dt = float(np.median(np.diff(a[:, 0])))
            data = a[:, 1:].T
            meta = dict(format="CSV (kolom 1 = waktu s)", dt_s=dt, ns=int(a.shape[0]), ntraces=int(data.shape[0]))
        else:
            raise ValueError("Format didukung: .sgy/.segy, .mseed, .csv")
    else:
        data, meta = demo()
    dt = p["dt_override"]/1000 if p["dt_override"] > 0 else meta["dt_s"]
    if not dt or dt <= 0:
        raise ValueError("Sampling interval tidak ada di header. Isi 'dt manual'.")
    fs = 1/dt
    data = np.nan_to_num(data - np.mean(data, axis=1, keepdims=True))
    out = data
    lo, hi = p["f_low"], min(p["f_high"], 0.99*fs/2)
    if p["filter"] == "bandpass":
        if not 0 < lo < hi:
            raise ValueError("Butuh 0 < f_low < f_high < Nyquist.")
        out = signal.sosfiltfilt(signal.butter(4, [lo, hi], "bandpass", fs=fs, output="sos"), data, axis=1)
    if p["norm"] == "trace":
        out = out/(np.abs(out).max(axis=1, keepdims=True)+1e-12)
    elif p["norm"] == "agc":
        w = max(int(p["agc_ms"]/1000/dt), 3)
        env = np.array([np.sqrt(np.convolve(tr**2, np.ones(w)/w, "same")) for tr in out])
        out = out/(env + 1e-3*env.max() + 1e-12)
    nt, ns = out.shape
    i = int(np.clip(p["trace"], 1, nt))-1
    t = np.arange(ns)*dt
    step = max(ns//2000, 1)
    f = np.fft.rfftfreq(ns, dt)
    A = np.abs(np.fft.rfft(data[i])); B = np.abs(np.fft.rfft(data[i] if p["filter"] == "none" else signal.sosfiltfilt(signal.butter(4, [lo, hi], "bandpass", fs=fs, output="sos"), data[i])))
    plots = []
    if nt > 1:
        s = np.percentile(np.abs(out), 99) or 1
        plots.append(fig("Penampang (semua trace)", [heat(out[:, ::step].T, np.arange(1, nt+1), t[::step], zmin=-float(s), zmax=float(s))], "Nomor trace/kanal", "Waktu (s)", yrev=True))
    fstep = max(f.size//3000, 1)
    big = max(ns//8000, 1)
    plots += [fig(f"Waveform trace {i+1} setelah proses", [line(t[::big], out[i][::big], "trace")], "Waktu (s)", "Amplitudo"),
              fig(f"Spektrum amplitudo trace {i+1}", [line(f[::fstep], A[::fstep], "mentah"), line(f[::fstep], B[::fstep], "terfilter")], "Frekuensi (Hz)", "|X(f)|")]
    metrics = {"Format": meta["format"], "Jumlah trace": nt, "Sampel per trace": ns, "dt (ms)": round(dt*1000, 4), "Nyquist (Hz)": round(fs/2, 2),
               "Durasi (s)": round(ns*dt, 3), "Frekuensi puncak trace (Hz)": round(float(f[1:][np.argmax(A[1:])]), 2),
               "RMS amplitudo trace": float(f"{np.sqrt(np.mean(data[i]**2)):.4g}")}
    notes = [f"Metadata: {k} = {meta[k]}" for k in ("sample_format", "endian", "channels", "start", "records", "warning") if k in meta]
    if meta.get("textual_header"):
        notes.append("Textual header (awal): " + " ".join(meta["textual_header"].split())[:400])
    if p["norm"] == "agc":
        notes.append("AGC mengubah amplitudo relatif: jangan dipakai sebelum analisis amplitudo (mis. AVO).")
    cols = ["waktu_s"] + [f"trace_{k+1}" for k in range(min(nt, 24))]
    rows = [[round(float(t[j]), 6)] + [float(f"{out[k][j]:.6g}") for k in range(min(nt, 24))] for j in range(0, ns, max(ns//5000, 1))]
    return result(metrics, plots, notes, dict(columns=cols, rows=rows))
