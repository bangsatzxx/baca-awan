import { scoreObservation } from "./scoring.js";
import {
  PRESET_LOCATIONS,
  geocodingUrl,
  locationFromGeocodingResult,
  normalizeLocation,
  summarizeWeather,
  weatherUrl,
  windDirectionLabel,
} from "./location.js";

const form = document.querySelector("#observation-form");
const scoreEl = document.querySelector("#score");
const meterEl = document.querySelector("#meter-fill");
const verdictEl = document.querySelector("#verdict");
const adviceEl = document.querySelector("#advice");
const reasonsEl = document.querySelector("#reasons");
const windInput = document.querySelector("#wind-speed");
const windOutput = document.querySelector("#wind-output");
const windGuide = document.querySelector("#wind-guide");
const historyList = document.querySelector("#history-list");
const scheduleList = document.querySelector("#schedule-list");
const locationPreset = document.querySelector("#location-preset");
const locationSearch = document.querySelector("#location-search");
const locationSearchButton = document.querySelector("#location-search-button");
const locationResults = document.querySelector("#location-results");
const locationStatus = document.querySelector("#location-status");
const selectedLocationEl = document.querySelector("#selected-location");
const selectedRegionEl = document.querySelector("#selected-region");
const selectedCoordinatesEl = document.querySelector("#selected-coordinates");
const locationEyebrow = document.querySelector("#location-eyebrow");
const weatherSupport = document.querySelector("#weather-support");

const HISTORY_KEY = "baca-awan-history";
const SCHEDULE_KEY = "baca-awan-schedule";
const LOCATION_KEY = "baca-awan-location";
const scheduleTimes = ["09.00", "11.00", "13.00", "15.00"];

let selectedLocation = loadLocation();
let weatherRequest = null;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function loadLocation() {
  try {
    return normalizeLocation(JSON.parse(localStorage.getItem(LOCATION_KEY))) || PRESET_LOCATIONS[0];
  } catch {
    return PRESET_LOCATIONS[0];
  }
}

function windDescription(speed) {
  if (speed < 6) return "Asap naik hampir vertikal, daun nyaris diam.";
  if (speed < 12) return "Daun bergerak dan angin terasa di wajah.";
  if (speed < 20) return "Daun dan ranting kecil bergerak terus.";
  if (speed < 29) return "Cabang kecil bergoyang, debu mulai beterbangan.";
  if (speed < 39) return "Pohon kecil bergoyang, payung mulai susah dikendalikan.";
  if (speed < 50) return "Cabang besar bergerak dan suara angin terdengar jelas.";
  return "Pohon besar bergoyang, berjalan melawan angin terasa berat.";
}

function readForm() {
  const data = new FormData(form);
  return {
    cloudType: data.get("cloudType"),
    growth: data.get("growth"),
    darkness: data.get("darkness"),
    windSpeed: Number(data.get("windSpeed")),
    windDirection: data.get("windDirection"),
    windShift: data.get("windShift"),
    humidity: data.get("humidity"),
    signs: data.getAll("signs"),
  };
}

function renderResult() {
  const input = readForm();
  const result = scoreObservation(input);
  scoreEl.textContent = result.score;
  meterEl.style.width = `${result.score}%`;
  verdictEl.textContent = result.verdict;
  adviceEl.textContent = result.advice;
  reasonsEl.innerHTML = result.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("");
  windOutput.textContent = `${input.windSpeed} km/jam`;
  windGuide.textContent = windDescription(input.windSpeed);
  return { input, result };
}

function renderLocationOptions() {
  locationPreset.innerHTML = "";
  for (const location of PRESET_LOCATIONS) {
    const option = document.createElement("option");
    option.value = location.id;
    option.textContent = location.name;
    locationPreset.append(option);
  }

  if (!PRESET_LOCATIONS.some((location) => location.id === selectedLocation.id)) {
    const option = document.createElement("option");
    option.value = selectedLocation.id;
    option.textContent = selectedLocation.name;
    locationPreset.append(option);
  }
  locationPreset.value = selectedLocation.id;
}

