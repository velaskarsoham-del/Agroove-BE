import { env } from '../config/env.js';

const MAX_CACHE_ENTRIES = 500;
const weatherCache = new Map();

export class WeatherUnavailableError extends Error {
  constructor(message = 'Weather data is temporarily unavailable.') {
    super(message);
    this.name = 'WeatherUnavailableError';
  }
}

export const mapWmoCode = (code) => {
  const num = Number(code);
  if (num === 0) return { label: 'Clear', icon: 'clear' };
  if (num === 1 || num === 2) return { label: 'Partly cloudy', icon: 'partly-cloudy' };
  if (num === 3) return { label: 'Overcast', icon: 'cloudy' };
  if (num === 45 || num === 48) return { label: 'Fog', icon: 'fog' };
  if ([51, 53, 55, 56, 57].includes(num)) return { label: 'Drizzle', icon: 'drizzle' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(num)) return { label: 'Rain', icon: 'rain' };
  if ([71, 73, 75, 77, 85, 86].includes(num)) return { label: 'Snow', icon: 'snow' };
  if ([95, 96, 99].includes(num)) return { label: 'Thunderstorm', icon: 'thunderstorm' };
  return { label: 'Partly cloudy', icon: 'partly-cloudy' };
};

export const clearWeatherCache = () => {
  weatherCache.clear();
};

const buildCacheKey = (lat, lng) => `${Number(lat).toFixed(2)},${Number(lng).toFixed(2)}`;

/**
 * Fetch normalized current & 5-day forecast from Open-Meteo with 4s timeout & 30-min cache.
 */
export const getWeatherForecast = async ({
  lat,
  lng,
  locationName = 'Farm',
  timeoutMs = 10000,
}) => {
  const ttlMs = env.WEATHER_CACHE_TTL_MS || 30 * 60 * 1000;
  const key = buildCacheKey(lat, lng);
  const now = Date.now();

  const cachedEntry = weatherCache.get(key);
  if (cachedEntry && now - cachedEntry.cachedAt < ttlMs) {
    return {
      ...cachedEntry.data,
      location: {
        name: locationName || cachedEntry.data.location.name,
        lat: Number(lat),
        lng: Number(lng),
      },
      cached: true,
    };
  }

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum',
    forecast_days: '5',
    timezone: 'auto',
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let raw;
  try {
    const response = await globalThis.fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(
           'OPEN-METEO HTTP ERROR:',
           response.status,
           response.statusText,
           errorBody
      );

      
      throw new WeatherUnavailableError('Upstream weather provider error.');
    }
    raw = await response.json();
  } catch (err) {
    console.error('WEATHER DEBUG ERROR:', err);


    if (err instanceof WeatherUnavailableError) {
      throw err;
    }
    throw new WeatherUnavailableError('Failed to retrieve weather forecast.');
  } finally {
    clearTimeout(timer);
  }

  if (!raw?.current || !raw?.daily || !Array.isArray(raw.daily.time)) {
    throw new WeatherUnavailableError('Malformed weather forecast payload.');
  }

  const curMeta = mapWmoCode(raw.current.weather_code);
  const dailyTimes = raw.daily.time;
  const daily = dailyTimes.map((date, idx) => {
    const dayMeta = mapWmoCode(raw.daily.weather_code?.[idx]);
    return {
      date,
      minC: Math.round(Number(raw.daily.temperature_2m_min?.[idx] ?? 0)),
      maxC: Math.round(Number(raw.daily.temperature_2m_max?.[idx] ?? 0)),
      precipMm: Math.round(Number(raw.daily.precipitation_sum?.[idx] ?? 0) * 10) / 10,
      condition: dayMeta.label,
      icon: dayMeta.icon,
    };
  });

  const normalized = {
    location: {
      name: locationName || 'Farm',
      lat: Number(lat),
      lng: Number(lng),
    },
    current: {
      tempC: Math.round(Number(raw.current.temperature_2m ?? 0)),
      humidity: Math.round(Number(raw.current.relative_humidity_2m ?? 0)),
      windKph: Math.round(Number(raw.current.wind_speed_10m ?? 0)),
      precipMm: Math.round(Number(raw.current.precipitation ?? 0) * 10) / 10,
      condition: curMeta.label,
      icon: curMeta.icon,
    },
    daily,
    fetchedAt: new Date().toISOString(),
    cached: false,
  };

  if (weatherCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = weatherCache.keys().next().value;
    if (oldestKey !== undefined) {
      weatherCache.delete(oldestKey);
    }
  }
  weatherCache.set(key, { cachedAt: now, data: normalized });

  return normalized;
};
