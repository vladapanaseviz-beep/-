// @ts-nocheck

let db = null;
try {
  if (typeof supabase !== 'undefined') {
    const SUPABASE_URL = 'https://wwxlxitzczxtuvucvjprl.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_RKfHCA4XjW-zTaZWe9pQOw_h4KtdXTt';
    db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
} catch (e) { console.warn('Работаем без облака:', e); }

const SECTIONS = [
  { id: 'gallery',   title: 'Галерея',     photos: [] },
  { id: 'notes',     title: 'Записочки',   photos: [] },
  { id: 'wishes',    title: 'Желания',     photos: [] },
  { id: 'dates',     title: 'Даты',        photos: [] },
  { id: 'mood',      title: 'Настроение',  photos: [] },
  { id: 'song',      title: 'Наша песня',  photos: [] },
  { id: 'wheel',     title: 'Колесо',      photos: [] },
  { id: 'achieve',   title: 'Достижения',  photos: [] },
  { id: 'timeline',  title: 'Таймлайн',    photos: [] }
];

const STORAGE_ORDER = 'sections_order_v1';
const STORAGE_NAMES = 'couple_names_v1';
const STORAGE_LOCAL_WISHES = 'local_wishes_v1';
const STORAGE_LOCAL_NOTES = 'local_notes_v1';
const STORAGE_LOCAL_DATES = 'local_dates_v1';
const STORAGE_LOCAL_TIMELINE = 'local_timeline_v1';

let order = [];
let names = { v: 'Владик', s: 'Сашенька' };
let localWishes = [];
let localNotes = [];
let localDates = [];
let localTimeline = [];
let localMoods = JSON.parse(localStorage.getItem('app_moods') || '[]');
let localTracks = JSON.parse(localStorage.getItem('app_tracks') || '[]');
let localAchievements = JSON.parse(localStorage.getItem('app_achievements') || '[]');
let wheelOptions = JSON.parse(localStorage.getItem('app_wheel') || '["Гулять", "Кино", "Дома", "Кафе"]');

let currentDetailType = null;
let currentDetailId = null;

let idb = null;
let dbPhotos = []; 

function initGalleryDB() {
  if (!window.indexedDB) return;
  const request = indexedDB.open('GalleryDB', 1);
  request.onupgradeneeded = (e) => { e.target.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }); };
  request.onsuccess = (e) => { idb = e.target.result; loadPhotosFromDB(); };
}

function loadPhotosFromDB() {
  if (!idb) return;
  const tx = idb.transaction('photos', 'readonly');
  const req = tx.objectStore('photos').getAll();
  req.onsuccess = () => {
    dbPhotos.forEach(p => URL.revokeObjectURL(p.url));
    dbPhotos = req.result.map(item => ({ id: item.id, url: URL.createObjectURL(item.file) }));
    renderGallery();
  };
}

function handleUpload(event) {
  const files = event.target.files;
  if (!files || files.length === 0 || !idb) return;
  const tx = idb.transaction('photos', 'readwrite');
  const store = tx.objectStore('photos');
  for (let i = 0; i < files.length; i++) { store.add({ file: files[i] }); }
  tx.oncomplete = () => loadPhotosFromDB();
}

function deletePhoto(id) {
  if (!idb) return;
  if (confirm('Удалить это фото?')) {
    const tx = idb.transaction('photos', 'readwrite');
    tx.objectStore('photos').delete(id);
    tx.oncomplete = () => loadPhotosFromDB();
  }
}

function loadState() {
  try { order = JSON.parse(localStorage.getItem(STORAGE_ORDER)) || SECTIONS.map(s => s.id); } catch(e) { order = SECTIONS.map(s => s.id); }
  try { names = JSON.parse(localStorage.getItem(STORAGE_NAMES) || '{"v":"Владик","s":"Сашенька"}'); } catch(e) {}
  try { localWishes = JSON.parse(localStorage.getItem(STORAGE_LOCAL_WISHES) || '[]'); } catch(e) {}
  try { localNotes = JSON.parse(localStorage.getItem(STORAGE_LOCAL_NOTES) || '[]'); } catch(e) {}
  try { localDates = JSON.parse(localStorage.getItem(STORAGE_LOCAL_DATES) || '[]'); } catch(e) {}
  try { localTimeline = JSON.parse(localStorage.getItem(STORAGE_LOCAL_TIMELINE) || '[]'); } catch(e) {}
}
loadState();

