"""Rantai pengolahan seismik refleksi + refraksi pada satu model bawah permukaan.

Model (sintetik, parameternya diketahui sehingga tiap tahap bisa diperiksa):
  - lapisan lapuk V1 di atas V2, tebal h(x) berombak (sumber koreksi statik);
  - tiga reflektor dengan antiklin dan satu sesar normal;
  - pantulan dan difraksi dimodelkan dengan penjumlahan Born/Kirchhoff (kecepatan efektif per reflektor);
  - tiba langsung, refraksi (delay time), ground roll, gelombang udara, dan noise acak.
"""
import base64
from functools import lru_cache
import numpy as np
from common import lst, fig, line, points

DT, NT = 0.002, 401
L = 1200.0
V1, V2 = 600.0, 1800.0
SHOTS = np.arange(0.0, L + 1, 20.0)
OFFS = np.concatenate([-(5 + 10 * np.arange(48))[::-1], 5 + 10 * np.arange(48)]).astype(float)
T = np.arange(NT) * DT
REFL = [  # nama, kedalaman dasar (m), kecepatan RMS (m/s), koefisien refleksi
    ("Horizon A", 170.0, 1850.0, 0.13),
    ("Horizon B", 320.0, 2100.0, -0.11),
    ("Horizon C", 470.0, 2350.0, 0.14),
]
FAULT_X = 820.0

def thickness(x, var):
    return 14 + var * (5 * np.sin(2 * np.pi * x / 700) + 3 * np.sin(2 * np.pi * x / 260 + 1))

def horizon(k, x, throw):
    base = REFL[k][1]
    return base - 40 * np.exp(-((x - 480) / 230) ** 2) + throw / (1 + np.exp(np.clip(-(x - FAULT_X) / 2, -50, 50)))

def delay(x, var):
    return thickness(x, var) * np.sqrt(1 - (V1 / V2) ** 2) / V1

def static_true(x, var):
    return thickness(x, var) * (1 / V1 - 1 / V2)

def enc(a, clip):
    q = np.clip(np.asarray(a) / clip, -1, 1) * 127
    return base64.b64encode(np.round(q).astype(np.int8).tobytes()).decode()

def view(data, x, clip=None, **kw):
    """data: (ntrace, nt). Dikirim ke komponen kanvas sebagai int8."""
    clip = clip or (np.percentile(np.abs(data), 99) or 1.0)
    return dict(data=enc(data, clip), nx=int(data.shape[0]), nt=int(data.shape[1]), x=lst(x, 2), dt=DT, **kw)

def _wavelet_spectrum(f, nfft, half=True):
    fr = np.fft.rfftfreq(nfft, DT)
    w = (fr / f) ** 2 * np.exp(1 - (fr / f) ** 2)
    W = w.astype(complex)
    if half:  # setengah turunan: menghilangkan pergeseran fase penjumlahan 2-D
        W = W * np.sqrt(1j * fr / f)
    return W

def _apply(spikes, W, nfft):
    return np.fft.irfft(np.fft.rfft(spikes, nfft, axis=1) * W, nfft, axis=1)[:, :NT]

def _spikes(t, a, ntr):
    """t, a: (ntr, m). Sebar amplitudo ke sampel terdekat dengan interpolasi linear."""
    s = t / DT
    i = np.floor(s).astype(np.int64)
    fr = s - i
    ok = (i >= 0) & (i < NT - 1)
    row = np.broadcast_to(np.arange(ntr)[:, None], t.shape)
    idx = (row * NT + i)[ok]
    out = np.bincount(idx, (a * (1 - fr))[ok], ntr * NT) + np.bincount(idx + 1, (a * fr)[ok], ntr * NT)
    return out.reshape(ntr, NT)

@lru_cache(maxsize=2)
def survey(noise, roll, var, throw, seed):
    """Seluruh data mentah: array (nshot, nchannel, nt)."""
    rng = np.random.default_rng(int(seed))
    xp = np.arange(-600.0, L + 600, 4.0)
    nfft = 1024
    out = np.zeros((len(SHOTS), len(OFFS), NT), dtype=np.float32)
    Wr, Wf = _wavelet_spectrum(35, nfft), _wavelet_spectrum(40, nfft, half=False)
    Wg = _wavelet_spectrum(13, nfft, half=False)
    pts = [(horizon(k, xp, throw), v, r) for k, (_, _, v, r) in enumerate(REFL)]
    ntr = len(OFFS)
    for s, xs in enumerate(SHOTS):
        xr = xs + OFFS
        stat = static_true(xs, var) + static_true(xr, var)
        refl = 0
        for z, v, rc in pts:
            rs = np.hypot(xs - xp, z)
            rr = np.hypot(xr[:, None] - xp, z)
            t = (rs + rr) / v + stat[:, None]
            a = rc * (z / rs) * (z / rr) / np.sqrt(rs * rr) * 4.0 * np.sqrt(z / 1000)
            refl = refl + _spikes(t, np.broadcast_to(a, t.shape), ntr)
        tr = _apply(refl, Wr, nfft) * 100
        ax = np.abs(OFFS)
        spread = (30 / (ax + 30)) ** 0.7
        td = ax / V1
        tf = ax / V2 + delay(xs, var) + delay(xr, var)
        head = tf < td
        sp1 = (30 / (ax + 30)) ** 0.35
        first = _spikes(td[:, None], (0.6 * sp1 * np.where(head, 0.5, 1.0))[:, None], ntr)
        first += _spikes(np.where(head, tf, 9.0)[:, None], (0.55 * sp1)[:, None], ntr)
        tr += _apply(first, Wf, nfft) * 4
        if roll > 0:
            tg = np.stack([ax / 340, ax / 460], 1) + 0.02
            amp = roll * np.stack([16 * spread, 9 * spread], 1)
            tr += _apply(_spikes(tg, amp, ntr), Wg, nfft)
            tr += _apply(_spikes((ax / 340)[:, None], (1.2 * roll * spread)[:, None], ntr), Wf, nfft)
        tr += noise * 0.035 * rng.standard_normal(tr.shape)
        out[s] = tr
    return out

