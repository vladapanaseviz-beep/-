// @ts-nocheck

let db = null;
try {
  if (typeof supabase !== 'undefined') {
    const SUPABASE_URL = 'https://wwxlxitzczxtuvucvjprl.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_RKfHCA4XjW-zTaZWe9pQOw_h4KtdXTt';
    db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
} catch (e) { console.warn('Работаем без облака:', e); }

// === КАНВАС ДЛЯ ЧАСТИЦ ===
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');
let particles = [];
let currentParticleMode = 'heart';

function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function initParticles(mode) {
  currentParticleMode = mode;
  particles = [];
  const count = 25;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height - canvas.height,
      size: Math.random() * 15 + 10, speedY: Math.random() * 1 + 0.5, speedX: (Math.random() - 0.5) * 1,
      rot: Math.random() * 360, rotSpeed: (Math.random() - 0.5) * 2, opacity: Math.random() * 0.5 + 0.3
    });
  }
}

function drawParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot * Math.PI / 180);
    ctx.globalAlpha = p.opacity;
    
    if (currentParticleMode === 'heart') {
      ctx.fillStyle = '#E8457F';
      ctx.font = `${p.size}px Arial`;
      ctx.fillText('❤️', -p.size/2, p.size/2);
    } else if (currentParticleMode === 'snow') {
      ctx.fillStyle = '#FFFFFF'; 
      ctx.beginPath(); ctx.arc(0, 0, p.size/3, 0, Math.PI*2); ctx.fill();
    } else if (currentParticleMode === 'leaf') {
      ctx.fillStyle = '#D97706';
      ctx.beginPath(); ctx.ellipse(0, 0, p.size/2, p.size/4, 0, 0, Math.PI*2); ctx.fill();
    }
    
    ctx.restore();
    p.y += p.speedY; p.x += p.speedX; p.rot += p.rotSpeed;
    if (p.y > canvas.height + 50) { p.y = -50; p.x = Math.random() * canvas.width; }
  });
  requestAnimationFrame(drawParticles);
}
initParticles('heart');
drawParticles();

// === ЗВУКИ ===
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;
function playSound(type) {
  if (!audioCtx) audioCtx = new AudioContext();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  if (type === 'pop') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(600, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
  } else if (type === 'ding') {
    osc.type = 'triangle'; osc.frequency.setValueAtTime(800, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
  }
  osc.start(); osc.stop(audioCtx.currentTime + 0.2);
}

// === ТОСТЫ ===
function showToast(msg) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast'; toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// === ПЕРЕМЕННЫЕ ===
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
const STORAGE_FOLDERS = 'gallery_folders_v1';

let order = [];
let names = { v: 'Владик', s: 'Сашенька' };
let localWishes = [], localNotes = [], localDates = [], localTimeline = [];
let localFolders = JSON.parse(localStorage.getItem(STORAGE_FOLDERS) || '[]');
let localMoods = JSON.parse(localStorage.getItem('app_moods') || '[]');
let localTracks = JSON.parse(localStorage.getItem('app_tracks') || '[]');
let localAchievements = JSON.parse(localStorage.getItem('app_achievements') || '[]');
let wheelOptions = JSON.parse(localStorage.getItem('app_wheel') || '["Гулять", "Кино", "Дома", "Кафе"]');
let currentTimeMode = 'together';

let currentDetailType = null, currentDetailId = null;
let idb = null, dbPhotos = []; 

// === БАЗА ФОТО ===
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
    dbPhotos = req.result.map(item => ({ id: item.id, url: URL.createObjectURL(item.file), folder: item.folder || 'all' }));
    renderGallery();
  };
}

function handleUpload(event) {
  const files = event.target.files;
  if (!files || files.length === 0 || !idb) return;
  const tx = idb.transaction('photos', 'readwrite');
  const store = tx.objectStore('photos');
  for (let i = 0; i < files.length; i++) { store.add({ file: files[i], folder: 'all' }); }
  tx.oncomplete = () => { loadPhotosFromDB(); playSound('pop'); };
}

function deletePhoto(id, e) {
  e.stopPropagation();
  if (!idb) return;
  if (confirm('Удалить это фото?')) {
    const tx = idb.transaction('photos', 'readwrite');
    tx.objectStore('photos').delete(id);
    tx.oncomplete = () => loadPhotosFromDB();
  }
}

function createFolderPrompt() {
  const name = prompt('Название папки:');
  if (name) {
    localFolders.push({ id: Date.now(), name });
    localStorage.setItem(STORAGE_FOLDERS, JSON.stringify(localFolders));
    renderGallery(); playSound('pop');
  }
}

