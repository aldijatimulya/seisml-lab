## Langkah 1 — Ekstraksi fitur
$$\text{RMS}=\sqrt{\overline{x^2}},\;\; \text{Kurtosis}=\frac{\overline{x^4}}{\text{RMS}^4},\;\; \text{Crest}=\frac{\max|x|}{\text{RMS}},\;\; f_c=\frac{\sum f|X|^2}{\sum|X|^2}$$
ditambah zero-crossing, bandwidth, maksimum STA/LTA, dan durasi energi 5–95%.

## Langkah 2 — Standardisasi
$z=(x-\mu)/\sigma$, dihitung **dari data latih saja** (dijamin oleh Pipeline). Penting untuk SVM.

## Langkah 3 — Latih
SVM multikelas one-vs-one dengan kernel RBF; RF voting pohon; regresi logistik $P(k|x)=\text{softmax}(Wx+b)$.

## Langkah 4 — Evaluasi
Confusion matrix, precision, recall, F1 makro, ROC/AUC.

## Cara menganalisis
Kelas mana yang tertukar, dan fitur fisis apa yang bisa memisahkannya? Naikkan noise sampai 1,0 dan amati kelas mana yang jatuh lebih dulu.
