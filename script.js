
const els = {
  input: document.getElementById("cityInput"),
  searchBtn: document.getElementById("searchBtn"),
  locBtn: document.getElementById("locBtn"),
  historyDropdown: document.getElementById("historyDropdown"),
  errorMsg: document.getElementById("errorMsg"),
  loading: document.getElementById("loading"),
  card: document.getElementById("weatherCard"),
  empty: document.getElementById("emptyState"),
  bgLayer: document.getElementById("bgLayer"),
  themeToggle: document.getElementById("themeToggle"),
  themeIcon: document.getElementById("themeIcon"),

  cityName: document.getElementById("cityName"),
  dateTime: document.getElementById("dateTime"),
  weatherIcon: document.getElementById("weatherIcon"),
  temperature: document.getElementById("temperature"),
  description: document.getElementById("description"),
  feelsLike: document.getElementById("feelsLike"),
  weatherTip: document.getElementById("weatherTip"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  pressure: document.getElementById("pressure"),
  visibility: document.getElementById("visibility"),
  sunrise: document.getElementById("sunrise"),
  sunset: document.getElementById("sunset"),
  hourlyRow: document.getElementById("hourlyRow"),
  dailyRow: document.getElementById("dailyRow"),
};

const HISTORY_KEY = "skylight_history";
const THEME_KEY = "skylight_theme";
const MAX_HISTORY = 6;

function applyTheme(theme){
  document.documentElement.setAttribute("data-theme", theme);
  els.themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem(THEME_KEY, theme);
}
function initTheme(){
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}
els.themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

function getHistory(){
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch(e){ return []; }
}
function saveHistory(name){
  let history = getHistory().filter(h => h.toLowerCase() !== name.toLowerCase());
  history.unshift(name);
  history = history.slice(0, MAX_HISTORY);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}
function removeHistoryItem(name){
  const history = getHistory().filter(h => h !== name);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}
function renderHistory(){
  const history = getHistory();
  if (history.length === 0){
    els.historyDropdown.classList.add("hidden");
    els.historyDropdown.innerHTML = "";
    return;
  }
  els.historyDropdown.innerHTML = history.map(name => `
    <div class="history-item" data-city="${name}">
      <span>🕑 ${name}</span>
      <span class="remove-btn" data-remove="${name}">✕</span>
    </div>
  `).join("") + `<div class="history-clear" id="clearHistory">Clear search history</div>`;

  els.historyDropdown.querySelectorAll(".history-item").forEach(item => {
    item.addEventListener("click", (e) => {
      if (e.target.dataset.remove) return;
      els.input.value = item.dataset.city;
      els.historyDropdown.classList.add("hidden");
      fetchByCity(item.dataset.city);
    });
  });
  els.historyDropdown.querySelectorAll(".remove-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeHistoryItem(btn.dataset.remove);
    });
  });
  const clearBtn = document.getElementById("clearHistory");
  if (clearBtn){
    clearBtn.addEventListener("click", () => {
      localStorage.removeItem(HISTORY_KEY);
      renderHistory();
    });
  }
}
els.input.addEventListener("focus", () => {
  renderHistory();
  if (getHistory().length) els.historyDropdown.classList.remove("hidden");
});
document.addEventListener("click", (e) => {
  if (!els.historyDropdown.contains(e.target) && e.target !== els.input){
    els.historyDropdown.classList.add("hidden");
  }
});

function showLoading(){
  els.loading.classList.remove("hidden");
  els.card.classList.add("hidden");
  els.errorMsg.classList.add("hidden");
  els.empty.classList.add("hidden");
}
function showError(msg){
  els.loading.classList.add("hidden");
  els.card.classList.add("hidden");
  els.empty.classList.add("hidden");
  els.errorMsg.textContent = msg;
  els.errorMsg.classList.remove("hidden");
}
function showCard(){
  els.loading.classList.add("hidden");
  els.errorMsg.classList.add("hidden");
  els.empty.classList.add("hidden");
  els.card.classList.remove("hidden");
}

function getWeatherTip(main, temp){
  const m = main.toLowerCase();
  if (m.includes("thunderstorm")) return "⚡ Thunderstorms expected — stay indoors and avoid open areas.";
  if (m.includes("rain") || m.includes("drizzle")) return "☔ Rain expected — carry an umbrella or raincoat.";
  if (m.includes("snow")) return "❄️ Snowy conditions — dress warmly and watch for slippery roads.";
  if (m.includes("mist") || m.includes("fog") || m.includes("haze")) return "🌫️ Low visibility — drive carefully and use fog lights if needed.";
  if (m.includes("clear") && temp >= 32) return "🥵 Hot and sunny — stay hydrated and wear sunscreen.";
  if (m.includes("clear")) return "🌞 Clear skies — a great day to be outside.";
  if (m.includes("clouds")) return "☁️ Cloudy skies — comfortable conditions for outdoor plans.";
  if (temp <= 5) return "🧥 Cold out there — bundle up before heading out.";
  return "🌤️ Check back later for any changes in conditions.";
}

