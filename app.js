// @ts-nocheck

let db = null;
try {
  if (typeof supabase !== 'undefined') {
    const SUPABASE_URL = 'https://wwxlxitzczxtuvucvjprl.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_RKfHCA4XjW-zTaZWe9pQOw_h4KtdXTt';
    db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
} catch (e) { console.warn('Работаем без облака:', e); }

// === КАНВАС ЧАСТИЦ ===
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
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180); ctx.globalAlpha = p.opacity;
    if (currentParticleMode === 'heart') { ctx.fillStyle = '#E8457F'; ctx.font = `${p.size}px Arial`; ctx.fillText('❤️', -p.size/2, p.size/2); }
    else if (currentParticleMode === 'snow') { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, p.size/3, 0, Math.PI*2); ctx.fill(); }
    else if (currentParticleMode === 'leaf') { ctx.fillStyle = '#D97706'; ctx.beginPath(); ctx.ellipse(0, 0, p.size/2, p.size/4, 0, 0, Math.PI*2); ctx.fill(); }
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
  const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  if (type === 'pop') { osc.type = 'sine'; osc.frequency.setValueAtTime(600, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.1); gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1); }
  else if (type === 'ding') { osc.type = 'triangle'; osc.frequency.setValueAtTime(800, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.2); gain.gain.setValueAtTime(0.05, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2); }
  osc.start(); osc.stop(audioCtx.currentTime + 0.2);
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div'); toast.className = 'toast'; toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// === КОНСТАНТЫ ===
const SECTIONS = [
  { id: 'gallery', title: 'Галерея', action: 'openGallery()' }, { id: 'notes', title: 'Записочки', action: 'openNotes()' },
  { id: 'wishes', title: 'Желания', action: 'openWishes()' }, { id: 'dates', title: 'Даты', action: 'openDates()' },
  { id: 'mood', title: 'Настроение', action: 'openMoods()' }, { id: 'song', title: 'Наша песня', action: 'openMusic()' },
  { id: 'wheel', title: 'Колесо', action: 'openWheel()' }, { id: 'achieve', title: 'Достижения', action: 'openAchievements()' },
  { id: 'timeline', title: 'Таймлайн', action: 'openTimeline()' },
];

const DEFAULT_CURL_SVG = `<svg class="name-line" viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M4,6 L60,6 C68,6 74,5 76,3 C78,1 82,2 82,4 C82,7 78,9 74,8 M196,6 L140,6 C132,6 126,5 124,3 C122,1 118,2 118,4 C118,7 122,9 126,8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
const CARD_CURL_SVG = `<svg width="46" height="10" viewBox="0 0 46 10"><path d="M0,5 L34,5 C38,5 42,4 42,2 C42,0 38,0 37,2 C36,4 39,6 44,5" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const STORAGE_ORDER = 'sections_order_v1';
const STORAGE_NAMES = 'couple_names_v1';
const STORAGE_LOCAL_WISHES = 'local_wishes_v1';
const STORAGE_LOCAL_NOTES = 'local_notes_v1';
const STORAGE_LOCAL_DATES = 'local_dates_v1';
const STORAGE_LOCAL_TIMELINE = 'local_timeline_v1';

let order = [];
let names = { v: 'Владик', s: 'Сашенька' };
let hiddenSections = JSON.parse(localStorage.getItem('hidden_sections') || '[]');
let customTitles = JSON.parse(localStorage.getItem('custom_titles') || '{}');
let localWishes = [], localNotes = [], localDates = [], localTimeline = [];
let currentTimeMode = 'together';

let currentDetailType = null, currentDetailId = null;
let idb = null, dbPhotos = [];

let isMoveMode = false;
let selectedCardIdForMenu = null;
let currentBgCardId = null;

