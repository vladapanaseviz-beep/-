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
const STORAGE_HIDDEN = 'sections_hidden_v1';
const STORAGE_TITLES = 'sections_titles_v1';
const STORAGE_COLORS = 'sections_colors_v1';
const STORAGE_NAMES = 'couple_names_v1';
const STORAGE_LOCAL_WISHES = 'local_wishes_v1';
const STORAGE_LOCAL_NOTES = 'local_notes_v1';
const STORAGE_LOCAL_DATES = 'local_dates_v1';
const STORAGE_LOCAL_TIMELINE = 'local_timeline_v1';

let editing = false;
let order = [];
let hidden = [];
let customTitles = {};
let customColors = {};
let names = { v: 'Владик', s: 'Сашенька' };

let localWishes = [];
let localNotes = [];
let localDates = [];
let localTimeline = [];
let localMoods = JSON.parse(localStorage.getItem('app_moods') || '[]');
let localTracks = JSON.parse(localStorage.getItem('app_tracks') || '[]');
let localAchievements = JSON.parse(localStorage.getItem('app_achievements') || '[]');
let wheelOptions = JSON.parse(localStorage.getItem('app_wheel') || '["Гулять", "Кино", "Дома", "Кафе"]');

// БАЗА ДЛЯ ФОТО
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

// ЗАГРУЗКА НАСТРОЕК
function loadState() {
  try {
    const o = JSON.parse(localStorage.getItem(STORAGE_ORDER) || 'null');
    if (Array.isArray(o) && o.length === SECTIONS.length) order = o;
    else order = SECTIONS.map(s => s.id);
  } catch(e) { order = SECTIONS.map(s => s.id); }
  try { hidden = JSON.parse(localStorage.getItem(STORAGE_HIDDEN) || '[]'); } catch(e) { hidden = []; }
  try { customTitles = JSON.parse(localStorage.getItem(STORAGE_TITLES) || '{}'); } catch(e) { customTitles = {}; }
  try { customColors = JSON.parse(localStorage.getItem(STORAGE_COLORS) || '{}'); } catch(e) { customColors = {}; }
  try { names = JSON.parse(localStorage.getItem(STORAGE_NAMES) || '{"v":"Владик","s":"Сашенька"}'); } catch(e) { names = {v: 'Владик', s: 'Сашенька'}; }
  
  try { localWishes = JSON.parse(localStorage.getItem(STORAGE_LOCAL_WISHES) || '[]'); } catch(e) { localWishes = []; }
  try { localNotes = JSON.parse(localStorage.getItem(STORAGE_LOCAL_NOTES) || '[]'); } catch(e) { localNotes = []; }
  try { localDates = JSON.parse(localStorage.getItem(STORAGE_LOCAL_DATES) || '[]'); } catch(e) { localDates = []; }
  try { localTimeline = JSON.parse(localStorage.getItem(STORAGE_LOCAL_TIMELINE) || '[]'); } catch(e) { localTimeline = []; }
}

function saveOrder() { localStorage.setItem(STORAGE_ORDER, JSON.stringify(order)); }
function saveHidden() { localStorage.setItem(STORAGE_HIDDEN, JSON.stringify(hidden)); }
function saveTitles() { localStorage.setItem(STORAGE_TITLES, JSON.stringify(customTitles)); }
function saveColors() { localStorage.setItem(STORAGE_COLORS, JSON.stringify(customColors)); }
function saveNames() { localStorage.setItem(STORAGE_NAMES, JSON.stringify(names)); }
function saveLocalWishes() { localStorage.setItem(STORAGE_LOCAL_WISHES, JSON.stringify(localWishes)); }
function saveLocalNotes() { localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes)); }
function saveLocalDates() { localStorage.setItem(STORAGE_LOCAL_DATES, JSON.stringify(localDates)); }
function saveLocalTimeline() { localStorage.setItem(STORAGE_LOCAL_TIMELINE, JSON.stringify(localTimeline)); }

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

// ГАЛЕРЕЯ
function openGallery() { closeSidebar(); document.getElementById('galleryModal').classList.add('open'); }
function closeGallery() { document.getElementById('galleryModal').classList.remove('open'); }
function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  grid.innerHTML = '';
  if (dbPhotos.length === 0) { grid.innerHTML = '<div class="gallery-empty">Здесь пока нет фотографий.</div>'; return; }
  dbPhotos.forEach((photo) => {
    const div = document.createElement('div');
    div.className = 'gallery-item';
    div.innerHTML = `<img src="${photo.url}" alt="Фото"><button class="note-delete-btn" onclick="deletePhoto(${photo.id})">✕</button>`;
    grid.appendChild(div);
  });
}

