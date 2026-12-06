// @ts-nocheck

// --- БАЗА ДАННЫХ (Заглушка на время) ---
let db = null; 

// --- ПЕРЕМЕННЫЕ ---
let currentUser = 'v';
let names = { v: 'Владик', s: 'Сашенька' };
let missData = { v: 0, s: 0 };
let localMoods = JSON.parse(localStorage.getItem('app_moods') || '[]');
let localTracks = JSON.parse(localStorage.getItem('app_tracks') || '[]');
let localAchievements = JSON.parse(localStorage.getItem('app_achievements') || '[]');
let wheelOptions = JSON.parse(localStorage.getItem('app_wheel') || '["Гулять", "Кино", "Дома", "Кафе"]');

// --- АВТОРИЗАЦИЯ ---
function tryLogin() {
  document.getElementById('login').classList.add('hidden');
  setTimeout(() => { document.getElementById('login').style.display = 'none'; }, 500);
}
// Автовход при загрузке
setTimeout(tryLogin, 100);

// --- НАВИГАЦИЯ ---
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }
function openSettings() { closeSidebar(); document.getElementById('settingsModal').classList.add('open'); }
function closeSettings() { document.getElementById('settingsModal').classList.remove('open'); }
function openGeneric() { closeSidebar(); document.getElementById('genericModal').classList.add('open'); }
function closeGeneric() { document.getElementById('genericModal').classList.remove('open'); }

// --- СКУЧАЮ ---
function addMiss(who) {
  missData[who]++;
  document.getElementById(who === 'v' ? 'miss-v' : 'miss-s').textContent = missData[who];
  const total = missData.v + missData.s;
  document.getElementById('miss-bar-blue').style.width = (missData.v / total * 100) + '%';
  document.getElementById('miss-bar-rose').style.width = (missData.s / total * 100) + '%';
  if (navigator.vibrate) navigator.vibrate(20);
}

// --- СЧЕТЧИКИ ---
const startTogether = new Date('2025-12-05T04:45:00');
function diffParts(start, end = new Date()) {
  if (end < start) return { y: 0, m: 0, d: 0, hh: 0, mm: 0, ss: 0 };
  let y = end.getFullYear() - start.getFullYear();
  let m = end.getMonth() - start.getMonth();
  let d = end.getDate() - start.getDate();
  let hh = end.getHours() - start.getHours();
  let mm = end.getMinutes() - start.getMinutes();
  let ss = end.getSeconds() - start.getSeconds();
  if (ss < 0) { ss += 60; mm--; }
  if (mm < 0) { mm += 60; hh--; }
  if (hh < 0) { hh += 24; d--; }
  if (d < 0) { const p = new Date(end.getFullYear(), end.getMonth(), 0).getDate(); d += p; m--; }
  if (m < 0) { m += 12; y--; }
  return { y, m, d, hh, mm, ss };
}
function tick() {
  const p = diffParts(startTogether);
  const box = document.querySelector('.counter-box.together');
  box.querySelector('[data-k="months"]').textContent = p.y * 12 + p.m;
  box.querySelector('[data-k="remDays"]').textContent = p.d;
  box.querySelector('[data-k="hours"]').textContent = String(p.hh).padStart(2, '0');
  box.querySelector('[data-k="minutes"]').textContent = String(p.mm).padStart(2, '0');
  box.querySelector('[data-k="seconds"]').textContent = String(p.ss).padStart(2, '0');
}
setInterval(tick, 1000); tick();

// --- НАСТРОЕНИЕ ---
function openMoods() { closeSidebar(); document.getElementById('moodsModal').classList.add('open'); renderMoods(); }
function closeMoods() { document.getElementById('moodsModal').classList.remove('open'); }