function loadState() {
  try { order = JSON.parse(localStorage.getItem(STORAGE_ORDER)) || SECTIONS.map(s => s.id); } catch(e) { order = SECTIONS.map(s => s.id); }
  try { names = JSON.parse(localStorage.getItem(STORAGE_NAMES) || '{"v":"Владик","s":"Сашенька"}'); } catch(e) {}
  try { localWishes = JSON.parse(localStorage.getItem(STORAGE_LOCAL_WISHES) || '[]'); } catch(e) {}
  try { localNotes = JSON.parse(localStorage.getItem(STORAGE_LOCAL_NOTES) || '[]'); } catch(e) {}
  try { localDates = JSON.parse(localStorage.getItem(STORAGE_LOCAL_DATES) || '[]'); } catch(e) {}
  try { localTimeline = JSON.parse(localStorage.getItem(STORAGE_LOCAL_TIMELINE) || '[]'); } catch(e) {}
}
loadState();

function tryLogin() { document.getElementById('login').style.display = 'none'; }
setTimeout(() => { document.getElementById('login').style.display = 'none'; }, 100);
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }

function openModal(id) { const el = document.getElementById(id); el.style.display = 'block'; setTimeout(() => el.classList.add('open'), 10); }
function closeModal(id) { const el = document.getElementById(id); el.classList.remove('open'); setTimeout(() => { el.style.display = 'none'; }, 400); }

// === КАСТОМНЫЕ КАРТИНКИ ===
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
        const c = elem.getContext('2d');
        c.drawImage(img, 0, 0, elem.width, elem.height);
        resolve(elem.toDataURL('image/jpeg', 0.75));
      };
    };
  });
}

async function uploadCustomImage(event, target) {
  const file = event.target.files[0];
  if (!file) return;
  let maxW = 600;
  if (target === 'rabbit') maxW = 200;
  if (target === 'curl') maxW = 400;
  if (target === 'bg_main') maxW = 1000;
  const base64 = await compressImage(file, maxW);
  localStorage.setItem(`custom_${target}`, base64);
  applyCustomImages();
  if (target === 'curl') renderSections();
  showToast('Картинка обновлена!');
  playSound('pop');
}

function applyCustomImages() {
  const rabbit = localStorage.getItem('custom_rabbit');
  if (rabbit) {
    document.getElementById('custom-rabbit-left').innerHTML = `<img src="${rabbit}">`;
    document.getElementById('custom-rabbit-right').innerHTML = `<img src="${rabbit}">`;
  }
  const bgMain = localStorage.getItem('custom_bg_main');
  if (bgMain) {
    document.body.style.backgroundImage = `url(${bgMain})`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
  } else {
    document.body.style.backgroundImage = '';
  }
  const curlWrap = document.getElementById('nameLineWrap');
  if (curlWrap) {
    const curl = localStorage.getItem('custom_curl');
    curlWrap.innerHTML = curl ? `<img src="${curl}" class="name-line-img">` : DEFAULT_CURL_SVG;
  }
}
applyCustomImages();

function removeMainBg() {
  if (!localStorage.getItem('custom_bg_main')) { showToast('Фон не установлен'); return; }
  if (!confirm('Убрать фон приложения?')) return;
  localStorage.removeItem('custom_bg_main');
  document.body.style.backgroundImage = '';
  showToast('Фон убран');
  playSound('pop');
}

// === РЕНДЕР СЕКЦИЙ ===
function renderSections() {
  const wrap = document.getElementById('sections');
  wrap.innerHTML = '';
  const customCurl = localStorage.getItem('custom_curl');
  const curlHtml = customCurl ? `<img src="${customCurl}" class="card-curl-img">` : CARD_CURL_SVG;

  order.forEach((id, idx) => {
    if (hiddenSections.includes(id)) return;
    const sec = SECTIONS.find(s => s.id === id);
    if (!sec) return;

    const title = customTitles[id] || sec.title;
    const cardBg = localStorage.getItem(`card_bg_${id}`);
    let colorClass = 'color-mixed';
    if (idx % 3 === 0) colorClass = 'color-rose';
    else if (idx % 3 === 1) colorClass = 'color-blue';

    const card = document.createElement('div');
    card.className = `section-card ${colorClass} ${cardBg ? 'no-photo' : ''}`;
    card.setAttribute('data-id', id);
    card.setAttribute('data-action', sec.action);

    card.innerHTML = `
      <div class="card-slides"><div class="card-slide empty" style="${cardBg ? `background-image:url(${cardBg});` : ''}"></div></div>
      <div class="card-top">
        <div><div class="card-name" style="${cardBg ? 'color:#fff;text-shadow:0 2px 5px rgba(0,0,0,.8);' : ''}">${title}</div><div class="card-curl" style="${cardBg ? 'color:#fff;' : ''}">${curlHtml}</div></div>
        <div class="card-arrow-top" style="${cardBg ? 'color:#fff;' : ''}">→</div>
      </div>
    `;
    attachCardInteractions(card);
    wrap.appendChild(card);
  });
}

