// Weather App — Enhanced Version
// Uses OpenWeather current weather API
// https://openweathermap.org/current

// 👉 Put your REAL API key here:
const API_KEY = "fd1511e2941dc8d991532e25c3b32970";
const BASE = "https://api.openweathermap.org/data/2.5/weather";

const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const resultEl = $("result");

// ---------- Units (°C / °F) ----------
let unit = localStorage.getItem("unit") || "metric"; // "metric" or "imperial"
const cBtn = $("celsiusBtn");
const fBtn = $("fahrenheitBtn");

function applyUnitButtons() {
  if (unit === "metric") {
    cBtn.classList.add("active");
    fBtn.classList.remove("active");
  } else {
    fBtn.classList.add("active");
    cBtn.classList.remove("active");
  }
}

cBtn.addEventListener("click", () => {
  unit = "metric";
  localStorage.setItem("unit", unit);
  applyUnitButtons();
});

fBtn.addEventListener("click", () => {
  unit = "imperial";
  localStorage.setItem("unit", unit);
  applyUnitButtons();
});

applyUnitButtons();

// ---------- Recent Cities ----------
let recentCities =
  (JSON.parse(localStorage.getItem("recentCities") || "[]") || []).filter(
    (c) => typeof c === "string" && c.trim() !== ""
  );

function saveRecent(city) {
  city = (city || "").trim();
  if (!city) return;

  // newest first, remove duplicates, max 5
  recentCities = [
    city,
    ...recentCities.filter(
      (c) => c.toLowerCase() !== city.toLowerCase()
    ),
  ].slice(0, 5);

  localStorage.setItem("recentCities", JSON.stringify(recentCities));
  renderRecent();
}

function renderRecent() {
  const section = $("recent");
  const container = $("recentList");
  container.innerHTML = "";

  if (!recentCities.length) {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");

  recentCities.forEach((city) => {
    const btn = document.createElement("button");
    btn.textContent = city;
    btn.className = "recent-chip";
    btn.onclick = () => fetchByCity(city);
    container.appendChild(btn);
  });
}

renderRecent();

const clearRecentBtn = $("clearRecentBtn");
clearRecentBtn.addEventListener("click", () => {
  recentCities = [];
  localStorage.removeItem("recentCities");
  renderRecent();
});

// ---------- Helpers ----------
function setStatus(msg) {
  statusEl.textContent = msg;
}
function clearStatus() {
  statusEl.textContent = "";
}
function showCard() {
  resultEl.classList.remove("hidden");
}
function hideCard() {
  resultEl.classList.add("hidden");
}

function formatTemp(value) {
  if (value == null) return "--";
  const suffix = unit === "metric" ? "°C" : "°F";
  return `${value.toFixed(1)} ${suffix}`;
}

function formatTimeFromUnix(unix, timezoneOffsetSec) {
  if (!unix) return "--";
  const date = new Date((unix + timezoneOffsetSec) * 1000);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ---------- Fetch by City ----------
async function fetchByCity(city) {
  if (!API_KEY || API_KEY === "YOUR_API_KEY_HERE") {
    setStatus("⚠️ Set your API key in app.js");
    return;
  }

  setStatus("Loading…");
  hideCard();

  try {
    const url = `${BASE}?q=${encodeURIComponent(
      city
    )}&appid=${API_KEY}&units=${unit}`;
    const res = await fetch(url);

    if (!res.ok) {
      const text = await res.text();
      console.error("API error:", res.status, text);
      throw new Error(res.status);
    }

    const data = await res.json();
    render(data);
    saveRecent(city);
    clearStatus();
  } catch (err) {
    console.error("Fetch error:", err);
    setStatus(
      "❌ Could not fetch weather. Check the city name or try again."
    );
  }
}

// ---------- Fetch by Coordinates ----------
async function fetchByCoords(lat, lon) {
  if (!API_KEY || API_KEY === "YOUR_API_KEY_HERE") {
    setStatus("⚠️ Set your API key in app.js");
    return;
  }

  setStatus("Loading…");
  hideCard();

  try {
    const url = `${BASE}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}`;
    const res = await fetch(url);

    if (!res.ok) {
      const text = await res.text();
      console.error("API error:", res.status, text);
      throw new Error(res.status);
    }

    const data = await res.json();
    render(data);
    saveRecent(data.name || "My Location");
    clearStatus();
  } catch (err) {
    console.error("Fetch error:", err);
    setStatus("❌ Could not fetch weather for your location.");
  }
}

// ---------- Render UI ----------
function render(data) {
  const main = data.main || {};
  const weather = (data.weather && data.weather[0]) || {};
  const wind = data.wind || {};
  const clouds = data.clouds || {};
  const sys = data.sys || {};
  const timezone = data.timezone || 0;

  $("cityName").textContent = data.name || "—";
  $("desc").textContent = (weather.description || "—").toUpperCase();

  $("temp").textContent =
    main.temp != null ? formatTemp(main.temp) : "--";
  $("feelsLike").textContent =
    main.feels_like != null ? formatTemp(main.feels_like) : "--";
  $("humidity").textContent =
    main.humidity != null ? `${main.humidity} %` : "--";
  $("wind").textContent =
    wind.speed != null ? `${wind.speed} m/s` : "--";
  $("pressure").textContent =
    main.pressure != null ? `${main.pressure} hPa` : "--";
  $("clouds").textContent =
    clouds.all != null ? `${clouds.all} %` : "--";

  $("sunrise").textContent = formatTimeFromUnix(sys.sunrise, timezone);
  $("sunset").textContent = formatTimeFromUnix(sys.sunset, timezone);

  $("icon").src = `https://openweathermap.org/img/wn/${
    weather.icon || "01d"
  }@2x.png`;
  $("updated").textContent =
    "Updated: " + new Date().toLocaleString();

  showCard();
}

// ---------- Event Listeners ----------
$("searchBtn").addEventListener("click", () => {
  const city = $("city").value.trim();
  if (!city) return setStatus("Type a city name first.");
  fetchByCity(city);
});

$("city").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    $("searchBtn").click();
  }
});

$("locBtn").addEventListener("click", () => {
  if (!navigator.geolocation)
    return setStatus("Geolocation not supported in this browser.");

  navigator.geolocation.getCurrentPosition(
    (pos) =>
      fetchByCoords(pos.coords.latitude, pos.coords.longitude),
    (err) => setStatus("Location denied: " + err.message)
  );
});
