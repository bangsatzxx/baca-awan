const CLOUD_SCORES = {
  clear: { score: 0, reason: "Langit relatif bersih, belum ada awan hujan yang jelas." },
  "cumulus-small": { score: 8, reason: "Cumulus kecil biasanya awan cuaca baik." },
  "cumulus-growing": { score: 32, reason: "Cumulus yang membesar menandakan udara lembap sedang naik." },
  congestus: { score: 52, reason: "Awan menjulang seperti kembang kol adalah calon hujan." },
  cumulonimbus: { score: 76, reason: "Cumulonimbus berkaitan dengan hujan lebat dan petir." },
  nimbostratus: { score: 62, reason: "Lapisan awan abu-abu rata sering membawa hujan lama." },
  stratocumulus: { score: 22, reason: "Stratocumulus bisa bertahan, tetapi belum tentu menghasilkan hujan." },
  cirrus: { score: 12, reason: "Cirrus tipis sendiri belum berarti hujan dekat." },
};

const GROWTH_SCORES = {
  shrinking: { score: -16, reason: "Awan menyusut atau pecah, tanda cuaca membaik." },
  stable: { score: 0, reason: "Bentuk awan relatif stabil." },
  growing: { score: 14, reason: "Awan terus membesar sejak pengamatan sebelumnya." },
  "growing-fast": { score: 24, reason: "Pertumbuhan awan cepat menaikkan peluang hujan." },
};

const DARKNESS_SCORES = {
  light: { score: 0, reason: "Dasar awan masih terang." },
  medium: { score: 9, reason: "Dasar awan mulai menggelap." },
  dark: { score: 18, reason: "Dasar awan gelap menandakan awan tebal dan banyak air." },
};

const WIND_SHIFT_SCORES = {
  steady: { score: 0, reason: "Arah angin relatif tetap." },
  changing: { score: 9, reason: "Arah angin berubah-ubah." },
  "sudden-cold": { score: 20, reason: "Angin mendadak berubah dan terasa dingin, bisa berasal dari awan badai." },
};

const HUMIDITY_SCORES = {
  dry: { score: -10, reason: "Udara terasa kering, awan lebih mudah bubar." },
  normal: { score: 0, reason: "Kelembapan terasa biasa saja." },
  muggy: { score: 10, reason: "Udara pengap menandakan kelembapan tinggi." },
  "very-muggy": { score: 16, reason: "Udara sangat pengap adalah bahan bakar awan hujan." },
};

const SIGN_SCORES = {
  anvil: { score: 18, reason: "Puncak awan menyebar seperti landasan." },
  scud: { score: 15, reason: "Awan rendah gelap bergerak cepat di bawah awan utama." },
  virga: { score: 10, reason: "Ada tirai hujan yang menggantung dari awan." },
  halo: { score: 5, reason: "Matahari atau bulan tampak berhalo di balik lapisan awan tipis." },
  thunder: { score: 30, reason: "Guntur terdengar, awan petir sudah aktif." },
};

function addScore(parts, entry) {
  if (!entry) return;
  parts.score += entry.score;
  parts.reasons.push(entry.reason);
}

function windScore(speed) {
  const value = Number(speed) || 0;
  if (value >= 50) return { score: 16, reason: "Angin sangat kencang, waspadai embusan dan benda beterbangan." };
  if (value >= 39) return { score: 12, reason: "Angin kencang dapat membawa awan hujan mendekat dengan cepat." };
  if (value >= 29) return { score: 9, reason: "Angin cukup kencang, pohon kecil mulai bergoyang." };
  if (value >= 20) return { score: 6, reason: "Angin sedang, cabang kecil bergoyang." };
  if (value >= 12) return { score: 3, reason: "Angin terasa jelas di daun dan ranting." };
  return { score: 0, reason: "Angin permukaan relatif pelan." };
}

export function scoreObservation(input = {}) {
  const parts = { score: 0, reasons: [] };

  addScore(parts, CLOUD_SCORES[input.cloudType] || CLOUD_SCORES["cumulus-small"]);
  addScore(parts, GROWTH_SCORES[input.growth] || GROWTH_SCORES.stable);
  addScore(parts, DARKNESS_SCORES[input.darkness] || DARKNESS_SCORES.light);
  addScore(parts, windScore(input.windSpeed));
  addScore(parts, WIND_SHIFT_SCORES[input.windShift] || WIND_SHIFT_SCORES.steady);
  addScore(parts, HUMIDITY_SCORES[input.humidity] || HUMIDITY_SCORES.normal);

  for (const sign of input.signs || []) {
    addScore(parts, SIGN_SCORES[sign]);
  }

  const score = Math.max(0, Math.min(100, Math.round(parts.score)));
  let verdict;
  let advice;

  if (score >= 75) {
    verdict = "Siap-siap hujan";
    advice = "Hujan atau petir mungkin sudah dekat. Cari tempat aman dan jangan berteduh di bawah pohon.";
  } else if (score >= 50) {
    verdict = "Pantau ketat";
    advice = "Tanda hujan cukup kuat. Siapkan jas hujan dan cek lagi langit dalam 15-30 menit.";
  } else if (score >= 25) {
    verdict = "Ada potensi";
    advice = "Belum tentu hujan, tetapi awan sedang punya bahan untuk berkembang.";
  } else {
    verdict = "Cenderung aman";
    advice = "Tanda hujan masih lemah. Tetap pantau perubahan awan, terutama siang sampai sore.";
  }

  return { score, verdict, advice, reasons: parts.reasons };
}
