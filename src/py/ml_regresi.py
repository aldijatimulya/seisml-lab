import numpy as np
from sklearn.model_selection import train_test_split, KFold, cross_val_score
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.svm import SVR
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
from sklearn.inspection import permutation_importance
from common import *

def make_data(n, noise, seed):
    rng = np.random.default_rng(seed)
    phi = rng.uniform(0.02, 0.30, n)        # porositas
    clay = rng.uniform(0.0, 0.40, n)        # fraksi lempung
    depth = rng.uniform(100, 3000, n)       # m
    # Han dkk. (1986), batupasir jenuh air 40 MPa (km/s) + tren kedalaman sintetik
    vp = 5.59 - 6.93*phi - 2.18*clay + 0.35*(1-np.exp(-depth/800)) - 0.35
    return np.column_stack([phi, clay, depth]), vp + rng.normal(0, noise, n)

def run(p):
    X, y = make_data(int(p["n"]), p["noise"], int(p["seed"]))
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=p["test"]/100, random_state=42)
    a = p["algo"]; trees = int(p["trees"]); depth = int(p["depth"])
    if a == "linear":
        model = LinearRegression()
    elif a == "rf":
        model = RandomForestRegressor(n_estimators=trees, max_depth=depth, random_state=0)
    elif a == "xgb":
        from xgboost import XGBRegressor
        model = XGBRegressor(n_estimators=trees, max_depth=depth, learning_rate=p["lr"], n_jobs=1, random_state=0)
    else:
        model = make_pipeline(StandardScaler(), SVR(C=10, epsilon=0.05))
    cv = -cross_val_score(model, Xtr, ytr, cv=KFold(int(p["cv"]), shuffle=True, random_state=1), scoring="neg_root_mean_squared_error")
    model.fit(Xtr, ytr)
    yp = model.predict(Xte)
    rmse = float(np.sqrt(mean_squared_error(yte, yp)))
    rmse_tr = float(np.sqrt(mean_squared_error(ytr, model.predict(Xtr))))
    base = float(np.sqrt(np.mean((yte-ytr.mean())**2)))
    imp = permutation_importance(model, Xte, yte, n_repeats=8, random_state=0)
    names = ["porositas", "lempung", "kedalaman"]
    lim = [float(y.min()), float(y.max())]
    metrics = {"RMSE latih (km/s)": round(rmse_tr, 4), "RMSE uji (km/s)": round(rmse, 4), "MAE uji (km/s)": round(float(mean_absolute_error(yte, yp)), 4),
               "R² uji": round(float(r2_score(yte, yp)), 4), "RMSE CV (rata-rata ± sd)": f"{cv.mean():.4f} ± {cv.std():.4f}",
               "RMSE baseline rata-rata": round(base, 4)}
    plots = [fig("Aktual vs prediksi (data uji)", [points(yte, yp, "uji"), line(lim, lim, "1:1")], "Vp aktual (km/s)", "Vp prediksi (km/s)"),
             fig("Residual", [points(yp, yte-yp, "residual")], "Vp prediksi (km/s)", "aktual − prediksi"),
             fig("Permutation importance", [dict(type="bar", x=names, y=lst(imp.importances_mean))], "Fitur", "Penurunan R²")]
    if a == "linear":
        plots.append(fig("Koefisien regresi (satuan asli)", [dict(type="bar", x=names, y=lst(model.coef_, 6))], "Fitur", "km/s per satuan"))
    notes = []
    if rmse > 1.5*rmse_tr and rmse > 1.2*p["noise"]:
        notes.append("Celah latih-uji besar: indikasi overfitting. Batasi kedalaman pohon / tambah data.")
    if rmse < 1.15*p["noise"]:
        notes.append("RMSE uji sudah mendekati standar deviasi noise: batas terbaik yang secara statistik bisa dicapai.")
    notes.append("Data SINTETIK (relasi Han dkk. + noise). Di lapangan, pisahkan data latih/uji per sumur atau per lintasan agar tidak terjadi kebocoran spasial.")
    return result(metrics, plots, notes)