// === ЗАГРУЗКА СОСТОЯНИЯ ===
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

function tryLogin() { document.getElementById('login').style.display = 'none'; }
setTimeout(() => { document.getElementById('login').style.display = 'none'; }, 100);
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }

function openModal(id) { closeSidebar(); document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// === ГАЛЕРЕЯ ===
function openGallery() { openModal('galleryModal'); renderGallery(); }
function closeGallery() { closeModal('galleryModal'); }

function renderGallery() {
  const foldersCont = document.getElementById('foldersContainer');
  foldersCont.innerHTML = localFolders.map(f => `
    <div class="folder-item" onclick="showToast('Папка: ${f.name}')">
      <div class="folder-icon">📁</div><div class="folder-name">${f.name}</div>
    </div>
  `).join('');

  const grid = document.getElementById('galleryGrid');
  grid.innerHTML = '';
  if (dbPhotos.length === 0) { grid.innerHTML = '<div class="gallery-empty">сдесь должно быть твоё красивое личико, котёнок</div>'; return; }
  
  dbPhotos.forEach((photo) => {
    const div = document.createElement('div');
    div.className = 'gallery-item';
    div.innerHTML = `<img src="${photo.url}"><button class="note-delete-btn" style="position:absolute; top:5px; right:5px; background:rgba(255,255,255,0.7); border:none; border-radius:50%; width:24px; height:24px;" onclick="deletePhoto(${photo.id}, event)">✕</button>`;
    div.onclick = () => openLightbox(photo.url);
    grid.appendChild(div);
  });
}

function openLightbox(url) {
  const lb = document.getElementById('lightbox');
  const scroll = document.getElementById('lightboxScroll');
  scroll.innerHTML = `<img src="${url}">`;
  lb.classList.add('open');
  playSound('ding');
}
function closeLightbox() { document.getElementById('lightbox').classList.remove('open'); }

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

function openTimeModal(mode) { 
  currentTimeMode = mode;
  document.getElementById('timeModal').classList.add('open'); 
  switchTimeTab(mode);
  initParticles(mode === 'together' ? 'snow' : 'leaf');
}
function closeTimeModal() { 
  document.getElementById('timeModal').classList.remove('open'); 
  initParticles('heart');
}
function switchTimeTab(mode) {
  currentTimeMode = mode;
  document.getElementById('tab-together').classList.toggle('active', mode === 'together');
  document.getElementById('tab-friends').classList.toggle('active', mode === 'friends');
  updateTimeModal();
}
function updateTimeModal() {
  const start = currentTimeMode === 'together' ? startTogether : startFriends;
  const now = new Date(); let diff = now - start; if (diff < 0) diff = 0;
  const totalSec = Math.floor(diff / 1000); const days = Math.max(0, Math.floor(diff / 86400000) + 1);
  document.getElementById('timeModalTitle').innerHTML = currentTimeMode === 'friends' ? 'Наша <span class="accent">дружба</span>' : 'Наше <span class="accent">время</span>';
  document.getElementById('modal-day-num').textContent = days;
  document.getElementById('modal-day-lbl').textContent = (currentTimeMode === 'together' ? 'день вместе' : 'день дружбы');
  const target = 1000; const pct = Math.min(100, (days / target) * 100);
  document.getElementById('modal-progress-pct').textContent = pct.toFixed(1) + '%';
  document.getElementById('modal-progress-fill').style.width = pct + '%';
  document.getElementById('modal-progress-hint').innerHTML = '— осталось <strong>' + Math.max(0, target - days) + '</strong> дней';
  const ann = daysUntilNextAnniversary(currentTimeMode);
  document.getElementById('modal-anniv-num').textContent = ann;
  document.getElementById('modal-anniv-lbl').textContent = currentTimeMode === 'friends' ? 'дней до 28 октября' : 'дней до 5 декабря';
  const s = getSeasonsCount(start, now);
  document.getElementById('season-winter').textContent = s.winter; document.getElementById('season-spring').textContent = s.spring;
  document.getElementById('season-summer').textContent = s.summer; document.getElementById('season-autumn').textContent = s.autumn;
  
  const bg = localStorage.getItem(`bg_${currentTimeMode}`);
  if (bg) document.getElementById('timeBgWrapper').style.backgroundImage = `url(${bg})`;
  else document.getElementById('timeBgWrapper').style.backgroundImage = 'none';
  
  const overlayVal = localStorage.getItem('bg_overlay') || 40;
  document.getElementById('bgOverlaySlider').value = overlayVal;
  updateBgOverlay(overlayVal);
}
function updateBgOverlay(val) { document.getElementById('timeOverlay').style.opacity = val / 100; localStorage.setItem('bg_overlay', val); }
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

// === СКУЧАЮ ===
let missData = { v: 0, s: 0 };
function addMiss(who) {
  missData[who]++;
  document.getElementById(who === 'v' ? 'miss-v' : 'miss-s').textContent = missData[who];
  const total = missData.v + missData.s;
  document.getElementById('miss-bar-blue').style.width = (missData.v / total * 100) + '%';
  document.getElementById('miss-bar-rose').style.width = (missData.s / total * 100) + '%';
  if (navigator.vibrate) navigator.vibrate(20);
  playSound('ding');
  showToast(`${who === 'v' ? names.v : names.s} скучает по тебе ❤️`);
}

// === РЕНДЕР КАРТОЧЕК ===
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
    let colorClass = 'color-mixed';
    if (idx % 3 === 0) colorClass = 'color-rose';
    else if (idx % 3 === 1) colorClass = 'color-blue';

    return `
    <div class="section-card ${colorClass}" data-id="${s.id}" data-action="${s.action}">
      <div class="card-slides"><div class="card-slide empty"></div></div>
      <div class="card-top">
        <div><div class="card-name">${s.title}</div><div class="card-curl">${CARD_CURL_SVG}</div></div>
        <div class="card-arrow-top">→</div>
      </div>
    </div>
  `}).join('');
  
  attachCardInteractions();
}