function renderNames() {
  document.getElementById('name-vlad').textContent = names.v;
  document.getElementById('name-sasha').textContent = names.s;
  document.getElementById('hero-name-v').textContent = names.v;
  document.getElementById('hero-name-s').textContent = names.s;
  document.getElementById('miss-name-v').textContent = names.v;
  document.getElementById('miss-name-s').textContent = names.s;
}

function openSettings() { closeSidebar(); document.getElementById('settingsModal').classList.add('open'); renderNames(); }
function closeSettings() { document.getElementById('settingsModal').classList.remove('open'); }
function tryLogin() { document.getElementById('login').style.display = 'none'; }
setTimeout(() => { document.getElementById('login').style.display = 'none'; }, 100);
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }
function openGeneric(title, desc) { closeSidebar(); document.getElementById('genericTitle').textContent = title; document.getElementById('genericDesc').textContent = desc; document.getElementById('genericModal').classList.add('open'); }
function closeGeneric() { document.getElementById('genericModal').classList.remove('open'); }

// === ДЕТАЛИ ===
function openDetail(type, id) {
  currentDetailType = type; currentDetailId = id;
  let item, title, body, notes;
  if (type === 'wish') { item = localWishes.find(w => w.id === id); title = 'Желание'; body = item.text; notes = item.notes || ''; }
  else if (type === 'note') { item = localNotes.find(n => n.id === id); title = 'Записочка'; body = item.text; notes = item.notes || ''; }
  else if (type === 'date') { item = localDates.find(d => d.id === id); title = item.title; body = new Date(item.date_value).toLocaleDateString('ru-RU'); notes = item.notes || ''; }
  document.getElementById('detail-title').textContent = title;
  document.getElementById('detail-body').textContent = body;
  document.getElementById('detail-notes').value = notes;
  document.getElementById('detailModal').classList.add('open');
}
function closeDetail() { document.getElementById('detailModal').classList.remove('open'); currentDetailType = null; currentDetailId = null; }
function saveDetails() {
  const notes = document.getElementById('detail-notes').value;
  if (currentDetailType === 'wish') { const item = localWishes.find(w => w.id === currentDetailId); if (item) { item.notes = notes; localStorage.setItem(STORAGE_LOCAL_WISHES, JSON.stringify(localWishes)); } }
  else if (currentDetailType === 'note') { const item = localNotes.find(n => n.id === currentDetailId); if (item) { item.notes = notes; localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes)); } }
  else if (currentDetailType === 'date') { const item = localDates.find(d => d.id === currentDetailId); if (item) { item.notes = notes; localStorage.setItem(STORAGE_LOCAL_DATES, JSON.stringify(localDates)); } }
  closeDetail();
}
function deleteDetailItem() {
  if (!confirm('Точно удалить?')) return;
  if (currentDetailType === 'wish') { localWishes = localWishes.filter(w => w.id !== currentDetailId); localStorage.setItem(STORAGE_LOCAL_WISHES, JSON.stringify(localWishes)); renderWishes(localWishes); }
  else if (currentDetailType === 'note') { localNotes = localNotes.filter(n => n.id !== currentDetailId); localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes)); renderNotes(localNotes); }
  else if (currentDetailType === 'date') { localDates = localDates.filter(d => d.id !== currentDetailId); localStorage.setItem(STORAGE_LOCAL_DATES, JSON.stringify(localDates)); renderDates(localDates); }
  closeDetail();
}

