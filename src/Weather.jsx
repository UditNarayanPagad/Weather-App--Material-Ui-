import { indianCities, matchesRegion, nearestPlace, normalize } from "./places";
import { useRef, useEffect, useState } from "react";
import { Autocomplete, TextField } from "@mui/material";
import Air from "@mui/icons-material/Air";
import WaterDrop from "@mui/icons-material/WaterDrop";
import LightMode from "@mui/icons-material/LightMode";
import Cloud from "@mui/icons-material/Cloud";
import CloudQueue from "@mui/icons-material/CloudQueue";
import NightsStay from "@mui/icons-material/NightsStay";
import Thunderstorm from "@mui/icons-material/Thunderstorm";
import AcUnit from "@mui/icons-material/AcUnit";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import Refresh from "@mui/icons-material/Refresh";
import Search from "@mui/icons-material/Search";
import Schedule from "@mui/icons-material/Schedule";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import History from "@mui/icons-material/History";
import Speed from "@mui/icons-material/Speed";
import Thermostat from "@mui/icons-material/Thermostat";
import Opacity from "@mui/icons-material/Opacity";
import WbTwilight from "@mui/icons-material/WbTwilight";
import MyLocation from "@mui/icons-material/MyLocation";
import Landscape from "./InfoBox";
import { cities, lookup, forecast } from "./weather";

function condition(code, day = 1) {
  if (code >= 95)
    return ["Thunderstorms", <Thunderstorm key="storm" htmlColor="#586f99" />];
  if ((code >= 71 && code <= 77) || code >= 85)
    return ["Snow", <AcUnit key="snow" htmlColor="#66bcee" />];
  if (code >= 51)
    return [
      "Rain",
      <span key="rain" className="rain">
        <Cloud />
      </span>,
    ];
  if (code >= 45) return ["Fog", <Air key="fog" />];
  if (code === 3)
    return ["Overcast", <Cloud key="cloud" htmlColor="#96afc7" />];
  const sun = day ? (
    <LightMode key="sun" htmlColor="#ffb325" />
  ) : (
    <NightsStay key="moon" htmlColor="#8793cd" />
  );
  return code
    ? [
        "Partly cloudy",
        <span key="partly" className="partly">
          {sun}
          <Cloud />
        </span>,
      ]
    : [day ? "Sunny" : "Clear", sun];
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}
const label = (p) => [p.name, p.admin1, p.country].filter(Boolean).join(", ");
const clock = (t) => t.split("T")[1].slice(0, 5);
const format = (t, options) =>
  new Date(t.slice(0, 10) + "T12:00").toLocaleDateString("en-US", options);

