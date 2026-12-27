import numpy as np
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler, label_binarize
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support, roc_curve, auc, accuracy_score
from sklearn.inspection import permutation_importance
from common import *
from features import dataset, CLASSES, NAMES, FS

def run(p):
    W, X, y = dataset(int(p["n"]), p["noise"], int(p["seed"]))
    Xtr, Xte, ytr, yte, _, Wte = train_test_split(X, y, W, test_size=p["test"]/100, stratify=y, random_state=42)
    a = p["algo"]
    if a == "svm":
        model = make_pipeline(StandardScaler(), SVC(C=p["C"], gamma="scale", probability=True, random_state=0))
    elif a == "rf":
        model = RandomForestClassifier(n_estimators=int(p["trees"]), random_state=0)
    elif a == "xgb":
        from xgboost import XGBClassifier
        model = XGBClassifier(n_estimators=int(p["trees"]), max_depth=4, n_jobs=1, random_state=0)
    else:
        model = make_pipeline(StandardScaler(), LogisticRegression(C=p["C"], max_iter=2000))
    cv = cross_val_score(model, Xtr, ytr, cv=StratifiedKFold(int(p["cv"]), shuffle=True, random_state=1), scoring="f1_macro")
    model.fit(Xtr, ytr)
    yp = model.predict(Xte); prob = model.predict_proba(Xte)
    cm = confusion_matrix(yte, yp)
    pr, rc, f1, sup = precision_recall_fscore_support(yte, yp, zero_division=0)
    Y = label_binarize(yte, classes=[0, 1, 2, 3])
    roc, aucs = [], []
    for k in range(4):
        fpr, tpr, _ = roc_curve(Y[:, k], prob[:, k]); aucs.append(auc(fpr, tpr))
        roc.append(line(fpr, tpr, f"{CLASSES[k]} (AUC {aucs[-1]:.3f})"))
    imp = permutation_importance(model, Xte, yte, n_repeats=5, random_state=0, scoring="f1_macro")
    cmheat = dict(type="heatmap", z=cm.tolist(), x=CLASSES, y=CLASSES, colorscale="Blues", text=cm.tolist(), texttemplate="%{text}")
    t = np.arange(W.shape[1])/FS
    ex = [line(t, W[np.where(y == k)[0][0]] + (3-k)*4, CLASSES[k]) for k in range(4)]
    plots = [fig("Contoh waveform tiap kelas", ex, "t (s)", "Amplitudo (digeser)"),
             fig("Confusion matrix (data uji)", [cmheat], "Prediksi", "Aktual", yrev=True),
             fig("Kurva ROC one-vs-rest", roc + [line([0, 1], [0, 1], "acak", line=dict(dash="dot"))], "False positive rate", "True positive rate"),
             fig("Permutation importance fitur", [dict(type="bar", orientation="h", y=NAMES, x=lst(imp.importances_mean))], "Penurunan F1 makro", "", margin=dict(l=170))]
    metrics = {"Akurasi uji": round(float(accuracy_score(yte, yp)), 4), "F1 makro uji": round(float(f1.mean()), 4),
               "F1 CV (rata-rata ± sd)": f"{cv.mean():.4f} ± {cv.std():.4f}", "AUC makro": round(float(np.mean(aucs)), 4)}
    off = cm - np.diag(np.diag(cm))
    notes = []
    if off.sum():
        i, j = np.unravel_index(np.argmax(off), off.shape)
        notes.append(f"Kebingungan terbesar: aktual '{CLASSES[i]}' diprediksi '{CLASSES[j]}' ({off[i,j]} kasus). Fitur apa yang membedakan keduanya secara fisis?")
    else:
        notes.append("Tidak ada salah klasifikasi: data sintetik terlalu mudah. Naikkan noise untuk menguji batas model.")
    notes.append(f"Fitur paling berpengaruh: {NAMES[int(np.argmax(imp.importances_mean))]}.")
    notes.append("Data sintetik. Kinerja pada data lapangan hampir pasti lebih rendah; validasi harus per-kejadian/per-stasiun.")
    rows = [[CLASSES[k], round(float(pr[k]), 3), round(float(rc[k]), 3), round(float(f1[k]), 3), int(sup[k])] for k in range(4)]
    return result(metrics, plots, notes, dict(columns=["kelas", "precision", "recall", "f1", "jumlah"], rows=rows))