// ЗАПИСОЧКИ
function openNotes() { closeSidebar(); document.getElementById('notesModal').classList.add('open'); renderNotes(localNotes); }
function closeNotes() { document.getElementById('notesModal').classList.remove('open'); }
function sendNote() {
  const text = document.getElementById('noteText').value.trim();
  if (!text) return;
  document.getElementById('envelopeOverlay').classList.add('show');
  const newNote = { id: Date.now(), text: text, created_at: new Date().toISOString() };
  localNotes.unshift(newNote);
  saveLocalNotes();
  document.getElementById('noteText').value = '';
  setTimeout(() => {
    document.getElementById('envelopeOverlay').classList.remove('show');
    renderNotes(localNotes);
  }, 2000);
}
function renderNotes(notes) {
  const grid = document.getElementById('notesGrid');
  grid.innerHTML = '';
  if (!notes || notes.length === 0) { grid.innerHTML = '<div class="gallery-empty">Пока нет записочек.</div>'; return; }
  notes.forEach(note => {
    const div = document.createElement('div');
    div.className = `note-item`;
    div.innerHTML = `${note.text}`;
    grid.appendChild(div);
  });
}

// ЖЕЛАНИЯ
function openWishes() { closeSidebar(); document.getElementById('wishesModal').classList.add('open'); renderWishes(localWishes); }
function closeWishes() { document.getElementById('wishesModal').classList.remove('open'); }
function addWish() {
  const text = document.getElementById('wishText').value.trim();
  if (!text) return;
  localWishes.push({ id: Date.now(), text: text, is_done: false });
  saveLocalWishes();
  document.getElementById('wishText').value = '';
  renderWishes(localWishes);
}
function renderWishes(wishes) {
  const list = document.getElementById('wishesList');
  list.innerHTML = '';
  if (!wishes || wishes.length === 0) { list.innerHTML = '<div class="gallery-empty">Список пуст.</div>'; return; }
  const doneCount = wishes.filter(w => w.is_done).length;
  const pct = Math.round((doneCount / wishes.length) * 100);
  document.getElementById('wishes-progress-fill').style.width = pct + '%';
  document.getElementById('wishes-progress-pct').textContent = pct + '%';
  wishes.forEach(wish => {
    const div = document.createElement('div');
    div.className = `wish-item ${wish.is_done ? 'done' : ''}`;
    div.innerHTML = `<div class="wish-checkbox ${wish.is_done ? 'checked' : ''}" onclick="toggleWish(${wish.id})"></div><div class="wish-text">${wish.text}</div>`;
    list.appendChild(div);
  });
}
function toggleWish(id) {
  const wish = localWishes.find(w => w.id === id);
  if (wish) { wish.is_done = !wish.is_done; saveLocalWishes(); renderWishes(localWishes); }
}

// ДАТЫ
function openDates() { closeSidebar(); document.getElementById('datesModal').classList.add('open'); renderDates(localDates); }
function closeDates() { document.getElementById('datesModal').classList.remove('open'); }
function addDate() {
  const title = document.getElementById('dateTitle').value.trim();
  const dateVal = document.getElementById('dateValue').value;
  if (!title || !dateVal) return;
  localDates.push({ id: Date.now(), title: title, date_value: new Date(dateVal).toISOString() });
  saveLocalDates();
  renderDates(localDates);
}
function renderDates(dates) {
  const list = document.getElementById('datesList');
  list.innerHTML = dates.length ? dates.map(d => `<div class="date-item"><div class="date-item-title">${d.title}</div></div>`).join('') : '<div class="gallery-empty">Нет дат.</div>';
}

// ТАЙМЛАЙН
function openTimeline() { closeSidebar(); document.getElementById('timelineModal').classList.add('open'); renderTimeline(localTimeline); }
function closeTimeline() { document.getElementById('timelineModal').classList.remove('open'); }
function addEvent() {
  const title = document.getElementById('eventTitle').value.trim();
  const date = document.getElementById('eventDate').value;
  if (!title || !date) return;
  localTimeline.push({ id: Date.now(), title: title, event_date: new Date(date).toISOString() });
  saveLocalTimeline();
  renderTimeline(localTimeline);
}
function renderTimeline(events) {
  const list = document.getElementById('timelineList');
  list.innerHTML = events.length ? events.map(e => `<div class="timeline-event"><div class="timeline-title">${e.title}</div></div>`).join('') : '<div class="gallery-empty">Пусто.</div>';
}

