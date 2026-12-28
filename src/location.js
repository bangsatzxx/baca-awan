export const PRESET_LOCATIONS = [
  {
    id: "bakti-jaya",
    name: "Bakti Jaya, Setu",
    region: "Tangerang Selatan, Banten",
    latitude: -6.424,
    longitude: 106.682,
    timezone: "Asia/Jakarta",
  },
  {
    id: "susukan",
    name: "Susukan, Banjarnegara",
    region: "Jawa Tengah",
    latitude: -7.472,
    longitude: 109.416,
    timezone: "Asia/Jakarta",
  },
  {
    id: "jakarta",
    name: "Jakarta",
    region: "DKI Jakarta",
    latitude: -6.2088,
    longitude: 106.8456,
    timezone: "Asia/Jakarta",
  },
  {
    id: "bandung",
    name: "Bandung",
    region: "Jawa Barat",
    latitude: -6.9175,
    longitude: 107.6191,
    timezone: "Asia/Jakarta",
  },
  {
    id: "semarang",
    name: "Semarang",
    region: "Jawa Tengah",
    latitude: -6.9667,
    longitude: 110.4167,
    timezone: "Asia/Jakarta",
  },
  {
    id: "yogyakarta",
    name: "Yogyakarta",
    region: "DI Yogyakarta",
    latitude: -7.7956,
    longitude: 110.3695,
    timezone: "Asia/Jakarta",
  },
  {
    id: "surabaya",
    name: "Surabaya",
    region: "Jawa Timur",
    latitude: -7.2575,
    longitude: 112.7521,
    timezone: "Asia/Jakarta",
  },
];

export function normalizeLocation(location) {
  if (!location) return null;
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) return null;
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null;

  return {
    id: String(location.id || `custom-${latitude.toFixed(4)}-${longitude.toFixed(4)}`),
    name: String(location.name || "Lokasi pilihan"),
    region: String(location.region || ""),
    latitude,
    longitude,
    timezone: String(location.timezone || "Asia/Jakarta"),
  };
}

export function geocodingUrl(query) {
  const params = new URLSearchParams({
    name: query,
    count: "6",
    language: "id",
    format: "json",
  });
  return `https://geocoding-api.open-meteo.com/v1/search?${params}`;
}

export function weatherUrl(location) {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
    hourly: "precipitation_probability,precipitation",
    forecast_days: "2",
    timezone: "auto",
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

export function locationFromGeocodingResult(result) {
  const regionParts = [result.admin2, result.admin1, result.country].filter(Boolean);
  return normalizeLocation({
    id: `geo-${result.id}`,
    name: result.name,
    region: [...new Set(regionParts)].join(", "),
    latitude: result.latitude,
    longitude: result.longitude,
    timezone: result.timezone,
  });
}

export function summarizeWeather(data) {
  const current = data?.current || {};
  const hourly = data?.hourly || {};
  const times = hourly.time || [];
  const probabilities = hourly.precipitation_probability || [];
  const currentTime = current.time || "";
  let startIndex = times.findIndex((time) => time >= currentTime.slice(0, 13));
  if (startIndex < 0) startIndex = 0;

  const nextProbabilities = probabilities
    .slice(startIndex, startIndex + 4)
    .filter((value) => Number.isFinite(value));

  return {
    timezone: data?.timezone || "Asia/Jakarta",
    temperature: Number.isFinite(current.temperature_2m) ? current.temperature_2m : null,
    humidity: Number.isFinite(current.relative_humidity_2m)
      ? current.relative_humidity_2m
      : null,
    precipitation: Number.isFinite(current.precipitation) ? current.precipitation : null,
    windSpeed: Number.isFinite(current.wind_speed_10m) ? current.wind_speed_10m : null,
    windDirection: Number.isFinite(current.wind_direction_10m)
      ? current.wind_direction_10m
      : null,
    rainChanceNext3Hours: nextProbabilities.length
      ? Math.max(...nextProbabilities)
      : null,
  };
}

export function windDirectionLabel(degrees) {
  if (!Number.isFinite(degrees)) return "-";
  const labels = [
    "Utara",
    "Timur laut",
    "Timur",
    "Tenggara",
    "Selatan",
    "Barat daya",
    "Barat",
    "Barat laut",
  ];
  return labels[Math.round(((degrees % 360) + 360) % 360 / 45) % 8];
}