function renderSelectedLocation() {
  selectedLocationEl.textContent = selectedLocation.name;
  selectedRegionEl.textContent = selectedLocation.region || "Lokasi pilihan";
  selectedCoordinatesEl.textContent =
    `${selectedLocation.latitude.toFixed(3)}, ${selectedLocation.longitude.toFixed(3)}`;
  locationEyebrow.textContent = `Nowcasting buat ${selectedLocation.name}`;
  renderLocationOptions();
  updateClock();
}

function formatValue(value, unit, digits = 0) {
  return Number.isFinite(value) ? `${value.toFixed(digits)}${unit}` : "-";
}

async function loadWeatherSupport() {
  weatherRequest?.abort();
  weatherRequest = new AbortController();
  weatherSupport.textContent = "Memuat data cuaca pendukung...";

  try {
    const response = await fetch(weatherUrl(selectedLocation), {
      signal: weatherRequest.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const weather = summarizeWeather(data);
    if (weather.timezone) selectedLocation = { ...selectedLocation, timezone: weather.timezone };
    localStorage.setItem(LOCATION_KEY, JSON.stringify(selectedLocation));
    updateClock();

    const stats = [
      [formatValue(weather.temperature, "°C", 1), "Suhu sekarang"],
      [formatValue(weather.humidity, "%"), "Kelembapan"],
      [
        Number.isFinite(weather.windSpeed)
          ? `${Math.round(weather.windSpeed)} km/jam`
          : "-",
        `Angin dari ${windDirectionLabel(weather.windDirection).toLowerCase()}`,
      ],
      [formatValue(weather.rainChanceNext3Hours, "%"), "Peluang hujan maks. 3 jam"],
    ];

    weatherSupport.innerHTML = stats
      .map(
        ([value, label]) => `
          <div class="weather-stat">
            <strong>${escapeHtml(value)}</strong>
            <span>${escapeHtml(label)}</span>
          </div>`,
      )
      .join("");
  } catch (error) {
    if (error.name === "AbortError") return;
    weatherSupport.textContent =
      "Data cuaca pendukung lagi tidak bisa dimuat. Skor dari pengamatan awan tetap bisa dipakai.";
  }
}

function setLocation(location, status = "") {
  const normalized = normalizeLocation(location);
  if (!normalized) {
    locationStatus.textContent = "Koordinat lokasinya tidak valid.";
    return;
  }
  selectedLocation = normalized;
  localStorage.setItem(LOCATION_KEY, JSON.stringify(selectedLocation));
  locationResults.innerHTML = "";
  locationStatus.textContent = status;
  renderSelectedLocation();
  loadWeatherSupport();
}

async function searchLocation() {
  const query = locationSearch.value.trim();
  if (query.length < 2) {
    locationStatus.textContent = "Tulis minimal dua huruf nama lokasinya.";
    return;
  }

  locationStatus.textContent = `Mencari ${query}...`;
  locationResults.innerHTML = "";

  try {
    const response = await fetch(geocodingUrl(query));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const results = (data.results || [])
      .map(locationFromGeocodingResult)
      .filter(Boolean);

    if (!results.length) {
      locationStatus.textContent = "Lokasinya tidak ketemu. Coba nama kota atau kecamatan lain.";
      return;
    }

    locationStatus.textContent = "Pilih hasil yang paling dekat dengan lokasi pengamatanmu.";
    for (const location of results) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "location-result";

      const name = document.createElement("strong");
      name.textContent = location.name;
      const region = document.createElement("small");
      region.textContent = location.region || `${location.latitude}, ${location.longitude}`;
      button.append(name, region);
      button.addEventListener("click", () => {
        locationSearch.value = location.name;
        setLocation(location, `Lokasi diganti ke ${location.name}.`);
      });
      locationResults.append(button);
    }
  } catch {
    locationStatus.textContent = "Pencarian lokasi gagal. Cek koneksi lalu coba lagi.";
  }
}

function useGps() {
  if (!navigator.geolocation) {
    locationStatus.textContent = "Browser ini tidak mendukung GPS.";
    return;
  }

  locationStatus.textContent = "Meminta izin lokasi...";
  navigator.geolocation.getCurrentPosition(
    (position) => {
      setLocation(
        {
          id: "gps",
          name: "Lokasi GPS saya",
          region: "Berdasarkan posisi perangkat",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta",
        },
        "Lokasi GPS berhasil dipakai.",
      );
    },
    () => {
      locationStatus.textContent =
        "GPS tidak bisa dipakai. Izinkan akses lokasi di browser, atau pilih lokasi manual.";
    },
    { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
  );
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function renderHistory() {
  const history = loadHistory();
  if (!history.length) {
    historyList.innerHTML = '<p class="empty">Belum ada pengamatan tersimpan.</p>';
    return;
  }
  historyList.innerHTML = history
    .map(
      (item) => `
        <article class="history-item">
          <div>
            <strong>${escapeHtml(item.verdict)}</strong><br />
            <small>${escapeHtml(item.locationName || "Bakti Jaya, Setu")} · ${escapeHtml(item.time)} · angin ${escapeHtml(item.windSpeed)} km/jam dari ${escapeHtml(String(item.windDirection).toLowerCase())}</small>
          </div>
          <strong>${escapeHtml(item.score)}/100</strong>
        </article>`,
    )
    .join("");
}

function renderSchedule() {
  let done = {};
  try {
    done = JSON.parse(localStorage.getItem(SCHEDULE_KEY)) || {};
  } catch {
    done = {};
  }
  scheduleList.innerHTML = scheduleTimes
    .map(
      (time) => `
        <label>
          <input type="checkbox" data-time="${time}" ${done[time] ? "checked" : ""} />
          ${time} WIB
        </label>`,
    )
    .join("");

  scheduleList.querySelectorAll("input").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      done[checkbox.dataset.time] = checkbox.checked;
      localStorage.setItem(SCHEDULE_KEY, JSON.stringify(done));
    });
  });
}

