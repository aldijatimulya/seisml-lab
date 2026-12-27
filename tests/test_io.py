"""Uji pembaca SEG-Y/miniSEED terhadap ObsPy dan segyio (pip install obspy segyio)."""
import io, sys, pathlib, tempfile
import numpy as np, segyio, obspy
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "src" / "py"))
from seisio import read_segy, read_mseed
rng = np.random.default_rng(0)
tmp = pathlib.Path(tempfile.mkdtemp())
for fmt in (1, 5):          # IBM float dan IEEE float
    data = (rng.standard_normal((6, 300))*1000).astype(np.float32)
    spec = segyio.spec(); spec.format = fmt; spec.samples = range(300); spec.tracecount = 6
    path = tmp / f"a{fmt}.sgy"
    with segyio.create(str(path), spec) as f:
        for i in range(6):
            f.header[i] = {segyio.TraceField.offset: i*10, segyio.TraceField.TRACE_SAMPLE_COUNT: 300}
            f.trace[i] = data[i]
        f.bin[segyio.BinField.Interval] = 2000
    out, meta = read_segy(path.read_bytes())
    with segyio.open(str(path), ignore_geometry=True) as f:
        ref = np.array([tr.copy() for tr in f.trace])
    assert np.allclose(out, ref, rtol=1e-6, atol=1e-4), fmt
    assert meta["dt_s"] == 0.002 and meta["trace_headers"][3]["offset"] == 30
    print("OK SEG-Y format", fmt)
walk = np.cumsum(rng.integers(-20, 20, 5000)).astype(np.int32)
jumps = walk.copy(); jumps[::97] += 2_000_000
for enc, arr in [("STEIM1", walk), ("STEIM2", walk), ("STEIM1", jumps), ("STEIM2", jumps), ("INT32", walk), ("FLOAT32", walk.astype(np.float32))]:
    for order in (">", "<"):
        tr = obspy.Trace(arr.copy(), header=dict(sampling_rate=100.0, station="TEST", channel="BHZ", network="XX"))
        b = io.BytesIO(); tr.write(b, format="MSEED", encoding=enc, reclen=512, byteorder=order)
        out, meta = read_mseed(b.getvalue())
        assert meta["dt_s"] == 0.01 and np.array_equal(out[0], arr.astype(float)), (enc, order)
    print("OK miniSEED", enc)