function getBgClass(main, isDay){
  const m = main.toLowerCase();
  const time = isDay ? "day" : "night";
  if (m.includes("thunderstorm")) return `thunder-${time}`;
  if (m.includes("rain") || m.includes("drizzle")) return `rain-${time}`;
  if (m.includes("snow")) return `snow-${time}`;
  if (m.includes("mist") || m.includes("fog") || m.includes("haze") || m.includes("smoke")) return `mist-${time}`;
  if (m.includes("clouds")) return `clouds-${time}`;
  return `clear-${time}`;
}

function formatTime(unixSeconds, timezoneOffsetSeconds){
  const date = new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
  let h = date.getUTCHours();
  const m = date.getUTCMinutes().toString().padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}
function formatHour(unixSeconds, timezoneOffsetSeconds){
  const date = new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
  let h = date.getUTCHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}${ampm}`;
}
function formatDay(unixSeconds, timezoneOffsetSeconds){
  const date = new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
  return date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

function renderCurrent(data){
  const isDay = data.weather[0].icon.includes("d");
  const main = data.weather[0].main;

  els.cityName.textContent = `${data.name}, ${data.sys.country}`;
  els.dateTime.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "short", day: "numeric"
  });
  els.weatherIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
  els.weatherIcon.alt = data.weather[0].description;
  els.temperature.textContent = `${Math.round(data.main.temp)}°C`;
  els.description.textContent = data.weather[0].description;
  els.feelsLike.textContent = `Feels like ${Math.round(data.main.feels_like)}°C`;
  els.weatherTip.textContent = getWeatherTip(main, data.main.temp);

  els.humidity.textContent = `${data.main.humidity}%`;
  els.wind.textContent = `${data.wind.speed} m/s`;
  els.pressure.textContent = `${data.main.pressure} hPa`;
  els.visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
  els.sunrise.textContent = formatTime(data.sys.sunrise, data.timezone);
  els.sunset.textContent = formatTime(data.sys.sunset, data.timezone);

  const bgClass = getBgClass(main, isDay);
  els.bgLayer.className = "bg-layer " + bgClass;
}

function renderHourly(forecastData){
  const items = forecastData.list.slice(0, 8);
  els.hourlyRow.innerHTML = items.map(item => `
    <div class="hour-card">
      <div class="h-time">${formatHour(item.dt, forecastData.city.timezone)}</div>
      <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="${item.weather[0].description}">
      <div class="h-temp">${Math.round(item.main.temp)}°</div>
    </div>
  `).join("");
}

function renderDaily(forecastData){
  const byDay = {};
  forecastData.list.forEach(item => {
    const dayKey = new Date((item.dt + forecastData.city.timezone) * 1000).toISOString().slice(0, 10);
    if (!byDay[dayKey]) byDay[dayKey] = [];
    byDay[dayKey].push(item);
  });

  const days = Object.keys(byDay).slice(0, 5);
  els.dailyRow.innerHTML = days.map(dayKey => {
    const entries = byDay[dayKey];
    const midday = entries.reduce((closest, e) => {
      const hour = new Date((e.dt + forecastData.city.timezone) * 1000).getUTCHours();
      return Math.abs(hour - 13) < Math.abs(new Date((closest.dt + forecastData.city.timezone) * 1000).getUTCHours() - 13) ? e : closest;
    }, entries[0]);
    const temps = entries.map(e => e.main.temp);
    const max = Math.round(Math.max(...temps));
    const min = Math.round(Math.min(...temps));
    return `
      <div class="day-card">
        <div class="d-day">${formatDay(midday.dt, forecastData.city.timezone)}</div>
        <img src="https://openweathermap.org/img/wn/${midday.weather[0].icon}.png" alt="${midday.weather[0].description}">
        <div class="d-temp">${max}° / ${min}°</div>
      </div>
    `;
  }).join("");
}

async function fetchAndRender(params){
  showLoading();
  try{
    const query = new URLSearchParams(params).toString();
    const [weatherRes, forecastRes] = await Promise.all([
      fetch(`/api/weather?${query}`),
      fetch(`/api/forecast?${query}`)
    ]);
    const weatherData = await weatherRes.json();
    const forecastData = await forecastRes.json();

    if (String(weatherData.cod) === "404"){
      showError("City not found! Try again.");
      return;
    }
    if (String(weatherData.cod) !== "200"){
      showError(weatherData.message || "Could not fetch weather data.");
      return;
    }

    renderCurrent(weatherData);
    renderHourly(forecastData);
    renderDaily(forecastData);
    showCard();
    saveHistory(`${weatherData.name}, ${weatherData.sys.country}`);
  } catch(err){
    console.error("Error fetching weather data:", err);
    showError("Error fetching weather data. Please try again.");
  }
}

function fetchByCity(city){
  if (!city || !city.trim()) return;
  fetchAndRender({ city: city.trim() });
}

function fetchByLocation(){
  if (!navigator.geolocation){
    showError("Geolocation is not supported by your browser.");
    return;
  }
  showLoading();
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      fetchAndRender({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    },
    () => {
      showError("Could not access your location. Please allow location access or search a city.");
    }
  );
}

els.searchBtn.addEventListener("click", () => fetchByCity(els.input.value));
els.input.addEventListener("keypress", (e) => {
  if (e.key === "Enter") fetchByCity(els.input.value);
});
els.locBtn.addEventListener("click", fetchByLocation);

initTheme();
renderHistory();