// === ЛОГИКА ЗАЖАТИЯ ===
let longPressTimer, currentSelectedId = null;
const contextMenu = document.getElementById('contextMenu');

function attachCardInteractions() {
  document.querySelectorAll('.section-card').forEach(card => {
    card.addEventListener('touchstart', (e) => {
      longPressTimer = setTimeout(() => {
        currentSelectedId = card.getAttribute('data-id');
        const touch = e.touches[0];
        
        contextMenu.style.left = Math.min(touch.clientX, window.innerWidth - 200) + 'px';
        contextMenu.style.top = Math.min(touch.clientY, window.innerHeight - 250) + 'px';
        contextMenu.classList.add('show');
        
        if (navigator.vibrate) navigator.vibrate(30);
        playSound('pop');
        card.style.transform = 'scale(1.02)';
        card.style.border = '2px solid var(--rose)';
      }, 500);
    }, { passive: true });

    card.addEventListener('touchend', (e) => {
      clearTimeout(longPressTimer);
      card.style.transform = 'none';
      card.style.border = 'none';
      
      if (!contextMenu.classList.contains('show')) {
        const action = card.getAttribute('data-action');
        if (action) eval(action);
      }
    });

    card.addEventListener('touchmove', () => {
      clearTimeout(longPressTimer);
      card.style.transform = 'none';
      card.style.border = 'none';
    });
  });
}

document.addEventListener('touchstart', (e) => {
  if (!e.target.closest('.section-card') && !e.target.closest('.context-menu')) {
    contextMenu.classList.remove('show');
  }
});

function ctxRename() { contextMenu.classList.remove('show'); showToast('Функция переименования'); }
function ctxChangeBg() { contextMenu.classList.remove('show'); showToast('Функция смены фона'); }
function ctxMoveUp() { contextMenu.classList.remove('show'); showToast('Движение вверх'); }
function ctxMoveDown() { contextMenu.classList.remove('show'); showToast('Движение вниз'); }
function ctxHide() { contextMenu.classList.remove('show'); showToast('Раздел скрыт'); }

// === СПИСКИ ===
function openNotes() { openModal('notesModal'); renderNotes(); }
function closeNotes() { closeModal('notesModal'); }
function sendNote() {
  const text = document.getElementById('noteText').value.trim();
  if (!text) return;
  localNotes.unshift({ id: Date.now(), text: text, notes: '' });
  localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes));
  document.getElementById('noteText').value = '';
  renderNotes(); playSound('pop');
}
function renderNotes() {
  const grid = document.getElementById('notesGrid');
  grid.innerHTML = localNotes.length ? localNotes.map(n => `<div class="note-item" onclick="openDetail('note', ${n.id})">${n.text}</div>`).join('') : '<div class="gallery-empty">Пусто...</div>';
}