def gain(tr):
    return tr * (0.08 + T) ** 1.2

def balance(tr):
    r = np.sqrt(np.mean(tr ** 2, axis=-1, keepdims=True))
    return tr / (r + 1e-9)

def bandpass_fk(shot, f1, f2, vrej):
    """Filter band-pass lalu filter kipas f-k (tolak |f/k| < vrej)."""
    nfft, nk = 1024, 256
    S = np.fft.fft(np.fft.rfft(shot, nfft, axis=1), nk, axis=0)
    fr = np.fft.rfftfreq(nfft, DT)
    k = np.fft.fftfreq(nk, 10.0)
    ramp = lambda x, a, b: 0.5 - 0.5 * np.cos(np.pi * np.clip((x - a) / max(b - a, 1e-6), 0, 1))
    bp = ramp(fr, f1 * 0.6, f1) * (1 - ramp(fr, f2, f2 * 1.3))
    mask = np.ones((nk, len(fr)))
    if vrej > 0:
        va = fr[None, :] / (np.abs(k)[:, None] + 1e-9)
        mask = ramp(va, vrej * 0.8, vrej * 1.2)
    out = np.fft.ifft(S * mask * bp, axis=0)[: shot.shape[0]]
    return np.fft.irfft(out, nfft, axis=1)[:, :NT]

@lru_cache(maxsize=2)
def processed(noise, roll, var, throw, seed, f1, f2, vrej):
    raw = survey(noise, roll, var, throw, seed)
    return np.stack([bandpass_fk(s, f1, f2, vrej) for s in raw]).astype(np.float32)

def pick_shot(shot):
    """First break: pemicu amplitudo di atas noise awal, lalu AIC di jendela sekitarnya."""
    picks = np.full(len(shot), np.nan)
    for c, x in enumerate(shot):
        x = np.asarray(x, float)
        ax = abs(OFFS[c])
        lo, hi = 0, int(min(NT, (ax / 1500 + 0.09) / DT))
        seg = x[lo:hi]
        env = np.abs(seg)
        level = np.percentile(np.abs(x), 30) + 1e-6
        thr = max(8 * level, 0.15 * env.max())
        hit = np.nonzero(env > thr)[0]
        if not len(hit):
            continue
        i0 = hit[0]
        a, b = max(0, i0 - 25), min(len(seg), i0 + 8)
        w = seg[a:b]
        n = len(w)
        if n < 8:
            picks[c] = i0 * DT
            continue
        aic = [k * np.log(np.var(w[:k]) + 1e-12) + (n - k) * np.log(np.var(w[k:]) + 1e-12) for k in range(3, n - 3)]
        picks[c] = (a + 3 + int(np.argmin(aic))) * DT
    # konsistensi spasial: buang pick yang menyimpang dari tetangganya di sisi yang sama
    half = len(picks) // 2
    for side in (slice(0, half), slice(half, None)):
        q = picks[side].copy()
        for c in range(len(q)):
            win = q[max(0, c - 4): c + 5]
            if np.isfinite(q[c]) and np.isfinite(win).sum() > 2 and abs(q[c] - np.nanmedian(win)) > 0.02:
                picks[side][c] = np.nan
    return picks

@lru_cache(maxsize=2)
def first_breaks(noise, roll, var, throw, seed):
    raw = survey(noise, roll, var, throw, seed)
    p = np.stack([pick_shot(s) for s in raw])
    # wavelet fase nol: onset terlihat lebih awal daripada waktu tempuhnya; koreksi dengan median
    ax = np.abs(OFFS)
    truth = np.stack([np.minimum(ax / V1, ax / V2 + delay(s, var) + delay(s + OFFS, var)) for s in SHOTS])
    bias = np.nanmedian((p - truth)[:, ax < 100])
    return p - bias, truth

