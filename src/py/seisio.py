"""Pembaca SEG-Y (rev 0/1) dan miniSEED v2 ringan, hanya NumPy.
Untuk pekerjaan riset gunakan segyio / ObsPy di komputer lokal."""
import struct
import numpy as np

def ibm2float(u):
    u = u.astype(np.uint32)
    sign = np.where(u >> 31, -1.0, 1.0)
    exp = ((u >> 24) & 0x7F).astype(np.int32)
    frac = (u & 0x00FFFFFF).astype(np.float64) / 2.0**24
    return sign * frac * np.power(16.0, exp - 64)

def read_segy(buf, max_traces=1000):
    if len(buf) < 3840:
        raise ValueError("File terlalu pendek untuk SEG-Y.")
    txt = buf[:3200]
    text = txt.decode("cp037" if txt[0] == 0xC3 else "ascii", "replace")
    for end in (">", "<"):
        fmt = struct.unpack(end+"h", buf[3224:3226])[0]
        if fmt in (1, 2, 3, 5, 8):
            break
    else:
        raise ValueError("Format sampel SEG-Y tidak didukung.")
    dt_us = struct.unpack(end+"H", buf[3216:3218])[0]
    ns = struct.unpack(end+"H", buf[3220:3222])[0]
    nx = struct.unpack(end+"h", buf[3504:3506])[0]
    pos = 3600 + 3200*max(nx, 0)
    size = {1: 4, 2: 4, 3: 2, 5: 4, 8: 1}[fmt]
    traces, heads = [], []
    while pos + 240 <= len(buf) and len(traces) < max_traces:
        h = buf[pos:pos+240]
        n = struct.unpack(end+"H", h[114:116])[0] or ns
        raw = buf[pos+240:pos+240+n*size]
        if len(raw) < n*size:
            break
        if fmt == 1:
            d = ibm2float(np.frombuffer(raw, end+"u4"))
        else:
            d = np.frombuffer(raw, end + {2: "i4", 3: "i2", 5: "f4", 8: "i1"}[fmt]).astype(float)
        traces.append(d)
        heads.append(dict(trace=struct.unpack(end+"i", h[0:4])[0], cdp=struct.unpack(end+"i", h[20:24])[0],
                          offset=struct.unpack(end+"i", h[36:40])[0]))
        pos += 240 + n*size
    if not traces:
        raise ValueError("Tidak ada trace terbaca.")
    n = max(len(d) for d in traces)
    data = np.array([np.pad(d, (0, n-len(d))) for d in traces])
    meta = dict(format="SEG-Y", sample_format=fmt, endian="big" if end == ">" else "little", dt_s=dt_us*1e-6,
                ns=int(n), ntraces=len(traces), textual_header=text[:800], trace_headers=heads)
    return data, meta

def _steim(raw, n, end, ver):
    body = raw[:len(raw)//64*64]
    words = np.frombuffer(body, end+"u4").reshape(-1, 16)
    bytewise = np.frombuffer(body, ">u4").reshape(-1, 16)   # selisih 8-bit selalu urut byte
    diffs = []
    x0 = xn = None
    def sx(v, bits):
        return v - (1 << bits) if v & (1 << (bits-1)) else v
    def split(w, bits, count):
        return [sx((w >> (bits*(count-1-i))) & ((1 << bits)-1), bits) for i in range(count)]
    for fi, fr in enumerate(words):
        ctrl = int(fr[0])
        for k in range(1, 16):
            w = int(fr[k])
            c = (ctrl >> (30 - 2*k)) & 3
            if fi == 0 and k == 1: x0 = sx(w, 32); continue
            if fi == 0 and k == 2: xn = sx(w, 32); continue
            if c == 0: continue
            if c == 1: diffs += split(int(bytewise[fi, k]), 8, 4)
            elif ver == 1:
                if c == 2:
                    pair = split(w, 16, 2)
                    diffs += pair if end == ">" else pair[::-1]   # little-endian: tiap int16 di-swap sendiri
                else:
                    diffs.append(sx(w, 32))
            else:
                dn = w >> 30
                if c == 2:
                    bits, cnt = {1: (30, 1), 2: (15, 2), 3: (10, 3)}[dn]
                else:
                    bits, cnt = {0: (6, 5), 1: (5, 6), 2: (4, 7)}[dn]
                diffs += split(w, bits, cnt)
    if len(diffs) < n:
        raise ValueError("Data Steim tidak lengkap.")
    out = np.empty(n, np.int64); out[0] = x0
    if n > 1:
        out[1:] = x0 + np.cumsum(np.array(diffs[1:n], np.int64))
    if out[-1] != xn:
        raise ValueError("Pemeriksaan integritas Steim gagal (Xn tidak cocok).")
    return out

def read_mseed(buf, max_records=5000):
    pos, chans = 0, {}
    nrec = 0
    while pos + 48 <= len(buf) and nrec < max_records:
        h = buf[pos:pos+48]
        if h[6:7] not in (b"D", b"R", b"Q", b"M"):
            raise ValueError("Bukan record miniSEED v2 yang dikenali.")
        end = ">" if 1900 <= struct.unpack(">H", h[20:22])[0] <= 2100 else "<"
        year, day, hh, mm, ss, _, frac = struct.unpack(end+"HHBBBBH", h[20:30])
        n, fac, mul = struct.unpack(end+"Hhh", h[30:36])
        data_off, blk = struct.unpack(end+"HH", h[44:48])
        enc = reclen = None
        word = end
        while blk:
            typ, nxt = struct.unpack(end+"HH", buf[pos+blk:pos+blk+4])
            if typ == 1000:
                enc, order, rl = struct.unpack("BBB", buf[pos+blk+4:pos+blk+7])
                reclen = 1 << rl
                word = ">" if order == 1 else "<"
            blk = nxt
        if reclen is None:
            raise ValueError("Record tanpa blockette 1000 tidak didukung.")
        fs = (fac if fac > 0 else -1/fac if fac else 0) * (mul if mul > 0 else -1/mul if mul else 0)
        ident = ".".join(s.decode().strip() for s in (h[18:20], h[8:13], h[13:15], h[15:18]))
        raw = buf[pos+data_off:pos+reclen]
        if n and fs:
            if enc in (10, 11):
                d = _steim(raw, n, word, 1 if enc == 10 else 2)
            elif enc in (1, 3, 4, 5):
                t = {1: "i2", 3: "i4", 4: "f4", 5: "f8"}[enc]
                d = np.frombuffer(raw, word+t, count=n)
            else:
                raise ValueError(f"Encoding miniSEED {enc} belum didukung.")
            c = chans.setdefault(ident, dict(fs=fs, parts=[], start=f"{year}-{day:03d}T{hh:02d}:{mm:02d}:{ss:02d}.{frac:04d}"))
            c["parts"].append(d.astype(float))
        pos += reclen; nrec += 1
    if not chans:
        raise ValueError("Tidak ada data terbaca.")
    ids = list(chans)
    arrs = [np.concatenate(chans[i]["parts"]) for i in ids]
    n = max(a.size for a in arrs)
    data = np.array([np.pad(a, (0, n-a.size)) for a in arrs])
    meta = dict(format="miniSEED", dt_s=1/chans[ids[0]]["fs"], ns=int(n), ntraces=len(ids), channels=ids,
                start=[chans[i]["start"] for i in ids], records=nrec,
                warning="Record digabung berurutan; celah waktu (gap) tidak diperiksa.")
    return data, meta