function openWishes() { openModal('wishesModal'); renderWishes(); }
function closeWishes() { closeModal('wishesModal'); }
function addWish() {
  const text = document.getElementById('wishText').value.trim();
  if (!text) return;
  localWishes.push({ id: Date.now(), text: text, is_done: false, notes: '' });
  localStorage.setItem(STORAGE_LOCAL_WISHES, JSON.stringify(localWishes));
  document.getElementById('wishText').value = '';
  renderWishes(); playSound('pop');
}
function renderWishes() {
  const list = document.getElementById('wishesList');
  list.innerHTML = localWishes.length ? localWishes.map(w => `<div class="wish-item ${w.is_done ? 'done' : ''}" onclick="openDetail('wish', ${w.id})">${w.text}</div>`).join('') : '<div class="gallery-empty">Пусто...</div>';
  const done = localWishes.filter(w => w.is_done).length;
  const pct = localWishes.length ? Math.round((done / localWishes.length) * 100) : 0;
  document.getElementById('wishes-progress-fill').style.width = pct + '%';
  document.getElementById('wishes-progress-pct').textContent = pct + '%';
}

function openDates() { openModal('datesModal'); renderDates(); }
function closeDates() { closeModal('datesModal'); }
function addDate() {
  const title = document.getElementById('dateTitle').value.trim();
  const dateVal = document.getElementById('dateValue').value;
  if (!title || !dateVal) return;
  localDates.push({ id: Date.now(), title: title, date_value: new Date(dateVal).toISOString(), notes: '' });
  localStorage.setItem(STORAGE_LOCAL_DATES, JSON.stringify(localDates));
  renderDates(); playSound('pop');
}
function renderDates() {
  const list = document.getElementById('datesList');
  list.innerHTML = localDates.length ? localDates.map(d => `<div class="date-item" onclick="openDetail('date', ${d.id})">${d.title}</div>`).join('') : '<div class="gallery-empty">Нет дат.</div>';
}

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
function closeDetail() { document.getElementById('detailModal').classList.remove('open'); currentDetailType = null; }
function saveDetails() {
  const notes = document.getElementById('detail-notes').value;
  if (currentDetailType === 'wish') { const item = localWishes.find(w => w.id === currentDetailId); if (item) { item.notes = notes; localStorage.setItem(STORAGE_LOCAL_WISHES, JSON.stringify(localWishes)); } }
  else if (currentDetailType === 'note') { const item = localNotes.find(n => n.id === currentDetailId); if (item) { item.notes = notes; localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes)); } }
  else if (currentDetailType === 'date') { const item = localDates.find(d => d.id === currentDetailId); if (item) { item.notes = notes; localStorage.setItem(STORAGE_LOCAL_DATES, JSON.stringify(localDates)); } }
  closeDetail(); showToast('Сохранено!'); playSound('pop');
}
function deleteDetailItem() {
  if (!confirm('Точно удалить?')) return;
  if (currentDetailType === 'wish') { localWishes = localWishes.filter(w => w.id !== currentDetailId); localStorage.setItem(STORAGE_LOCAL_WISHES, JSON.stringify(localWishes)); renderWishes(); }
  else if (currentDetailType === 'note') { localNotes = localNotes.filter(n => n.id !== currentDetailId); localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes)); renderNotes(); }
  else if (currentDetailType === 'date') { localDates = localDates.filter(d => d.id !== currentDetailId); localStorage.setItem(STORAGE_LOCAL_DATES, JSON.stringify(localDates)); renderDates(); }
  closeDetail();
}

// === ОСТАЛЬНОЕ ===
function openMoods() { openModal('moodsModal'); renderMoods(); }
function closeMoods() { closeModal('moodsModal'); }
function renderMoods() {
  const grid = document.getElementById('mood-grid');
  let html = `<div class="mood-item" onclick="setMood('😊')">😊<span>Радость</span></div><div class="mood-item" onclick="setMood('🥰')">🥰<span>Любовь</span></div><div class="mood-item" onclick="setMood('😴')">😴<span>Сон</span></div><div class="mood-item" onclick="setMood('😢')">😢<span>Грусть</span></div><div class="mood-item" onclick="setMood('😡')">😡<span>Злость</span></div>`;
  localMoods.forEach(m => { html += `<div class="mood-item" onclick="setMood('${m.emoji}')">${m.emoji}<span>${m.text}</span></div>`; });
  grid.innerHTML = html;
}
function setMood(emoji) { document.getElementById('mood-current').innerHTML = `Ты выбрал: <span style="font-size:30px;">${emoji}</span>`; playSound('ding'); }
function addCustomMood() {
  const emoji = prompt('Смайлик:'); const text = prompt('Название:');
  if (emoji && text) { localMoods.push({ emoji, text }); localStorage.setItem('app_moods', JSON.stringify(localMoods)); renderMoods(); }
}