// НОВЫЕ ФИШКИ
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

// СЧЕТЧИКИ (ИСПРАВЛЕН ТОЧНЫЙ РАСЧЕТ)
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
  const totalMonths = p.y * 12 + p.m;
  box.querySelector('[data-k="months"]').textContent  = totalMonths;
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
  document.getElementById('season-winter').textContent = s.winter;
  document.getElementById('season-spring').textContent = s.spring;
  document.getElementById('season-summer').textContent = s.summer;
  document.getElementById('season-autumn').textContent = s.autumn;
  
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor(totalSec / 60);
  document.getElementById('equiv-hours').textContent = fmtNum(hours);
  document.getElementById('equiv-minutes').textContent = fmtNum(minutes);
  document.getElementById('equiv-seconds').textContent = fmtNum(totalSec);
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
function fmtNum(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

setInterval(() => { if (document.getElementById('timeModal').classList.contains('open')) updateTimeModal(); }, 1000);

const CARD_CURL_SVG = `<svg width="46" height="10" viewBox="0 0 46 10"><path d="M0,5 L34,5 C38,5 42,4 42,2 C42,0 38,0 37,2 C36,4 39,6 44,5" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

let editingCardId = null;
function enterEditMode(initialCardId) {
  if (editing) return; editing = true; if (navigator.vibrate) navigator.vibrate([30, 30, 30]);
  document.getElementById('editBanner').classList.add('show'); if (initialCardId) editingCardId = initialCardId; renderSections();
}
function exitEditMode() {
  editing = false; editingCardId = null; document.getElementById('editBanner').classList.remove('show');
  renderSections(); saveOrder(); saveHidden(); saveTitles(); saveColors();
}
function moveCard(id, dir) {
  const idx = order.indexOf(id); if (idx < 0) return;
  if (dir === 'up' && idx > 0) [order[idx-1], order[idx]] = [order[idx], order[idx-1]];
  else if (dir === 'down' && idx < order.length - 1) [order[idx+1], order[idx]] = [order[idx], order[idx+1]];
  saveOrder(); renderSections();
}
function hideCard(id) { if (!hidden.includes(id)) { hidden.push(id); saveHidden(); } closeCardMenu(); renderSections(); }
function renameCard(id) {
  const sec = SECTIONS.find(s => s.id === id); const current = customTitles[id] || (sec ? sec.title : '');
  const newName = prompt('Новое название:', current);
  if (newName && newName.trim()) { customTitles[id] = newName.trim(); saveTitles(); }
  closeCardMenu(); renderSections();
}
function setCardColor(id, color) {
  if (color === 'auto') delete customColors[id]; else customColors[id] = color;
  saveColors(); closeCardMenu(); renderSections();
}
function openCardMenu(id) {
  editingCardId = id; const sec = SECTIONS.find(s => s.id === id); const title = customTitles[id] || (sec ? sec.title : '');
  const currentColor = customColors[id] || 'auto';
  const sheet = document.getElementById('cardMenuSheet');
  sheet.innerHTML = `
    <div class="card-menu-title">${title}</div>
    <div class="card-menu-sub">— настройки раздела —</div>
    <div class="card-menu-option" onclick="renameCard('${id}')"><span class="opt-icon">✎</span><span class="opt-label">Переименовать</span></div>
    <div class="card-menu-option" onclick="hideCard('${id}')"><span class="opt-icon">◐</span><span class="opt-label">Скрыть раздел</span></div>
    <div class="card-menu-option" onclick="moveCard('${id}','up')"><span class="opt-icon">↑</span><span class="opt-label">Переместить вверх</span></div>
    <div class="card-menu-option" onclick="moveCard('${id}','down')"><span class="opt-icon">↓</span><span class="opt-label">Переместить вниз</span></div>
    <button class="card-menu-close" onclick="closeCardMenu()">Закрыть</button>
  `;
  document.getElementById('cardMenu').classList.add('open');
}
function closeCardMenu() { document.getElementById('cardMenu').classList.remove('open'); editingCardId = null; }

function getColorClass(id, idx) {
  const c = customColors[id]; if (c === 'rose') return 'color-rose'; if (c === 'blue') return 'color-blue'; if (c === 'mixed') return 'color-mixed';
  if (idx % 3 === 2) return 'color-mixed'; return idx % 2 === 0 ? 'color-rose' : 'color-blue';
}

function renderSections() {
  const wrap = document.getElementById('sections'); wrap.innerHTML = '';
  order.forEach((id, idx) => {
    const sec = SECTIONS.find(s => s.id === id); if (!sec) return;
    if (hidden.includes(id) && !editing) return;
    const title = customTitles[id] || sec.title; const colorClass = getColorClass(id, idx);
    const card = document.createElement('div');
    card.className = 'section-card ' + colorClass;
    card.dataset.id = id;
    
    const slides = document.createElement('div'); slides.className = 'card-slides';
    const slide = document.createElement('div'); slide.className = 'card-slide empty'; slides.appendChild(slide);
    card.appendChild(slides);

    const top = document.createElement('div'); top.className = 'card-top';
    top.innerHTML = `<div><div class="card-name">${title}</div><div class="card-curl">${CARD_CURL_SVG}</div></div><div class="card-arrow-top">→</div>`;
    card.appendChild(top);
    
    if (editing) {
      const dotsBtn = document.createElement('button'); dotsBtn.className = 'edit-dots-btn'; dotsBtn.innerHTML = '⋮';
      dotsBtn.onclick = (e) => { e.stopPropagation(); openCardMenu(id); }; card.appendChild(dotsBtn);
    }
    attachCardHandlers(card, id, title); wrap.appendChild(card);
  });
}

function attachCardHandlers(card, id, title) {
  let pressTimer = null;
  card.addEventListener('touchstart', (e) => {
    if (e.target.closest('.edit-dots-btn')) return;
    if (!editing) pressTimer = setTimeout(() => { if (navigator.vibrate) navigator.vibrate([30, 30, 30]); enterEditMode(id); }, 2000);
  }, { passive: true });
  card.addEventListener('touchend', (e) => {
    clearTimeout(pressTimer);
    if (editing) return;
    if (id === 'gallery') openGallery(); else if (id === 'notes') openNotes();
    else if (id === 'wishes') openWishes(); else if (id === 'dates') openDates();
    else if (id === 'mood') openMoods(); else if (id === 'timeline') openTimeline();
    else if (id === 'song') openMusic(); else if (id === 'wheel') openWheel();
    else if (id === 'achieve') openAchievements();
    else openGeneric(title, 'Этот раздел скоро появится. Мы работаем над ним!');
  });
  card.addEventListener('click', (e) => {
    if (e.target.closest('.edit-dots-btn')) return; if ('ontouchstart' in window) return;
    if (editing) openCardMenu(id);
    else {
      if (id === 'gallery') openGallery(); else if (id === 'notes') openNotes();
      else if (id === 'wishes') openWishes(); else if (id === 'dates') openDates();
      else if (id === 'mood') openMoods(); else if (id === 'timeline') openTimeline();
      else if (id === 'song') openMusic(); else if (id === 'wheel') openWheel();
      else if (id === 'achieve') openAchievements();
      else openGeneric(title, 'Этот раздел скоро появится. Мы работаем над ним!');
    }
  });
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
    const scale = 0.6 + Math.random() * 1.4; s.style.transform = `scale(${scale})`; wrap.appendChild(s);
  }
})();

(function initTrail() {
  const wrap = document.getElementById('trail');
  const PAW_SVG = `<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor"><ellipse cx="11" cy="15" rx="5" ry="4.2"/><ellipse cx="5.5" cy="9" rx="2" ry="2.6"/><ellipse cx="16.5" cy="9" rx="2" ry="2.6"/><ellipse cx="8.5" cy="5.5" rx="1.7" ry="2.2"/><ellipse cx="13.5" cy="5.5" rx="1.7" ry="2.2"/></svg>`;
  let lastX = 0, lastY = 0, lastTime = 0; let colorToggle = 0;
  function spawnPaw(x, y) {
    const p = document.createElement('div'); p.className = 'trail-paw';
    const isBlue = colorToggle % 2; colorToggle++;
    p.style.color = isBlue ? 'rgba(59,130,246,0.55)' : 'rgba(232,69,127,0.55)';
    p.style.left = x + 'px'; p.style.top = y + 'px'; const rot = (Math.random() - 0.5) * 60;
    p.style.setProperty('--rot', rot + 'deg'); p.innerHTML = PAW_SVG; wrap.appendChild(p); setTimeout(() => p.remove(), 1300);
  }
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; spawnPaw(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('touchmove', (e) => { const t = e.touches[0]; spawnPaw(t.clientX, t.clientY); }, { passive: true });
})();

// ИНИЦИАЛИЗАЦИЯ
initGalleryDB();
renderSections();
renderNames();
