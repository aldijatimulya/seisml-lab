"""Utilitas bersama semua lab SEISML."""
import numpy as np

def lst(a, nd=5):
    a = np.asarray(a, dtype=float)
    a = np.where(np.isfinite(a), np.round(a, nd), np.nan)
    out = a.tolist()
    def clean(x):
        if isinstance(x, list):
            return [clean(v) for v in x]
        return None if x != x else x
    return clean(out)

def line(x, y, name="", **kw):
    t = dict(type="scatter", mode="lines", x=lst(x), y=lst(y), name=name)
    t.update(kw)
    return t

def points(x, y, name="", **kw):
    return line(x, y, name, mode="markers", **kw)

def heat(z, x, y, **kw):
    t = dict(type="heatmap", z=lst(z, 4), x=lst(x), y=lst(y), colorscale="RdBu")
    t.update(kw)
    return t

def fig(title, data, xlab="", ylab="", yrev=False, **layout):
    lay = dict(title=dict(text=title), xaxis=dict(title=dict(text=xlab)),
               yaxis=dict(title=dict(text=ylab)))
    if yrev:
        lay["yaxis"]["autorange"] = "reversed"
    lay.update(layout)
    return dict(data=data, layout=lay)

def ricker(f, dt, length=None):
    """Wavelet Ricker: w(t) = (1 - 2 a) exp(-a), a = (pi f t)^2."""
    length = length or 2.4 / f
    n = int(round(length / dt / 2))
    t = np.arange(-n, n + 1) * dt
    a = (np.pi * f * t) ** 2
    return t, (1 - 2 * a) * np.exp(-a)

def result(metrics=None, plots=None, notes=None, table=None):
    return dict(metrics=metrics or {}, plots=plots or [], notes=notes or [], table=table)

def data_path(name):
    """Data asli: /data di browser, public/data saat dijalankan lokal."""
    import os
    p = "/data/" + name
    if os.path.exists(p):
        return p
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "data", name)