// === ГАЛЕРЕЯ ===
function openGallery() { closeSidebar(); document.getElementById('galleryModal').classList.add('open'); }
function closeGallery() { document.getElementById('galleryModal').classList.remove('open'); }
function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  grid.innerHTML = '';
  if (dbPhotos.length === 0) { grid.innerHTML = '<div class="gallery-empty">Здесь пока нет фотографий.</div>'; return; }
  dbPhotos.forEach((photo) => {
    const div = document.createElement('div');
    div.className = 'gallery-item';
    div.innerHTML = `<img src="${photo.url}"><button class="note-delete-btn" onclick="deletePhoto(${photo.id})">✕</button>`;
    grid.appendChild(div);
  });
}

// === ЗАПИСОЧКИ ===
function openNotes() { closeSidebar(); document.getElementById('notesModal').classList.add('open'); renderNotes(localNotes); }
function closeNotes() { document.getElementById('notesModal').classList.remove('open'); }
function sendNote() {
  const text = document.getElementById('noteText').value.trim();
  if (!text) return;
  localNotes.unshift({ id: Date.now(), text: text, notes: '' });
  localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes));
  document.getElementById('noteText').value = '';
  renderNotes(localNotes);
}
function renderNotes(notes) {
  const grid = document.getElementById('notesGrid');
  grid.innerHTML = notes.map(n => `<div class="note-item" onclick="openDetail('note', ${n.id})">${n.text}</div>`).join('');
}

// === ЖЕЛАНИЯ ===
function openWishes() { closeSidebar(); document.getElementById('wishesModal').classList.add('open'); renderWishes(localWishes); }
function closeWishes() { document.getElementById('wishesModal').classList.remove('open'); }
function addWish() {
  const text = document.getElementById('wishText').value.trim();
  if (!text) return;
  localWishes.push({ id: Date.now(), text: text, is_done: false, notes: '' });
  localStorage.setItem(STORAGE_LOCAL_WISHES, JSON.stringify(localWishes));
  document.getElementById('wishText').value = '';
  renderWishes(localWishes);
}
function renderWishes(wishes) {
  const list = document.getElementById('wishesList');
  list.innerHTML = wishes.map(w => `<div class="wish-item ${w.is_done ? 'done' : ''}" onclick="openDetail('wish', ${w.id})">${w.text}</div>`).join('');
  const done = wishes.filter(w => w.is_done).length;
  const pct = wishes.length ? Math.round((done / wishes.length) * 100) : 0;
  document.getElementById('wishes-progress-fill').style.width = pct + '%';
  document.getElementById('wishes-progress-pct').textContent = pct + '%';
}

// === ДАТЫ ===
function openDates() { closeSidebar(); document.getElementById('datesModal').classList.add('open'); renderDates(localDates); }
function closeDates() { document.getElementById('datesModal').classList.remove('open'); }
function addDate() {
  const title = document.getElementById('dateTitle').value.trim();
  const dateVal = document.getElementById('dateValue').value;
  if (!title || !dateVal) return;
  localDates.push({ id: Date.now(), title: title, date_value: new Date(dateVal).toISOString(), notes: '' });
  localStorage.setItem(STORAGE_LOCAL_DATES, JSON.stringify(localDates));
  renderDates(localDates);
}
function renderDates(dates) {
  const list = document.getElementById('datesList');
  list.innerHTML = dates.map(d => `<div class="date-item" onclick="openDetail('date', ${d.id})">${d.title}</div>`).join('');
}