function updateClock() {
  const now = new Date();
  const timeZone = selectedLocation.timezone || "Asia/Jakarta";
  try {
    const parts = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
      timeZoneName: "short",
    }).formatToParts(now);
    const hour = parts.find((part) => part.type === "hour")?.value || "--";
    const minute = parts.find((part) => part.type === "minute")?.value || "--";
    const zone = parts.find((part) => part.type === "timeZoneName")?.value || "WIB";
    document.querySelector("#clock").textContent = `${hour}.${minute} ${zone}`;
  } catch {
    document.querySelector("#clock").textContent = "--.-- WIB";
  }
}

form.addEventListener("input", renderResult);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { input, result } = renderResult();
  const history = loadHistory();
  history.unshift({
    ...result,
    locationName: selectedLocation.name,
    windSpeed: input.windSpeed,
    windDirection: input.windDirection,
    time: new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: selectedLocation.timezone || "Asia/Jakarta",
    }).format(new Date()),
  });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
  renderHistory();
});

locationPreset.addEventListener("change", () => {
  const location = PRESET_LOCATIONS.find((item) => item.id === locationPreset.value);
  if (location) setLocation(location, `Lokasi diganti ke ${location.name}.`);
});
locationSearchButton.addEventListener("click", searchLocation);
locationSearch.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    searchLocation();
  }
});
document.querySelector("#use-gps").addEventListener("click", useGps);
document.querySelector("#clear-history").addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

renderSelectedLocation();
renderResult();
renderHistory();
renderSchedule();
loadWeatherSupport();
setInterval(updateClock, 30_000);