function openMusic() { openModal('musicModal'); renderTracks(); }
function closeMusic() { closeModal('musicModal'); document.getElementById('audio-player').pause(); }
function renderTracks() {
  const list = document.getElementById('music-list');
  if (localTracks.length === 0) { list.innerHTML = '<div style="text-align:center; color:gray; padding:20px;">Нет треков</div>'; return; }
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

function openWheel() { openModal('wheelModal'); drawWheel(); }
function closeWheel() { closeModal('wheelModal'); }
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
  playSound('pop');
  const canvas = document.getElementById('wheelCanvas'); const randomDeg = Math.floor(Math.random() * 2000) + 1440;
  canvas.style.transform = `rotate(${randomDeg}deg)`;
  setTimeout(() => {
    spinning = false; const actualDeg = randomDeg % 360;
    const selectedIdx = Math.floor((360 - actualDeg) / (360 / wheelOptions.length)) % wheelOptions.length;
    document.getElementById('wheel-result').textContent = `Выпало: ${wheelOptions[selectedIdx]}`;
    playSound('ding');
  }, 4000);
}
function editWheel() {
  const newOpts = prompt('Варианты через запятую:', wheelOptions.join(', '));
  if (newOpts) { wheelOptions = newOpts.split(',').map(s => s.trim()); localStorage.setItem('app_wheel', JSON.stringify(wheelOptions)); drawWheel(); }
}

function openAchievements() { openModal('achieveModal'); renderAchievements(); }
function closeAchievements() { closeModal('achieveModal'); }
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

function openSettings() { openModal('settingsModal'); }
function closeSettings() { closeModal('settingsModal'); }

// === ТЕМЫ И КАСТОМИЗАЦИЯ ===
function setTheme(mode) {
  if (mode === 'auto') {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
  } else {
    document.body.setAttribute('data-theme', mode);
  }
  localStorage.setItem('app_theme', mode);
  playSound('pop');
}

function setColorTheme(color) {
  document.body.setAttribute('data-color', color);
  localStorage.setItem('app_color', color);
  playSound('pop');
}

function loadAppearance() {
  const theme = localStorage.getItem('app_theme') || 'light';
  const color = localStorage.getItem('app_color') || 'rose';
  document.body.setAttribute('data-theme', theme === 'auto' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme);
  document.body.setAttribute('data-color', color);
}
loadAppearance();

function compressImage(file, maxWidth = 400) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const elem = document.createElement('canvas');
        const scaleFactor = maxWidth / img.width;
        elem.width = maxWidth;
        elem.height = img.height * scaleFactor;
        const ctx = elem.getContext('2d');
        ctx.drawImage(img, 0, 0, elem.width, elem.height);
        resolve(elem.toDataURL('image/jpeg', 0.7));
      };
    };
  });
}

async function uploadCustomImage(event, target) {
  const file = event.target.files[0];
  if (!file) return;
  const base64 = await compressImage(file);
  localStorage.setItem(`custom_${target}`, base64);
  applyCustomImages();
  showToast('Картинка обновлена!');
}

function applyCustomImages() {
  const rabbit = localStorage.getItem('custom_rabbit');
  if (rabbit) {
    document.getElementById('custom-rabbit-left').innerHTML = `<img src="${rabbit}" style="height:24px; width:24px; object-fit:contain;">`;
    document.getElementById('custom-rabbit-right').innerHTML = `<img src="${rabbit}" style="height:24px; width:24px; object-fit:contain;">`;
  }
  
  const bgMain = localStorage.getItem('custom_bg_main');
  if (bgMain) {
    document.body.style.backgroundImage = `url(${bgMain})`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
  }
}
applyCustomImages();

function burstConfetti(count) {
  // Заглушка для конфетти, так как основную анимацию делает Canvas
}
(function initTrail() {
  const wrap = document.getElementById('trail');
  const PAW_SVG = `<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor"><ellipse cx="11" cy="15" rx="5" ry="4.2"/><ellipse cx="5.5" cy="9" rx="2" ry="2.6"/><ellipse cx="16.5" cy="9" rx="2" ry="2.6"/><ellipse cx="8.5" cy="5.5" rx="1.7" ry="2.2"/><ellipse cx="13.5" cy="5.5" rx="1.7" ry="2.2"/></svg>`;
  document.addEventListener('touchstart', (e) => { 
    const p = document.createElement('div'); p.className = 'trail-paw';
    p.style.left = e.touches[0].clientX + 'px'; p.style.top = e.touches[0].clientY + 'px';
    p.innerHTML = PAW_SVG; wrap.appendChild(p); setTimeout(() => p.remove(), 1300);
  }, { passive: true });
})();

// Инициализация
initGalleryDB();
renderSections();
renderNames();