// === ВРЕМЯ ===
const startTogether = new Date('2025-12-05T04:45:00');
const startFriends  = new Date('2025-10-28T11:05:00');
function pad(n) { return String(n).padStart(2, '0'); }
function diffParts(start, end = new Date()) {
  if (end < start) return { y: 0, m: 0, d: 0, hh: 0, mm: 0, ss: 0 };
  let y = end.getFullYear() - start.getFullYear(); let m = end.getMonth() - start.getMonth(); let d = end.getDate() - start.getDate();
  let hh = end.getHours() - start.getHours(); let mm = end.getMinutes() - start.getMinutes(); let ss = end.getSeconds() - start.getSeconds();
  if (ss < 0) { ss += 60; mm--; } if (mm < 0) { mm += 60; hh--; } if (hh < 0) { hh += 24; d--; }
  if (d < 0) { const p = new Date(end.getFullYear(), end.getMonth(), 0).getDate(); d += p; m--; }
  if (m < 0) { m += 12; y--; }
  return { y, m, d, hh, mm, ss };
}
function updateCounter(selector, startDate) {
  const box = document.querySelector(selector);
  if (!box) return;
  const p = diffParts(startDate);
  box.querySelector('[data-k="months"]').textContent  = p.y * 12 + p.m;
  box.querySelector('[data-k="remDays"]').textContent = p.d;
  box.querySelector('[data-k="hours"]').textContent   = pad(p.hh);
  box.querySelector('[data-k="minutes"]').textContent = pad(p.mm);
  box.querySelector('[data-k="seconds"]').textContent = pad(p.ss);
}
function tick() { updateCounter('.counter-box.together', startTogether); updateCounter('.counter-box.friends', startFriends); }
tick(); setInterval(tick, 1000);