function renderMoods() {
  const grid = document.getElementById('mood-grid');
  // Оставляем стандартные
  let html = `
    <div class="mood-item" onclick="setMood('😊')">😊<span>Радость</span></div>
    <div class="mood-item" onclick="setMood('🥰')">🥰<span>Любовь</span></div>
    <div class="mood-item" onclick="setMood('😴')">😴<span>Сон</span></div>
    <div class="mood-item" onclick="setMood('😢')">😢<span>Грусть</span></div>
    <div class="mood-item" onclick="setMood('😡')">😡<span>Злость</span></div>
  `;
  // Добавляем кастомные
  localMoods.forEach(m => {
    html += `<div class="mood-item" onclick="setMood('${m.emoji}')">${m.emoji}<span>${m.text}</span></div>`;
  });
  grid.innerHTML = html;
}

function setMood(emoji) {
  document.getElementById('mood-current').innerHTML = `Ты выбрал: <span style="font-size:30px;">${emoji}</span>`;
  if (navigator.vibrate) navigator.vibrate(15);
}

function addCustomMood() {
  const emoji = prompt('Введи смайлик (например, 🦄):');
  const text = prompt('Введи название настроения (например, Мечтаю):');
  if (emoji && text) {
    localMoods.push({ emoji, text });
    localStorage.setItem('app_moods', JSON.stringify(localMoods));
    renderMoods();
  }
}

// --- МУЗЫКА ---
function openMusic() { closeSidebar(); document.getElementById('musicModal').classList.add('open'); renderTracks(); }
function closeMusic() { closeSidebar(); document.getElementById('musicModal').classList.remove('open'); document.getElementById('audio-player').pause(); }

function renderTracks() {
  const list = document.getElementById('music-list');
  if (localTracks.length === 0) { list.innerHTML = '<div style="text-align:center; color:gray;">Нет треков</div>'; return; }
  list.innerHTML = localTracks.map((t, i) => `
    <div class="music-track" onclick="playTrack(${i})">
      <div>${t.title}</div>
      <div style="color:gray; font-size:12px;">${t.artist}</div>
    </div>
  `).join('');
}

function addTrackPrompt() {
  const title = prompt('Название трека:');
  const artist = prompt('Исполнитель:');
  const url = prompt('Ссылка на MP3 (прямая):');
  if (title && url) {
    localTracks.push({ title, artist, url });
    localStorage.setItem('app_tracks', JSON.stringify(localTracks));
    renderTracks();
  }
}

let currentTrackIdx = -1;
function playTrack(idx) {
  const audio = document.getElementById('audio-player');
  const t = localTracks[idx];
  document.getElementById('music-title').textContent = t.title;
  document.getElementById('music-artist').textContent = t.artist || 'Неизвестен';
  audio.src = t.url;
  audio.play();
  document.getElementById('play-btn').textContent = '⏸';
  currentTrackIdx = idx;
}

function togglePlay() {
  const audio = document.getElementById('audio-player');
  if (audio.paused) { audio.play(); document.getElementById('play-btn').textContent = '⏸'; }
  else { audio.pause(); document.getElementById('play-btn').textContent = '▶'; }
}

function updateProgress() {
  const audio = document.getElementById('audio-player');
  if (!audio.duration) return;
  document.getElementById('music-progress').style.width = (audio.currentTime / audio.duration * 100) + '%';
  document.getElementById('music-current-time').textContent = formatTime(audio.currentTime);
  document.getElementById('music-duration').textContent = formatTime(audio.duration);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60); const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function seekMusic(e) {
  const audio = document.getElementById('audio-player');
  if (!audio.duration) return;
  const rect = e.target.getBoundingClientRect();
  const pos = (e.clientX - rect.left) / rect.width;
  audio.currentTime = pos * audio.duration;
}

function nextTrack() {
  if (currentTrackIdx < localTracks.length - 1) playTrack(currentTrackIdx + 1);
}

function prevTrack() {
  if (currentTrackIdx > 0) playTrack(currentTrackIdx - 1);
}

// --- КОЛЕСО ---
function openWheel() { closeSidebar(); document.getElementById('wheelModal').classList.add('open'); drawWheel(); }
function closeWheel() { closeSidebar(); document.getElementById('wheelModal').classList.remove('open'); }

