import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score, adjusted_rand_score
from common import *
from features import dataset, CLASSES, FS

def run(p):
    W, X, y = dataset(int(p["n"]), p["noise"], int(p["seed"]))
    Z = StandardScaler().fit_transform(X)
    k = int(p["k"])
    km = KMeans(k, n_init=10, random_state=0).fit(Z)
    lab = km.labels_
    pca = PCA(2).fit(Z); P = pca.transform(Z)
    ks = list(range(2, 9)); inert, sil = [], []
    for kk in ks:
        m = KMeans(kk, n_init=10, random_state=0).fit(Z)
        inert.append(m.inertia_); sil.append(silhouette_score(Z, m.labels_))
    t = np.arange(W.shape[1])/FS
    proto = []
    for c in range(k):
        idx = np.where(lab == c)[0]
        best = idx[np.argmin(((Z[idx]-km.cluster_centers_[c])**2).sum(1))]
        proto.append(line(t, W[best] + (k-1-c)*4, f"klaster {c+1} (n={idx.size})"))
    plots = [fig("Proyeksi PCA, warna = klaster", [points(P[lab == c, 0], P[lab == c, 1], f"klaster {c+1}") for c in range(k)], "PC1", "PC2"),
             fig("Waveform wakil (terdekat ke centroid)", proto, "t (s)", "Amplitudo (digeser)"),
             fig("Metode siku (inertia)", [line(ks, inert, "WCSS", mode="lines+markers")], "k", "Inertia"),
             fig("Skor silhouette", [line(ks, sil, "silhouette", mode="lines+markers")], "k", "s")]
    metrics = {"Silhouette": round(float(silhouette_score(Z, lab)), 3), "Inertia": round(float(km.inertia_), 1),
               "Adjusted Rand Index (vs label asli)": round(float(adjusted_rand_score(y, lab)), 3),
               "Variansi dijelaskan PC1+PC2": round(float(pca.explained_variance_ratio_.sum()), 3)}
    notes = [f"k dengan silhouette tertinggi: {ks[int(np.argmax(sil))]} (kelas pembangkit sebenarnya: 4).",
             "Klaster bukan kelas fisis. Beri makna dengan memeriksa waveform wakil, spektrum, lokasi, dan waktu kejadiannya."]
    rows = [[f"klaster {c+1}"] + [int(((lab == c) & (y == j)).sum()) for j in range(4)] for c in range(k)]
    return result(metrics, plots, notes, dict(columns=["klaster"]+CLASSES, rows=rows))
