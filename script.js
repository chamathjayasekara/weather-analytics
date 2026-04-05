const apiConfig = {
    weatherUrl: "https://api.open-meteo.com/v1/forecast",
    geoUrl: "https://nominatim.openstreetmap.org/search"
};

const elements = {
    cityInput: document.getElementById('cityInput'),
    searchBtn: document.getElementById('searchBtn'),
    cityName: document.getElementById('cityName'),
    currentTemp: document.getElementById('currentTemp'),
    weatherDesc: document.getElementById('weatherDesc'),
    tempMax: document.getElementById('tempMax'),
    tempMin: document.getElementById('tempMin'),
    hourlyList: document.getElementById('hourlyList'),
    dailyList: document.getElementById('dailyList'),
    uvIndex: document.getElementById('uvIndex'),
    uvLevel: document.getElementById('uvLevel'),
    feelsLike: document.getElementById('feelsLike'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('windSpeed'),
    windDir: document.getElementById('windDir'),
    loader: document.getElementById('loader')
};

// Weather Code Mapping (WMO Code to Icon and Description)
const weatherMap = {
    0: { name: "Clear sky", icon: "ph ph-sun", bg: "weather-sunny" },
    1: { name: "Mainly clear", icon: "ph ph-sun-horizon", bg: "weather-sunny" },
    2: { name: "Partly cloudy", icon: "ph ph-cloud-sun", bg: "weather-cloudy" },
    3: { name: "Overcast", icon: "ph ph-cloud", bg: "weather-cloudy" },
    45: { name: "Fog", icon: "ph ph-cloud-fog", bg: "weather-cloudy" },
    48: { name: "Fog", icon: "ph ph-cloud-fog", bg: "weather-cloudy" },
    51: { name: "Drizzle", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    53: { name: "Drizzle", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    55: { name: "Drizzle", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    61: { name: "Rain", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    63: { name: "Rain", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    65: { name: "Heavy Rain", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    71: { name: "Snow", icon: "ph ph-cloud-snow", bg: "weather-rainy" },
    73: { name: "Snow", icon: "ph ph-cloud-snow", bg: "weather-rainy" },
    75: { name: "Heavy Snow", icon: "ph ph-cloud-snow", bg: "weather-rainy" },
    80: { name: "Showers", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    81: { name: "Showers", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    82: { name: "Heavy Showers", icon: "ph ph-cloud-rain", bg: "weather-rainy" },
    95: { name: "Thunderstorm", icon: "ph ph-cloud-lightning", bg: "weather-thunder" },
    96: { name: "Thunderstorm", icon: "ph ph-cloud-lightning", bg: "weather-thunder" },
    99: { name: "Thunderstorm", icon: "ph ph-cloud-lightning", bg: "weather-thunder" },
};

async function getWeatherData(lat, lon, cityName) {
    showLoader();
    try {
        const url = `${apiConfig.weatherUrl}?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,weathercode,relativehumidity_2m,apparent_temperature,uv_index,is_day&daily=weathercode,temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto`;
        const response = await fetch(url);
        const data = await response.json();
        updateUI(data, cityName);
    } catch (error) {
        console.error("Error fetching weather:", error);
        alert("Failed to fetch weather data.");
    } finally {
        hideLoader();
    }
}

async function searchCity(query) {
    if (!query) return;
    showLoader();
    try {
        const url = `${apiConfig.geoUrl}?q=${encodeURIComponent(query)}&format=json&limit=1`;
        const response = await fetch(url);
        const data = await response.json();
        if (data.length > 0) {
            const city = data[0];
            const name = city.display_name.split(',')[0];
            getWeatherData(city.lat, city.lon, name);
        } else {
            alert("City not found.");
            hideLoader();
        }
    } catch (error) {
        console.error("Error geocoding:", error);
        alert("Geocoding failed.");
        hideLoader();
    }
}

function updateUI(data, cityName) {
    const current = data.current_weather;
    const daily = data.daily;
    const hourly = data.hourly;
    const isDay = current.is_day === 1;
    let weatherInfo = weatherMap[current.weathercode] || { name: "Unknown", icon: "ph-cloud", bg: "weather-sunny" };

    // Handle background classes
    document.body.className = weatherInfo.bg;
    if (!isDay) document.body.classList.add('weather-night');
    
    // Clear lightning if it exists
    document.body.classList.remove('lightning-flash');
    if (weatherInfo.bg === 'weather-thunder') {
        startLightning();
    } else {
        stopLightning();
    }

    elements.cityName.textContent = cityName;
    elements.currentTemp.textContent = `${Math.round(current.temperature)}°`;
    elements.weatherDesc.textContent = weatherInfo.name;
    elements.tempMax.textContent = `${Math.round(daily.temperature_2m_max[0])}°`;
    elements.tempMin.textContent = `${Math.round(daily.temperature_2m_min[0])}°`;

    // Update Detail Cards
    elements.uvIndex.textContent = Math.round(daily.uv_index_max[0]);
    elements.uvLevel.textContent = getUVLevel(daily.uv_index_max[0]);
    elements.feelsLike.textContent = `${Math.round(hourly.apparent_temperature[0])}°`;
    elements.humidity.textContent = `${hourly.relativehumidity_2m[0]}%`;
    elements.windSpeed.textContent = current.windspeed;
    elements.windDir.textContent = `Direction: ${getWindDirection(current.winddirection)}`;

    // Update Hourly Forecast
    elements.hourlyList.innerHTML = '';
    for (let i = 0; i < 24; i++) {
        const time = new Date(hourly.time[i]).toLocaleTimeString([], { hour: 'numeric' });
        const temp = Math.round(hourly.temperature_2m[i]);
        const code = hourly.weathercode[i];
        const iconClass = weatherMap[code]?.icon || "ph-cloud";
        
        const item = document.createElement('div');
        item.className = 'hourly-item';
        item.innerHTML = `
            <span class="h-time">${i === 0 ? 'Now' : time}</span>
            <i class="${iconClass}"></i>
            <span class="h-temp">${temp}°</span>
        `;
        elements.hourlyList.appendChild(item);
    }

    // Update 7-Day Forecast
    elements.dailyList.innerHTML = '';
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    for (let i = 0; i < 7; i++) {
        const date = new Date(daily.time[i]);
        const dayName = i === 0 ? 'Today' : days[date.getDay()];
        const code = daily.weathercode[i];
        const iconClass = weatherMap[code]?.icon || "ph-cloud";
        const max = Math.round(daily.temperature_2m_max[i]);
        const min = Math.round(daily.temperature_2m_min[i]);

        const item = document.createElement('div');
        item.className = 'daily-item';
        item.innerHTML = `
            <span class="day-name">${dayName}</span>
            <i class="${iconClass} day-icon"></i>
            <div class="day-temp-range">
                <span class="day-temp-max">${max}°</span>
                <span class="day-temp-min">${min}°</span>
            </div>
        `;
        elements.dailyList.appendChild(item);
    }
}

function getUVLevel(idx) {
    if (idx <= 2) return "Low";
    if (idx <= 5) return "Moderate";
    if (idx <= 7) return "High";
    if (idx <= 10) return "Very High";
    return "Extreme";
}

function getWindDirection(deg) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(deg / 45) % 8;
    return directions[index];
}

function showLoader() { elements.loader.classList.remove('hidden'); }
function hideLoader() { elements.loader.classList.add('hidden'); }

// Rain Drop Generation
function initRain() {
    const rainContainer = document.getElementById('rainContainer');
    const dropCount = 100;
    for (let i = 0; i < dropCount; i++) {
        const drop = document.createElement('div');
        drop.className = 'drop';
        drop.style.left = Math.random() * 100 + '%';
        drop.style.animationDuration = (Math.random() * 0.5 + 0.5) + 's';
        drop.style.animationDelay = Math.random() * 2 + 's';
        rainContainer.appendChild(drop);
    }
}

// Thunder lightning logic
let lightningInterval;
function startLightning() {
    stopLightning();
    lightningInterval = setInterval(() => {
        if (Math.random() > 0.8) {
            document.body.classList.add('lightning-flash');
            setTimeout(() => document.body.classList.remove('lightning-flash'), 150);
        }
    }, 3000);
}
function stopLightning() {
    clearInterval(lightningInterval);
    document.body.classList.remove('lightning-flash');
}

// Event Listeners
elements.searchBtn.addEventListener('click', () => searchCity(elements.cityInput.value));
elements.cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchCity(elements.cityInput.value);
});

// Default Search
window.onload = () => {
    initRain();
    searchCity("Colombo");
};
