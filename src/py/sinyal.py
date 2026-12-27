import numpy as np
from scipy import signal
from common import *

def snr_db(clean, x):
    return 10*np.log10(np.sum(clean**2) / np.sum((x-clean)**2))

def run(p):
    fs = p["fs"]; dt = 1/fs
    t = np.arange(0, 2.0, dt)
    fsig, fnoise = p["fsig"], p["fnoise"]
    rng = np.random.default_rng(int(p["seed"]))
    clean = np.zeros_like(t)
    tw, w = ricker(fsig, dt)
    for t0, amp in [(0.4, 1.0), (0.9, -0.6), (1.4, 0.4)]:
        imp = np.zeros_like(t); imp[int(t0*fs)] = amp
        clean += np.convolve(imp, w, mode="same")
    noisy = clean + p["ground_roll"]*np.sin(2*np.pi*fnoise*t) + p["noise"]*rng.standard_normal(t.size)
    lo, hi, order = p["f_low"], p["f_high"], int(p["order"])
    nyq = fs/2
    if not (0 < lo < hi < nyq):
        raise ValueError(f"Butuh 0 < f_low < f_high < Nyquist ({nyq:.0f} Hz).")
    sos = signal.butter(order, [lo, hi], btype="bandpass", fs=fs, output="sos")
    filt = signal.sosfiltfilt(sos, noisy)
    f = np.fft.rfftfreq(t.size, dt)
    X = np.abs(np.fft.rfft(noisy))*dt
    Y = np.abs(np.fft.rfft(filt))*dt
    wf, h = signal.sosfreqz(sos, worN=1024, fs=fs)
    before, after = snr_db(clean, noisy), snr_db(clean, filt)
    metrics = {"Frekuensi Nyquist (Hz)": nyq, "Resolusi frekuensi Δf (Hz)": round(fs/t.size, 3),
               "SNR sebelum (dB)": round(before, 2), "SNR sesudah (dB)": round(after, 2),
               "Peningkatan SNR (dB)": round(after-before, 2),
               "Frekuensi dominan terfilter (Hz)": round(float(f[np.argmax(Y)]), 2)}
    plots = [fig("Domain waktu", [line(t, noisy, "tercemar noise", opacity=.45), line(t, filt, "hasil filter"), line(t, clean, "sinyal asli", line=dict(dash="dot"))], "Waktu (s)", "Amplitudo"),
             fig("Spektrum amplitudo |X(f)|", [line(f, X, "sebelum"), line(f, Y, "sesudah")], "Frekuensi (Hz)", "|X(f)|"),
             fig("Respons filter (maju-mundur, fase nol)", [line(wf, np.abs(h)**2, "|H(f)|²")], "Frekuensi (Hz)", "Penguatan")]
    notes = [f"Filter {lo:.0f}–{hi:.0f} Hz mengubah SNR sebesar {after-before:+.1f} dB."]
    if not lo < fsig < hi:
        notes.append("Frekuensi dominan sinyal berada DI LUAR passband: energi refleksi ikut terbuang.")
    if lo < fnoise < hi:
        notes.append("Noise koheren (mirip ground roll) masih di dalam passband. Naikkan f_low atau gunakan filter f-k pada data multi-kanal.")
    if fnoise > nyq or fsig*2.5 > nyq:
        fa = abs(fnoise - fs*round(fnoise/fs))
        notes.append(f"Aliasing: komponen di atas Nyquist terlipat (noise {fnoise:.0f} Hz tampak di {fa:.1f} Hz). Filter digital setelah sampling tidak dapat memulihkannya.")
    return result(metrics, plots, notes)