// === ВЗАИМОДЕЙСТВИЕ ===
let startX, startY, longPressTimer;
const contextMenu = document.getElementById('contextMenu');

function attachCardInteractions(card) {
  card.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    if (isMoveMode) return;
    longPressTimer = setTimeout(() => {
      selectedCardIdForMenu = card.getAttribute('data-id');
      if (navigator.vibrate) navigator.vibrate(30);
      playSound('pop');
      const hasBg = !!localStorage.getItem(`card_bg_${selectedCardIdForMenu}`);
      document.getElementById('cmRemoveBg').style.display = hasBg ? 'flex' : 'none';
      contextMenu.style.left = Math.min(startX, window.innerWidth - 200) + 'px';
      contextMenu.style.top = Math.min(startY, window.innerHeight - 250) + 'px';
      contextMenu.classList.add('show');
    }, 500);
  }, { passive: true });

  card.addEventListener('touchmove', () => { clearTimeout(longPressTimer); });
  card.addEventListener('touchend', (e) => {
    clearTimeout(longPressTimer);
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const distance = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
    if (distance < 15 && !contextMenu.classList.contains('show') && !isMoveMode) {
      const action = card.getAttribute('data-action');
      if (action) eval(action);
    }
  });
}

document.addEventListener('touchstart', (e) => {
  if (!e.target.closest('.section-card') && !e.target.closest('.context-menu')) {
    contextMenu.classList.remove('show');
  }
});

function ctxRename() {
  contextMenu.classList.remove('show');
  document.getElementById('renameInput').value = customTitles[selectedCardIdForMenu] || '';
  document.getElementById('renameSheet').classList.add('open');
}
function saveRename() {
  const val = document.getElementById('renameInput').value.trim();
  if (val) { customTitles[selectedCardIdForMenu] = val; localStorage.setItem('custom_titles', JSON.stringify(customTitles)); renderSections(); }
  closeRenameSheet();
}
function closeRenameSheet() { document.getElementById('renameSheet').classList.remove('open'); }

function ctxChangeBg() {
  contextMenu.classList.remove('show');
  currentBgCardId = selectedCardIdForMenu;
  document.getElementById('cardBgInput').click();
}
async function handleCardBgUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const base64 = await compressImage(file, 700);
  localStorage.setItem(`card_bg_${currentBgCardId}`, base64);
  renderSections();
  showToast('Фон обновлен!');
}

function ctxRemoveBg() {
  contextMenu.classList.remove('show');
  if (!localStorage.getItem(`card_bg_${selectedCardIdForMenu}`)) { showToast('Фона нет'); return; }
  if (!confirm('Убрать фон этого раздела?')) return;
  localStorage.removeItem(`card_bg_${selectedCardIdForMenu}`);
  renderSections();
  showToast('Фон убран');
  playSound('pop');
}

function ctxMove() {
  contextMenu.classList.remove('show');
  isMoveMode = true;
  document.getElementById('btnDoneMove').style.display = 'flex';
  document.querySelectorAll('.section-card').forEach(c => { c.style.cursor = 'grab'; makeDraggable(c); });
  showToast('Зажми и перетащи карточку');
}
function exitMoveMode() {
  isMoveMode = false;
  document.getElementById('btnDoneMove').style.display = 'none';
  localStorage.setItem(STORAGE_ORDER, JSON.stringify(order));
  renderSections();
  showToast('Порядок сохранен');
}
function ctxHide() {
  contextMenu.classList.remove('show');
  if (!hiddenSections.includes(selectedCardIdForMenu)) {
    hiddenSections.push(selectedCardIdForMenu);
    localStorage.setItem('hidden_sections', JSON.stringify(hiddenSections));
    renderSections();
  }
}

