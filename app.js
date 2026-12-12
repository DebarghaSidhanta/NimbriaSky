(() => {
  'use strict';

  const DEFAULT_CITY = {
    name: 'London',
    country: 'United Kingdom',
    lat: 51.5074,
    lon: -0.1278,
  };

  const state = {
    city: { ...DEFAULT_CITY },
    unit: 'metric', // 'metric' | 'imperial'
    previewTime: 'auto',
    previewWeather: 'auto',
    weatherData: null,
    aqiData: null,
    activePhotoLayer: 'a',
    currentPhotoKey: null,
    clockTimer: null,
    searchDebounce: null,
    userPickedCity: false,
    gpsResolved: false,
  };

  const WMO_MAP = {
    0: { label: 'Clear Sky', category: 'clear' },
    1: { label: 'Mainly Clear', category: 'partly_cloudy' },
    2: { label: 'Partly Cloudy', category: 'partly_cloudy' },
    3: { label: 'Overcast', category: 'overcast' },
    45: { label: 'Foggy Mist', category: 'fog' },
    48: { label: 'Rime Fog', category: 'fog' },
    51: { label: 'Light Drizzle', category: 'rain' },
    53: { label: 'Gentle Drizzle', category: 'rain' },
    55: { label: 'Dense Drizzle', category: 'rain' },
    56: { label: 'Freezing Drizzle', category: 'rain' },
    57: { label: 'Heavy Freezing Drizzle', category: 'rain' },
    61: { label: 'Light Rain', category: 'rain' },
    63: { label: 'Moderate Rain', category: 'rain' },
    65: { label: 'Steady Rain', category: 'rain' },
    66: { label: 'Freezing Rain', category: 'rain' },
    67: { label: 'Heavy Freezing Rain', category: 'rain' },
    71: { label: 'Light Snow', category: 'snow' },
    73: { label: 'Moderate Snow', category: 'snow' },
    75: { label: 'Heavy Snowfall', category: 'snow' },
    77: { label: 'Snow Grains', category: 'snow' },
    80: { label: 'Rain Showers', category: 'rain' },
    81: { label: 'Passing Showers', category: 'rain' },
    82: { label: 'Heavy Showers', category: 'rain' },
    85: { label: 'Snow Showers', category: 'snow' },
    86: { label: 'Heavy Snow Showers', category: 'snow' },
    95: { label: 'Thunderstorm', category: 'thunderstorm' },
    96: { label: 'Thunderstorm & Hail', category: 'thunderstorm' },
    99: { label: 'Heavy Thunderstorm', category: 'thunderstorm' },
  };

  const PHOTOS = {
    'clear-day': {
      src: 'assets/photos/partly-cloudy.jpg',
      filter: 'saturate(1.12) brightness(1.03)',
      tag: 'Sunlit Meadow',
      caption: 'Bright open skies and gentle sunlight drifting over peaceful green hills.',
    },
    'golden-hour': {
      src: 'assets/photos/golden-hour.jpg',
      filter: 'saturate(1.08) brightness(0.98)',
      tag: 'Golden Hour Calm',
      caption: 'Warm amber and rose sunlight drifting gently across quiet coastal waves.',
    },
    'clear-night': {
      src: 'assets/photos/clear-night.jpg',
      filter: 'saturate(1.05) brightness(0.96)',
      tag: 'Starlight Stillness',
      caption: 'A tranquil starry night reflected over a silent alpine lake.',
    },
    'partly-cloudy': {
      src: 'assets/photos/partly-cloudy.jpg',
      filter: 'saturate(1.02) brightness(0.98)',
      tag: 'Soft Drifting Clouds',
      caption: 'Billowy pastel clouds gliding slowly above peaceful green hills.',
    },
    overcast: {
      src: 'assets/photos/overcast.jpg',
      filter: 'saturate(0.95) brightness(0.94)',
      tag: 'Quiet Nordic Fjord',
      caption: 'Diffused silver light resting gently over still slate waters.',
    },
    rain: {
      src: 'assets/photos/rain.jpg',
      filter: 'saturate(1.04) brightness(0.94)',
      tag: 'Soothing Woodland Rain',
      caption: 'Soft raindrops tracing quiet ripples across a moss-framed pond.',
    },
    thunderstorm: {
      src: 'assets/photos/overcast.jpg',
      filter: 'saturate(0.85) contrast(1.15) brightness(0.74) hue-rotate(12deg)',
      tag: 'Twilight Storm Calm',
      caption: 'Deep slate storm skies resting quietly above dark coastal waters.',
    },
    snow: {
      src: 'assets/photos/fog.jpg',
      filter: 'saturate(0.75) brightness(1.06) hue-rotate(14deg)',
      tag: 'Quiet Winter Stillness',
      caption: 'Cool frosted mist and soft snowflakes drifting over a silent lakeside.',
    },
    fog: {
      src: 'assets/photos/fog.jpg',
      filter: 'saturate(0.92) brightness(0.98)',
      tag: 'Morning Mist',
      caption: 'Pearl-white mist floating over a mirror-still lake at rest.',
    },
  };

  function $(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  function setHTML(id, html) {
    const el = $(id);
    if (el) el.innerHTML = html;
  }

  // --- Dynamic Color Palettes ---
  function getThemePalette(weatherCategory, timeOfDay) {
    const isNightLike = timeOfDay === 'night' || timeOfDay === 'dusk';

    const clearPalettes = {
      dawn: { from: '#382a59', via: '#995c78', to: '#eba781', accent: '#ffe0b2', glassBg: 'rgba(22, 16, 36, 0.36)', photoOpacity: 0.38, scrimOpacity: 0.28 },
      morning: { from: '#1a619e', via: '#4294cc', to: '#92cfed', accent: '#ffe89c', glassBg: 'rgba(11, 28, 48, 0.32)', photoOpacity: 0.36, scrimOpacity: 0.28 },
      afternoon: { from: '#125394', via: '#2877bd', to: '#69b3e6', accent: '#ffe28a', glassBg: 'rgba(10, 24, 44, 0.33)', photoOpacity: 0.36, scrimOpacity: 0.3 },
      golden_hour: { from: '#4b294f', via: '#b5564f', to: '#f09e59', accent: '#ffe3a3', glassBg: 'rgba(28, 14, 26, 0.36)', photoOpacity: 0.4, scrimOpacity: 0.28 },
      dusk: { from: '#191b3d', via: '#473166', to: '#995372', accent: '#ffc2ad', glassBg: 'rgba(14, 14, 34, 0.42)', photoOpacity: 0.36, scrimOpacity: 0.36 },
      night: { from: '#060c1a', via: '#0e1e3b', to: '#1b335c', accent: '#a8ccff', glassBg: 'rgba(8, 14, 28, 0.48)', photoOpacity: 0.4, scrimOpacity: 0.34 },
    };

    if (weatherCategory === 'clear') return clearPalettes[timeOfDay] || clearPalettes.afternoon;

    if (weatherCategory === 'partly_cloudy') {
      if (timeOfDay === 'dawn') return { from: '#3e3559', via: '#7d6380', to: '#cfa199', accent: '#ffe0c2', glassBg: 'rgba(20, 18, 34, 0.38)', photoOpacity: 0.36, scrimOpacity: 0.3 };
      if (timeOfDay === 'golden_hour') return { from: '#46334f', via: '#8f5d64', to: '#d99e77', accent: '#ffe4b5', glassBg: 'rgba(24, 18, 30, 0.38)', photoOpacity: 0.38, scrimOpacity: 0.3 };
      if (isNightLike) return { from: '#0b1324', via: '#192945', to: '#2e4569', accent: '#b3d1ff', glassBg: 'rgba(10, 16, 30, 0.48)', photoOpacity: 0.36, scrimOpacity: 0.36 };
      return { from: '#2b618f', via: '#558bb5', to: '#94bdd9', accent: '#fff0b8', glassBg: 'rgba(14, 28, 46, 0.34)', photoOpacity: 0.38, scrimOpacity: 0.3 };
    }

    if (weatherCategory === 'overcast') {
      if (isNightLike) return { from: '#111720', via: '#1c2633', to: '#2a3747', accent: '#b8cce0', glassBg: 'rgba(12, 16, 24, 0.5)', photoOpacity: 0.35, scrimOpacity: 0.38 };
      if (timeOfDay === 'golden_hour' || timeOfDay === 'dawn') return { from: '#353847', via: '#5c5b69', to: '#8f848a', accent: '#f5d2be', glassBg: 'rgba(20, 22, 32, 0.42)', photoOpacity: 0.36, scrimOpacity: 0.34 };
      return { from: '#334452', via: '#4f6473', to: '#778d9c', accent: '#dce9f2', glassBg: 'rgba(18, 28, 38, 0.38)', photoOpacity: 0.38, scrimOpacity: 0.32 };
    }

    if (weatherCategory === 'rain') {
      if (isNightLike) return { from: '#08121c', via: '#122434', to: '#1e3a4d', accent: '#8ad4ff', glassBg: 'rgba(8, 16, 26, 0.52)', photoOpacity: 0.36, scrimOpacity: 0.38 };
      if (timeOfDay === 'golden_hour' || timeOfDay === 'dawn') return { from: '#233042', via: '#3f5166', to: '#697485', accent: '#b8e2ff', glassBg: 'rgba(14, 22, 34, 0.44)', photoOpacity: 0.38, scrimOpacity: 0.34 };
      return { from: '#193547', via: '#2a5066', to: '#4a768c', accent: '#9ee0ff', glassBg: 'rgba(10, 24, 36, 0.4)', photoOpacity: 0.38, scrimOpacity: 0.32 };
    }

    if (weatherCategory === 'thunderstorm') {
      if (isNightLike) return { from: '#090b1a', via: '#161b38', to: '#272952', accent: '#cbbdff', glassBg: 'rgba(10, 10, 26, 0.55)', photoOpacity: 0.38, scrimOpacity: 0.38 };
      return { from: '#161b33', via: '#283054', to: '#454873', accent: '#d2c7ff', glassBg: 'rgba(14, 16, 34, 0.48)', photoOpacity: 0.4, scrimOpacity: 0.36 };
    }

    if (weatherCategory === 'snow') {
      if (isNightLike) return { from: '#0d1929', via: '#192f47', to: '#2b4969', accent: '#d4ecff', glassBg: 'rgba(10, 20, 34, 0.48)', photoOpacity: 0.38, scrimOpacity: 0.34 };
      if (timeOfDay === 'golden_hour' || timeOfDay === 'dawn') return { from: '#404d66', via: '#757d96', to: '#b8a8b8', accent: '#ffe6e0', glassBg: 'rgba(20, 26, 40, 0.4)', photoOpacity: 0.38, scrimOpacity: 0.32 };
      return { from: '#36526e', via: '#6185a3', to: '#a1bed4', accent: '#edf7ff', glassBg: 'rgba(18, 32, 48, 0.36)', photoOpacity: 0.38, scrimOpacity: 0.3 };
    }

    if (isNightLike) return { from: '#141a21', via: '#212a33', to: '#323f4a', accent: '#cbd8e3', glassBg: 'rgba(14, 18, 24, 0.5)', photoOpacity: 0.38, scrimOpacity: 0.36 };
    if (timeOfDay === 'dawn' || timeOfDay === 'golden_hour') return { from: '#474654', via: '#756f7a', to: '#ad9d9e', accent: '#f7dfd4', glassBg: 'rgba(24, 24, 32, 0.4)', photoOpacity: 0.38, scrimOpacity: 0.32 };
    return { from: '#44525c', via: '#677882', to: '#96a6ad', accent: '#eef4f7', glassBg: 'rgba(22, 30, 38, 0.38)', photoOpacity: 0.4, scrimOpacity: 0.3 };
  }

  function selectPhotoKey(weatherCategory, timeOfDay) {
    if (weatherCategory === 'rain') return 'rain';
    if (weatherCategory === 'thunderstorm') return 'thunderstorm';
    if (weatherCategory === 'snow') return 'snow';
    if (weatherCategory === 'fog') return 'fog';
    if (weatherCategory === 'overcast') return 'overcast';
    if (weatherCategory === 'partly_cloudy') {
      if (timeOfDay === 'night' || timeOfDay === 'dusk') return 'clear-night';
      if (timeOfDay === 'golden_hour' || timeOfDay === 'dawn') return 'golden-hour';
      return 'partly-cloudy';
    }
    if (timeOfDay === 'night' || timeOfDay === 'dusk') return 'clear-night';
    if (timeOfDay === 'golden_hour' || timeOfDay === 'dawn') return 'golden-hour';
    return 'clear-day';
  }

  // --- SVG Icons ---
  function getWeatherIconSVG(category, isNight) {
    const sun = `<circle cx="32" cy="32" r="12" fill="#ffe07d"/><g stroke="#ffe07d" stroke-width="2.6" stroke-linecap="round"><line x1="32" y1="8" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="56"/><line x1="8" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="56" y2="32"/><line x1="15" y1="15" x2="19.5" y2="19.5"/><line x1="44.5" y1="44.5" x2="49" y2="49"/><line x1="49" y1="15" x2="44.5" y2="19.5"/><line x1="19.5" y1="44.5" x2="15" y2="49"/></g>`;
    const moon = `<path d="M40.5 16.5A15.5 15.5 0 1 0 49 41.8A12.5 12.5 0 0 1 40.5 16.5Z" fill="#dbe9ff"/><circle cx="46" cy="18" r="1.6" fill="#fff"/><circle cx="20" cy="20" r="1.2" fill="#fff" opacity="0.8"/>`;
    const cloud = `<path d="M21 44h24a9 9 0 0 0 1.4-17.9A12 12 0 0 0 23.3 23A8.5 8.5 0 0 0 21 44Z" fill="#eef4fa"/>`;
    const softCloud = `<path d="M22 46h23a8.5 8.5 0 0 0 1.3-16.9A11.5 11.5 0 0 0 24 26A8 8 0 0 0 22 46Z" fill="rgba(235,244,255,0.92)"/>`;

    if (category === 'clear') return `<svg viewBox="0 0 64 64">${isNight ? moon : sun}</svg>`;
    if (category === 'partly_cloudy') {
      const celestial = isNight
        ? `<path d="M31 13A11 11 0 1 0 38 30A9 9 0 0 1 31 13Z" fill="#dbe9ff"/>`
        : `<circle cx="24" cy="25" r="9.5" fill="#ffe07d"/>`;
      return `<svg viewBox="0 0 64 64">${celestial}${softCloud}</svg>`;
    }
    if (category === 'overcast') {
      return `<svg viewBox="0 0 64 64"><path d="M18 36h22a7 7 0 0 0 1-13.9A9.5 9.5 0 0 0 22.5 20A7 7 0 0 0 18 36Z" fill="rgba(210,224,238,0.6)" transform="translate(-4,-5)"/>${cloud}</svg>`;
    }
    if (category === 'rain') {
      return `<svg viewBox="0 0 64 64">${cloud}<g stroke="#85d4ff" stroke-width="2.6" stroke-linecap="round"><line x1="24" y1="49" x2="21" y2="56"/><line x1="33" y1="49" x2="30" y2="56"/><line x1="42" y1="49" x2="39" y2="56"/></g></svg>`;
    }
    if (category === 'thunderstorm') {
      return `<svg viewBox="0 0 64 64">${cloud}<polygon points="33,44 26,53 31,53 28,61 39,50 34,50" fill="#ffe074"/></svg>`;
    }
    if (category === 'snow') {
      return `<svg viewBox="0 0 64 64">${cloud}<g fill="#e3f3ff"><circle cx="23" cy="52" r="2.3"/><circle cx="32" cy="55" r="2.3"/><circle cx="41" cy="51" r="2.3"/></g></svg>`;
    }
    return `<svg viewBox="0 0 64 64"><g stroke="rgba(235,244,255,0.86)" stroke-width="3" stroke-linecap="round"><line x1="14" y1="25" x2="48" y2="25"/><line x1="10" y1="34" x2="54" y2="34"/><line x1="16" y1="43" x2="46" y2="43"/></g></svg>`;
  }

  // --- Unit Formatters ---
  function cToF(c) {
    return (c * 9) / 5 + 32;
  }

  function formatTemp(c, withUnit = false) {
    if (c == null || Number.isNaN(c)) return '--°';
    const val = state.unit === 'imperial' ? cToF(c) : c;
    return `${Math.round(val)}°${withUnit ? (state.unit === 'imperial' ? 'F' : 'C') : ''}`;
  }

  function formatSpeed(kmh) {
    if (kmh == null || Number.isNaN(kmh)) return '--';
    return state.unit === 'imperial' ? `${Math.round(kmh * 0.621371)} mph` : `${Math.round(kmh)} km/h`;
  }

  function formatPressure(hpa) {
    if (hpa == null || Number.isNaN(hpa)) return '--';
    return state.unit === 'imperial' ? `${(hpa * 0.02953).toFixed(2)} inHg` : `${Math.round(hpa)} hPa`;
  }

  function formatVisibility(meters) {
    if (meters == null || Number.isNaN(meters)) return '--';
    return state.unit === 'imperial' ? `${(meters / 1609.34).toFixed(1)} mi` : `${(meters / 1000).toFixed(1)} km`;
  }

  function formatPrecip(mm) {
    if (mm == null || Number.isNaN(mm)) return '--';
    return state.unit === 'imperial' ? `${(mm / 25.4).toFixed(2)} in` : `${mm.toFixed(1)} mm`;
  }

  function degreesToCardinal(deg) {
    if (deg == null || Number.isNaN(deg)) return '--';
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(deg / 22.5) % 16];
  }

  function parseIsoLocalMinutes(isoString) {
    if (!isoString || !isoString.includes('T')) return 720;
    const [, timePart] = isoString.split('T');
    const [hh, mm] = timePart.split(':').map(Number);
    return hh * 60 + mm;
  }

  function formatIsoTime(isoString) {
    if (!isoString || !isoString.includes('T')) return '--:--';
    const [, timePart] = isoString.split('T');
    const [hh, mm] = timePart.split(':').map(Number);
    const period = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${String(mm).padStart(2, '0')} ${period}`;
  }

  function minutesToClockLabel(totalMinutes) {
    const mins = ((totalMinutes % 1440) + 1440) % 1440;
    const hh = Math.floor(mins / 60);
    const mm = mins % 60;
    const period = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${String(mm).padStart(2, '0')} ${period}`;
  }

  function getLocationClockParts(timezone) {
    const now = new Date();
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      const fmt24 = new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const [hh, mm] = fmt24.format(now).split(':').map(Number);
      return { display: fmt.format(now), minutes: hh * 60 + mm };
    } catch {
      return { display: now.toLocaleString(), minutes: now.getHours() * 60 + now.getMinutes() };
    }
  }

  function computeTimeOfDay(localMinutes, sunriseMin, sunsetMin) {
    if (localMinutes >= sunriseMin - 45 && localMinutes < sunriseMin + 40) return 'dawn';
    if (localMinutes >= sunriseMin + 40 && localMinutes < 690) return 'morning';
    if (localMinutes >= 690 && localMinutes < sunsetMin - 75) return 'afternoon';
    if (localMinutes >= sunsetMin - 75 && localMinutes < sunsetMin + 15) return 'golden_hour';
    if (localMinutes >= sunsetMin + 15 && localMinutes < sunsetMin + 65) return 'dusk';
    return 'night';
  }

  function humanTimeLabel(phase) {
    const map = {
      dawn: 'Dawn',
      morning: 'Morning',
      afternoon: 'Afternoon',
      golden_hour: 'Golden Hour',
      dusk: 'Dusk',
      night: 'Night',
    };
    return map[phase] || 'Day';
  }

  // --- Moon Phase ---
  function computeMoonPhase(date = new Date()) {
    const knownNewMoon = Date.UTC(2024, 0, 11, 11, 57, 0);
    const synodicMonth = 29.53058867 * 86400000;
    const diff = (date.getTime() - knownNewMoon) % synodicMonth;
    const phase = (diff < 0 ? diff + synodicMonth : diff) / synodicMonth;
    const illumination = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100);

    let name = 'New Moon';
    if (phase < 0.03 || phase > 0.97) name = 'New Moon';
    else if (phase < 0.22) name = 'Waxing Crescent';
    else if (phase < 0.28) name = 'First Quarter';
    else if (phase < 0.47) name = 'Waxing Gibbous';
    else if (phase < 0.53) name = 'Full Moon';
    else if (phase < 0.72) name = 'Waning Gibbous';
    else if (phase < 0.78) name = 'Last Quarter';
    else name = 'Waning Crescent';

    return { phase, illumination, name };
  }

  function renderMoonSVG(phase) {
    const r = 18;
    const cx = 22;
    const cy = 22;
    const illum = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
    const waxing = phase <= 0.5;
    const rx = Math.abs(Math.cos(phase * 2 * Math.PI)) * r;
    const sweep1 = waxing ? 1 : 0;
    const sweep2 = illum > 0.5 ? (waxing ? 1 : 0) : (waxing ? 0 : 1);

    if (illum < 0.02) {
      return `<svg viewBox="0 0 44 44"><circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.35)" stroke-width="1.2"/></svg>`;
    }
    if (illum > 0.98) {
      return `<svg viewBox="0 0 44 44"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#eef4ff"/></svg>`;
    }

    const d = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweep1} ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweep2} ${cx} ${cy - r} Z`;
    return `<svg viewBox="0 0 44 44">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
      <path d="${d}" fill="#eef4ff"/>
    </svg>`;
  }

  function updateSolarArc(localMinutes, sunriseMin, sunsetMin) {
    const sunDot = $('sun-dot');
    const progressPath = $('solar-progress-path');
    const totalDay = Math.max(1, sunsetMin - sunriseMin);
    const rawProgress = (localMinutes - sunriseMin) / totalDay;
    const clamped = Math.max(0, Math.min(1, rawProgress));

    // Arc from (30, 104) over center (160, 104) with radii rx=130, ry=92
    const angle = Math.PI - clamped * Math.PI;
    const x = 160 + 130 * Math.cos(angle);
    const y = 104 - 92 * Math.sin(angle);

    if (sunDot) {
      sunDot.setAttribute('cx', x.toFixed(1));
      sunDot.setAttribute('cy', y.toFixed(1));
    }

    if (progressPath) {
      const len = progressPath.getTotalLength ? progressPath.getTotalLength() : 360;
      progressPath.style.strokeDasharray = `${len}`;
      progressPath.style.strokeDashoffset = `${(len * (1 - clamped)).toFixed(1)}`;
    }

    const noonMin = Math.round((sunriseMin + sunsetMin) / 2);
    setText('solar-noon-time', minutesToClockLabel(noonMin));

    if (localMinutes < sunriseMin) {
      setText('sun-status-label', 'Before Sunrise');
    } else if (localMinutes <= sunsetMin) {
      setText('sun-status-label', `${Math.round(clamped * 100)}% Daylight`);
    } else {
      setText('sun-status-label', 'After Sunset');
    }
  }

  function renderHourlySparkline(temps) {
    const svg = $('hourly-sparkline');
    if (!svg || !temps || temps.length < 2) return;

    const slice = temps.slice(0, 24);
    const min = Math.min(...slice);
    const max = Math.max(...slice);
    const range = Math.max(1, max - min);
    const width = 1200;
    const height = 72;
    const padY = 12;

    const points = slice.map((t, i) => {
      const x = (i / (slice.length - 1)) * width;
      const y = height - padY - ((t - min) / range) * (height - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const areaPoints = `0,${height} ${points.join(' ')} ${width},${height}`;
    svg.innerHTML = `
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(255,255,255,0.28)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0.0)" />
        </linearGradient>
      </defs>
      <polygon points="${areaPoints}" fill="url(#sparkFill)" />
      <polyline points="${points.join(' ')}" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
    `;
  }

  function buildSummary(category, timeOfDay, tempC, windKmh, humidity) {
    const tLabel = humanTimeLabel(timeOfDay).toLowerCase();
    if (category === 'rain') return `A gentle rainy ${tLabel} with ${humidity}% humidity. Great conditions to slow down indoors with something warm.`;
    if (category === 'thunderstorm') return `Atmospheric storm clouds passing through this ${tLabel}. Expect bursts of rain and shifting winds.`;
    if (category === 'snow') return `Quiet wintry air with snowfall and crisp ${formatTemp(tempC)} temperatures. Take care on cool surfaces.`;
    if (category === 'fog') return `Soft mist lingers through the air this ${tLabel}, muting the horizon and keeping winds calm at ${formatSpeed(windKmh)}.`;
    if (category === 'overcast') return `Calm, even cloud cover softens the light this ${tLabel} with a steady breeze of ${formatSpeed(windKmh)}.`;
    if (category === 'partly_cloudy') return `Drifting clouds break the sky this ${tLabel}, bringing comfortable ${formatTemp(tempC)} conditions.`;
    if (timeOfDay === 'night') return `Clear starry skies and tranquil ${formatTemp(tempC)} air with a light ${formatSpeed(windKmh)} breeze.`;
    if (timeOfDay === 'golden_hour') return `Warm golden light and clear horizons make for an effortless, relaxing evening outdoors.`;
    return `Crisp, clear skies this ${tLabel} with pleasant visibility and ${formatSpeed(windKmh)} winds.`;
  }

  // --- Ambient Canvas Particle Engine ---
  const AmbientParticles = (() => {
    const canvas = $('ambient-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    let width = 0;
    let height = 0;
    let particles = [];
    let mode = 'none';
    let rafId = null;

    function resize() {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    if (canvas && ctx) {
      window.addEventListener('resize', resize);
      resize();
    }

    function spawnParticles(newMode) {
      mode = newMode;
      particles = [];
      if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (ctx) ctx.clearRect(0, 0, width, height);
        return;
      }

      if (mode === 'rain' || mode === 'thunderstorm') {
        const count = mode === 'thunderstorm' ? 95 : 65;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            len: 12 + Math.random() * 18,
            speedY: 7 + Math.random() * 6,
            speedX: -1.4,
            alpha: 0.14 + Math.random() * 0.24,
          });
        }
      } else if (mode === 'snow') {
        for (let i = 0; i < 65; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 1.5 + Math.random() * 3,
            speedY: 0.6 + Math.random() * 1.1,
            drift: Math.random() * Math.PI * 2,
            alpha: 0.25 + Math.random() * 0.45,
          });
        }
      } else if (mode === 'stars') {
        for (let i = 0; i < 75; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height * 0.72,
            r: 0.7 + Math.random() * 1.5,
            phase: Math.random() * Math.PI * 2,
            speed: 0.01 + Math.random() * 0.025,
          });
        }
      }
    }

    function tick() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      if (mode === 'rain' || mode === 'thunderstorm') {
        ctx.lineWidth = 1.1;
        for (const p of particles) {
          ctx.strokeStyle = `rgba(210, 236, 255, ${p.alpha})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.speedX * 1.4, p.y + p.len);
          ctx.stroke();
          p.x += p.speedX;
          p.y += p.speedY;
          if (p.y > height) {
            p.y = -20;
            p.x = Math.random() * (width + 80);
          }
        }
      } else if (mode === 'snow') {
        for (const p of particles) {
          p.drift += 0.015;
          p.x += Math.sin(p.drift) * 0.55;
          p.y += p.speedY;
          ctx.fillStyle = `rgba(240, 249, 255, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          if (p.y > height + 8) {
            p.y = -8;
            p.x = Math.random() * width;
          }
        }
      } else if (mode === 'stars') {
        for (const p of particles) {
          p.phase += p.speed;
          const alpha = 0.22 + (Math.sin(p.phase) + 1) * 0.3;
          ctx.fillStyle = `rgba(235, 245, 255, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (mode !== 'none') rafId = requestAnimationFrame(tick);
    }

    return {
      setMode(weatherCategory, timeOfDay) {
        let nextMode = 'none';
        if (weatherCategory === 'rain') nextMode = 'rain';
        else if (weatherCategory === 'thunderstorm') nextMode = 'thunderstorm';
        else if (weatherCategory === 'snow') nextMode = 'snow';
        else if ((weatherCategory === 'clear' || weatherCategory === 'partly_cloudy') && timeOfDay === 'night') nextMode = 'stars';

        if (nextMode === mode) return;
        if (rafId) cancelAnimationFrame(rafId);
        spawnParticles(nextMode);
        if (nextMode !== 'none') rafId = requestAnimationFrame(tick);
      },
    };
  })();

  function applyVisualTheme(weatherCategory, timeOfDay) {
    const palette = getThemePalette(weatherCategory, timeOfDay);
    const root = document.documentElement;
    root.style.setProperty('--bg-from', palette.from);
    root.style.setProperty('--bg-via', palette.via);
    root.style.setProperty('--bg-to', palette.to);
    root.style.setProperty('--accent', palette.accent);
    root.style.setProperty('--glass-bg', palette.glassBg);
    root.style.setProperty('--photo-opacity', String(palette.photoOpacity));
    root.style.setProperty('--scrim-opacity', String(palette.scrimOpacity));

    document.body.dataset.weather = weatherCategory;
    document.body.dataset.time = timeOfDay;

    const photoKey = selectPhotoKey(weatherCategory, timeOfDay);
    const photoMeta = PHOTOS[photoKey] || PHOTOS['clear-day'];

    if (state.currentPhotoKey !== photoKey) {
      state.currentPhotoKey = photoKey;
      const layerA = $('bg-photo-a');
      const layerB = $('bg-photo-b');
      if (layerA && layerB) {
        const incoming = state.activePhotoLayer === 'a' ? layerB : layerA;
        const outgoing = state.activePhotoLayer === 'a' ? layerA : layerB;
        incoming.style.backgroundImage = `url('${photoMeta.src}')`;
        incoming.style.filter = photoMeta.filter || '';
        incoming.classList.add('active');
        outgoing.classList.remove('active');
        state.activePhotoLayer = state.activePhotoLayer === 'a' ? 'b' : 'a';
      }

      const cardImg = $('relaxing-photo');
      if (cardImg) {
        cardImg.src = photoMeta.src;
        cardImg.style.filter = photoMeta.filter || '';
        cardImg.alt = photoMeta.caption;
      }
      setText('photo-mood-tag', photoMeta.tag);
      setText('photo-caption', photoMeta.caption);
    }

    AmbientParticles.setMode(weatherCategory, timeOfDay);
  }

  function highlightCityChip(cityName) {
    document.querySelectorAll('.city-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.name === cityName);
    });
  }

  async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 3500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // --- Geolocation & Weather Fetch ---
  async function reverseGeocode(lat, lon) {
    const info = await fetchJsonWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`
    );
    if (info) {
      const name = info.city || info.locality || info.principalSubdivision;
      if (name) return { name, country: info.countryName || '' };
    }

    const json = await fetchJsonWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (json) {
      const addr = json?.address || {};
      const name = addr.city || addr.town || addr.village || addr.municipality || addr.county || 'Current Location';
      return { name, country: addr.country || '' };
    }

    return null;
  }

  async function detectCityByIP() {
    const providers = [
      async () => {
        const d = await fetchJsonWithTimeout('https://ipapi.co/json/');
        if (d?.latitude != null && d?.longitude != null) {
          return { name: d.city || d.region || 'Current Location', country: d.country_name || d.country || '', lat: Number(d.latitude), lon: Number(d.longitude) };
        }
        return null;
      },
      async () => {
        const d = await fetchJsonWithTimeout('https://ipwho.is/');
        if (d?.success && d.latitude != null && d.longitude != null) {
          return { name: d.city || d.region || 'Current Location', country: d.country || '', lat: Number(d.latitude), lon: Number(d.longitude) };
        }
        return null;
      },
      async () => {
        const d = await fetchJsonWithTimeout('https://get.geojs.io/v1/ip/geo.json');
        if (d?.latitude != null && d.longitude != null) {
          return { name: d.city || d.region || 'Current Location', country: d.country || '', lat: Number(d.latitude), lon: Number(d.longitude) };
        }
        return null;
      },
    ];

    for (const lookup of providers) {
      const found = await lookup();
      if (found && !Number.isNaN(found.lat) && !Number.isNaN(found.lon)) return found;
    }
    return null;
  }

  async function detectCityFromTimezone() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const rawCity = tz.split('/').pop()?.replace(/_/g, ' ');
      const alias = rawCity === 'Calcutta' ? 'Kolkata' : rawCity;
      if (!alias || alias.length < 2) return null;
      const json = await fetchJsonWithTimeout(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(alias)}&count=1&language=en&format=json`
      );
      const r = json?.results?.[0];
      if (r) {
        return { name: r.name, country: r.country || '', lat: r.latitude, lon: r.longitude };
      }
    } catch {
      // ignore
    }
    return null;
  }

  async function resolveApproximateLocation() {
    const ipCity = await detectCityByIP();
    if (ipCity) return ipCity;
    const tzCity = await detectCityFromTimezone();
    if (tzCity) return tzCity;
    return DEFAULT_CITY;
  }

  async function loadInitialWeather(forcePrompt = false) {
    state.userPickedCity = false;
    state.gpsResolved = false;

    if (!forcePrompt) {
      setStatus('Loading weather for your location...', false);

      // Start GPS lookup in parallel without blocking initial render
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            if (state.userPickedCity) return;
            state.gpsResolved = true;
            const { latitude: lat, longitude: lon } = position.coords;
            const place = await reverseGeocode(lat, lon);
            if (state.userPickedCity) return;
            fetchWeatherForCity({
              name: place?.name || 'Current Location',
              country: place?.country || '',
              lat,
              lon,
            });
          },
          () => {
            // IP / timezone fallback already handles initial load smoothly
          },
          { timeout: 8000, maximumAge: 300000 }
        );
      }

      // Immediately resolve IP/timezone location so user sees weather right away
      const approx = await resolveApproximateLocation();
      if (!state.userPickedCity && !state.gpsResolved) {
        fetchWeatherForCity(approx);
      }
      return;
    }

    // Explicit click on GPS location button
    if (!('geolocation' in navigator)) {
      const approx = await resolveApproximateLocation();
      fetchWeatherForCity(approx);
      return;
    }

    setStatus('Detecting your exact GPS location...', false);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        state.gpsResolved = true;
        const { latitude: lat, longitude: lon } = position.coords;
        const place = await reverseGeocode(lat, lon);
        fetchWeatherForCity({
          name: place?.name || 'Current Location',
          country: place?.country || '',
          lat,
          lon,
        });
      },
      async () => {
        setStatus('GPS permission denied — showing approximate location instead.', false);
        const approx = await resolveApproximateLocation();
        fetchWeatherForCity(approx);
      },
      { timeout: 7000, maximumAge: 300000 }
    );
  }

  async function fetchWeatherForCity(city) {
    setStatus('Refreshing live forecast & air quality...', false);
    state.city = { ...city };
    highlightCityChip(city.name);

    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
      `&hourly=temperature_2m,precipitation_probability,weather_code,visibility,uv_index,dew_point_2m,is_day` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
      `&timezone=auto&forecast_days=7`;

    const aqiUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${city.lat}&longitude=${city.lon}` +
      `&current=us_aqi,pm10,pm2_5,ozone`;

    try {
      const [weatherRes, aqiRes] = await Promise.all([
        fetch(forecastUrl),
        fetch(aqiUrl).catch(() => null),
      ]);

      if (!weatherRes.ok) throw new Error(`Weather API error ${weatherRes.status}`);
      state.weatherData = await weatherRes.json();
      state.aqiData = aqiRes && aqiRes.ok ? await aqiRes.json() : null;
      setStatus('', true);
      renderAll();
    } catch (err) {
      console.warn('Live fetch failed, loading offline sample data:', err);
      state.weatherData = buildFallbackData(city);
      state.aqiData = { current: { us_aqi: 28, pm2_5: 6.4, pm10: 14.2, ozone: 52 } };
      setStatus('Offline or API unreachable — showing sample weather data. Mood Preview remains interactive.', false);
      renderAll();
    }
  }

  function buildFallbackData(city) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const hourlyTime = [];
    const hourlyTemp = [];
    const hourlyProb = [];
    const hourlyCode = [];
    const hourlyVis = [];
    const hourlyUv = [];
    const hourlyDew = [];
    const hourlyDay = [];

    for (let i = 0; i < 48; i++) {
      const d = new Date(now.getTime() + i * 3600000);
      const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
      hourlyTime.push(iso);
      const h = d.getHours();
      hourlyTemp.push(18 + Math.sin(((h - 8) / 24) * Math.PI * 2) * 5);
      hourlyProb.push(h > 14 && h < 20 ? 20 : 5);
      hourlyCode.push(h >= 6 && h <= 18 ? 1 : 0);
      hourlyVis.push(18000);
      hourlyUv.push(h >= 10 && h <= 16 ? 5 : 0);
      hourlyDew.push(11);
      hourlyDay.push(h >= 6 && h <= 18 ? 1 : 0);
    }

    const dailyTime = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      dailyTime.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    }

    return {
      latitude: city.lat,
      longitude: city.lon,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      current: {
        time: `${dayStr}T${pad(now.getHours())}:${pad(now.getMinutes())}`,
        temperature_2m: 21.4,
        relative_humidity_2m: 58,
        apparent_temperature: 21.0,
        is_day: now.getHours() >= 6 && now.getHours() <= 18 ? 1 : 0,
        precipitation: 0,
        weather_code: 1,
        cloud_cover: 24,
        pressure_msl: 1016,
        wind_speed_10m: 12,
        wind_direction_10m: 235,
        wind_gusts_10m: 21,
      },
      hourly: {
        time: hourlyTime,
        temperature_2m: hourlyTemp,
        precipitation_probability: hourlyProb,
        weather_code: hourlyCode,
        visibility: hourlyVis,
        uv_index: hourlyUv,
        dew_point_2m: hourlyDew,
        is_day: hourlyDay,
      },
      daily: {
        time: dailyTime,
        weather_code: [1, 0, 2, 61, 3, 1, 0],
        temperature_2m_max: [24, 25, 22, 19, 20, 23, 25],
        temperature_2m_min: [14, 15, 13, 12, 13, 14, 16],
        sunrise: dailyTime.map((d) => `${d}T06:24`),
        sunset: dailyTime.map((d) => `${d}T17:48`),
        uv_index_max: [6, 7, 5, 3, 4, 6, 7],
        precipitation_sum: [0, 0, 0.4, 6.2, 0.8, 0, 0],
        precipitation_probability_max: [10, 5, 25, 80, 35, 10, 5],
      },
    };
  }

  function setStatus(msg, hidden) {
    const el = $('status-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('hidden', hidden);
  }

  // --- Render All HTML Elements ---
  function renderAll() {
    const data = state.weatherData;
    if (!data) return;

    const cur = data.current || {};
    const daily = data.daily || {};
    const hourly = data.hourly || {};
    const aqiCur = state.aqiData?.current || null;

    const clock = getLocationClockParts(data.timezone);
    const sunriseIso = daily.sunrise?.[0];
    const sunsetIso = daily.sunset?.[0];
    const sunriseMin = parseIsoLocalMinutes(sunriseIso);
    const sunsetMin = parseIsoLocalMinutes(sunsetIso);

    const liveTimeOfDay = computeTimeOfDay(clock.minutes, sunriseMin, sunsetMin);
    const wmo = WMO_MAP[cur.weather_code] || { label: 'Clear Sky', category: 'clear' };

    const effectiveTime = state.previewTime === 'auto' ? liveTimeOfDay : state.previewTime;
    const effectiveWeather = state.previewWeather === 'auto' ? wmo.category : state.previewWeather;
    const isPreviewing = state.previewTime !== 'auto' || state.previewWeather !== 'auto';
    const isNight = effectiveTime === 'night' || effectiveTime === 'dusk';

    // Header & Hero
    setText('mode-pill', isPreviewing ? `Preview · ${humanTimeLabel(effectiveTime)}` : 'Live Weather');
    setText('location-name', state.city.name);
    setText('location-country', state.city.country || '');
    setText('local-datetime', clock.display);
    setText('time-badge', humanTimeLabel(effectiveTime));
    setText('weather-badge', wmo.label);
    setHTML('hero-icon', getWeatherIconSVG(effectiveWeather, isNight));
    setText('current-temp', formatTemp(cur.temperature_2m));
    setText('condition-label', wmo.label);
    setText('feels-like', formatTemp(cur.apparent_temperature, true));
    setText('today-range', `${formatTemp(daily.temperature_2m_min?.[0])} / ${formatTemp(daily.temperature_2m_max?.[0])}`);
    setText('hero-precip', formatPrecip(cur.precipitation));
    setText('atmosphere-summary', buildSummary(effectiveWeather, effectiveTime, cur.temperature_2m, cur.wind_speed_10m, cur.relative_humidity_2m));

    // Current hour index in hourly arrays
    const currentHourPrefix = cur.time ? cur.time.slice(0, 13) : '';
    let startIdx = Array.isArray(hourly.time)
      ? hourly.time.findIndex((t) => t.startsWith(currentHourPrefix))
      : 0;
    if (startIdx < 0) startIdx = 0;

    // Hourly 24h
    const hourlyTempsSlice = Array.isArray(hourly.temperature_2m)
      ? hourly.temperature_2m.slice(startIdx, startIdx + 24)
      : [];
    renderHourlySparkline(hourlyTempsSlice);
    const hourlyList = $('hourly-list');
    if (hourlyList && hourly.time) {
      const items = [];
      const endIdx = Math.min(startIdx + 24, hourly.time.length);
      for (let i = startIdx; i < endIdx; i++) {
        const hWmo = WMO_MAP[hourly.weather_code?.[i]] || wmo;
        const hNight = hourly.is_day ? hourly.is_day[i] === 0 : isNight;
        const isNow = i === startIdx;
        const pop = hourly.precipitation_probability?.[i] ?? 0;
        const shortTime = formatIsoTime(hourly.time[i]).replace(':00 ', ' ');
        items.push(`
          <div class="hour-item${isNow ? ' now' : ''}">
            <span class="hour-time">${isNow ? 'Now' : shortTime}</span>
            <div class="hour-icon">${getWeatherIconSVG(hWmo.category, hNight)}</div>
            <span class="hour-temp">${formatTemp(hourly.temperature_2m?.[i])}</span>
            <span class="hour-precip${pop <= 5 ? ' muted' : ''}">${pop}%</span>
          </div>
        `);
      }
      hourlyList.innerHTML = items.join('');
    }

    // 7-Day Outlook
    const dailyList = $('daily-list');
    if (dailyList && daily.time) {
      const weekMin = Math.min(...(daily.temperature_2m_min || [0]));
      const weekMax = Math.max(...(daily.temperature_2m_max || [1]));
      const totalSpan = Math.max(1, weekMax - weekMin);

      dailyList.innerHTML = daily.time.map((isoDate, idx) => {
        const dWmo = WMO_MAP[daily.weather_code?.[idx]] || wmo;
        const dayLabel = idx === 0 ? 'Today' : new Date(`${isoDate}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
        const pop = daily.precipitation_probability_max?.[idx];
        const low = daily.temperature_2m_min?.[idx] ?? 0;
        const high = daily.temperature_2m_max?.[idx] ?? 0;
        const leftPct = ((low - weekMin) / totalSpan) * 100;
        const widthPct = Math.max(8, ((high - low) / totalSpan) * 100);
        return `
          <div class="daily-row">
            <span class="daily-day">${dayLabel}</span>
            <div class="daily-icon">${getWeatherIconSVG(dWmo.category, false)}</div>
            <span class="daily-pop${(pop ?? 0) <= 10 ? ' muted' : ''}">${pop != null ? `${pop}%` : '--'}</span>
            <span class="daily-low">${formatTemp(low)}</span>
            <div class="temp-bar-track">
              <div class="temp-bar-fill" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%;"></div>
            </div>
            <span class="daily-high">${formatTemp(high)}</span>
          </div>
        `;
      }).join('');
    }

    // Sun & Moon
    let dayDiff = sunsetMin - sunriseMin;
    if (dayDiff < 0) dayDiff += 1440;
    setText('day-length-label', `${Math.floor(dayDiff / 60)}h ${dayDiff % 60}m daylight`);
    setText('sunrise-time', formatIsoTime(sunriseIso));
    setText('sunset-time', formatIsoTime(sunsetIso));
    setText('golden-hour-window', minutesToClockLabel(sunsetMin - 60));
    updateSolarArc(clock.minutes, sunriseMin, sunsetMin);

    const moon = computeMoonPhase();
    setHTML('moon-svg-wrap', renderMoonSVG(moon.phase));
    setText('moon-phase-name', moon.name);
    setText('moon-illum', `${moon.illumination}% illuminated`);

    // Atmospheric Details
    const lat = Number(state.city.lat).toFixed(2);
    const lon = Number(state.city.lon).toFixed(2);
    setText('coords-label', `Lat ${lat}° • Lon ${lon}°`);

    setText('detail-feels', formatTemp(cur.apparent_temperature, true));
    const diffFeels = Math.round((cur.apparent_temperature ?? 0) - (cur.temperature_2m ?? 0));
    setText(
      'detail-feels-desc',
      diffFeels === 0 ? 'Similar to actual temperature' : `${diffFeels > 0 ? 'Warmer' : 'Cooler'} than actual air temperature`
    );

    const humidity = cur.relative_humidity_2m ?? 0;
    setText('detail-humidity', `${humidity}%`);
    const humBar = $('humidity-bar');
    if (humBar) humBar.style.width = `${Math.max(0, Math.min(100, humidity))}%`;
    setText('detail-dewpoint', `Dew point: ${formatTemp(hourly.dew_point_2m?.[startIdx], true)}`);

    const windDir = degreesToCardinal(cur.wind_direction_10m);
    setText('detail-wind', formatSpeed(cur.wind_speed_10m));
    setText('detail-wind-gusts', `Gusts: ${formatSpeed(cur.wind_gusts_10m)} • Dir: ${windDir}`);
    const needle = $('compass-needle');
    if (needle && cur.wind_direction_10m != null) {
      needle.style.transform = `rotate(${cur.wind_direction_10m}deg)`;
    }

    const uvVal = Math.round(hourly.uv_index?.[startIdx] ?? daily.uv_index_max?.[0] ?? 0);
    setText('detail-uv', `${uvVal}`);
    let uvLabel = 'Low';
    let uvDesc = 'Minimal sun protection required';
    if (uvVal >= 8) { uvLabel = 'Very High'; uvDesc = 'Extra protection; avoid midday sun'; }
    else if (uvVal >= 6) { uvLabel = 'High'; uvDesc = 'SPF 30+, sunglasses & shade recommended'; }
    else if (uvVal >= 3) { uvLabel = 'Moderate'; uvDesc = 'Sun protection helpful during midday'; }
    setText('detail-uv-badge', uvLabel);
    setText('detail-uv-desc', uvDesc);
    const uvMarker = $('uv-marker');
    if (uvMarker) {
      uvMarker.style.left = `${Math.max(0, Math.min(100, (uvVal / 11) * 100))}%`;
    }

    const aqi = aqiCur?.us_aqi != null ? Math.round(aqiCur.us_aqi) : null;
    setText('detail-aqi', aqi != null ? `${aqi}` : '--');
    let aqiLabel = '--';
    if (aqi != null) {
      if (aqi <= 50) aqiLabel = 'Good';
      else if (aqi <= 100) aqiLabel = 'Moderate';
      else if (aqi <= 150) aqiLabel = 'Sensitive';
      else aqiLabel = 'Unhealthy';
    }
    setText('detail-aqi-badge', aqiLabel);
    setText(
      'detail-aqi-parts',
      `PM2.5: ${aqiCur?.pm2_5 ?? '--'} • PM10: ${aqiCur?.pm10 ?? '--'} • O₃: ${aqiCur?.ozone ?? '--'}`
    );

    const hpa = cur.pressure_msl ?? cur.surface_pressure;
    setText('detail-pressure', formatPressure(hpa));
    const pBar = $('pressure-bar');
    if (pBar && hpa != null) {
      const pct = Math.max(0, Math.min(100, ((hpa - 980) / 60) * 100));
      pBar.style.width = `${pct}%`;
    }
    setText(
      'detail-pressure-desc',
      hpa == null ? 'Sea-level atmospheric pressure' : hpa >= 1018 ? 'High pressure — calm, settled air' : hpa <= 1005 ? 'Low pressure — changeable skies' : 'Steady sea-level pressure'
    );

    const visMeters = hourly.visibility?.[startIdx];
    setText('detail-visibility', formatVisibility(visMeters));
    setText(
      'detail-visibility-desc',
      visMeters == null ? 'Atmospheric clarity' : visMeters >= 10000 ? 'Clear horizon & crisp visibility' : visMeters >= 4000 ? 'Moderate haze or mist' : 'Reduced visibility — take care'
    );

    const clouds = cur.cloud_cover ?? 0;
    const precip24 = daily.precipitation_sum?.[0] ?? cur.precipitation ?? 0;
    setText('detail-clouds', `${clouds}%`);
    const cBar = $('clouds-bar');
    if (cBar) cBar.style.width = `${Math.max(0, Math.min(100, clouds))}%`;
    setText('detail-precip-total', `24h precipitation: ${formatPrecip(precip24)}`);

    applyVisualTheme(effectiveWeather, effectiveTime);
  }

  // --- Controls & Events ---
  function bindControls() {
    document.querySelectorAll('.unit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextUnit = btn.dataset.unit;
        if (!nextUnit || nextUnit === state.unit) return;
        state.unit = nextUnit;
        document.querySelectorAll('.unit-btn').forEach((b) => b.classList.toggle('active', b.dataset.unit === nextUnit));
        renderAll();
      });
    });

    const geoBtn = $('geo-btn');
    if (geoBtn) {
      geoBtn.addEventListener('click', () => loadInitialWeather(true));
    }

    document.querySelectorAll('.city-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.userPickedCity = true;
        fetchWeatherForCity({
          name: chip.dataset.name,
          country: chip.dataset.country || '',
          lat: Number(chip.dataset.lat),
          lon: Number(chip.dataset.lon),
        });
      });
    });

    const searchInput = $('city-search');
    const searchResults = $('search-results');
    if (searchInput && searchResults) {
      searchInput.addEventListener('input', () => {
        clearTimeout(state.searchDebounce);
        const q = searchInput.value.trim();
        if (q.length < 2) {
          searchResults.classList.add('hidden');
          searchResults.innerHTML = '';
          return;
        }

        state.searchDebounce = setTimeout(async () => {
          try {
            const res = await fetch(
              `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`
            );
            const data = await res.json();
            const results = data?.results || [];
            searchResults.innerHTML = '';
            if (!results.length) {
              searchResults.classList.add('hidden');
              return;
            }

            results.forEach((r) => {
              const li = document.createElement('li');
              const btn = document.createElement('button');
              btn.type = 'button';
              const nameSpan = document.createElement('span');
              nameSpan.textContent = r.name || '';
              const subSpan = document.createElement('span');
              subSpan.className = 'search-result-sub';
              subSpan.textContent = [r.admin1, r.country].filter(Boolean).join(', ');
              btn.append(nameSpan, subSpan);
              btn.addEventListener('click', () => {
                state.userPickedCity = true;
                searchInput.value = '';
                searchResults.classList.add('hidden');
                fetchWeatherForCity({
                  name: r.name,
                  country: r.country || r.admin1 || '',
                  lat: r.latitude,
                  lon: r.longitude,
                });
              });
              li.appendChild(btn);
              searchResults.appendChild(li);
            });
            searchResults.classList.remove('hidden');
          } catch {
            searchResults.classList.add('hidden');
          }
        }, 250);
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrap')) {
          searchResults.classList.add('hidden');
        }
      });
    }

    const previewBtn = $('preview-toggle-btn');
    const previewBar = $('theme-preview-bar');
    if (previewBtn && previewBar) {
      previewBtn.addEventListener('click', () => {
        const isOpen = !previewBar.classList.contains('hidden');
        previewBar.classList.toggle('hidden', isOpen);
        previewBtn.setAttribute('aria-expanded', String(!isOpen));
      });
    }

    document.querySelectorAll('[data-preview-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.previewTime = btn.dataset.previewTime;
        document.querySelectorAll('[data-preview-time]').forEach((b) => b.classList.toggle('active', b === btn));
        renderAll();
      });
    });

    document.querySelectorAll('[data-preview-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.previewWeather = btn.dataset.previewWeather;
        document.querySelectorAll('[data-preview-weather]').forEach((b) => b.classList.toggle('active', b === btn));
        renderAll();
      });
    });

    const zenBtn = $('zen-btn');
    const zenExitBtn = $('zen-exit-btn');
    if (zenBtn) {
      zenBtn.addEventListener('click', () => document.body.classList.add('zen-mode'));
    }
    if (zenExitBtn) {
      zenExitBtn.addEventListener('click', () => document.body.classList.remove('zen-mode'));
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('zen-mode')) {
        document.body.classList.remove('zen-mode');
      }
    });

    if (state.clockTimer) clearInterval(state.clockTimer);
    state.clockTimer = window.setInterval(() => {
      if (state.weatherData) {
        const updatedClock = getLocationClockParts(state.weatherData.timezone);
        setText('local-datetime', updatedClock.display);
      }
    }, 15000);
  }

  window.addEventListener('DOMContentLoaded', () => {
    bindControls();
    loadInitialWeather();
  });
})();