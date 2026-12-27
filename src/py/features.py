"""Pembangkit waveform sintetik dan ekstraksi fitur."""
import numpy as np

FS = 100.0
N = 400
CLASSES = ["noise", "gempa", "spike", "ledakan/sumber aktif"]

def waveform(kind, rng, noise):
    t = np.arange(N)/FS
    x = noise*rng.standard_normal(N)
    t0 = rng.uniform(0.5, 2.0); tau = t - t0; m = tau >= 0
    A = rng.uniform(0.7, 1.5)
    if kind == 1:   # P lemah lalu S lebih kuat, frekuensi rendah
        f = rng.uniform(3, 8)
        x[m] += 0.5*A*np.sin(2*np.pi*f*tau[m])*np.exp(-tau[m]*rng.uniform(1, 2))
        s = tau - rng.uniform(0.5, 1.2); ms = s >= 0
        x[ms] += A*np.sin(2*np.pi*f*0.6*s[ms])*np.exp(-s[ms]*rng.uniform(0.8, 1.6))
    elif kind == 2:  # spike instrumen
        i = int(t0*FS); x[i:i+rng.integers(1, 4)] += A*rng.choice([-3, 3])
    elif kind == 3:  # impulsif, frekuensi tinggi, cepat meluruh
        f = rng.uniform(10, 22)
        x[m] += 1.5*A*np.sin(2*np.pi*f*tau[m])*np.exp(-tau[m]*rng.uniform(5, 9))
    return x

NAMES = ["rms", "kurtosis", "crest factor", "zero-crossing rate", "centroid spektrum (Hz)", "bandwidth (Hz)", "max STA/LTA", "durasi energi 5-95% (s)"]

def features(x):
    x = x - x.mean()
    rms = np.sqrt(np.mean(x**2)) + 1e-12
    kurt = np.mean(x**4)/rms**4
    crest = np.abs(x).max()/rms
    zcr = np.mean(np.diff(np.signbit(x)) != 0)
    P = np.abs(np.fft.rfft(x))**2; f = np.fft.rfftfreq(x.size, 1/FS)
    fc = (f*P).sum()/P.sum()
    bw = np.sqrt(((f-fc)**2*P).sum()/P.sum())
    c = np.concatenate([[0], np.cumsum(x**2)])
    ns, nl = 10, 50
    i = np.arange(nl, x.size-ns)
    sl = np.max(((c[i+ns]-c[i])/ns)/((c[i]-c[i-nl])/nl+1e-12))
    e = c[1:]/c[-1]
    dur = (np.searchsorted(e, .95)-np.searchsorted(e, .05))/FS
    return [rms, kurt, crest, zcr, fc, bw, sl, dur]

def dataset(n_per, noise, seed, kinds=(0, 1, 2, 3)):
    rng = np.random.default_rng(seed)
    W, F, y = [], [], []
    for k in kinds:
        for _ in range(n_per):
            w = waveform(k, rng, noise)
            W.append(w); F.append(features(w)); y.append(k)
    return np.array(W), np.array(F), np.array(y)
