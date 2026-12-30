/** Teori tiap tahap rantai pengolahan. */
export const teori: Record<string, string> = {
  akuisisi: `## Akuisisi data
Sumber (palu, weight drop, dinamit, vibroseis) membangkitkan gelombang; deretan geofon merekamnya. Setelah satu tembakan, sumber dan bentang digeser (*roll along*).

$$x_{CMP}=\\frac{x_s+x_r}{2},\\qquad \\text{fold}=\\frac{N\\,\\Delta g}{2\\,\\Delta s}$$

$N$ jumlah kanal, $\\Delta g$ jarak geofon, $\\Delta s$ jarak tembakan. Dengan $N=96$, $\\Delta g=10$ m, $\\Delta s=20$ m diperoleh fold 24 pada bin CMP selebar 5 m (jarak geofon dibagi dua).

**Perhatikan:** waktu pantul yang direkam adalah waktu bolak-balik (TWT).`,
  mentah: `## Shot gather mentah
| Gelombang | Persamaan waktu | Bentuk |
|---|---|---|
| Langsung | $t=x/V_1$ | garis lurus curam dekat sumber |
| Refraksi | $t=x/V_2+D_s+D_r$ | garis lurus lebih landai, tiba pertama pada offset jauh |
| Refleksi | $t=\\sqrt{t_0^2+x^2/V^2}$ | hiperbola |
| Ground roll | $t=x/V_R$, $V_R$ kecil | kerucut lambat, frekuensi rendah, amplitudo besar |

Untuk tampilan diterapkan *gain* $t^{1.2}$ dan penyeimbangan trace.`,
  proses: `## Pra-pengolahan
**Band-pass** membuang frekuensi di luar pita sinyal. **Filter f-k** bekerja pada transformasi Fourier dua dimensi:
$$D(k,f)=\\iint d(x,t)\\,e^{-i2\\pi(ft-kx)}\\,dx\\,dt,\\qquad v_{app}=\\frac{f}{k}$$
Energi dengan $|v_{app}|$ di bawah ambang (ground roll) dilemahkan. Syarat tanpa aliasing: $\\Delta x<v/(2f)$; ground roll di sini sebagian teraliasi sehingga sisanya masih terlihat, seperti di data lapangan.`,
  picking: `## First-break picking
Waktu awal dicari dengan pemicu amplitudo lalu diperhalus dengan **AIC**:
$$\\text{AIC}(k)=k\\ln\\operatorname{var}(x_{1..k})+(N-k)\\ln\\operatorname{var}(x_{k+1..N})$$
Minimum AIC adalah batas antara noise dan sinyal. Pick yang menyimpang dari tetangganya dibuang. Data fase nol membuat onset tampak lebih awal; selisih sistematisnya dikoreksi memakai model pada offset dekat (di data lapangan, kalibrasinya dari jenis sumber dan wavelet).`,
  tomografi: `## Tomografi refraksi dan koreksi statik
**Tomografi**: medan slowness $s=1/V$ dicari sehingga waktu sepanjang sinar cocok dengan pick. Sinar dilacak dengan algoritma Dijkstra pada graf grid, lalu diselesaikan
$$\\min_{\\delta s}\\ \\|G\\,\\delta s-\\delta t\\|^2+\\lambda^2\\|L(s+\\delta s)\\|^2$$
**Delay time**: untuk offset melewati jarak silang,
$$t_{sr}=\\frac{x}{V_2}+D_s+D_r,\\qquad h=\\frac{D\\,V_1}{\\cos i_c}$$
**Koreksi statik** mengganti lapisan lapuk dengan material $V_2$:
$$\\Delta t=h\\left(\\frac1{V_1}-\\frac1{V_2}\\right)$$`,
  kecepatan: `## Analisis kecepatan
Untuk tiap $t_0$ dan $V$ dihitung **semblance** sepanjang hiperbola:
$$S(t_0,V)=\\frac{\\sum_{\\tau}\\left(\\sum_{i=1}^{M}d_i(t_i)\\right)^2}{\\sum_{\\tau}M\\sum_{i=1}^{M}d_i(t_i)^2},\\qquad t_i=\\sqrt{(t_0+\\tau)^2+x_i^2/V^2}$$
Kecepatan interval diperoleh dengan **Dix**:
$$V_{int,n}^2=\\frac{V_n^2t_n-V_{n-1}^2t_{n-1}}{t_n-t_{n-1}}$$
Resolusi kecepatan membaik bila offset panjang dibanding kedalaman target. Dix peka terhadap galat kecil pada pick yang berdekatan.`,
  nmo: `## Koreksi NMO
$$\\Delta t_{NMO}(x)=\\sqrt{t_0^2+\\frac{x^2}{V^2}}-t_0$$
Setiap sampel dipindahkan ke waktu offset nol sehingga event menjadi datar. Di offset jauh wavelet teregang; bagian dengan $\\Delta t_{NMO}/t_0$ di atas ambang dipotong (*stretch mute*).`,
  stack: `## Stacking CMP
$$s(x_m,t_0)=\\frac{1}{M}\\sum_{i=1}^{M}d_i^{NMO}(t_0)$$
Sinyal koheren menguat, noise acak berkurang: SNR naik kira-kira $\\sqrt M$. Tanpa koreksi statik, pergeseran antar-trace merusak penjumlahan dan bentuk lapisan lapuk "tercetak" pada reflektor.`,
  migrasi: `## Migrasi Kirchhoff (waktu, pasca-stack)
$$I(x,t_0)=\\sum_{x_i} W\\;\\tilde s\\!\\left(x_i,\\sqrt{t_0^2+\\frac{4(x-x_i)^2}{V^2}}\\right)$$
$\\tilde s$ trace setelah filter setengah turunan, $W$ bobot kemiringan. Difraksi di tepi sesar memampat dan reflektor miring pindah ke posisi benar. Kecepatan terlalu rendah menyisakan difraksi (*under-migration*), terlalu tinggi membentuk *smile*.`,
  interpretasi: `## Interpretasi
**Horizon** dilacak otomatis dari titik awal: puncak atau palung berpolaritas sama diikuti dari trace ke trace selama bentuk gelombangnya mirip (korelasi ≥ 0,75). Berhentinya pelacakan sering menandai **sesar**.

Perkiraan loncatan vertikal dari selisih waktu:
$$\\Delta z\\approx\\frac{V\\,\\Delta t}{2}$$
Interpretasi nyata memerlukan data sumur (*well tie*) untuk menamai horizon dan mengubah waktu menjadi kedalaman.`,
}
