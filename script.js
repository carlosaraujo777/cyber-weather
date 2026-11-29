'use strict';

const $ = (id) => document.getElementById(id);

const form = $('search-form');
const cityInput = $('city-input');
const suggestionsList = $('suggestions-list');
const statusMsg = $('status-msg');
const weatherPanel = $('weather-panel');
const effectsLayer = $('weather-effects');

const introScreen = $('intro-screen');
const introTypingEl = $('intro-typing');
const enterBtn = $('enter-btn');
const skipBtn = $('skip-btn');
const reopenIntroBtn = $('reopen-intro-btn');

const countryFlagEl = $('country-flag');
const cityNameEl = $('city-name');
const countryNameEl = $('country-name');
const coordsDisplayEl = $('coords-display');
const temperatureEl = $('temperature');
const weatherDescEl = $('weather-desc');
const feelsLikeEl = $('feels-like');
const humidityEl = $('humidity');
const windSpeedEl = $('wind-speed');
const dayNightEl = $('day-night');
const hourlyGridEl = $('hourly-grid');
const landmarkBackdropEl = $('landmark-backdrop');
const heroCardEl = $('weather-hero');
// ================= CIDADES FAVORITAS =================
const favoritesBarEl = $('favorites-bar');
const favBtnEl = $('fav-btn');
let currentLocalData = null;

const defaultFavorites = [
  { name: 'Cuiabá', admin1: 'Mato Grosso', country: 'Brasil', country_code: 'BR', latitude: -15.6014, longitude: -56.0979 },
  { name: 'Tóquio', admin1: 'Tóquio', country: 'Japão', country_code: 'JP', latitude: 35.6762, longitude: 139.6503 },
  { name: 'Cairo', admin1: 'Cairo', country: 'Egito', country_code: 'EG', latitude: 30.0444, longitude: 31.2357 }
];

function obterFavoritos() {
  try {
    const salvo = JSON.parse(localStorage.getItem('cw_favorites'));
    return Array.isArray(salvo) && salvo.length ? salvo : defaultFavorites;
  } catch {
    return defaultFavorites;
  }
}

function salvarFavoritos(lista) {
  localStorage.setItem('cw_favorites', JSON.stringify(lista));
}

function atualizarBotaoFavorito() {
  if (!favBtnEl || !currentLocalData) return;
  const favs = obterFavoritos();
  const jaExiste = favs.some(
    f => f.name === currentLocalData.name && Number(f.latitude).toFixed(2) === Number(currentLocalData.latitude).toFixed(2)
  );
  favBtnEl.textContent = jaExiste ? '★' : '☆';
  favBtnEl.title = jaExiste ? 'Remover dos favoritos' : 'Salvar nos favoritos';
}

function renderizarFavoritos() {
  if (!favoritesBarEl) return;
  const favs = obterFavoritos();
  favoritesBarEl.replaceChildren();

  favs.forEach(cidade => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fav-chip';
    btn.textContent = cidade.name;
    btn.addEventListener('click', () => {
      cityInput.value = cidade.name;
      tocarSomEscaneamento();
      carregarClimaDeLocal(cidade);
    });
    favoritesBarEl.appendChild(btn);
  });
}

favBtnEl?.addEventListener('click', () => {
  if (!currentLocalData) return;
  let favs = obterFavoritos();
  const idx = favs.findIndex(
    f => f.name === currentLocalData.name && Number(f.latitude).toFixed(2) === Number(currentLocalData.latitude).toFixed(2)
  );

  if (idx >= 0) {
    favs.splice(idx, 1);
  } else {
    favs.unshift({
      name: currentLocalData.name,
      admin1: currentLocalData.admin1 || '',
      country: currentLocalData.country || '',
      country_code: currentLocalData.country_code || '',
      latitude: currentLocalData.latitude,
      longitude: currentLocalData.longitude
    });
    favs = favs.slice(0, 6); // máximo 6 favoritos
  }

  salvarFavoritos(favs);
  atualizarBotaoFavorito();
  renderizarFavoritos();
  tocarSomEscaneamento();
});

// ================= PARALLAX INTERATIVO =================
const ambientCyanEl = document.querySelector('.ambient-cyan');
const ambientRedEl = document.querySelector('.ambient-red');