export default function Weather() {
  const hours = useRef(null);
  function scrollHours(direction) {
    hours.current.scrollBy({
      left: direction * hours.current.clientWidth * 0.85,
    });
  }
  const [history, setHistory] = useState(() => read("recent", []));
  const [place, setPlace] = useState(history[0] || cities[0]);
  const [unit, setUnit] = useState(() => read("degrees", "C"));
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState([]);
  const [message, setMessage] = useState("");
  const [data, setData] = useState(null);
  const [locating, setLocating] = useState(false);
  const [local, setLocal] = useState([]);
  const [locationName, setLocationName] = useState("");
  const gps = place.name === "Current location";
  useEffect(() => {
    if (!gps) return;
    let active = true;
    nearestPlace(place).then((name) => {
      if (active) setLocationName(name);
    });
    return () => {
      active = false;
    };
  }, [place, gps]);
  const displayName = gps ? locationName || place.name : label(place);
  const [term, ...filters] = query.split(",").map(normalize);
  useEffect(() => {
    if (term && !local.length)
      indianCities()
        .then(setLocal)
        .catch(() => {});
  }, [term, local.length]);

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        lookup(term, controller.signal)
          .then((results) => {
            if (!controller.signal.aborted) {
              setRemote(results);
              setMessage("No matching cities");
            }
          })
          .catch(() => {
            if (!controller.signal.aborted)
              setMessage("Online search unavailable. Try a major city.");
          }),
      250,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);
  const [now, setNow] = useState(Date.now);
  const [failed, setFailed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [revision, setRevision] = useState(0);
  function refresh() {
    setChecking(true);
    setRevision((value) => value + 1);
  }
  useEffect(() => {
    let timer;
    function tick() {
      const time = Date.now();
      setNow(time);
      timer = setTimeout(tick, 60000 - (time % 60000));
    }
    tick();
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    let active = true;
    let timer;
    setChecking(true);
    forecast(place, controller.signal)
      .then((result) => {
        if (active) {
          const checkedAt = Date.now();
          setNow(checkedAt);
          setData((previous) => ({
            ...result,
            checkedAt,
            sameTime: previous?.current.time === result.current.time,
          }));
          setFailed(false);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        clearTimeout(timeout);
        if (!active) return;
        setChecking(false);
        // Check just after five-minute boundaries, including quarter-hour readings.
        const period = 5 * 60000;
        timer = setTimeout(refresh, period - ((Date.now() - 5000) % period));
      });
    function resume() {
      if (!document.hidden) {
        setNow(Date.now());
        refresh();
      }
    }
    document.addEventListener("visibilitychange", resume);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", resume);
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [place, revision]);
  function choose(city) {
    if (!city) return;
    setData(null);
    setFailed(false);
    setLocationName("");
    setPlace({ ...city });
    setQuery("");
    setRemote([]);
    if (city.name === "Current location") return;
    const next = [
      city,
      ...history.filter((p) => label(p) !== label(city)),
    ].slice(0, 6);
    setHistory(next);
    save("recent", next);
  }
  function locate() {
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        choose({
          name: "Current location",
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      },
      () => {
        setLocating(false);
        window.alert(
          "Location unavailable. Allow location access or search by city.",
        );
      },
      { timeout: 8000 },
    );
  }
  const matches = term
    ? [...history, ...cities, ...local].filter((p) => {
        const name = normalize(p.name);
        return (
          (name.startsWith(term) ||
            name.split(" ").some((word) => word.startsWith(term))) &&
          matchesRegion(p, filters)
        );
      })
    : [];
  const suggestions = term
    ? [...matches, ...remote.filter((p) => matchesRegion(p, filters))]
    : [...history, ...cities];
  if (term)
    suggestions.sort(
      (a, b) =>
        Number(normalize(b.name) === term) - Number(normalize(a.name) === term),
    );
  const options = [];
  for (const p of suggestions) {
    if (
      !options.some(
        (q) =>
          label(q) === label(p) ||
          (normalize(q.name) === normalize(p.name) &&
            Math.abs(q.latitude - p.latitude) < 0.05 &&
            Math.abs(q.longitude - p.longitude) < 0.05),
      )
    )
      options.push(p);
    if (options.length === 8) break;
  }
  const f = unit === "F";
  const temp = (n) => Math.round(f ? n * 1.8 + 32 : n) + "°";
  const c = data?.current;
  const humidity = Number.isFinite(c?.relative_humidity_2m)
    ? c.relative_humidity_2m + "%"
    : "Unavailable";
  const [summary, icon] = condition(c?.weather_code, c?.is_day);
  const min = data && Math.min(...data.days.map((d) => d.low));
  const max = data && Math.max(...data.days.map((d) => d.high));
  return (
    <>
      <header>
        <nav>
          <strong>
            <CloudQueue />
            Skyline
          </strong>
          <Autocomplete
            className="search"
            options={options}
            filterOptions={(x) => x}
            openOnFocus
            autoHighlight
            getOptionLabel={label}
            value={null}
            inputValue={query}
            noOptionsText={
              term.length < 2 ? "Type another letter" : message || "Searching…"
            }
            onInputChange={(_, v, reason) => {
              if (reason !== "reset") {
                setQuery(v);
                setRemote([]);
                setMessage("");
              }
            }}
            onChange={(_, p) => choose(p)}
            renderOption={(props, p) => (
              <li {...props} key={label(p)}>
                {history.includes(p) ? <History /> : <LocationOnOutlined />}
                {label(p)}
              </li>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Search city or town"
                inputProps={{
                  ...params.inputProps,
                  "aria-label": "Search city",
                }}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: <Search />,
                }}
              />
            )}
          />
          {navigator.geolocation && (
            <button
              disabled={locating}
              onClick={locate}
              title="Use my location"
            >
              <MyLocation />
            </button>
          )}
          <div className="units">
            {["C", "F"].map((u) => (
              <button
                key={u}
                aria-pressed={unit === u}
                onClick={() => {
                  setUnit(u);
                  save("degrees", u);
                }}
              >
                °{u}
              </button>
            ))}
          </div>
        </nav>
      </header>
      <main>
        {history.length > 0 && (
          <div className="recent">
            <History fontSize="small" />
            Recent
            {history.map((p) => (
              <button key={label(p)} title={label(p)} onClick={() => choose(p)}>
                {p.name}
              </button>
            ))}
            <button
              onClick={() => {
                save("recent", []);
                setHistory([]);
              }}
            >
              Clear
            </button>
          </div>
        )}
        {!data ? (
          <section role="status">
            {failed && !checking ? (
              <>
                Weather unavailable for {displayName}. Check your connection or
                try another city.
                <button onClick={refresh}>
                  <Refresh /> Retry
                </button>
              </>
            ) : (
              <>Loading weather for {displayName}…</>
            )}
          </section>
        ) : (
          <>
            <div
              className={
                "hero " +
                (!c.is_day ? "night" : c.weather_code >= 3 ? "gray" : "")
              }
            >
              <Landscape />
              <div className="details">
                <h1>
                  <LocationOnOutlined />
                  {displayName}
                </h1>
                <time>
                  {new Date(now).toLocaleString("en-GB", {
                    timeZone: data.timezone,
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZoneName: "short",
                  })}
                </time>
                <div className="reading" role="status">
                  <div>
                    Weather as of {c.time.replace("T", " ")}
                    {c.interval > 0 && <> · {c.interval / 60} min interval</>}
                  </div>
                  <div>
                    Last checked{" "}
                    {new Date(data.checkedAt).toLocaleTimeString("en-GB", {
                      timeZone: data.timezone,
                    })}{" "}
                    · Auto-refresh every 5 min
                  </div>
                  {checking
                    ? "Checking for updates…"
                    : failed
                      ? "Refresh failed · Showing previous forecast"
                      : data.sameTime
                        ? "Same weather timestamp from Open-Meteo"
                        : null}
                </div>
                <div className="temperature">
                  {temp(c.temperature_2m)}
                  <div>
                    {icon}
                    {summary}
                  </div>
                </div>
                <b>
                  H: {temp(data.days[0].high)}&emsp; L: {temp(data.days[0].low)}
                </b>
                &emsp; Feels like {temp(c.apparent_temperature)}
                <div className="humidity">
                  <Opacity fontSize="small" />
                  Humidity {humidity}
                </div>
              </div>
              <button
                className="refresh"
                disabled={checking}
                onClick={refresh}
                title="Refresh weather"
              >
                <Refresh />
                {checking ? "Checking…" : failed ? "Retry" : "Refresh"}
              </button>
            </div>
            <div className="grid">
              <div className="left">
                <section>
                  <h2>
                    <Schedule />
                    Hourly forecast
                    <button
                      className="previous"
                      aria-label="Earlier hours"
                      onClick={() => scrollHours(-1)}
                    >
                      ‹
                    </button>
                    <button
                      aria-label="Later hours"
                      onClick={() => scrollHours(1)}
                    >
                      ›
                    </button>
                  </h2>
                  <div
                    ref={hours}
                    className="hours"
                    tabIndex={0}
                    key={label(place)}
                  >
                    {data.hours.map((h, i) => (
                      <div key={i}>
                        {i ? clock(h.time) : "Now"}
                        {condition(h.code, h.day)[1]}
                        <b>{temp(h.temp)}</b>
                        <small>
                          <WaterDrop /> Rain{" "}
                          {Number.isFinite(h.rain) ? h.rain + "%" : "—"}
                        </small>
                        <small className="hour-humidity">
                          Humidity{" "}
                          {Number.isFinite(h.humidity) ? h.humidity + "%" : "—"}
                        </small>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <h2>
                    <Thermostat />
                    Today’s details
                  </h2>
                  <div className="metrics">
                    {[
                      [<Opacity key="humidity" />, "Humidity", humidity],
                      [
                        <Air key="wind" />,
                        "Wind speed",
                        f
                          ? Math.round(c.wind_speed_10m * 0.62137) + " mph"
                          : c.wind_speed_10m + " km/h",
                      ],
                      [<LightMode key="uv" />, "Max UV index", data.uv],
                      [
                        <Speed key="pressure" />,
                        "Pressure",
                        Math.round(c.surface_pressure) + " hPa",
                      ],
                      [
                        <WbTwilight key="rise" />,
                        "Sunrise",
                        clock(data.sunrise),
                      ],
                      [<WbTwilight key="set" />, "Sunset", clock(data.sunset)],
                    ].map(([symbol, title, value]) => (
                      <div key={title}>
                        {symbol}
                        {title}
                        <b>{value}</b>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
              <section>
                <h2>
                  <CalendarMonth />
                  7-day forecast
                </h2>
                {data.days.map((d, i) => (
                  <div className="day" key={i} title={condition(d.code)[0]}>
                    {i ? format(d.time, { weekday: "short" }) : "Today"}
                    {condition(d.code)[1]}
                    <span>{temp(d.low)}</span>
                    <div>
                      <i
                        style={{
                          left: (100 * (d.low - min)) / (max - min || 1) + "%",
                          width:
                            (100 * (d.high - d.low)) / (max - min || 1) + "%",
                        }}
                      />
                    </div>
                    <b>{temp(d.high)}</b>
                  </div>
                ))}
              </section>
            </div>
          </>
        )}
        <footer>
          Weather and search by <a href="https://open-meteo.com/">Open-Meteo</a>{" "}
          · Adapted place data from{" "}
          <a href="https://www.geonames.org/">GeoNames</a> (
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)
        </footer>
      </main>
    </>
  );
}