@lru_cache(maxsize=2)
def delaytime(noise, roll, var, throw, seed):
    """Inversi delay time: t = |x|/V2 + D(sumber) + D(penerima)."""
    p, _ = first_breaks(noise, roll, var, throw, seed)
    ax = np.abs(OFFS)
    near = ax <= 25
    v1 = 1 / np.nanmedian(p[:, near] / ax[near])
    v1 = float(np.clip(v1, 350, 1200))
    grid = np.arange(-480.0, L + 481, 10.0)
    use = (ax >= 75)
    rows, cols, vals, d = [], [], [], []
    n = 0
    for s, xs in enumerate(SHOTS):
        for c in np.nonzero(use)[0]:
            if not np.isfinite(p[s, c]):
                continue
            for x in (xs, xs + OFFS[c]):
                j = min(int((x - grid[0]) // 10), len(grid) - 2)
                w = (x - grid[j]) / 10
                rows += [n, n]; cols += [j, j + 1]; vals += [1 - w, w]
            rows.append(n); cols.append(len(grid)); vals.append(ax[c] / 1000)
            d.append(p[s, c]); n += 1
    from scipy.sparse import coo_matrix, vstack, diags
    from scipy.sparse.linalg import lsqr
    m = len(grid) + 1
    G = coo_matrix((vals, (rows, cols)), shape=(n, m)).tocsr()
    R = diags([1.0, -2.0, 1.0], [0, 1, 2], shape=(len(grid) - 2, m))
    d = np.array(d)
    keep = np.ones(n, bool)
    for _ in range(3):  # buang pick yang meleset jauh
        sol = lsqr(vstack([G[keep], R]), np.concatenate([d[keep], np.zeros(R.shape[0])]), atol=1e-10, btol=1e-10, iter_lim=4000)[0]
        keep = np.abs(G @ sol - d) < 0.008
    D, v2 = sol[:-1], 1000 / sol[-1]
    cosi = np.sqrt(max(1 - (v1 / v2) ** 2, 0.1))
    h = D * v1 / cosi
    stat = h * (1 / v1 - 1 / v2)
    rms = float(np.sqrt(np.mean((G @ sol - d)[keep] ** 2)) * 1000)
    return dict(grid=grid, h=h, stat=stat, v1=v1, v2=float(v2), rms=rms, used=int(keep.sum()))

@lru_cache(maxsize=1)
def tomography(noise, roll, var, throw, seed, niter, smooth):
    from scipy.sparse import coo_matrix, vstack, identity, kron, diags
    from scipy.sparse.csgraph import dijkstra
    from scipy.sparse.linalg import lsqr
    p, _ = first_breaks(noise, roll, var, throw, seed)
    dx, dz = 5.0, 2.5
    xs, zs = np.arange(0, L + 1, dx), np.arange(0, 40.1, dz)
    nx, nz = len(xs), len(zs)
    node = np.arange(nx * nz).reshape(nz, nx)
    from math import gcd
    offs = [(i, j) for i in range(-4, 5) for j in range(0, 5) if (j > 0 or i > 0) and gcd(abs(i), j) == 1]
    ea, eb, el = [], [], []
    for i, j in offs:
        a = node[0:nz - j, max(0, -i):nx - max(0, i)].ravel()
        b = node[j:nz, max(0, i):nx - max(0, -i)].ravel()
        ea.append(a); eb.append(b); el.append(np.full(len(a), np.hypot(i * dx, j * dz)))
    ea, eb, el = map(np.concatenate, (ea, eb, el))
    mid = np.stack([np.stack([(1 - f) * (ea % nx) + f * (eb % nx), (1 - f) * (ea // nx) + f * (eb // nx)]) for f in (0.25, 0.75)])
    mi, mj = np.rint(mid[:, 0]).astype(int), np.rint(mid[:, 1]).astype(int)
    cell = mj * nx + mi  # (2, nedge): node terdekat pada dua titik di sepanjang sisi
    edge = {}
    for k, (a, b) in enumerate(zip(ea.tolist(), eb.tolist())):
        edge[(a, b)] = edge[(b, a)] = k
    src = [int(round(x / dx)) for x in SHOTS]
    data = []  # (shot, node penerima, waktu)
    for s, x in enumerate(SHOTS):
        for c, o in enumerate(OFFS):
            xr = x + o
            if 0 <= xr <= L and np.isfinite(p[s, c]):
                data.append((s, int(round(xr / dx)), p[s, c]))
    d = np.array([q[2] for q in data])
    slow = np.repeat(1 / (600 + 1400 * np.minimum(zs / 25, 1)), nx)
    lap = lambda n: diags([1.0, -2.0, 1.0], [0, 1, 2], shape=(n - 2, n))
    Rx, Rz = kron(identity(nz), lap(nx)), kron(lap(nz), identity(nx))
    hist = []
    for it in range(int(niter) + 1):
        w = el * slow[cell].mean(0)
        Gr = coo_matrix((w, (ea, eb)), shape=(nx * nz, nx * nz)).tocsr()
        dist, pred = dijkstra(Gr, directed=False, indices=src, return_predecessors=True)
        calc = np.array([dist[s, r] for s, r, _ in data])
        res = d - calc
        hist.append(float(np.sqrt(np.mean(res ** 2)) * 1000))
        rows, cols, vals = [], [], []
        paths = []
        for n, (s, r, _) in enumerate(data):
            pr, cur, path = pred[s], r, [r]
            while cur != src[s] and pr[cur] >= 0:
                k = edge[(cur, int(pr[cur]))]
                rows += [n, n]; cols += [cell[0, k], cell[1, k]]; vals += [el[k] / 2] * 2
                cur = int(pr[cur]); path.append(cur)
            paths.append(path)
        G = coo_matrix((vals, (rows, cols)), shape=(len(data), nx * nz)).tocsr()
        if it == int(niter):
            break
        ok = np.abs(res) < max(0.012, 3 * float(np.median(np.abs(res))))
        lam = smooth * 200.0  # cukup kuat agar misfit turun ke tingkat galat pick, tidak lebih
        A = vstack([G[ok], lam * Rx, lam * 0.5 * Rz])
        rhs = np.concatenate([res[ok], -lam * (Rx @ slow), -lam * 0.5 * (Rz @ slow)])
        ds = lsqr(A, rhs, damp=1.0, iter_lim=300)[0]
        slow = np.clip(slow + 0.8 * ds, 1 / 2600, 1 / 400)
    cover = np.asarray((G > 0).sum(0)).ravel().reshape(nz, nx)
    vel = (1 / slow).reshape(nz, nx)
    return xs, zs, vel, cover, hist, paths[::37]

def cmp_table():
    m = (SHOTS[:, None] + OFFS[None, :] / 2)
    return np.floor(m / 5 + 1e-6).astype(int) * 5  # titik tengah berada di 2,5 + 5k m

def statics_for(model, mode):
    """Koreksi statik tiap trace (s), dari hasil refraksi."""
    if mode == 0:
        return np.zeros((len(SHOTS), len(OFFS)))
    dt = delaytime(*model)
    s = np.interp(SHOTS, dt["grid"], dt["stat"])
    r = np.interp(SHOTS[:, None] + OFFS[None, :], dt["grid"], dt["stat"])
    return s[:, None] + r

def shift(tr, st):
    """Geser tiap trace ke atas sebesar st detik."""
    fr = np.fft.rfftfreq(1024, DT)
    return np.fft.irfft(np.fft.rfft(tr, 1024, axis=1) * np.exp(2j * np.pi * fr[None, :] * st[:, None]), 1024, axis=1)[:, :NT]

def gather(model, filt, mode, xcmp, half=0):
    data = processed(*model, *filt)
    m = cmp_table()
    s, c = np.nonzero(np.abs(m - xcmp) <= half)
    st = statics_for(model, mode)[s, c]
    tr = shift(data[s, c], st)
    order = np.argsort(np.abs(OFFS[c]))
    off = np.abs(OFFS[c])[order]
    tr = tr[order]
    tr = np.where(T[None, :] > off[:, None] / 1600 + 0.06, tr, 0)  # mute tiba awal
    return off, tr

VELS = np.arange(1400.0, 3001, 20)

def semblance(off, tr, win=11):
    S = np.zeros((len(VELS), NT))
    for i, v in enumerate(VELS):
        t = np.sqrt(T[None, :] ** 2 + (off[:, None] / v) ** 2)
        k = t / DT
        j = np.minimum(k.astype(int), NT - 2)
        f = k - j
        r = np.arange(len(off))[:, None]
        a = (tr[r, j] * (1 - f) + tr[r, j + 1] * f) * (k < NT - 1) * (t < 1.35 * T[None, :])
        live = (a != 0).sum(0)
        num, den = a.sum(0) ** 2, live * (a ** 2).sum(0)
        box = np.ones(win)
        num, den = np.convolve(num, box, "same"), np.convolve(den, box, "same")
        e = np.convolve((a ** 2).sum(0), box, "same")
        S[i] = num / (den + 1e-12) * (e > 0.02 * e.max())
    return S

def pick_velocities(S, n=3):
    best = S.max(0).copy()
    best[T < 0.1] = 0
    best[T > 0.62] = 0
    picks = []
    for _ in range(n):
        i = int(np.argmax(best))
        if best[i] < 0.08:
            break
        picks.append((float(T[i]), float(VELS[int(np.argmax(S[:, i]))])))
        best[max(0, i - 30): i + 31] = 0
    return sorted(picks)

@lru_cache(maxsize=2)
def velocity_field(model, filt, mode):
    """Picking semblance di beberapa lokasi lalu interpolasi v(x, t)."""
    locs = [150, 350, 550, 700, 950, 1100]
    fields, all_picks = [], []
    for x in locs:
        off, tr = gather(model, filt, mode, x, half=10)
        pk = pick_velocities(semblance(off, tr))
        if len(pk) < 2:
            continue
        tp, vp = zip(*pk)
        fields.append((x, np.interp(T, tp, vp)))
        all_picks.append((x, pk))
    if not fields:
        raise ValueError("Semblance tidak menemukan event. Kurangi noise atau periksa filter.")
    xs = [f[0] for f in fields]
    V = np.stack([f[1] for f in fields])
    cmpx = np.arange(0.0, L + 1, 5)
    out = np.stack([np.interp(cmpx, xs, V[:, i]) for i in range(NT)], 1)
    return cmpx, out, all_picks

def nmo(off, tr, v, stretch=0.35):
    """v: array (nt,). t(x) = sqrt(t0^2 + x^2/v^2); mute bila peregangan berlebih."""
    out = np.zeros_like(tr)
    for c, x in enumerate(off):
        t = np.sqrt(T ** 2 + (x / v) ** 2)
        y = np.interp(t, T, tr[c], right=0)
        y[(t - T) > stretch * np.maximum(T, 1e-3)] = 0
        out[c] = y
    return out

@lru_cache(maxsize=3)
def stack(model, filt, mode, vscale):
    data = processed(*model, *filt)
    cmpx, V, _ = velocity_field(model, filt, 2)
    st = statics_for(model, mode)
    flat = shift(data.reshape(-1, NT), st.ravel())
    m = cmp_table().ravel()
    off = np.abs(np.tile(OFFS, len(SHOTS)))
    flat = np.where(T[None, :] > off[:, None] / 1600 + 0.06, flat, 0)
    idx = (m // 5)
    ok = (idx >= 0) & (idx < len(cmpx))
    idx, off, flat = idx[ok], off[ok], flat[ok]
    v = V[idx] * vscale / 100
    t = np.sqrt(T[None, :] ** 2 + (off[:, None] / v) ** 2)
    k = np.minimum((t / DT).astype(int), NT - 2)
    f = t / DT - k
    rows = np.arange(len(idx))[:, None]
    a = flat[rows, k] * (1 - f) + flat[rows, k + 1] * f
    a = np.where(((t - T) <= 0.35 * np.maximum(T, 1e-3)) & (t < T[-1]), a, 0)
    num = np.zeros((len(cmpx), NT)); den = np.zeros((len(cmpx), NT))
    np.add.at(num, idx, a)
    np.add.at(den, idx, (a != 0).astype(float))
    return cmpx, num / np.maximum(den, 1)

@lru_cache(maxsize=3)
def migrate(model, filt, mode, vscale, aperture):
    cmpx, S = stack(model, filt, mode, vscale)
    _, V, _ = velocity_field(model, filt, 2)
    fr = np.fft.rfftfreq(1024, DT)
    F = np.fft.irfft(np.fft.rfft(S, 1024, axis=1) * np.sqrt(1j * fr / 35), 1024, axis=1)[:, :NT]
    out = np.zeros_like(S)
    n = int(aperture // 5)
    for o in range(-n, n + 1):
        a, b = max(0, -o), min(len(cmpx), len(cmpx) - o)
        t = np.sqrt(T[None, :] ** 2 + (2 * o * 5 / (V[a:b] * vscale / 100)) ** 2)
        k = np.minimum((t / DT).astype(int), NT - 2)
        f = t / DT - k
        src = F[a + o:b + o]
        r = np.arange(b - a)[:, None]
        val = src[r, k] * (1 - f) + src[r, k + 1] * f
        taper = 1.0 if abs(o) < 0.7 * n else 0.5 + 0.5 * np.cos(np.pi * (abs(o) - 0.7 * n) / (0.3 * n + 1))
        out[a:b] += np.where(t < T[-1], val * (T[None, :] / np.maximum(t, DT)) ** 1.5 * taper, 0)
    return cmpx, out

def track(sec, j0, i0, step, win=4):
    """Autotracker: ikuti puncak berpolaritas sama; berhenti bila kemiripan antar-trace turun."""
    sign = np.sign(sec[j0, i0]) or 1.0
    path, i, j, slope = [], i0, j0, 0.0
    ref = abs(sec[j0, i0])
    while 0 <= j + step < len(sec):
        j += step
        g = int(round(i + slope))
        lo, hi = max(8, g - win), min(NT - 9, g + win + 1)
        if hi - lo < 3:
            break
        new = lo + int(np.argmax(sign * sec[j, lo:hi]))
        a, b = sec[j - step, i - 7:i + 8], sec[j, new - 7:new + 8]
        cc = float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12))
        if cc < 0.75 or sign * sec[j, new] < 0.3 * ref or abs(new - i) >= win:
            break
        slope = 0.7 * slope + 0.3 * (new - i)
        i = new
        path.append((j, i))
    return path

def horizons_auto(cmpx, sec, picks, extra):
    seeds = []
    for x in (200.0, 1050.0):
        near = min(picks, key=lambda p: abs(p[0] - x))[1]
        for k, (t, _) in enumerate(near[:3]):
            seeds.append((x, t, k))
    seeds += [(x, t, 3 + n) for n, (x, t) in enumerate(extra)]
    lines, signs = [], {}
    for x, t, k in seeds:
        j0 = int(np.clip(round(x / 5), 0, len(cmpx) - 1))
        i = int(np.clip(round(t / DT), 10, NT - 11))
        w = sec[j0, i - 8:i + 9]
        # fase yang sama untuk kedua sisi sesar (puncak atau palung), jika tidak lompatan bias setengah periode
        i0 = i - 8 + int(np.argmax(np.abs(w) if k not in signs else signs[k] * w))
        signs.setdefault(k, np.sign(sec[j0, i0]))
        pts = track(sec, j0, i0, -1)[::-1] + [(j0, i0)] + track(sec, j0, i0, 1)
        lines.append((k, [(float(cmpx[j]), float(i * DT)) for j, i in pts]))
    return lines

# ---------------------------------------------------------------- tahapan

def _num(p, k, d):
    v = p.get(k, d)
    return float(d if v in (None, "") else v)

def _pairs(text):
    out = []
    for ln in str(text or "").splitlines():
        parts = ln.replace(";", " ").replace(",", " ").split()
        if not parts:
            continue
        try:
            out.append((float(parts[0]), float(parts[1])))
        except (ValueError, IndexError):
            raise ValueError(f"Baris tidak terbaca: '{ln}'. Format: angka,angka")
    return out

def run(p):
    model = (_num(p, "noise", 1.0), _num(p, "roll", 1.0), _num(p, "var", 1.0), _num(p, "throw", 30), int(_num(p, "seed", 1)))
    filt = (_num(p, "f1", 18), _num(p, "f2", 80), _num(p, "vrej", 700))
    if not 5 <= filt[0] < filt[1] <= 180:
        raise ValueError("Atur band-pass: 5 ≤ f1 < f2 ≤ 180 Hz.")
    mode = int(_num(p, "statik", 2))
    vscale = _num(p, "vscale", 100)
    stage = p["tahap"]
    var, throw = model[2], model[3]
    xs = float(np.clip(round(_num(p, "shot", 600) / 20) * 20, 0, L))
    s = int(xs / 20)
    xcmp = float(np.clip(round(_num(p, "cmp", 550) / 5) * 5, 0, L))
    res = dict(metrics={}, views=[], plots=[], notes=[])
    M, V, P, N = res["metrics"], res["views"], res["plots"], res["notes"]
    if stage == "akuisisi":
        raw = survey(*model)[s]
        gx = np.arange(-480.0, L + 481, 10)
        res["scene"] = dict(shot=xs, rec=lst(xs + OFFS, 1), x=lst(gx, 1), h=lst(thickness(gx, var), 2),
                            horizons=[dict(name=n, z=lst(horizon(k, gx, throw), 1), v=v) for k, (n, _, v, _) in enumerate(REFL)],
                            v1=V1, v2=V2, gather=view(balance(gain(raw)) , OFFS, clip=4))
        mm = cmp_table().ravel()
        bins, fold = np.unique(mm, return_counts=True)
        sel = (bins >= 0) & (bins <= L)
        P.append(fig("Fold tiap CMP", [line(bins[sel], fold[sel], "fold")], "Posisi CMP (m)", "Jumlah trace"))
        M.update({"Titik tembak": len(SHOTS), "Kanal per tembakan": len(OFFS), "Jarak geofon": "10 m", "Jarak tembakan": "20 m",
                  "Total trace": len(SHOTS) * len(OFFS), "Fold maksimum": int(fold.max()), "Perekaman": f"{T[-1]:.1f} s / {DT*1000:.0f} ms"})
        N.append("Sumber digeser 20 m tiap tembakan. Satu titik pantul tengah (CMP) direkam berkali-kali dari offset berbeda; itulah fold.")
    elif stage == "mentah":
        raw = survey(*model)[s]
        ann = []
        ax = np.abs(OFFS)
        def curve(t, label, color):
            ann.append(dict(label=label, color=color, pts=[[float(o), float(v)] for o, v in zip(OFFS, t) if v < T[-1]]))
        stat = static_true(xs, var) + static_true(xs + OFFS, var)
        curve(np.where(ax / V2 + delay(xs, var) + delay(xs + OFFS, var) < ax / V1, ax / V2 + delay(xs, var) + delay(xs + OFFS, var), 9), "Refraksi", "#dc2626")
        curve(np.where(ax < 80, ax / V1, 9), "Langsung", "#9333ea")
        for k, (n, _, v, _) in enumerate(REFL):
            z = float(horizon(k, xs, throw))
            curve(np.sqrt((2 * z / v) ** 2 + (OFFS / v) ** 2) + stat, n.replace("Horizon", "Refleksi"), ["#2563eb", "#059669", "#d97706"][k])
        if model[1] > 0:
            curve(np.where(ax / 340 < 0.75, ax / 340 + 0.02, 9), "Ground roll", "#0891b2")
        V.append(view(balance(gain(raw)), OFFS, clip=4, mode="wiggle", title=f"Shot gather mentah, sumber di x = {xs:g} m", xlabel="Offset (m)", overlays=ann))
        M.update({"Posisi sumber": f"{xs:g} m", "Kanal": len(OFFS), "Sampel": NT})
        N += ["Garis warna menandai waktu teoretis tiap jenis gelombang. Matikan 'Tampilkan label' untuk berlatih mengenalinya sendiri.",
              "Ground roll (kerucut lambat di tengah) menutupi refleksi pada offset dekat; ia dibuang pada tahap berikutnya."]
    elif stage == "proses":
        raw, pro = survey(*model)[s], processed(*model, *filt)[s]
        V.append(view(balance(gain(raw)), OFFS, clip=4, mode="wiggle", title="Sebelum", xlabel="Offset (m)", half=True))
        V.append(view(balance(gain(pro)), OFFS, clip=4, mode="wiggle", title="Sesudah band-pass + f-k", xlabel="Offset (m)", half=True))
        fr = np.fft.rfftfreq(1024, DT)
        sp = lambda d: np.abs(np.fft.rfft(d, 1024, axis=1)).mean(0)
        a, b = sp(raw), sp(pro)
        P.append(fig("Spektrum amplitudo rata-rata", [line(fr[fr < 120], a[fr < 120] / a.max(), "mentah"), line(fr[fr < 120], b[fr < 120] / a.max(), "terfilter")], "Frekuensi (Hz)", "Amplitudo relatif"))
        near = np.abs(OFFS) < 100
        late = T > 0.15
        e = lambda d: float(np.sqrt(np.mean(d[near][:, late] ** 2)))
        M.update({"Band-pass": f"{filt[0]:g}–{filt[1]:g} Hz", "Tolak f-k di bawah": f"{filt[2]:g} m/s",
                  "Energi offset dekat tersisa": f"{100 * e(pro) / e(raw):.0f} %"})
        N.append("Bandingkan kerucut ground roll di kedua panel. Coba v tolak = 0 untuk melihat hasil tanpa filter f-k.")
    elif stage == "picking":
        allp, truth = first_breaks(*model)
        raw = survey(*model)[s]
        manual = _pairs(p.get("manual"))
        pk = allp[s].copy()
        for o, t in manual:
            c = int(np.argmin(np.abs(OFFS - o)))
            pk[c] = t / 1000
        err = np.abs(pk - truth[s])
        short = np.clip(raw, -np.percentile(np.abs(raw), 97), np.percentile(np.abs(raw), 97))
        V.append(view(balance(short[:, :151]), OFFS, clip=4, mode="wiggle", title=f"First break, sumber x = {xs:g} m", xlabel="Offset (m)",
                      marks=[[float(o), float(t)] for o, t in zip(OFFS, pk) if np.isfinite(t)], clickable=True))
        P.append(fig("Kurva waktu tempuh (T–X) seluruh tembakan", [dict(line(SHOTS[i] + OFFS, allp[i] * 1000, "", line=dict(width=1)), showlegend=False) for i in range(0, len(SHOTS), 4)], "Posisi penerima (m)", "Waktu tiba (ms)", yrev=True))
        M.update({"Pick pada tembakan ini": int(np.isfinite(pk).sum()), "Koreksi manual": len(manual),
                  "Galat median (tembakan ini)": f"{np.nanmedian(err) * 1000:.1f} ms", "Total pick": int(np.isfinite(allp).sum())})
        N += ["Pick otomatis: ambang amplitudo lalu AIC. Klik pada gambar untuk memperbaiki pick di kanal terdekat.",
              "Koreksi manual dipakai pada tampilan dan galat tembakan ini; inversi tahap berikutnya memakai pick otomatis."]
    elif stage == "tomografi":
        dt = delaytime(*model)
        niter = int(_num(p, "niter", 10))
        smooth = _num(p, "smooth", 1.0)
        gx, gz, vel, cover, hist, paths = tomography(*model, niter, smooth)
        nx = len(gx)
        from scipy.ndimage import maximum_filter1d, uniform_filter1d
        deep = np.where((cover > 0).any(0), len(gz) - 1 - np.argmax(cover[::-1] > 0, 0), 0)
        deep = uniform_filter1d(maximum_filter1d(deep.astype(float), 9), 9)
        shown = np.where(np.arange(len(gz))[:, None] <= deep[None, :], vel, np.nan)
        heat = lambda z, title, **kw: fig(title, [dict(type="heatmap", x=lst(gx), y=lst(gz), z=lst(z, 1), **kw)], "x (m)", "Kedalaman (m)", yrev=True)
        P.append(heat(shown, "Tomografi refraksi: Vp (m/s)", colorscale="Jet", zmin=400, zmax=2200, zsmooth="best", colorbar=dict(title=dict(text="m/s"))))
        inside = (gx % 5 == 0)
        P[-1]["data"].append(line(gx[inside], thickness(gx[inside], var), "batas lapuk sebenarnya", line=dict(color="black", width=2, dash="dash")))
        rays = [line([gx[n % nx] for n in q], [gz[n // nx] for n in q], "", line=dict(width=0.6, color="rgba(10,106,115,0.35)")) for q in paths]
        for r in rays:
            r["showlegend"] = False
        P.append(fig("Cakupan sinar (sebagian)", rays, "x (m)", "Kedalaman (m)", yrev=True))
        inb = (dt["grid"] >= 0) & (dt["grid"] <= L)
        P.append(fig("Delay time: tebal lapisan lapuk", [line(dt["grid"][inb], dt["h"][inb], "hasil inversi"), line(dt["grid"][inb], thickness(dt["grid"][inb], var), "model sebenarnya", line=dict(dash="dash"))], "x (m)", "h (m)", yrev=True))
        true_st = static_true(dt["grid"][inb], var)
        P.append(fig("Koreksi statik sumber/penerima", [line(dt["grid"][inb], dt["stat"][inb] * 1000, "dari refraksi"), line(dt["grid"][inb], true_st * 1000, "sebenarnya", line=dict(dash="dash"))], "x (m)", "Δt (ms)"))
        P.append(fig("Konvergensi tomografi", [line(np.arange(len(hist)), hist, "RMS")], "Iterasi", "RMS misfit (ms)"))
        M.update({"V1": f"{dt['v1']:.0f} m/s (model {V1:.0f})", "V2": f"{dt['v2']:.0f} m/s (model {V2:.0f})",
                  "RMS delay time": f"{dt['rms']:.1f} ms", "RMS tomografi": f"{hist[0]:.1f} → {hist[-1]:.1f} ms",
                  "Galat statik rata-rata": f"{np.mean(np.abs(dt['stat'][inb] - true_st)) * 1000:.1f} ms"})
        N += ["Tomografi memberi medan kecepatan bergradasi; delay time memberi satu bidang batas tegas. Bandingkan keduanya dengan garis putus-putus.",
              "Daerah tanpa sinar dikosongkan karena data tidak memberi informasi di sana."]
    elif stage == "kecepatan":
        off, tr = gather(model, filt, mode, xcmp, half=10)
        S = semblance(off, tr)
        auto = pick_velocities(S)
        manual = _pairs(p.get("vpicks"))
        pk = sorted((t / 1000, v) for t, v in manual) if manual else auto
        V.append(view(balance(gain(tr)), off, clip=4, mode="wiggle", title=f"CMP gather x = {xcmp:g} m", xlabel="Offset (m)", half=True,
                      overlays=[dict(label="", color="#dc2626", pts=[[float(o), float(np.sqrt(t ** 2 + (o / v) ** 2))] for o in off]) for t, v in pk]))
        ds = S[:, :]
        V.append(view(ds, VELS, clip=max(float(ds.max()), 1e-6), mode="density", cmap="jet", positive=True, half=True, title="Semblance", xlabel="Kecepatan stacking (m/s)",
                      marks=[[float(v), float(t)] for t, v in pk], clickable=True))
        tab = []
        prev = None
        for t, v in pk:
            q = v * v if prev is None else (v * v * t - prev[1] ** 2 * prev[0]) / max(t - prev[0], 1e-3)
            tab.append([round(t * 1000), round(v), round(float(np.sqrt(q))) if q > 0 else None])
            prev = (t, v)
        res["table"] = dict(columns=["t0 (ms)", "V stacking (m/s)", "V interval Dix (m/s)"], rows=tab)
        M.update({"CMP": f"{xcmp:g} m (super gather 25 m)", "Jumlah trace": len(off), "Pick": "manual" if manual else "otomatis",
                  "V RMS model": " / ".join(f"{r[2]:.0f}" for r in REFL)})
        N += ["Puncak semblance = kecepatan yang membuat event paling koheren setelah NMO. Klik panel semblance untuk memilih sendiri.",
              "Garis merah pada gather adalah hiperbola dari pick; seharusnya menempel pada event."]
    elif stage == "nmo":
        off, tr = gather(model, filt, mode, xcmp, half=5)
        cmpx, Vf, _ = velocity_field(model, filt, 2)
        v = Vf[int(xcmp / 5)] * vscale / 100
        out = nmo(off, tr, v, _num(p, "stretch", 35) / 100)
        V.append(view(balance(gain(tr)), off, clip=4, mode="wiggle", title="Sebelum NMO", xlabel="Offset (m)", half=True))
        V.append(view(balance(gain(out)), off, clip=4, mode="wiggle", title=f"Sesudah NMO ({vscale:g} % kecepatan)", xlabel="Offset (m)", half=True))
        M.update({"CMP": f"{xcmp:g} m", "Skala kecepatan": f"{vscale:g} %", "Mute peregangan": f"{_num(p, 'stretch', 35):g} %"})
        N.append("Kecepatan terlalu rendah membuat event melengkung ke atas (over-correction); terlalu tinggi membuatnya masih melengkung ke bawah. Coba 85 % dan 115 %.")
    elif stage == "stack":
        cmpx, a = stack(model, filt, 0, vscale)
        _, b = stack(model, filt, mode, vscale)
        clip = float(np.percentile(np.abs(b), 99))
        V.append(view(a, cmpx, clip=clip, mode="density", title="Stack tanpa koreksi statik", xlabel="CMP (m)", half=True))
        V.append(view(b, cmpx, clip=clip, mode="density", title="Stack dengan koreksi statik" if mode else "Stack (statik dimatikan)", xlabel="CMP (m)", half=True))
        win = (T > 0.12) & (T < 0.6)
        coh = lambda x: float(np.mean(x[:, win] ** 2))
        M.update({"Trace keluaran": len(cmpx), "Energi stack (dengan / tanpa statik)": f"{coh(b) / coh(a):.2f}×", "Skala kecepatan": f"{vscale:g} %"})
        N += ["Tanpa statik, reflektor bergelombang mengikuti bentuk lapisan lapuk, bukan struktur sebenarnya.",
              "Perhatikan hiperbola difraksi di tepi sesar; migrasi akan memampatkannya."]
    elif stage == "migrasi":
        ap = _num(p, "aperture", 250)
        cmpx, a = stack(model, filt, mode, vscale)
        _, b = migrate(model, filt, mode, vscale, ap)
        V.append(view(a, cmpx, mode="density", title="Stack (belum dimigrasi)", xlabel="CMP (m)", half=True))
        V.append(view(b, cmpx, mode="density", title="Sesudah migrasi Kirchhoff", xlabel="CMP (m)", half=True))
        M.update({"Aperture": f"{ap:g} m", "Kecepatan": f"{vscale:g} % dari analisis"})
        N.append("Migrasi mengembalikan energi ke posisi sebenarnya: difraksi sesar memampat. Coba 80 % (frown) dan 120 % (smile).")
    elif stage == "interpretasi":
        ap = _num(p, "aperture", 250)
        cmpx, sec = migrate(model, filt, mode, vscale, ap)
        _, _, picks = velocity_field(model, filt, 2)
        extra = [(x, t / 1000) for x, t in _pairs(p.get("seeds"))]
        lines = horizons_auto(cmpx, sec, picks, extra)
        colors = ["#2563eb", "#059669", "#d97706", "#db2777", "#7c3aed", "#0891b2"]
        ov = [dict(label=(REFL[k][0] if k < 3 else f"Horizon pilihan {k - 2}"), color=colors[k % len(colors)], width=3, pts=pts) for k, pts in lines]
        faults = _pairs(p.get("fault"))
        if len(faults) > 1:
            ov.append(dict(label="Sesar (digambar)", color="#000000", width=3, pts=[[x, t / 1000] for x, t in sorted(faults, key=lambda q: q[1])]))
        V.append(view(sec, cmpx, mode="density", cmap="seis", title="Penampang termigrasi + interpretasi", xlabel="CMP (m)", overlays=ov, clickable=True))
        tab = []
        for k in range(3):
            seg = {("kiri" if np.mean([q[0] for q in pts]) < FAULT_X else "kanan"): pts for kk, pts in lines if kk == k}
            if len(seg) == 2:
                xm = (seg["kiri"][-1][0] + seg["kanan"][0][0]) / 2
                def at_fault(pts):  # garis lurus dari titik yang agak jauh dari tepi sesar
                    q = np.array(pts)
                    return (xm, float(np.polyval(np.polyfit(q[:, 0], q[:, 1], 1), xm)))
                left, right = seg["kiri"][-22:-6], seg["kanan"][6:22]
                a = at_fault(left) if len(left) > 3 else seg["kiri"][-1]
                b = at_fault(right) if len(right) > 3 else seg["kanan"][0]
                v = REFL[k][2]
                thr = (b[1] - a[1]) * v / 2
                tab.append([REFL[k][0], round(seg["kiri"][-1][0]), round(seg["kanan"][0][0]), round((b[1] - a[1]) * 1000, 1), round(thr, 1)])
        res["table"] = dict(columns=["Horizon", "Ujung kiri (m)", "Awal kanan (m)", "Lompatan waktu (ms)", "Perkiraan loncatan (m)"], rows=tab)
        M.update({"Segmen horizon": len(lines), "Loncatan sesar model": f"{throw:g} m di x = {FAULT_X:.0f} m"})
        N += ["Autotracker berhenti ketika bentuk gelombang antar-trace tidak lagi mirip, biasanya di sesar.",
              "Lompatan waktu dibaca dari ujung dua segmen, jadi ikut terpengaruh kemiringan lapisan di antaranya. Anggap sebagai perkiraan."]
    else:
        raise ValueError("Tahap tidak dikenal.")
    return res