document.addEventListener('mousemove', (e) => {
  const x = (e.clientX / window.innerWidth - 0.5) * 2; // -1 a 1
  const y = (e.clientY / window.innerHeight - 0.5) * 2;

  if (landmarkBackdropEl) {
    landmarkBackdropEl.style.transform = `scale(1.06) translate(${x * -16}px, ${y * -16}px)`;
  }
  if (ambientCyanEl) {
    ambientCyanEl.style.transform = `translate(${x * 24}px, ${y * 24}px)`;
  }
  if (ambientRedEl) {
    ambientRedEl.style.transform = `translate(${x * -24}px, ${y * -24}px)`;
  }
});

renderizarFavoritos();

const fraseIntro =
  'Monitoramento atmosférico global via Open-Meteo. Dados atualizados para cidades ao redor do planeta.';

let typingTimer = null;
let audioCtx = null;
let requestSequence = 0;
let suggestionSequence = 0;

// Fotografias de monumentos por país.
// As imagens são carregadas como background.
const landmarkPhotos = {
  BR: 'https://commons.wikimedia.org/wiki/Special:FilePath/Christ_the_Redeemer_-_Rio_de_Janeiro,_Brazil.jpg',
  US: 'https://commons.wikimedia.org/wiki/Special:FilePath/Statue_of_Liberty,_NY.jpg',
  FR: 'https://commons.wikimedia.org/wiki/Special:FilePath/Eiffel_Tower,_Paris.jpg',
  JP: 'https://commons.wikimedia.org/wiki/Special:FilePath/Mount_Fuji_from_Lake_Kawaguchi.jpg',
  GB: 'https://commons.wikimedia.org/wiki/Special:FilePath/Big_Ben,_London.jpg',
  IT: 'https://commons.wikimedia.org/wiki/Special:FilePath/Colosseum_in_Rome,_Italy_-_April_2007.jpg',
  EG: 'https://commons.wikimedia.org/wiki/Special:FilePath/Giza_pyramids.jpg'
};

const fallbackPhoto =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Earth_Eastern_Hemisphere.jpg';

function dispararGlitchScan(elementoPainel) {
  if (!elementoPainel) return;
  elementoPainel.classList.remove('scan-glitch');
  void elementoPainel.offsetWidth; // reinicia a animação CSS
  elementoPainel.classList.add('scan-glitch');
}

function atualizarLandmarkPais(countryCode) {
  const code = (countryCode || '').toUpperCase();

  const photoUrl = landmarkPhotos[code] || fallbackPhoto;

  landmarkBackdropEl.style.backgroundImage = `url("${photoUrl}")`;
  landmarkBackdropEl.dataset.country = code || 'GLOBAL';
}

// AUDIO

function obterAudioContext() {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }

  if (audioCtx?.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function tocarSequencia(notas, tipo = 'triangle', volume = 0.07) {
  const ctx = obterAudioContext();

  if (!ctx) return;

  const now = ctx.currentTime;

  notas.forEach(({ freq, offset = 0, duration = .12 }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const start = now + offset;

    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration + .015);
  });
}

function tocarSomInicializacao() {
  tocarSequencia(
    [261.63, 392, 523.25, 783.99].map((freq, i) => ({
      freq,
      offset: i * .065,
      duration: .14
    }))
  );
}

function tocarSomEscaneamento() {
  tocarSequencia(
    [
      { freq: 880, duration: .06 },
      { freq: 1174.66, offset: .075, duration: .08 }
    ],
    'sine',
    .055
  );
}

// INTRO

function iniciarDigitacaoIntro() {
  clearTimeout(typingTimer);

  introTypingEl.textContent = '';

  let i = 0;

  const escrever = () => {
    if (
      i < fraseIntro.length &&
      !introScreen.classList.contains('intro-hidden')
    ) {
      introTypingEl.textContent += fraseIntro.charAt(i++);

      typingTimer = setTimeout(escrever, 25);
    }
  };

  escrever();
}

function fecharIntro() {
  tocarSomInicializacao();

  clearTimeout(typingTimer);

  introScreen.classList.add('intro-hidden');
}

function abrirIntro() {
  introScreen.classList.remove('intro-hidden');

  iniciarDigitacaoIntro();
}

enterBtn?.addEventListener('click', fecharIntro);
skipBtn?.addEventListener('click', fecharIntro);
reopenIntroBtn?.addEventListener('click', abrirIntro);

// WEATHER DESCRIPTION

