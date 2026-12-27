import numpy as np
from common import *

def run(p):
    rho1, vp1, vs1 = p["rho1"], p["vp1"], p["vs1"]
    rho2, vp2 = p["rho2"], p["vp2"]
    if vs1 >= vp1 / np.sqrt(4/3):
        raise ValueError("Vs1 terlalu besar: modulus bulk menjadi negatif (butuh Vp/Vs > 1.155).")
    # 1) Modulus elastik dari kecepatan
    mu = rho1 * vs1**2                       # Pa
    K = rho1 * vp1**2 - 4/3 * mu
    lam = K - 2/3 * mu
    nu = (vp1**2 - 2*vs1**2) / (2*(vp1**2 - vs1**2))
    # 2) Impedansi dan koefisien refleksi (datang tegak lurus)
    Z1, Z2 = rho1*vp1, rho2*vp2
    R = (Z2 - Z1) / (Z2 + Z1)
    T = 2*Z1 / (Z2 + Z1)                     # amplitudo perpindahan
    ER, ET = R**2, 4*Z1*Z2 / (Z1+Z2)**2      # energi, ER + ET = 1
    # 3) Simulasi beda hingga: rho u_tt = d/dx (M du/dx)
    L, dx = 600.0, 1.0
    x = np.arange(0, L + dx, dx)
    xi = 300.0
    rho = np.where(x < xi, rho1, rho2)
    M = np.where(x < xi, rho1*vp1**2, rho2*vp2**2)
    vmax = max(vp1, vp2)
    C = p["courant"]
    dt = C * dx / vmax
    tmax = 250.0 / vp1
    nt = int(tmax / dt)
    f = p["freq"]
    Mh = 2*M[1:]*M[:-1] / (M[1:]+M[:-1])
    u_prev, u = np.zeros_like(x), np.zeros_like(x)
    isrc = 100
    t0 = 1.2 / f
    every = max(nt // 150, 1)
    snaps, times = [], []
    for it in range(nt):
        t = it*dt
        flux = Mh * np.diff(u) / dx
        acc = np.zeros_like(x)
        acc[1:-1] = np.diff(flux) / dx / rho[1:-1]
        u_next = 2*u - u_prev + dt**2 * acc
        a = (np.pi*f*(t - t0))**2
        u_next[isrc] += (1-2*a)*np.exp(-a) * (C**2)
        u_prev, u = u, u_next
        if not np.isfinite(u).all() or np.abs(u).max() > 1e6:
            break
        if it % every == 0:
            snaps.append(u.copy()); times.append(t*1000)
    stable = C <= 1.0
    U = np.array(snaps)
    s = np.abs(U).max() or 1
    ppw = min(vp1, vp2) / (2.5*f) / dx
    metrics = {"Modulus geser μ (GPa)": round(mu/1e9, 3), "Modulus bulk K (GPa)": round(K/1e9, 3),
               "Lamé λ (GPa)": round(lam/1e9, 3), "Rasio Poisson ν": round(nu, 3),
               "Vp/Vs": round(vp1/vs1, 3), "Z1 (10⁶ rayl)": round(Z1/1e6, 3), "Z2 (10⁶ rayl)": round(Z2/1e6, 3),
               "Koefisien refleksi R": round(R, 4), "Energi terpantul": round(ER, 4), "Energi diteruskan": round(ET, 4)}
    plots = [fig("Medan gelombang u(x,t): antarmuka di x = 300 m", [heat(U/s, x, times, zmin=-.5, zmax=.5)],
                 "Jarak x (m)", "Waktu (ms)", yrev=True,
                 shapes=[dict(type="line", x0=xi, x1=xi, y0=0, y1=times[-1] if times else 1, line=dict(dash="dot", width=1))])]
    notes = []
    notes.append("Z2 > Z1: R positif, pulsa tekanan terpantul sefase dengan pulsa datang (batas 'keras')." if R > 0
                 else "Z2 < Z1: R negatif, polaritas tekanan pantul terbalik (contoh: gambut atau pasir bergas di bawah material yang lebih kaku)." if R < 0
                 else "Z1 = Z2: tidak ada pantulan walaupun densitas dan kecepatan bisa berbeda.")
    notes.append(f"Konvensi: R = (Z2−Z1)/(Z2+Z1) berlaku untuk koefisien tekanan; untuk perpindahan tandanya berlawanan. Pada panel simulasi (perpindahan u) amplitudo pantul ≈ {-R:+.3f} kali gelombang datang.")
    notes.append(f"Rasio Poisson {nu:.2f}: " + ("mendekati 0.5, khas material jenuh air dan tak terkonsolidasi." if nu > 0.4 else "khas batuan/tanah yang lebih terkonsolidasi." ))
    if not stable:
        notes.append("Bilangan Courant > 1: skema beda hingga TIDAK stabil (syarat CFL dilanggar), solusi meledak.")
    if ppw < 10:
        notes.append(f"Hanya ±{ppw:.0f} titik grid per panjang gelombang minimum: waspadai dispersi numerik (idealnya ≥ 10).")
    return result(metrics, plots, notes)