let currentMode = 'together';
function openTimeModal(mode) { currentMode = mode; document.getElementById('timeModal').classList.add('open'); updateTimeModal(); }
function closeTimeModal() { document.getElementById('timeModal').classList.remove('open'); }
function updateTimeModal() {
  const start = currentMode === 'together' ? startTogether : startFriends;
  const now = new Date(); let diff = now - start; if (diff < 0) diff = 0;
  const totalSec = Math.floor(diff / 1000); const days = Math.max(0, Math.floor(diff / 86400000) + 1);
  document.getElementById('timeModalTitle').innerHTML = currentMode === 'friends' ? 'Наша <span class="accent">дружба</span>' : 'Наше <span class="accent">время</span>';
  document.getElementById('modal-day-num').textContent = days;
  document.getElementById('modal-day-lbl').textContent = (currentMode === 'together' ? 'день вместе' : 'день дружбы');
  const target = 1000; const pct = Math.min(100, (days / target) * 100);
  document.getElementById('modal-progress-pct').textContent = pct.toFixed(1) + '%';
  setTimeout(() => { document.getElementById('modal-progress-fill').style.width = pct + '%'; }, 100);
  const left = Math.max(0, target - days);
  document.getElementById('modal-progress-hint').innerHTML = '— осталось <strong>' + left + '</strong> дней';
  const s = getSeasonsCount(start, now);
  document.getElementById('season-winter').textContent = s.winter; document.getElementById('season-spring').textContent = s.spring;
  document.getElementById('season-summer').textContent = s.summer; document.getElementById('season-autumn').textContent = s.autumn;
  const untilAnn = daysUntilNextAnniversary(currentMode);
  document.getElementById('modal-anniv-num').textContent = untilAnn;
  document.getElementById('modal-anniv-lbl').textContent = currentMode === 'friends' ? 'дней до 28 октября' : 'дней до 5 декабря';
  const hours = Math.floor(totalSec / 3600); const minutes = Math.floor(totalSec / 60);
  document.getElementById('equiv-hours').textContent = fmtNum(hours); document.getElementById('equiv-minutes').textContent = fmtNum(minutes); document.getElementById('equiv-seconds').textContent = fmtNum(totalSec);
}
function getSeasonsCount(start, now) {
  const sets = { winter: new Set(), spring: new Set(), summer: new Set(), autumn: new Set() };
  let d = new Date(start.getFullYear(), start.getMonth(), 1); const end = new Date(now.getFullYear(), now.getMonth(), 1);
  while (d <= end) {
    const m = d.getMonth(); const y = d.getFullYear();
    if (m === 11) sets.winter.add(y); else if (m <= 1) sets.winter.add(y - 1);
    else if (m <= 4) sets.spring.add(y); else if (m <= 7) sets.summer.add(y); else sets.autumn.add(y);
    d = new Date(y, m + 1, 1);
  }
  return { winter: sets.winter.size, spring: sets.spring.size, summer: sets.summer.size, autumn: sets.autumn.size };
}
function daysUntilNextAnniversary(mode) {
  const now = new Date(); now.setHours(0,0,0,0);
  const year = now.getFullYear();
  const month = mode === 'friends' ? 9 : 11;
  const day   = mode === 'friends' ? 28 : 5;
  let ann = new Date(year, month, day);
  if (ann < now) ann = new Date(year + 1, month, day);
  return Math.ceil((ann - now) / 86400000);
}
function fmtNum(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
setInterval(() => { if (document.getElementById('timeModal').classList.contains('open')) updateTimeModal(); }, 1000);

// === СКУЧАЮ ===
let missData = { v: 0, s: 0 };
function addMiss(who) {
  missData[who]++;
  document.getElementById(who === 'v' ? 'miss-v' : 'miss-s').textContent = missData[who];
  const total = missData.v + missData.s;
  document.getElementById('miss-bar-blue').style.width = (missData.v / total * 100) + '%';
  document.getElementById('miss-bar-rose').style.width = (missData.s / total * 100) + '%';
  if (navigator.vibrate) navigator.vibrate(20);
}

// === КАРТОЧКИ ===
const CARD_CURL_SVG = `<svg width="46" height="10" viewBox="0 0 46 10"><path d="M0,5 L34,5 C38,5 42,4 42,2 C42,0 38,0 37,2 C36,4 39,6 44,5" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function renderSections() {
  const secs = [
    { id: 'gallery', title: 'Галерея', action: 'openGallery()' }, { id: 'notes', title: 'Записочки', action: 'openNotes()' },
    { id: 'wishes', title: 'Желания', action: 'openWishes()' }, { id: 'dates', title: 'Даты', action: 'openDates()' },
    { id: 'mood', title: 'Настроение', action: 'openMoods()' }, { id: 'song', title: 'Наша песня', action: 'openMusic()' },
    { id: 'wheel', title: 'Колесо', action: 'openWheel()' }, { id: 'achieve', title: 'Достижения', action: 'openAchievements()' },
    { id: 'timeline', title: 'Таймлайн', action: 'openTimeline()' },
  ];
  
  document.getElementById('sections').innerHTML = secs.map((s, idx) => {
    // Возвращаем цветовые классы
    let colorClass = 'color-mixed';
    if (idx % 3 === 0) colorClass = 'color-rose';
    else if (idx % 3 === 1) colorClass = 'color-blue';

    return `
    <div class="section-card ${colorClass}" onclick="${s.action}">
      <div class="card-slides">
        <div class="card-slide empty"></div>
      </div>
      <div class="card-top">
        <div>
          <div class="card-name">${s.title}</div>
          <div class="card-curl">${CARD_CURL_SVG}</div>
        </div>
        <div class="card-arrow-top">→</div>
      </div>
    </div>
  `}).join('');
}

// === ОСТАЛЬНОЕ ===
function openMoods() { closeSidebar(); document.getElementById('moodsModal').classList.add('open'); renderMoods(); }
function closeMoods() { document.getElementById('moodsModal').classList.remove('open'); }
function renderMoods() {
  const grid = document.getElementById('mood-grid');
  let html = `<div class="mood-item" onclick="setMood('😊')">😊<span>Радость</span></div><div class="mood-item" onclick="setMood('🥰')">🥰<span>Любовь</span></div><div class="mood-item" onclick="setMood('😴')">😴<span>Сон</span></div><div class="mood-item" onclick="setMood('😢')">😢<span>Грусть</span></div><div class="mood-item" onclick="setMood('😡')">😡<span>Злость</span></div>`;
  localMoods.forEach(m => { html += `<div class="mood-item" onclick="setMood('${m.emoji}')">${m.emoji}<span>${m.text}</span></div>`; });
  grid.innerHTML = html;
}
function setMood(emoji) { document.getElementById('mood-current').innerHTML = `Ты выбрал: <span style="font-size:30px;">${emoji}</span>`; }
function addCustomMood() {
  const emoji = prompt('Смайлик:'); const text = prompt('Название:');
  if (emoji && text) { localMoods.push({ emoji, text }); localStorage.setItem('app_moods', JSON.stringify(localMoods)); renderMoods(); }
}

function openMusic() { closeSidebar(); document.getElementById('musicModal').classList.add('open'); renderTracks(); }
function closeMusic() { closeSidebar(); document.getElementById('musicModal').classList.remove('open'); document.getElementById('audio-player').pause(); }
function renderTracks() {
  const list = document.getElementById('music-list');
  if (localTracks.length === 0) { list.innerHTML = '<div style="text-align:center; color:gray;">Нет треков</div>'; return; }
  list.innerHTML = localTracks.map((t, i) => `<div class="music-track" onclick="playTrack(${i})"><div>${t.title}</div><div style="color:gray; font-size:12px;">${t.artist}</div></div>`).join('');
}
function addTrackPrompt() {
  const title = prompt('Название трека:'); const artist = prompt('Исполнитель:'); const url = prompt('Ссылка на MP3:');
  if (title && url) { localTracks.push({ title, artist, url }); localStorage.setItem('app_tracks', JSON.stringify(localTracks)); renderTracks(); }
}
let currentTrackIdx = -1;
function playTrack(idx) {
  const audio = document.getElementById('audio-player'); const t = localTracks[idx];
  document.getElementById('music-title').textContent = t.title; document.getElementById('music-artist').textContent = t.artist || 'Неизвестен';
  audio.src = t.url; audio.play(); document.getElementById('play-btn').textContent = '⏸'; currentTrackIdx = idx;
}
function togglePlay() {
  const audio = document.getElementById('audio-player');
  if (audio.paused) { audio.play(); document.getElementById('play-btn').textContent = '⏸'; } else { audio.pause(); document.getElementById('play-btn').textContent = '▶'; }
}
function updateProgress() {
  const audio = document.getElementById('audio-player'); if (!audio.duration) return;
  document.getElementById('music-progress').style.width = (audio.currentTime / audio.duration * 100) + '%';
  document.getElementById('music-current-time').textContent = formatTime(audio.currentTime); document.getElementById('music-duration').textContent = formatTime(audio.duration);
}
function formatTime(sec) { const m = Math.floor(sec / 60); const s = Math.floor(sec % 60); return `${m}:${String(s).padStart(2, '0')}`; }
function seekMusic(e) {
  const audio = document.getElementById('audio-player'); if (!audio.duration) return;
  const rect = e.target.getBoundingClientRect(); audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
}
function nextTrack() { if (currentTrackIdx < localTracks.length - 1) playTrack(currentTrackIdx + 1); }
function prevTrack() { if (currentTrackIdx > 0) playTrack(currentTrackIdx - 1); }

function openWheel() { closeSidebar(); document.getElementById('wheelModal').classList.add('open'); drawWheel(); }
function closeWheel() { closeSidebar(); document.getElementById('wheelModal').classList.remove('open'); }
let spinning = false;
function drawWheel() {
  const canvas = document.getElementById('wheelCanvas'); const ctx = canvas.getContext('2d');
  const colors = ['#E8457F', '#3B82F6', '#FFE0EC', '#DCEAFE', '#FFD700']; const arc = (2 * Math.PI) / wheelOptions.length;
  ctx.clearRect(0, 0, 300, 300);
  wheelOptions.forEach((opt, i) => {
    ctx.beginPath(); ctx.fillStyle = colors[i % colors.length]; ctx.moveTo(150, 150); ctx.arc(150, 150, 150, i * arc, (i + 1) * arc); ctx.fill();
    ctx.save(); ctx.translate(150, 150); ctx.rotate(i * arc + arc / 2); ctx.textAlign = 'center'; ctx.fillStyle = '#FFF'; ctx.font = 'bold 16px Inter'; ctx.fillText(opt, 90, 5); ctx.restore();
  });
}
function spinWheel() {
  if (spinning) return; spinning = true;
  const canvas = document.getElementById('wheelCanvas'); const randomDeg = Math.floor(Math.random() * 2000) + 1440;
  canvas.style.transform = `rotate(${randomDeg}deg)`;
  setTimeout(() => {
    spinning = false; const actualDeg = randomDeg % 360;
    const selectedIdx = Math.floor((360 - actualDeg) / (360 / wheelOptions.length)) % wheelOptions.length;
    document.getElementById('wheel-result').textContent = `Выпало: ${wheelOptions[selectedIdx]}`;
  }, 4000);
}
function editWheel() {
  const newOpts = prompt('Варианты через запятую:', wheelOptions.join(', '));
  if (newOpts) { wheelOptions = newOpts.split(',').map(s => s.trim()); localStorage.setItem('app_wheel', JSON.stringify(wheelOptions)); drawWheel(); }
}

function openAchievements() { closeSidebar(); document.getElementById('achieveModal').classList.add('open'); renderAchievements(); }
function closeAchievements() { closeSidebar(); document.getElementById('achieveModal').classList.remove('open'); }
function renderAchievements() {
  const grid = document.getElementById('achievements-grid');
  const days = Math.floor((new Date() - new Date('2025-12-05')) / 86400000);
  let html = '';
  if (days >= 100) html += `<div class="achievement-badge"><span class="ach-icon">🏆</span><div class="ach-title">100 дней</div></div>`;
  if (days >= 365) html += `<div class="achievement-badge"><span class="ach-icon">👑</span><div class="ach-title">1 год</div></div>`;
  localAchievements.forEach(a => { html += `<div class="achievement-badge"><span class="ach-icon">${a.icon}</span><div class="ach-title">${a.title}</div></div>`; });
  grid.innerHTML = html || '<div style="text-align:center; width:100%; grid-column: span 2;">Пока нет достижений</div>';
}
function addAchievementPrompt() {
  const title = prompt('Название достижения:'); if (!title) return;
  const icon = prompt('Иконка:') || '⭐';
  localAchievements.push({ title, icon }); localStorage.setItem('app_achievements', JSON.stringify(localAchievements)); renderAchievements();
}

function burstConfetti(count) {
  const wrap = document.getElementById('confetti'); const colors = ['#E8457F', '#3B82F6', '#FFE0EC', '#DCEAFE', '#FFD700'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div'); p.className = 'confetti-piece';
    p.style.left = Math.random() * 100 + '%'; p.style.top = '-20px'; p.style.background = colors[Math.floor(Math.random() * colors.length)];
    p.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px'; p.style.width = (6 + Math.random() * 8) + 'px'; p.style.height = (6 + Math.random() * 8) + 'px';
    p.style.animationDuration = (2 + Math.random() * 2) + 's'; p.style.animationDelay = (Math.random() * 0.4) + 's';
    wrap.appendChild(p); setTimeout(() => p.remove(), 5000);
  }
}

(function initSparks() {
  const wrap = document.getElementById('sparks');
  for (let i = 0; i < 22; i++) {
    const s = document.createElement('div'); s.className = 'spark' + (i % 2 ? ' blue' : '');
    s.style.left = Math.random() * 100 + '%'; s.style.top = (100 + Math.random() * 20) + '%';
    s.style.animationDuration = (12 + Math.random() * 15) + 's'; s.style.animationDelay = (Math.random() * 20) + 's';
    wrap.appendChild(s);
  }
})();

(function initTrail() {
  const wrap = document.getElementById('trail');
  const PAW_SVG = `<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor"><ellipse cx="11" cy="15" rx="5" ry="4.2"/><ellipse cx="5.5" cy="9" rx="2" ry="2.6"/><ellipse cx="16.5" cy="9" rx="2" ry="2.6"/><ellipse cx="8.5" cy="5.5" rx="1.7" ry="2.2"/><ellipse cx="13.5" cy="5.5" rx="1.7" ry="2.2"/></svg>`;
  document.addEventListener('touchstart', (e) => { 
    const p = document.createElement('div'); p.className = 'trail-paw';
    p.style.left = e.touches[0].clientX + 'px'; p.style.top = e.touches[0].clientY + 'px';
    p.innerHTML = PAW_SVG; wrap.appendChild(p); setTimeout(() => p.remove(), 1300);
  }, { passive: true });
})();

// ИНИЦИАЛИЗАЦИЯ
initGalleryDB();
renderSections();
renderNames();