let draggedItem = null;
function makeDraggable(item) {
  item.addEventListener('dragstart', () => { draggedItem = item; item.classList.add('dragging'); });
  item.addEventListener('dragend', () => { item.classList.remove('dragging'); draggedItem = null; saveNewOrder(); });
  item.setAttribute('draggable', 'true');
  const container = document.getElementById('sections');
  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!draggedItem) return;
    const afterElement = getDragAfterElement(container, e.clientY);
    if (afterElement == null) container.appendChild(draggedItem);
    else container.insertBefore(draggedItem, afterElement);
  });
}
function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('.section-card:not(.dragging)')];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) return { offset, element: child };
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}
function saveNewOrder() {
  const newOrder = [];
  document.querySelectorAll('.section-card').forEach(c => newOrder.push(c.getAttribute('data-id')));
  const hidden = order.filter(id => !newOrder.includes(id));
  order = [...newOrder, ...hidden];
  localStorage.setItem(STORAGE_ORDER, JSON.stringify(order));
}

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
  openModal('timeModal');
  switchTimeTab(mode);
  initParticles(mode === 'together' ? 'snow' : 'leaf');
}
function closeTimeModal() { closeModal('timeModal'); initParticles('heart'); }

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

  const bg = localStorage.getItem(`bg_${currentTimeMode}`);
  const modal = document.getElementById('timeModal');
  if (bg) {
    modal.classList.add('has-bg');
    document.getElementById('timeBgWrapper').style.backgroundImage = `url(${bg})`;
  } else {
    modal.classList.remove('has-bg');
    document.getElementById('timeBgWrapper').style.backgroundImage = '';
  }
  document.getElementById('overlayBlock').style.display = bg ? 'block' : 'none';
  const overlayVal = localStorage.getItem('bg_overlay') || 40;
  document.getElementById('bgOverlaySlider').value = overlayVal;
  updateBgOverlay(overlayVal);

  const s = getSeasonsCount(start, now);
  document.getElementById('season-winter').textContent = s.winter;
  document.getElementById('season-spring').textContent = s.spring;
  document.getElementById('season-summer').textContent = s.summer;
  document.getElementById('season-autumn').textContent = s.autumn;
}

function toggleTimeMenu() { document.getElementById('timeDotsMenu').classList.toggle('show'); }

function openTimeBgUpload() {
  document.getElementById('timeDotsMenu').classList.remove('show');
  document.getElementById('timeBgInput').click();
}
async function handleTimeBgUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const base64 = await compressImage(file, 900);
  localStorage.setItem(`bg_${currentTimeMode}`, base64);
  updateTimeModal();
  showToast('Фон обновлен!');
}
function removeTimeBg() {
  document.getElementById('timeDotsMenu').classList.remove('show');
  if (!localStorage.getItem(`bg_${currentTimeMode}`)) { showToast('Фона нет'); return; }
  if (!confirm('Убрать фон из окна времени?')) return;
  localStorage.removeItem(`bg_${currentTimeMode}`);
  updateTimeModal();
  showToast('Фон убран');
  playSound('pop');
}
function updateBgOverlay(val) {
  document.getElementById('timeOverlay').style.opacity = val / 100;
  localStorage.setItem('bg_overlay', val);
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

// === ЛАПКИ ===
(function initTrail() {
  const wrap = document.getElementById('trail');
  const PAW_SVG = `<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor"><ellipse cx="11" cy="15" rx="5" ry="4.2"/><ellipse cx="5.5" cy="9" rx="2" ry="2.6"/><ellipse cx="16.5" cy="9" rx="2" ry="2.6"/><ellipse cx="8.5" cy="5.5" rx="1.7" ry="2.2"/><ellipse cx="13.5" cy="5.5" rx="1.7" ry="2.2"/></svg>`;
  let toggle = 0;
  document.addEventListener('touchstart', (e) => {
    const p = document.createElement('div'); p.className = 'trail-paw';
    p.style.color = toggle % 2 === 0 ? '#E8457F' : '#3B82F6'; toggle++;
    p.style.left = e.touches[0].clientX + 'px'; p.style.top = e.touches[0].clientY + 'px';
    p.innerHTML = PAW_SVG; wrap.appendChild(p); setTimeout(() => p.remove(), 1300);
  }, { passive: true });
})();

// === ГАЛЕРЕЯ ===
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
  for (let i = 0; i < files.length; i++) store.add({ file: files[i] });
  tx.oncomplete = () => { loadPhotosFromDB(); playSound('pop'); };
}
function openGallery() { openModal('galleryModal'); renderGallery(); }
function closeGallery() { closeModal('galleryModal'); }
function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  grid.innerHTML = '';
  if (dbPhotos.length === 0) { grid.innerHTML = '<div class="gallery-empty">сдесь должно быть твоё красивое личико, котёнок</div>'; return; }
  dbPhotos.forEach((photo) => {
    const div = document.createElement('div');
    div.className = 'gallery-item';
    div.innerHTML = `<img src="${photo.url}">`;
    div.onclick = () => openLightbox(photo.url);
    grid.appendChild(div);
  });
}
function openLightbox(url) {
  document.getElementById('lightboxScroll').innerHTML = `<img src="${url}">`;
  document.getElementById('lightbox').classList.add('open');
  playSound('ding');
}
function closeLightbox() { document.getElementById('lightbox').classList.remove('open'); }

