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
    "https://geocoding-api.open-meteo.com/v1/search?count=30&name=" +
      encodeURIComponent(name),
    { signal, cache: "no-store" },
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
    hourly:
      "temperature_2m,weather_code,precipitation_probability,relative_humidity_2m,is_day",
    daily:
      "temperature_2m_max,temperature_2m_min,weather_code,uv_index_max,sunrise,sunset",
  });
  const response = await fetch(
    "https://api.open-meteo.com/v1/forecast?" + query,
    { signal, cache: "no-store" },
  );
  if (!response.ok) throw Error();
  const { timezone, current: c, hourly: h, daily: d } = await response.json();
  const start = h.time.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13));
  if (!timezone || start < 0) throw Error();
  return {
    timezone,
    current: c,
    uv: d.uv_index_max[0],
    sunrise: d.sunrise[0],
    sunset: d.sunset[0],
    hours: h.time.slice(start, start + 24).map((time, i) => ({
      time,
      temp: h.temperature_2m[start + i],
      code: h.weather_code[start + i],
      humidity: h.relative_humidity_2m?.[start + i],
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
