export const cities = [
  ["Bhubaneswar", "India", 20.3, 85.82],
  ["London", "United Kingdom", 51.51, -0.13],
  ["New York", "United States", 40.71, -74],
  ["New Delhi", "India", 28.61, 77.21],
  ["Mumbai", "India", 19.08, 72.88],
  ["Bengaluru", "India", 12.97, 77.59],
  ["Paris", "France", 48.86, 2.35],
  ["Tokyo", "Japan", 35.68, 139.69],
  ["Los Angeles", "United States", 34.05, -118.24],
  ["San Francisco", "United States", 37.77, -122.42],
  ["Sydney", "Australia", -33.87, 151.21],
  ["Singapore", "Singapore", 1.35, 103.82],
  ["Dubai", "United Arab Emirates", 25.2, 55.27],
  ["Berlin", "Germany", 52.52, 13.4],
  ["Kolkata", "India", 22.57, 88.36],
  ["Chennai", "India", 13.08, 80.27],
  ["Hyderabad", "India", 17.39, 78.49],
  ["Pune", "India", 18.52, 73.86],
  ["Toronto", "Canada", 43.65, -79.38],
  ["Chicago", "United States", 41.88, -87.63],
  ["Delhi", "India", 28.65, 77.23],
  ["Cuttack", "India", 20.46, 85.88],
  ["Amsterdam", "Netherlands", 52.37, 4.9],
  ["Austin", "United States", 30.27, -97.74],
  ["Bangkok", "Thailand", 13.75, 100.5],
  ["Barcelona", "Spain", 41.39, 2.17],
].map(([name, country, latitude, longitude]) => ({
  name,
  country,
  latitude,
  longitude,
}));

export async function lookup(name, signal) {
  const response = await fetch(
    "https://geocoding-api.open-meteo.com/v1/search?count=6&name=" +
      encodeURIComponent(name),
    { signal },
  );
  if (!response.ok) throw Error();
  return (await response.json()).results || [];
}

export async function forecast({ latitude, longitude }, signal) {
  const query = new URLSearchParams({
    latitude,
    longitude,
    timezone: "auto",
    forecast_days: 8,
    current:
      "temperature_2m,weather_code,apparent_temperature,relative_humidity_2m,wind_speed_10m,surface_pressure,is_day",
    hourly: "temperature_2m,weather_code,precipitation_probability,is_day",
    daily:
      "temperature_2m_max,temperature_2m_min,weather_code,uv_index_max,sunrise,sunset",
  });
  const response = await fetch(
    "https://api.open-meteo.com/v1/forecast?" + query,
    { signal },
  );
  if (!response.ok) throw Error();
  const { current: c, hourly: h, daily: d } = await response.json();
  const start = h.time.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13));
  if (start < 0) throw Error();
  return {
    current: c,
    uv: d.uv_index_max[0],
    sunrise: d.sunrise[0],
    sunset: d.sunset[0],
    hours: h.time.slice(start, start + 24).map((time, i) => ({
      time,
      temp: h.temperature_2m[start + i],
      code: h.weather_code[start + i],
      rain: h.precipitation_probability[start + i],
      day: h.is_day[start + i],
    })),
    days: d.time.slice(0, 7).map((time, i) => ({
      time,
      low: d.temperature_2m_min[i],
      high: d.temperature_2m_max[i],
      code: d.weather_code[i],
    })),
  };
}

export function sample({ latitude }) {
  const temp = Math.round(36 - Math.abs(latitude) * 0.4);
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  const time = (i) => new Date(+date + i * 3600000).toISOString();
  return {
    sample: true,
    current: {
      time: time(0),
      temperature_2m: temp,
      weather_code: 2,
      is_day: 1,
      apparent_temperature: temp + 2,
      relative_humidity_2m: 64,
      wind_speed_10m: 12,
      surface_pressure: 1012,
    },
    uv: 5,
    sunrise: "T06:12",
    sunset: "T18:04",
    hours: Array.from({ length: 24 }, (_, i) => ({
      time: time(i),
      temp: temp - 3 + Math.round(4 * Math.cos(((i - 3) * Math.PI) / 12)),
      code: [2, 1, 0, 0, 1, 2, 3, 61, 61, 3, 2, 0][i % 12],
      rain: [10, 5, 0, 0, 5, 15, 35, 70, 65, 25, 10, 0][i % 12],
      day: i < 6 || i >= 18,
    })),
    days: [2, 0, 61, 3, 95, 1, 0].map((code, i) => ({
      time: time(i * 24),
      code,
      high: temp + [2, 4, -1, 0, -2, 2, 3][i],
      low: temp - [6, 5, 8, 7, 9, 6, 5][i],
    })),
  };
}
