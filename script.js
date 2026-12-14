
const API_KEY = "YOUR_OPENWEATHER_API_KEY";

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const locationBtn = document.getElementById("locationBtn");
const themeBtn = document.getElementById("themeBtn");
const unitBtn = document.getElementById("unitBtn");

const weatherContent = document.getElementById("weatherContent");
const welcomeState = document.getElementById("welcomeState");
const message = document.getElementById("message");

const recentSearches = document.getElementById("recentSearches");

let units = "metric";
let recentCities = loadRecentCities();

function loadRecentCities() {
  try {
    const data = JSON.parse(localStorage.getItem("skyCastRecent"));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveRecentCities() {
  localStorage.setItem("skyCastRecent", JSON.stringify(recentCities));
}

function showMessage(text) {
  message.textContent = text;
}

function showError(text) {
  showMessage("⚠ " + text);
  weatherContent.hidden = true;
  welcomeState.hidden = false;
}

function temperature(value) {
  return Math.round(value) + (units === "metric" ? "°C" : "°F");
}

function windSpeed(value) {
  const speed = units === "metric" ? value * 3.6 : value * 2.237;
  return Math.round(speed) + " km/h";
}

function formatTime(timestamp, timezone) {
  return new Date((timestamp + timezone) * 1000)
    .toISOString()
    .slice(11, 16);
}

function weatherIcon(icon) {
  return `https://openweathermap.org/img/wn/${icon}@2x.png`;
}

function weatherUrl(endpoint, params) {
  const query = new URLSearchParams({
    ...params,
    appid: API_KEY
  });

  return `https://api.openweathermap.org/data/2.5/${endpoint}?${query}`;
}

async function fetchWeather(city) {
  if (!API_KEY || API_KEY === "YOUR_OPENWEATHER_API_KEY") {
    showError("Please add your OpenWeatherMap API key in script.js.");
    return;
  }

  showMessage("Loading weather data...");
  weatherContent.hidden = true;
  welcomeState.hidden = true;

  try {
    const currentResponse = await fetch(weatherUrl("weather", {
      q: city,
      units
    }));

    if (!currentResponse.ok) {
      throw new Error(await getApiError(currentResponse));
    }

    const currentData = await currentResponse.json();

    const forecastResponse = await fetch(weatherUrl("forecast", {
      lat: currentData.coord.lat,
      lon: currentData.coord.lon,
      units
    }));

    if (!forecastResponse.ok) {
      throw new Error(await getApiError(forecastResponse));
    }

    const forecastData = await forecastResponse.json();

    renderCurrentWeather(currentData);
    renderHourlyForecast(forecastData);
    renderDailyForecast(forecastData);

    weatherContent.hidden = false;
    welcomeState.hidden = true;
    showMessage("");

    addRecentCity(currentData.name);
  } catch (error) {
    showError(error.message || "Unable to load weather. Please try again.");
  }
}

async function getApiError(response) {
  try {
    const data = await response.json();

    if (response.status === 401) {
      return "Invalid API key. Check your OpenWeatherMap key.";
    }

    if (response.status === 404) {
      return "City not found. Please check the spelling.";
    }

    return data.message || "Weather service error.";
  } catch {
    return "Weather service error.";
  }
}

function renderCurrentWeather(data) {
  const timezone = data.timezone || 0;

  document.getElementById("cityName").textContent =
    data.name + ", " + data.sys.country;

  document.getElementById("weatherDate").textContent =
    new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

  document.getElementById("weatherIcon").src =
    weatherIcon(data.weather[0].icon);

  document.getElementById("temperature").textContent =
    temperature(data.main.temp);

  document.getElementById("weatherDescription").textContent =
    data.weather[0].description;

  document.getElementById("feelsLike").textContent =
    "Feels like " + temperature(data.main.feels_like);

  document.getElementById("highLow").textContent =
    "H: " + temperature(data.main.temp_max) +
    "  L: " + temperature(data.main.temp_min);

  document.getElementById("humidity").textContent =
    data.main.humidity + "%";

  document.getElementById("wind").textContent =
    windSpeed(data.wind.speed);

  document.getElementById("pressure").textContent =
    data.main.pressure + " hPa";

  document.getElementById("visibility").textContent =
    ((data.visibility || 0) / 1000).toFixed(1) + " km";

  document.getElementById("clouds").textContent =
    data.clouds.all + "%";

  document.getElementById("coordinates").textContent =
    data.coord.lat.toFixed(2) + ", " +
    data.coord.lon.toFixed(2);

  document.getElementById("sunrise").textContent =
    formatTime(data.sys.sunrise, timezone);

  document.getElementById("sunset").textContent =
    formatTime(data.sys.sunset, timezone);
}

function renderHourlyForecast(data) {
  const container = document.getElementById("hourlyForecast");
  container.innerHTML = "";

  data.list.slice(0, 6).forEach(item => {
    const card = document.createElement("div");
    card.className = "hour-card";

    const time = document.createElement("p");
    time.textContent = new Date(item.dt * 1000).toLocaleTimeString(
      "en-IN",
      { hour: "numeric", minute: "2-digit" }
    );

    const icon = document.createElement("img");
    icon.src = weatherIcon(item.weather[0].icon);
    icon.alt = item.weather[0].description;

    const temp = document.createElement("strong");
    temp.textContent = temperature(item.main.temp);

    const description = document.createElement("p");
    description.textContent = item.weather[0].description;

    card.append(time, icon, temp, description);
    container.appendChild(card);
  });
}

function renderDailyForecast(data) {
  const container = document.getElementById("dailyForecast");
  container.innerHTML = "";

  const grouped = {};

  data.list.forEach(item => {
    const date = item.dt_txt.split(" ")[0];

    if (!grouped[date]) {
      grouped[date] = [];
    }

    grouped[date].push(item);
  });

  const days = Object.entries(grouped).slice(0, 5);

  days.forEach(([date, items]) => {
    const temps = items.map(item => item.main.temp);

    const min = Math.min(...temps);
    const max = Math.max(...temps);

    const midday = items.find(item =>
      item.dt_txt.includes("12:00:00")
    ) || items[Math.floor(items.length / 2)];

    const card = document.createElement("div");
    card.className = "day-card";

    const day = document.createElement("h3");
    day.textContent = new Date(date + "T12:00:00").toLocaleDateString(
      "en-IN",
      { weekday: "short", day: "numeric" }
    );

    const icon = document.createElement("img");
    icon.src = weatherIcon(midday.weather[0].icon);
    icon.alt = midday.weather[0].description;

    const description = document.createElement("p");
    description.textContent = midday.weather[0].description;

    const tempsBox = document.createElement("div");
    tempsBox.className = "day-temps";

    const maxTemp = document.createElement("span");
    maxTemp.textContent = temperature(max);

    const minTemp = document.createElement("span");
    minTemp.textContent = temperature(min);

    tempsBox.append(maxTemp, minTemp);
    card.append(day, icon, description, tempsBox);
    container.appendChild(card);
  });
}

function addRecentCity(city) {
  recentCities = recentCities.filter(
    item => item.toLowerCase() !== city.toLowerCase()
  );

  recentCities.unshift(city);
  recentCities = recentCities.slice(0, 5);

  saveRecentCities();
  renderRecentCities();
}

function renderRecentCities() {
  recentSearches.innerHTML = "";

  recentCities.forEach(city => {
    const button = document.createElement("button");
    button.textContent = "📍 " + city;

    button.addEventListener("click", () => {
      cityInput.value = city;
      fetchWeather(city);
    });

    recentSearches.appendChild(button);
  });
}

searchForm.addEventListener("submit", event => {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (!city) {
    showError("Please enter a city name.");
    return;
  }

  fetchWeather(city);
});

locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser.");
    return;
  }

  showMessage("Getting your location...");

  navigator.geolocation.getCurrentPosition(
    async position => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      try {
        const response = await fetch(weatherUrl("weather", {
          lat,
          lon,
          units
        }));

        if (!response.ok) {
          throw new Error(await getApiError(response));
        }

        const currentData = await response.json();

        cityInput.value = currentData.name;
        await fetchWeather(currentData.name);
      } catch (error) {
        showError(error.message);
      }
    },
    () => {
      showError("Location permission denied. Please search by city.");
    }
  );
});

unitBtn.addEventListener("click", () => {
  units = units === "metric" ? "imperial" : "metric";

  unitBtn.textContent =
    units === "metric" ? "°C / °F" : "°F / °C";

  const city = cityInput.value.trim();

  if (city) {
    fetchWeather(city);
  }
});

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  const dark = document.body.classList.contains("dark");

  themeBtn.textContent = dark ? "☀️ Light" : "🌙 Dark";

  localStorage.setItem("skyCastTheme", dark ? "dark" : "light");
});

const savedTheme = localStorage.getItem("skyCastTheme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
  themeBtn.textContent = "☀️ Light";
}

renderRecentCities();
                            
