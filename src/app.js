import { scoreObservation } from "./scoring.js";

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

const HISTORY_KEY = "baca-awan-history";
const SCHEDULE_KEY = "baca-awan-schedule";
const scheduleTimes = ["09.00", "11.00", "13.00", "15.00"];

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
  reasonsEl.innerHTML = result.reasons.map((reason) => `<li>${reason}</li>`).join("");
  windOutput.textContent = `${input.windSpeed} km/jam`;
  windGuide.textContent = windDescription(input.windSpeed);
  return { input, result };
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
            <strong>${item.verdict}</strong><br />
            <small>${item.time} · angin ${item.windSpeed} km/jam dari ${item.windDirection.toLowerCase()}</small>
          </div>
          <strong>${item.score}/100</strong>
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
  const time = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(now);
  document.querySelector("#clock").textContent = `${time} WIB`;
}

form.addEventListener("input", renderResult);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { input, result } = renderResult();
  const history = loadHistory();
  history.unshift({
    ...result,
    windSpeed: input.windSpeed,
    windDirection: input.windDirection,
    time: new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date()),
  });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
  renderHistory();
});

document.querySelector("#clear-history").addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

updateClock();
setInterval(updateClock, 30_000);
renderResult();
renderHistory();
renderSchedule();