function traduzirClima(code) {
  if (code === 0) return 'Céu limpo';

  if ([1, 2].includes(code)) {
    return 'Parcialmente nublado';
  }

  if (code === 3) return 'Nublado';

  if ([45, 48].includes(code)) {
    return 'Neblina';
  }

  if ([51, 53, 55, 56, 57].includes(code)) {
    return 'Garoa';
  }

  if ([61, 63, 65, 66, 67].includes(code)) {
    return 'Chuva';
  }

  if ([71, 73, 75, 77].includes(code)) {
    return 'Neve';
  }

  if ([80, 81, 82].includes(code)) {
    return 'Pancadas de chuva';
  }

  if ([95, 96, 99].includes(code)) {
    return 'Tempestade';
  }

  return `Clima (${code})`;
}

function getFlagUrl(countryCode) {
  if (!countryCode) return '';

  return `https://flagcdn.com/w40/${String(countryCode).toLowerCase()}.png`;
}

// WEATHER EFFECTS

function atualizarEfeitosVisuais(code, isDay) {
  effectsLayer.replaceChildren();

  document.body.classList.remove(
    'theme-rain',
    'theme-night'
  );

  const rainCodes = [
    51, 53, 55, 56, 57,
    61, 63, 65, 66, 67,
    80, 81, 82,
    95, 96, 99
  ];

  if (rainCodes.includes(code)) {
    document.body.classList.add('theme-rain');

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < 38; i++) {
      const drop = document.createElement('span');

      drop.className = 'raindrop';

      drop.style.left = `${Math.random() * 100}%`;

      drop.style.animationDuration =
        `${.65 + Math.random() * .65}s`;

      drop.style.animationDelay =
        `${Math.random() * 1.5}s`;

      fragment.appendChild(drop);
    }

    effectsLayer.appendChild(fragment);

  } else if (isDay === 0) {
    document.body.classList.add('theme-night');
  }
}

// HOURLY FORECAST

function renderizarProximasHoras(hourly, horaAtualIso) {
  hourlyGridEl.replaceChildren();

  if (!hourly?.time?.length) return;

  const horaBase = String(horaAtualIso || '').slice(0, 13);

  let indexInicial = hourly.time.findIndex(
    t => t.startsWith(horaBase)
  );

  if (indexInicial < 0) {
    indexInicial = 0;
  }

  const fragment = document.createDocumentFragment();

  for (let i = 1; i <= 6; i++) {
    const idx = indexInicial + i;

    if (!hourly.time[idx]) break;

    const card = document.createElement('div');
    card.className = 'hour-card';

    const time = document.createElement('span');
    time.className = 'hour-time';
    time.textContent = hourly.time[idx].slice(11, 16);

    const temp = document.createElement('span');
    temp.className = 'hour-temp';
    temp.textContent =
      `${Math.round(hourly.temperature_2m[idx])}°C`;

    const desc = document.createElement('span');
    desc.className = 'hour-desc';
    desc.textContent =
      traduzirClima(hourly.weather_code[idx]);

    card.append(time, temp, desc);

    fragment.appendChild(card);
  }

  hourlyGridEl.appendChild(fragment);
}

// STATUS

function setStatus(message, show = true) {
  statusMsg.textContent = message;

  statusMsg.classList.toggle('hidden', !show);
}

function validarLocal(local) {
  return (
    local &&
    Number.isFinite(Number(local.latitude)) &&
    Number.isFinite(Number(local.longitude))
  );
}