// === ЗАПИСКИ ===
function openNotes() { openModal('notesModal'); renderNotes(); }
function closeNotes() { closeModal('notesModal'); }
function sendNote() {
  const text = document.getElementById('noteText').value.trim();
  if (!text) return;
  localNotes.unshift({ id: Date.now(), text, notes: '' });
  localStorage.setItem(STORAGE_LOCAL_NOTES, JSON.stringify(localNotes));
  document.getElementById('noteText').value = '';
  renderNotes(); playSound('pop');
}
function renderNotes() {
  const grid = document.getElementById('notesGrid');
  grid.innerHTML = localNotes.length ? localNotes.map(n => `<div class="note-item" onclick="openDetail('note', ${n.id})">${n.text}</div>`).join('') : '<div class="gallery-empty">Пусто...</div>';
}

// === ЖЕЛАНИЯ ===
function openWishes() { openModal('wishesModal'); renderWishes(); }
function closeWishes() { closeModal('wishesModal'); }
function addWish() {
  const text = document.getElementById('wishText').value.trim();
  if (!text) return;
  localWishes.push({ id: Date.now(), text, is_done: false, notes: '' });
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

// === ДАТЫ ===
function openDates() { openModal('datesModal'); renderDates(); }
function closeDates() { closeModal('datesModal'); }
function addDate() {
  const title = document.getElementById('dateTitle').value.trim();
  const dateVal = document.getElementById('dateValue').value;
  if (!title || !dateVal) return;
  localDates.push({ id: Date.now(), title, date_value: new Date(dateVal).toISOString(), notes: '' });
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

// === ЗАГЛУШКИ ===
function openMoods() { openModal('moodsModal'); }
function closeMoods() { closeModal('moodsModal'); }
function openMusic() { openModal('musicModal'); }
function closeMusic() { closeModal('musicModal'); }
function openWheel() { openModal('wheelModal'); }
function closeWheel() { closeModal('wheelModal'); }
function openAchievements() { openModal('achieveModal'); }
function closeAchievements() { closeModal('achieveModal'); }
function openTimeline() { openModal('timelineModal'); }
function closeTimeline() { closeModal('timelineModal'); }
function openSettings() { openModal('settingsModal'); }
function closeSettings() { closeModal('settingsModal'); }

// Закрытие меню ⋮ при клике вне
document.addEventListener('click', (e) => {
  if (!e.target.closest('.time-modal-actions')) {
    document.getElementById('timeDotsMenu').classList.remove('show');
  }
});

// Инициализация
initGalleryDB();
renderSections();
