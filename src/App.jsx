import { useEffect, useRef, useState } from "react";
import { tataLetak, gambarStrip } from "./draw";
import { FRAMES, CUSTOM_DEFAULT, DECOS, FILTERS } from "./frames";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const kosong = (n) => Array(n).fill(null);
const PILIHAN_JUMLAH = [3, 6];

function muatGambar(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); res(im); };
    im.onerror = rej;
    im.src = u;
  });
}

function unduhCanvas(canvas, nama) {
  canvas.toBlob((b) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = nama;
    a.click();
    URL.revokeObjectURL(a.href);
  });
}

// thumbnail kecil untuk tombol pilihan bingkai
function Thumb({ bingkai, n, tick }) {
  const ref = useRef();
  const L = tataLetak(n);
  useEffect(() => {
    const c = ref.current;
    gambarStrip(c.getContext("2d"), kosong(n), bingkai, { skala: c.width / L.W });
  }, [bingkai, n, tick, L.W]);
  return <canvas ref={ref} width={144} height={Math.round((144 * L.H) / L.W)} />;
}

export default function App() {
  const video = useRef();
  const strip = useRef();
  const stream = useRef(null);
  const inputPng = useRef();
  const [jumlah, setJumlah] = useState(3);
  const [fotos, setFotos] = useState(() => kosong(3));
  const [hitung, setHitung] = useState("");
  const [flash, setFlash] = useState(false);
  const [pesan, setPesan] = useState("Menyalakan kamera…");
  const [sibuk, setSibuk] = useState(false);
  const [pilih, setPilih] = useState(FRAMES[0].id);
  const [custom, setCustom] = useState(CUSTOM_DEFAULT);
  const [overlay, setOverlay] = useState(null);
  const [cermin, setCermin] = useState(false);
  const [filterId, setFilterId] = useState("asli");
  const [ulangIdx, setUlangIdx] = useState(null); // slot yang dipilih untuk diulang
  const [tick, setTick] = useState(0); // untuk menggambar ulang setelah font siap

  const L = tataLetak(jumlah);
  const target = ulangIdx ?? fotos.indexOf(null); // slot yang sedang giliran (-1 = semua penuh)
  const filter = FILTERS.find((f) => f.id === filterId).css;
  const bingkai = pilih === "kustom" ? custom : FRAMES.find((f) => f.id === pilih);
  const semuaBingkai = [...FRAMES, custom];

  // kamera: nyalakan saat halaman dibuka, matikan saat ditutup
  useEffect(() => {
    let batal = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then((s) => {
        if (batal) { s.getTracks().forEach((t) => t.stop()); return; }
        stream.current = s;
        video.current.srcObject = s;
        setPesan("Siap difoto");
      })
      .catch(() => setPesan("Kamera tidak bisa dipakai. Izinkan akses kamera di browser."));

    // gambar ulang setelah font siap, supaya teks di canvas memakai font yang benar
    Promise.all([
      document.fonts.load('42px "Bagel Fat One"'),
      document.fonts.load('500 18px "DM Sans"'),
    ]).then(() => setTick((t) => t + 1)).catch(() => {});

    return () => {
      batal = true;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // gambar strip. Selama ada slot yang menunggu foto, digambar ulang ±30x per detik (live preview)
  useEffect(() => {
    let raf, terakhir = 0;
    const gambar = () =>
      gambarStrip(strip.current.getContext("2d"), fotos, bingkai, {
        skala: 2,
        overlay,
        filter,
        live: target >= 0 ? { src: video.current, i: target, cermin } : null,
      });
    const loop = (t) => {
      if (t - terakhir > 33) { terakhir = t; gambar(); }
      raf = requestAnimationFrame(loop);
    };
    if (target >= 0) raf = requestAnimationFrame(loop);
    else gambar();
    return () => cancelAnimationFrame(raf);
  }, [fotos, bingkai, overlay, tick, filter, target, cermin, jumlah]);

  function potret() {
    const v = video.current;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    if (cermin) {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0);
    return c;
  }

  async function ambil() {
    if (sibuk || target < 0) return;
    if (!stream.current) { setPesan("Kamera belum aktif. Izinkan akses kamera di browser."); return; }
    const i = target;
    setSibuk(true);
    setPesan(`Foto ${i + 1} dari ${jumlah}`);

    for (let n = 3; n > 0; n--) {
      setHitung(n);
      await wait(900);
    }
    setHitung("");
    setFlash(true);

    const c = potret();
    setFotos((lama) => {
      const baru = [...lama];
      baru[i] = c;
      return baru;
    });
    setUlangIdx(null);

    const selesai = fotos.every((f, k) => k === i || f);
    setPesan(
      selesai
        ? "Semua foto sudah. Unduh strip atau ganti bingkai."
        : `Foto ${i + 1} tersimpan. Klik lagi untuk foto berikutnya.`
    );

    await wait(60);
    setFlash(false);
    setSibuk(false);
  }

  function ubahJumlah(n) {
    if (n === jumlah || sibuk) return;
    setJumlah(n);
    setFotos(kosong(n));
    setUlangIdx(null);
    setOverlay(null); // PNG lama dirancang untuk posisi slot yang berbeda
    setPesan("Siap difoto");
  }

  function unduh() {
    const c = document.createElement("canvas");
    c.width = L.W * 2;
    c.height = L.H * 2;
    gambarStrip(c.getContext("2d"), fotos, bingkai, { skala: 2, overlay, filter });
    unduhCanvas(c, "photobooth-strip.png");
  }

  function unduhPanduan() {
    const c = document.createElement("canvas");
    c.width = L.W * 2;
    c.height = L.H * 2;
    gambarStrip(c.getContext("2d"), [], bingkai, { n: jumlah, skala: 2, panduan: true });
    unduhCanvas(c, `panduan-slot-${jumlah}-foto.png`);
  }

  // mengubah warna/teks menyalin bingkai yang sedang dipilih ke slot "Kustom"
  function edit(kunci, nilai) {
    setCustom({ ...bingkai, id: "kustom", name: "Kustom", [kunci]: nilai });
    setPilih("kustom");
  }

  async function onOverlay(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setOverlay(await muatGambar(file));
    } catch {
      setPesan("PNG tidak bisa dibaca. Coba file lain.");
    }
    e.target.value = "";
  }

  return (
    <>
      <header>
        <h1>Photobooth</h1>
        <p>Pilih jumlah foto, ambil satu per satu, pilih bingkai, lalu unduh stripnya.</p>
      </header>

      <main>
        <div className="left">
          <section className="panel" aria-label="Kamera">
            <div className="stage">
              <video
                ref={video}
                autoPlay
                playsInline
                muted
                style={{ transform: cermin ? "scaleX(-1)" : "none", filter }}
              />
              <div className="count" aria-live="assertive">{hitung}</div>
              <div className={"flash" + (flash ? " on" : "")} />
              <div className="msg">{pesan}</div>
            </div>
            <div className="row">
              <button className="go" onClick={ambil} disabled={sibuk || target < 0}>
                {target >= 0 ? `Ambil foto ${target + 1}` : "Semua foto selesai"}
              </button>
              {ulangIdx !== null && (
                <button onClick={() => setUlangIdx(null)} disabled={sibuk}>Batal ulang</button>
              )}
              <button
                onClick={() => { setFotos(kosong(jumlah)); setUlangIdx(null); setPesan("Siap difoto"); }}
                disabled={sibuk}
              >
                Kosongkan semua
              </button>
              <button
                className="toggle"
                aria-pressed={cermin}
                onClick={() => setCermin(!cermin)}
                disabled={sibuk}
              >
                Cermin: {cermin ? "nyala" : "mati"}
              </button>
            </div>
            <p className="hint">
              Klik “Ambil foto” untuk tiap slot. Tombol “Ulangi” di strip memilih foto yang mau diganti.
            </p>
          </section>

          <section className="panel" aria-label="Jumlah foto">
            <h2>Jumlah foto</h2>
            <div className="chips">
              {PILIHAN_JUMLAH.map((n) => (
                <button key={n} aria-pressed={n === jumlah} disabled={sibuk} onClick={() => ubahJumlah(n)}>
                  {n} foto
                </button>
              ))}
            </div>
            <p className="hint">
              Mengganti jumlah foto mengosongkan strip dan melepas PNG bingkai, karena posisi slotnya berbeda.
            </p>
          </section>

          <section className="panel" aria-label="Filter foto">
            <h2>Filter</h2>
            <div className="chips">
              {FILTERS.map((f) => (
                <button key={f.id} aria-pressed={f.id === filterId} onClick={() => setFilterId(f.id)}>
                  {f.name}
                </button>
              ))}
            </div>
          </section>

          <section className="panel" aria-label="Pilih bingkai">
            <h2>Pilih bingkai</h2>
            <div className="frames">
              {semuaBingkai.map((f) => (
                <button key={f.id} aria-pressed={f.id === pilih} onClick={() => setPilih(f.id)}>
                  <Thumb bingkai={f} n={jumlah} tick={tick} />
                  {f.name}
                </button>
              ))}
            </div>
          </section>

          <section className="panel" aria-label="Bingkai kustom">
            <h2>Bingkai buatanmu</h2>
            <div className="fields">
              <label>Warna latar atas
                <input type="color" value={bingkai.c1} onChange={(e) => edit("c1", e.target.value)} />
              </label>
              <label>Warna latar bawah
                <input type="color" value={bingkai.c2} onChange={(e) => edit("c2", e.target.value)} />
              </label>
              <label>Warna pinggir foto
                <input type="color" value={bingkai.cb} onChange={(e) => edit("cb", e.target.value)} />
              </label>
              <label>Warna teks
                <input type="color" value={bingkai.ct} onChange={(e) => edit("ct", e.target.value)} />
              </label>
              <label>Motif
                <select value={bingkai.deco} onChange={(e) => edit("deco", e.target.value)}>
                  {DECOS.map(([nilai, nama]) => (
                    <option key={nilai} value={nilai}>{nama}</option>
                  ))}
                </select>
              </label>
              <label>Teks bawah
                <input type="text" maxLength={22} value={bingkai.cap} onChange={(e) => edit("cap", e.target.value)} />
              </label>
            </div>
            <div className="row">
              <button onClick={() => inputPng.current.click()}>Pasang PNG bingkaimu</button>
              <button onClick={() => setOverlay(null)}>Lepas PNG</button>
              <button onClick={unduhPanduan}>Unduh panduan slot</button>
              <input ref={inputPng} type="file" accept="image/png" hidden onChange={onOverlay} />
            </div>
            <p className="hint">
              Untuk desain sendiri, unduh panduan slot ({L.W * 2} × {L.H * 2} px untuk {jumlah} foto), gambar
              bingkaimu di atasnya dengan lubang transparan di tiap slot foto, simpan sebagai PNG, lalu pasang di sini.
            </p>
          </section>
        </div>

        <aside className="strip-col panel" aria-label="Hasil strip">
          <div className="strip-wrap">
            <div
              className="strip-box"
              style={{ width: jumlah === 6 ? "min(100%, 420px)" : undefined }}
            >
              <canvas ref={strip} className="strip" width={L.W * 2} height={L.H * 2} />
              {L.slots.map((s, i) =>
                fotos[i] && target !== i ? (
                  <button
                    key={i}
                    className="redo"
                    disabled={sibuk}
                    onClick={() => setUlangIdx(i)}
                    style={{
                      left: `${(s.x / L.W) * 100 + 1.5}%`,
                      top: `${(s.y / L.H) * 100 + 1}%`,
                    }}
                  >
                    Ulangi
                  </button>
                ) : null
              )}
            </div>
          </div>
          <div className="row">
            <button className="dl" onClick={unduh} disabled={sibuk || !fotos.every(Boolean)}>
              Unduh strip
            </button>
          </div>
        </aside>
      </main>
    </>
  );
}