let spinning = false;
function drawWheel() {
  const canvas = document.getElementById('wheelCanvas');
  const ctx = canvas.getContext('2d');
  const colors = ['#E8457F', '#3B82F6', '#FFE0EC', '#DCEAFE', '#FFD700'];
  const arc = (2 * Math.PI) / wheelOptions.length;
  
  ctx.clearRect(0, 0, 300, 300);
  wheelOptions.forEach((opt, i) => {
    ctx.beginPath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.moveTo(150, 150);
    ctx.arc(150, 150, 150, i * arc, (i + 1) * arc);
    ctx.fill();
    
    ctx.save();
    ctx.translate(150, 150);
    ctx.rotate(i * arc + arc / 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 16px Inter';
    ctx.fillText(opt, 90, 5);
    ctx.restore();
  });
}

function spinWheel() {
  if (spinning) return;
  spinning = true;
  const canvas = document.getElementById('wheelCanvas');
  const randomDeg = Math.floor(Math.random() * 2000) + 1440; // 4-5 полных оборотов
  canvas.style.transform = `rotate(${randomDeg}deg)`;
  
  setTimeout(() => {
    spinning = false;
    const actualDeg = randomDeg % 360;
    const selectedIdx = Math.floor((360 - actualDeg) / (360 / wheelOptions.length)) % wheelOptions.length;
    document.getElementById('wheel-result').textContent = `Выпало: ${wheelOptions[selectedIdx]}`;
    if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
  }, 4000);
}

function editWheel() {
  const newOpts = prompt('Введи варианты через запятую (например: Кино, Гулять, Спать):');
  if (newOpts) {
    wheelOptions = newOpts.split(',').map(s => s.trim());
    localStorage.setItem('app_wheel', JSON.stringify(wheelOptions));
    drawWheel();
  }
}

// --- ДОСТИЖЕНИЯ ---
function openAchievements() { closeSidebar(); document.getElementById('achieveModal').classList.add('open'); renderAchievements(); }
function closeAchievements() { closeSidebar(); document.getElementById('achieveModal').classList.remove('open'); }

function renderAchievements() {
  const grid = document.getElementById('achievements-grid');
  
  // Автоматические
  const days = Math.floor((new Date() - startTogether) / 86400000);
  let html = '';
  if (days >= 100) html += `<div class="achievement-badge"><span class="ach-icon">🏆</span><div class="ach-title">100 дней</div></div>`;
  if (days >= 365) html += `<div class="achievement-badge"><span class="ach-icon">👑</span><div class="ach-title">1 год</div></div>`;
  
  // Ручные
  localAchievements.forEach(a => {
    html += `<div class="achievement-badge"><span class="ach-icon">${a.icon}</span><div class="ach-title">${a.title}</div></div>`;
  });
  
  grid.innerHTML = html || '<div style="text-align:center; width:100%; grid-column: span 2;">Пока нет достижений</div>';
}

function addAchievementPrompt() {
  const title = prompt('Название достижения (например, Первый поцелуй):');
  if (!title) return;
  const icon = prompt('Эмодзи-иконка (например, 💋):') || '⭐';
  localAchievements.push({ title, icon });
  localStorage.setItem('app_achievements', JSON.stringify(localAchievements));
  renderAchievements();
}

// --- КАРТОЧКИ (Разделы) ---
function renderSections() {
  const secs = [
    { title: 'Галерея', action: 'openGeneric()' },
    { title: 'Записочки', action: 'openGeneric()' },
    { title: 'Желания', action: 'openGeneric()' },
    { title: 'Настроение', action: 'openMoods()' },
    { title: 'Наша песня', action: 'openMusic()' },
    { title: 'Колесо', action: 'openWheel()' },
    { title: 'Достижения', action: 'openAchievements()' },
  ];
  document.getElementById('sections').innerHTML = secs.map(s => `
    <div class="section-card" onclick="${s.action}">
      <div class="card-name">${s.title}</div>
      <div style="color:var(--rose);">→</div>
    </div>
  `).join('');
}

renderSections();