// LOAD WEATHER
async function carregarClimaDeLocal(local) {
  if (!validarLocal(local)) {
    setStatus('Localização inválida. Escolha uma cidade da lista.');
    return;
  }

  // === ADICIONE ESSAS LINHAS AQUI ===
  // Avisa o mapa para voar até a nova cidade
  document.dispatchEvent(new CustomEvent('atualizarMapa', {
    detail: {
      lat: local.latitude,
      lon: local.longitude,
      nome: local.name
    }
  }));
  // ===================================

  // ... resto do código continua igual
  const requestId = ++requestSequence;

  suggestionsList.classList.add('hidden');
currentLocalData = local;
    atualizarBotaoFavorito();
  weatherPanel.classList.add('hidden');

  setStatus(`Sincronizando telemetria de ${local.name}...`);

  countryFlagEl.src = getFlagUrl(local.country_code);

  countryFlagEl.alt = local.country
    ? `Bandeira ${local.country}`
    : 'Bandeira do país';

  atualizarLandmarkPais(local.country_code);

  const params = new URLSearchParams({
    latitude: local.latitude,
    longitude: local.longitude,

    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',

    hourly: 'temperature_2m,weather_code',

    forecast_days: '2',
    timezone: 'auto'
  });

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    // Ignora respostas antigas se o usuário buscou outra cidade.
    if (requestId !== requestSequence) return;

    const current = data.current;

    if (!current) {
      throw new Error('Dados atuais indisponíveis');
    }

    cityNameEl.textContent =
      local.name || 'Local desconhecido';

    countryNameEl.textContent = local.admin1
      ? `${local.admin1} • ${local.country || ''}`
      : (local.country || '');

    coordsDisplayEl.textContent =
      `LAT: ${Number(local.latitude).toFixed(2)}° | ` +
      `LON: ${Number(local.longitude).toFixed(2)}°`;

    const tempArredondada = Math.round(current.temperature_2m);
    temperatureEl.textContent = tempArredondada;
    temperatureEl.setAttribute('data-text', String(tempArredondada));

    weatherDescEl.textContent =
      traduzirClima(current.weather_code);

    feelsLikeEl.textContent =
      `${Math.round(current.apparent_temperature)} °C`;

    humidityEl.textContent =
      `${current.relative_humidity_2m} %`;

    windSpeedEl.textContent =
      `${Math.round(current.wind_speed_10m)} km/h`;

    dayNightEl.textContent =
      current.is_day === 1
        ? 'MODO DIA ☀️'
        : 'MODO NOITE 🌙';

    renderizarProximasHoras(
      data.hourly,
      current.time
    );

    atualizarEfeitosVisuais(
      current.weather_code,
      current.is_day
    );

    weatherPanel.classList.remove('hidden');
    dispararGlitchScan(heroCardEl);

    setStatus('', false);

  } catch (error) {
    if (requestId !== requestSequence) return;

    console.error('Falha ao carregar clima:', error);

    setStatus(
      'Falha na comunicação meteorológica. ' +
      'Verifique sua conexão e tente novamente.'
    );
  }
}

// CITY SUGGESTIONS

function criarSugestao(local) {
  const li = document.createElement('li');

  li.setAttribute('role', 'option');
  li.tabIndex = 0;

  const img = document.createElement('img');

  img.className = 'suggestion-flag';
  img.src = getFlagUrl(local.country_code);
  img.alt = '';
  img.loading = 'lazy';

  const text = document.createElement('span');

  const strong = document.createElement('strong');

  strong.textContent = local.name || 'Local';

  text.appendChild(strong);

  const details = [
    local.admin1,
    local.country
  ].filter(Boolean).join(' — ');

  if (details) {
    text.append(`, ${details}`);
  }

  li.append(img, text);

  const choose = () => {
    cityInput.value = local.name || '';

    tocarSomEscaneamento();

    carregarClimaDeLocal(local);
  };

  li.addEventListener('click', choose);

  li.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose();
    }
  });

  return li;
}

async function buscarSugestoesCidades(termo) {
  const searchId = ++suggestionSequence;

  setStatus(`Escaneando coordenadas de "${termo}"...`);

  suggestionsList.classList.add('hidden');

  try {
    const params = new URLSearchParams({
      name: termo,
      count: '6',
      language: 'pt',
      format: 'json'
    });

    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (searchId !== suggestionSequence) return;

    const results = data.results || [];

    if (!results.length) {
      setStatus(`Cidade "${termo}" não encontrada no radar.`);
      return;
    }

    if (results.length === 1) {
      carregarClimaDeLocal(results[0]);
      return;
    }

    suggestionsList.replaceChildren(
      ...results.map(criarSugestao)
    );

    suggestionsList.classList.remove('hidden');

    setStatus(
      'Selecione a localização exata na lista acima:'
    );

  } catch (error) {
    if (searchId !== suggestionSequence) return;

    console.error('Falha na busca geográfica:', error);

    setStatus(
      'Erro ao consultar o serviço de geolocalização. ' +
      'Tente novamente.'
    );
  }
}

// SEARCH FORM

form.addEventListener('submit', event => {
  event.preventDefault();

  const term = cityInput.value.trim();

  if (term) {
    tocarSomEscaneamento();

    buscarSugestoesCidades(term);
  }
});

document.addEventListener('click', event => {
  if (!event.target.closest('.search-section')) {
    suggestionsList.classList.add('hidden');
  }
});

// START

iniciarDigitacaoIntro();

carregarClimaDeLocal({
  name: 'Cuiabá',
  admin1: 'Mato Grosso',
  country: 'Brasil',
  country_code: 'BR',
  latitude: -15.6014,
  longitude: -56.0979
});