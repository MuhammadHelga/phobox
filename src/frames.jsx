// c1/c2 = warna latar atas dan bawah, cb = warna pinggir foto, ct = warna teks
// deco  = none | hearts | stars | dots | checker | film
export const FRAMES = [
  { id: "permen", name: "Permen", c1: "#ff9ccf", c2: "#ff6fb5", cb: "#ffffff", ct: "#ffffff", deco: "hearts", cap: "best day ever" },
  { id: "malam", name: "Langit malam", c1: "#2a1f8f", c2: "#0e0a3d", cb: "#ffe9a8", ct: "#ffe9a8", deco: "stars", cap: "malam ini" },
  { id: "kuning", name: "Kuning ceria", c1: "#ffd23f", c2: "#ffb703", cb: "#1b1650", ct: "#1b1650", deco: "dots", cap: "yay!!" },
  { id: "kotak", name: "Kotak-kotak", c1: "#ffd23f", c2: "#ffffff", cb: "#1b1650", ct: "#1b1650", deco: "checker", cap: "piknik" },
  { id: "film", name: "Film", c1: "#16143a", c2: "#16143a", cb: "#f3efe6", ct: "#ffd23f", deco: "film", cap: "roll 01" },
  { id: "polos", name: "Polos", c1: "#ffffff", c2: "#ffffff", cb: "#1b1650", ct: "#1b1650", deco: "none", cap: "photobooth" },
];

export const CUSTOM_DEFAULT = {
  id: "kustom", name: "Kustom",
  c1: "#7de0c4", c2: "#3aa7ff", cb: "#ffffff", ct: "#1b1650", deco: "dots", cap: "buatanku",
};

export const DECOS = [
  ["none", "Polos"], ["hearts", "Hati"], ["stars", "Bintang"],
  ["dots", "Titik"], ["checker", "Kotak-kotak"], ["film", "Pita film"],
];

export const FILTERS = [
  { id: "asli", name: "Asli", css: "none" },
  { id: "bw", name: "Hitam putih", css: "grayscale(1) contrast(1.1)" },
  { id: "sepia", name: "Sepia", css: "sepia(.8) contrast(1.05)" },
  { id: "vintage", name: "Vintage", css: "sepia(.35) saturate(1.4) contrast(.95) brightness(1.05)" },
  { id: "cerah", name: "Cerah", css: "brightness(1.1) saturate(1.3)" },
  { id: "hangat", name: "Hangat", css: "sepia(.25) saturate(1.2) brightness(1.05) hue-rotate(-8deg)" },
  { id: "dingin", name: "Dingin", css: "saturate(1.1) hue-rotate(12deg) brightness(1.05)" },
];