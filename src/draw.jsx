export const PAD = 40, GAP = 28
const FOOT = 154 // tinggi area teks di bawah

// menghitung posisi slot untuk 3 atau 6 foto
export function tataLetak(n) {
  const kol = n === 6 ? 2 : 1          // jumlah strip berdampingan
  const baris = n / kol
  const w = n === 6 ? 440 : 520
  const h = n === 6 ? 330 : 390
  const Wc = PAD * 2 + w               // lebar satu strip (satu kolom)
  const slots = []
  for (let i = 0; i < n; i++) {
    const k = Math.floor(i / baris)    // kolom (diisi dari atas ke bawah per kolom)
    const r = i % baris
    slots.push({ x: k * Wc + PAD, y: PAD + r * (h + GAP), w, h })
  }
  const dasar = PAD + baris * h + (baris - 1) * GAP
  return { n, kol, Wc, w, h, slots, dasar, W: kol * Wc, H: dasar + FOOT }
}

// angka acak yang selalu sama untuk seed yang sama, jadi motif tidak berubah-ubah
function acak(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// motif latar. Untuk motif baru, tambah cabang di sini lalu daftarkan di DECOS (frames.js)
function gambarDeco(ctx, b, W, H, L) {
  const d = b.deco, r = acak(7)
  if (d === 'checker') {
    ctx.fillStyle = b.c2
    for (let y = 0; y < H / 40; y++)
      for (let x = 0; x < W / 40; x++)
        if ((x + y) % 2) ctx.fillRect(x * 40, y * 40, 40, 40)
    } else if (d === 'film') {
    ctx.fillStyle = '#f3efe6'
    for (let k = 0; k < L.kol; k++) {
      const x0 = k * L.Wc
      for (let i = 0; i < H / 44; i++) {
        ctx.fillRect(x0 + 10, 10 + i * 44, 16, 24)
        ctx.fillRect(x0 + L.Wc - 26, 10 + i * 44, 16, 24)
      }
    }
  } else if (d === 'hearts' || d === 'stars' || d === 'dots') {
    const simbol = { hearts: '\u2665', stars: '\u2726', dots: '\u25CF' }[d]
    ctx.fillStyle = b.cb
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const jumlah = Math.round((W * H) / 12000)
    for (let i = 0; i < jumlah; i++) {
      ctx.globalAlpha = 0.35 + r() * 0.5
      ctx.font = (14 + r() * 22) + 'px sans-serif'
      ctx.fillText(simbol, r() * W, r() * H)
    }
    ctx.globalAlpha = 1
  }
}

// menggambar gambar/video ke kotak (x, y, w, h) dengan potongan tengah, opsional dicerminkan
function gambarCover(ctx, src, sw0, sh0, x, y, w, h, cermin) {
  const r = w / h
  let sw = sw0, sh = sh0, sx = 0, sy = 0
  if (sw / sh > r) { sw = sh * r; sx = (sw0 - sw) / 2 }
  else { sh = sw / r; sy = (sh0 - sh) / 2 }
  ctx.save()
  if (cermin) {
    ctx.translate(x + w, y)
    ctx.scale(-1, 1)
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h)
  } else {
    ctx.drawImage(src, sx, sy, sw, sh, x, y, w, h)
  }
  ctx.restore()
}

// opsi: { n, skala, overlay, panduan, filter, live }
// n = jumlah slot (kalau tidak diisi, diambil dari panjang daftar fotos)
export function gambarStrip(ctx, fotos, bingkai, opsi = {}) {
  const { skala = 1, overlay = null, panduan = false, filter = 'none', live = null } = opsi
  const L = tataLetak(opsi.n ?? fotos.length)
  const { W, H } = L

  ctx.setTransform(skala, 0, 0, skala, 0, 0)
  ctx.clearRect(0, 0, W, H)

  if (panduan) {
    ctx.strokeStyle = '#e11d74'
    ctx.fillStyle = '#e11d74'
    ctx.lineWidth = 3
    ctx.setLineDash([12, 8])
    ctx.font = 'bold 22px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    L.slots.forEach((s, i) => {
      ctx.strokeRect(s.x, s.y, s.w, s.h)
      ctx.fillText('Slot foto ' + (i + 1), s.x + s.w / 2, s.y + s.h / 2 - 14)
      ctx.fillText(s.w * 2 + ' x ' + s.h * 2 + ' px', s.x + s.w / 2, s.y + s.h / 2 + 14)
    })
    if (L.kol > 1) {
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke()
    }
    ctx.setLineDash([])
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3)
    return
  }

  // latar gradasi
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, bingkai.c1)
  g.addColorStop(1, bingkai.c2)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  gambarDeco(ctx, bingkai, W, H, L)

  L.slots.forEach((s, i) => {
    ctx.fillStyle = bingkai.cb
    ctx.fillRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16)

    // slot yang sedang giliran: tampilkan video langsung
    if (live && live.i === i && live.src.videoWidth) {
      ctx.filter = filter
      gambarCover(ctx, live.src, live.src.videoWidth, live.src.videoHeight, s.x, s.y, s.w, s.h, live.cermin)
      ctx.filter = 'none'
      return
    }

    const f = fotos[i]
    if (!f) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(s.x, s.y, s.w, s.h)
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      ctx.font = Math.round(s.h / 6) + 'px "Bagel Fat One", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(i + 1), s.x + s.w / 2, s.y + s.h / 2)
      return
    }

    ctx.filter = filter
    gambarCover(ctx, f, f.width, f.height, s.x, s.y, s.w, s.h, false)
    ctx.filter = 'none'
  })

    // teks bawah: satu set per kolom, supaya tiap strip utuh setelah dipotong
  const akhir = L.dasar + 8
  const tengah = akhir + (H - akhir) / 2
  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  ctx.fillStyle = bingkai.ct
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let k = 0; k < L.kol; k++) {
    const cx = k * L.Wc + L.Wc / 2
    let ukuran = 42
    ctx.font = ukuran + 'px "Bagel Fat One", "DM Sans", sans-serif'
    // kecilkan huruf kalau teksnya tidak muat di lebar satu strip
    while (ukuran > 20 && ctx.measureText(bingkai.cap || '').width > L.Wc - PAD * 2) {
      ukuran -= 2
      ctx.font = ukuran + 'px "Bagel Fat One", "DM Sans", sans-serif'
    }
    ctx.fillText(bingkai.cap || '', cx, tengah - 12)
    ctx.font = '500 18px "DM Sans", sans-serif'
    ctx.fillText(tanggal, cx, tengah + 26)
  }

  // garis potong di tengah (hanya untuk mode 6 foto)
  if (L.kol > 1) {
    ctx.save()
    ctx.strokeStyle = bingkai.ct
    ctx.globalAlpha = 0.5
    ctx.lineWidth = 2
    ctx.setLineDash([10, 8])
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke()
    ctx.restore()
  }

  // PNG buatanmu digambar paling akhir, jadi menutupi semuanya kecuali bagian transparan
  if (overlay) ctx.drawImage(overlay, 0, 0, W, H)
}