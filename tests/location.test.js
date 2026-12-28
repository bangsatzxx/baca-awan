import test from "node:test";
import assert from "node:assert/strict";
import {
  PRESET_LOCATIONS,
  locationFromGeocodingResult,
  normalizeLocation,
  summarizeWeather,
  weatherUrl,
  windDirectionLabel,
} from "../src/location.js";

test("preset memuat Bakti Jaya dan Susukan", () => {
  assert.ok(PRESET_LOCATIONS.some((location) => location.id === "bakti-jaya"));
  assert.ok(PRESET_LOCATIONS.some((location) => location.id === "susukan"));
});

test("koordinat tidak valid ditolak", () => {
  assert.equal(normalizeLocation({ latitude: 100, longitude: 106 }), null);
  assert.equal(normalizeLocation({ latitude: -6, longitude: 200 }), null);
});

test("hasil geocoding diubah jadi lokasi aplikasi", () => {
  const location = locationFromGeocodingResult({
    id: 123,
    name: "Purwokerto",
    admin2: "Banyumas",
    admin1: "Jawa Tengah",
    country: "Indonesia",
    latitude: -7.424,
    longitude: 109.239,
    timezone: "Asia/Jakarta",
  });

  assert.equal(location.name, "Purwokerto");
  assert.equal(location.region, "Banyumas, Jawa Tengah, Indonesia");
  assert.match(weatherUrl(location), /latitude=-7.424/);
});

test("ringkasan cuaca mengambil peluang hujan tertinggi tiga jam ke depan", () => {
  const summary = summarizeWeather({
    timezone: "Asia/Jakarta",
    current: {
      time: "2026-12-28T17:05",
      temperature_2m: 30.5,
      relative_humidity_2m: 72,
      precipitation: 0,
      wind_speed_10m: 18,
      wind_direction_10m: 270,
    },
    hourly: {
      time: ["2026-12-28T17:00", "2026-12-28T18:00", "2026-12-28T19:00", "2026-12-28T20:00"],
      precipitation_probability: [10, 45, 30, 80],
    },
  });

  assert.equal(summary.rainChanceNext3Hours, 80);
  assert.equal(windDirectionLabel(summary.windDirection), "Barat");
});
