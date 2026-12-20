// @ts-nocheck

let db = null;
try {
  if (typeof supabase !== 'undefined') {
    const SUPABASE_URL = 'https://wwxlxitzczxtuvucvjprl.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_RKfHCA4XjW-zTaZWe9pQOw_h4KtdXTt';
    db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
} catch (e) { console.warn('Без облака:', e); }

// ===== КАНВАС =====
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');
let particles = [], currentParticleMode = 'heart';
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
function initParticles(mode) {
  currentParticleMode = mode; particles = [];
  for (let i = 0; i < 25; i++) {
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
initParticles('heart'); drawParticles();

// ===== ЗВУКИ =====
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;
function playSound(type) {
  if (!audioCtx) audioCtx = new AudioContext();
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  if (type === 'pop') { osc.type='sine'; osc.frequency.setValueAtTime(600,audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1000,audioCtx.currentTime+.1); gain.gain.setValueAtTime(.1,audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(.01,audioCtx.currentTime+.1); }
  else { osc.type='triangle'; osc.frequency.setValueAtTime(800,audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1200,audioCtx.currentTime+.2); gain.gain.setValueAtTime(.05,audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.2); }
  osc.start(); osc.stop(audioCtx.currentTime + .2);
}
function showToast(msg) {
  const c = document.getElementById('toastContainer'), t = document.createElement('div');
  t.className='toast'; t.textContent=msg; c.appendChild(t);
  setTimeout(() => { t.style.opacity='0'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ===== КОНСТАНТЫ =====
const SECTIONS = [
  { id: 'gallery', title: 'Галерея', action: 'openGallery()' }, { id: 'notes', title: 'Записочки', action: 'openNotes()' },
  { id: 'wishes', title: 'Желания', action: 'openWishes()' }, { id: 'dates', title: 'Даты', action: 'openDates()' },
  { id: 'mood', title: 'Настроение', action: 'openMoods()' }, { id: 'song', title: 'Наша песня', action: 'openMusic()' },
  { id: 'wheel', title: 'Колесо', action: 'openWheel()' }, { id: 'achieve', title: 'Достижения', action: 'openAchievements()' },
  { id: 'timeline', title: 'Таймлайн', action: 'openTimeline()' },
];
const MILESTONES = [100, 365, 500, 730, 1000, 1500, 1825, 2000, 2500, 3000, 3650, 5000, 7300, 10000];
const CARD_CURL_SVG = `<svg width="46" height="10" viewBox="0 0 46 10"><path d="M0,5 L34,5 C38,5 42,4 42,2 C42,0 38,0 37,2 C36,4 39,6 44,5" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const startTogether = new Date('2025-12-05T04:45:00');
const startFriends  = new Date('2025-10-28T11:05:00');

// ===== STATE =====
let order = [];
let names = { v: 'Владик', s: 'Сашенька' };
let hiddenSections = JSON.parse(localStorage.getItem('hidden_sections') || '[]');
let customTitles = JSON.parse(localStorage.getItem('custom_titles') || '{}');
let localNotes = JSON.parse(localStorage.getItem('local_notes_v1') || '[]');
let localWishes = JSON.parse(localStorage.getItem('local_wishes_v1') || '[]');
let localDates = JSON.parse(localStorage.getItem('local_dates_v1') || '[]');
let localTimeline = JSON.parse(localStorage.getItem('local_timeline_v1') || '[]');
let missData = { v: parseInt(localStorage.getItem('miss_v') || '0'), s: parseInt(localStorage.getItem('miss_s') || '0') };
let currentTimeMode = 'together';
let isMoveMode = false, selectedCardIdForMenu = null, currentBgCardId = null;
let currentDetailType = null, currentDetailId = null;
let idb = null, dbPhotos = [];
let calDate = new Date();

let customEvents = JSON.parse(localStorage.getItem('custom_events_v1') || 'null') || [
  { id: 1, name: 'Владик', month: 4, day: 27 },
  { id: 2, name: 'Сашенька', month: 6, day: 26 },
  { id: 3, name: 'Новый год', month: 1, day: 1 },
  { id: 4, name: '14 февраля', month: 2, day: 14 },
  { id: 5, name: '8 марта', month: 3, day: 8 },
  { id: 6, name: '23 февраля', month: 2, day: 23 },
];

localStorage.removeItem('custom_curl');

try { order = JSON.parse(localStorage.getItem('sections_order_v1')) || SECTIONS.map(s => s.id); } catch(e) { order = SECTIONS.map(s => s.id); }
try { names = JSON.parse(localStorage.getItem('couple_names_v1') || '{"v":"Владик","s":"Сашенька"}'); } catch(e) {}

function saveState() {
  localStorage.setItem('hidden_sections', JSON.stringify(hiddenSections));
  localStorage.setItem('custom_titles', JSON.stringify(customTitles));
  localStorage.setItem('local_notes_v1', JSON.stringify(localNotes));
  localStorage.setItem('local_wishes_v1', JSON.stringify(localWishes));
  localStorage.setItem('local_dates_v1', JSON.stringify(localDates));
  localStorage.setItem('local_timeline_v1', JSON.stringify(localTimeline));
  localStorage.setItem('custom_events_v1', JSON.stringify(customEvents));
  localStorage.setItem('miss_v', String(missData.v));
  localStorage.setItem('miss_s', String(missData.s));
}

// ===== THEME =====
function setTheme(mode) {
  if (mode === 'auto') document.body.setAttribute('data-theme', window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  else document.body.setAttribute('data-theme', mode);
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

// ===== CUSTOM IMAGES =====
function compressImage(file, maxWidth = 600) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image(); img.src = event.target.result;
      img.onload = () => {
        const elem = document.createElement('canvas');
        const scale = maxWidth / img.width;
        elem.width = maxWidth; elem.height = img.height * scale;
        const c = elem.getContext('2d');
        c.drawImage(img, 0, 0, elem.width, elem.height);
        resolve(elem.toDataURL('image/jpeg', 0.75));
      };
    };
  });
}
async function uploadCustomImage(event, target) {
  const file = event.target.files[0]; if (!file) return;
  if (target === 'rabbit') {
    const reader = new FileReader();
    reader.onload = (e) => {
      localStorage.setItem('custom_rabbit', e.target.result);
      applyCustomImages(); showToast('Кролики обновлены!'); playSound('pop');
    };
    reader.readAsDataURL(file);
    return;
  }
  const maxW = target === 'bg_main' ? 1000 : 600;
  const base64 = await compressImage(file, maxW);
  localStorage.setItem(`custom_${target}`, base64);
  applyCustomImages(); showToast('Картинка обновлена!'); playSound('pop');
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
  } else { document.body.style.backgroundImage = ''; }
}
applyCustomImages();
function removeMainBg() {
  if (!localStorage.getItem('custom_bg_main')) { showToast('Фон не установлен'); return; }
  if (!confirm('Убрать фон приложения?')) return;
  localStorage.removeItem('custom_bg_main');
  document.body.style.backgroundImage = '';
  showToast('Фон убран');
}

// ===== NAV =====
function tryLogin() { document.getElementById('login').style.display = 'none'; }
setTimeout(() => { document.getElementById('login').style.display = 'none'; }, 100);
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }
function openModal(id) { const el = document.getElementById(id); el.style.display = 'block'; setTimeout(() => el.classList.add('open'), 10); }
function closeModal(id) { const el = document.getElementById(id); el.classList.remove('open'); setTimeout(() => { el.style.display = 'none'; }, 400); }

// ===== NAMES & MISS =====
function renderNames() {
  document.getElementById('hero-name-v').textContent = names.v;
  document.getElementById('hero-name-s').textContent = names.s;
  document.getElementById('miss-name-v').textContent = names.v;
  document.getElementById('miss-name-s').textContent = names.s;
  document.getElementById('name-vlad').textContent = names.v;
  document.getElementById('name-sasha').textContent = names.s;
}
function renderMiss() {
  document.getElementById('miss-v').textContent = missData.v;
  document.getElementById('miss-s').textContent = missData.s;
  const total = missData.v + missData.s;
  if (total > 0) {
    document.getElementById('miss-bar-blue').style.width = (missData.v / total * 100) + '%';
    document.getElementById('miss-bar-rose').style.width = (missData.s / total * 100) + '%';
  }
}
function addMiss(who) {
  missData[who]++;
  renderMiss();
  if (navigator.vibrate) navigator.vibrate(20);
  playSound('ding');
  showToast(`${who === 'v' ? names.v : names.s} скучает по тебе ❤️`);
  saveState();
}

// ===== SECTIONS =====
function renderSections() {
  const wrap = document.getElementById('sections'); wrap.innerHTML = '';
  order.forEach((id, idx) => {
    if (hiddenSections.includes(id)) return;
    const sec = SECTIONS.find(s => s.id === id); if (!sec) return;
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
        <div><div class="card-name" style="${cardBg ? 'color:#fff;text-shadow:0 2px 5px rgba(0,0,0,.8);' : ''}">${title}</div><div class="card-curl" style="${cardBg ? 'color:#fff;' : ''}">${CARD_CURL_SVG}</div></div>
        <div class="card-arrow-top" style="${cardBg ? 'color:#fff;' : ''}">→</div>
      </div>`;
    attachCardInteractions(card);
    wrap.appendChild(card);
  });
}

let startX, startY, longPressTimer;
const contextMenu = document.getElementById('contextMenu');

function attachCardInteractions(card) {
  card.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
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
  card.addEventListener('touchmove', () => clearTimeout(longPressTimer));
  card.addEventListener('touchend', (e) => {
    clearTimeout(longPressTimer);
    const endX = e.changedTouches[0].clientX, endY = e.changedTouches[0].clientY;
    const dist = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
    if (dist < 15 && !contextMenu.classList.contains('show') && !isMoveMode) {
      const action = card.getAttribute('data-action');
      if (action) eval(action);
    }
  });
}
document.addEventListener('touchstart', (e) => {
  if (!e.target.closest('.section-card') && !e.target.closest('.context-menu')) contextMenu.classList.remove('show');
});
function ctxRename() { contextMenu.classList.remove('show'); document.getElementById('renameInput').value = customTitles[selectedCardIdForMenu] || ''; document.getElementById('renameSheet').classList.add('open'); }
function saveRename() {
  const val = document.getElementById('renameInput').value.trim();
  if (val) { customTitles[selectedCardIdForMenu] = val; saveState(); renderSections(); }
  closeRenameSheet();
}
function closeRenameSheet() { document.getElementById('renameSheet').classList.remove('open'); }
function ctxChangeBg() { contextMenu.classList.remove('show'); currentBgCardId = selectedCardIdForMenu; document.getElementById('cardBgInput').click(); }
async function handleCardBgUpload(event) {
  const file = event.target.files[0]; if (!file) return;
  const base64 = await compressImage(file, 700);
  localStorage.setItem(`card_bg_${currentBgCardId}`, base64);
  renderSections(); showToast('Фон обновлен!');
}
function ctxRemoveBg() {
  contextMenu.classList.remove('show');
  if (!localStorage.getItem(`card_bg_${selectedCardIdForMenu}`)) { showToast('Фона нет'); return; }
  if (!confirm('Убрать фон этого раздела?')) return;
  localStorage.removeItem(`card_bg_${selectedCardIdForMenu}`);
  renderSections(); showToast('Фон убран');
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
  localStorage.setItem('sections_order_v1', JSON.stringify(order));
  renderSections(); showToast('Порядок сохранен');
}
function ctxHide() {
  contextMenu.classList.remove('show');
  if (!hiddenSections.includes(selectedCardIdForMenu)) { hiddenSections.push(selectedCardIdForMenu); saveState(); renderSections(); }
}
let draggedItem = null;
function makeDraggable(item) {
  item.addEventListener('dragstart', () => { draggedItem = item; item.classList.add('dragging'); });
  item.addEventListener('dragend', () => { item.classList.remove('dragging'); draggedItem = null; saveNewOrder(); });
  item.setAttribute('draggable', 'true');
  const container = document.getElementById('sections');
  container.addEventListener('dragover', (e) => {
    e.preventDefault(); if (!draggedItem) return;
    const after = getDragAfterElement(container, e.clientY);
    if (after == null) container.appendChild(draggedItem);
    else container.insertBefore(draggedItem, after);
  });
}
function getDragAfterElement(container, y) {
  const els = [...container.querySelectorAll('.section-card:not(.dragging)')];
  return els.reduce((closest, child) => {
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
  localStorage.setItem('sections_order_v1', JSON.stringify(order));
}

// ===== TIME HELPERS =====
function pad(n) { return String(n).padStart(2, '0'); }
function plural(n, one, few, many) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}
function diffParts(start, end = new Date()) {
  if (end < start) return { y: 0, m: 0, d: 0, hh: 0, mm: 0, ss: 0 };
  let y = end.getFullYear() - start.getFullYear(), m = end.getMonth() - start.getMonth(), d = end.getDate() - start.getDate();
  let hh = end.getHours() - start.getHours(), mm = end.getMinutes() - start.getMinutes(), ss = end.getSeconds() - start.getSeconds();
  if (ss < 0) { ss += 60; mm--; } if (mm < 0) { mm += 60; hh--; } if (hh < 0) { hh += 24; d--; }
  if (d < 0) { const p = new Date(end.getFullYear(), end.getMonth(), 0).getDate(); d += p; m--; }
  if (m < 0) { m += 12; y--; }
  return { y, m, d, hh, mm, ss };
}
function updateCounter(selector, startDate) {
  const box = document.querySelector(selector); if (!box) return;
  const p = diffParts(startDate);
  box.querySelector('[data-k="months"]').textContent = p.y * 12 + p.m;
  box.querySelector('[data-k="remDays"]').textContent = p.d;
  box.querySelector('[data-k="hours"]').textContent = pad(p.hh);
  box.querySelector('[data-k="minutes"]').textContent = pad(p.mm);
  box.querySelector('[data-k="seconds"]').textContent = pad(p.ss);
}
function getCurrentMilestone(days) {
  for (const m of MILESTONES) if (days < m) return m;
  return MILESTONES[MILESTONES.length - 1];
}
function countNewYears(start, now) {
  let count = 0, year = start.getFullYear();
  let ny = new Date(year, 11, 31);
  if (ny < start) ny = new Date(year + 1, 11, 31);
  while (ny <= now) { count++; ny = new Date(ny.getFullYear() + 1, 11, 31); }
  return count;
}
function getSeasonsCount(start, now) {
  const sets = { winter: new Set(), spring: new Set(), summer: new Set(), autumn: new Set() };
  let d = new Date(start.getFullYear(), start.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 1);
  while (d <= end) {
    const m = d.getMonth(), y = d.getFullYear();
    if (m === 11) sets.winter.add(y); else if (m <= 1) sets.winter.add(y - 1);
    else if (m <= 4) sets.spring.add(y); else if (m <= 7) sets.summer.add(y); else sets.autumn.add(y);
    d = new Date(y, m + 1, 1);
  }
  return { winter: sets.winter.size, spring: sets.spring.size, summer: sets.summer.size, autumn: sets.autumn.size };
}
function getCurrentSeason() {
  const m = new Date().getMonth();
  if (m === 11 || m <= 1) return { name: 'зима', emoji: '❄' };
  if (m <= 4) return { name: 'весна', emoji: '🌸' };
  if (m <= 7) return { name: 'лето', emoji: '☀' };
  return { name: 'осень', emoji: '🍂' };
}
function daysUntilNextSeason() {
  const now = new Date(), m = now.getMonth();
  let nextMonth;
  if (m === 11 || m <= 1) nextMonth = 2;
  else if (m <= 4) nextMonth = 5;
  else if (m <= 7) nextMonth = 8;
  else nextMonth = 11;
  let next = new Date(now.getFullYear(), nextMonth, 1);
  if (next < now) next = new Date(now.getFullYear() + 1, nextMonth, 1);
  return Math.ceil((next - now) / 86400000);
}
function daysUntilAnniversary(mode) {
  const now = new Date(); now.setHours(0,0,0,0);
  const start = mode === 'together' ? startTogether : startFriends;
  const year = now.getFullYear();
  let ann = new Date(year, start.getMonth(), start.getDate());
  if (ann < now) ann = new Date(year + 1, start.getMonth(), start.getDate());
  return Math.ceil((ann - now) / 86400000);
}
function daysUntilEvent(ev) {
  const now = new Date(); now.setHours(0,0,0,0);
  const y = now.getFullYear();
  let dt = new Date(y, ev.month - 1, ev.day);
  if (dt < now) dt = new Date(y + 1, ev.month - 1, ev.day);
  return Math.ceil((dt - now) / 86400000);
}
function fmtNum(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
function tick() {
  updateCounter('.counter-box.together', startTogether);
  updateCounter('.counter-box.friends', startFriends);
  if (document.getElementById('timeModal').classList.contains('open')) updateTimeModal();
}

// ===== TIME MODAL =====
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
  const totalSec = Math.floor(diff / 1000);
  const totalDays = Math.max(0, Math.floor(diff / 86400000) + 1);
  const p = diffParts(start, now);

  document.getElementById('timeModalTitle').innerHTML = currentTimeMode === 'friends'
    ? 'Наша <span class="accent">дружба</span>' : 'Наше <span class="accent">время</span>';
  document.getElementById('modal-day-num').textContent = totalDays;
  document.getElementById('modal-day-lbl').textContent = currentTimeMode === 'together' ? 'день вместе' : 'день дружбы';
  document.getElementById('time-precise').textContent =
    `${p.y} ${plural(p.y,'год','года','лет')} · ${p.m} ${plural(p.m,'мес','мес','мес')} · ${p.d} ${plural(p.d,'день','дня','дней')} · ${pad(p.hh)}:${pad(p.mm)}:${pad(p.ss)}`;

  const bg = localStorage.getItem(`bg_${currentTimeMode}`);
  const modal = document.getElementById('timeModal');
  if (bg) { modal.classList.add('has-bg'); document.getElementById('timeBgWrapper').style.backgroundImage = `url(${bg})`; }
  else { modal.classList.remove('has-bg'); document.getElementById('timeBgWrapper').style.backgroundImage = ''; }
  document.getElementById('overlayBlock').style.display = bg ? 'block' : 'none';
  const ov = localStorage.getItem('bg_overlay') || 40;
  document.getElementById('bgOverlaySlider').value = ov;
  updateBgOverlay(ov);

  const milestone = getCurrentMilestone(totalDays);
  const prevMilestone = MILESTONES[MILESTONES.indexOf(milestone) - 1] || 0;
  document.getElementById('milestone-title').textContent = `До ${milestone} дней`;
  document.getElementById('milestone-days').textContent = milestone - totalDays;
  document.getElementById('milestone-fill').style.width = Math.min(100, ((totalDays - prevMilestone) / (milestone - prevMilestone)) * 100) + '%';

  const untilAnn = daysUntilAnniversary(currentTimeMode);
  document.getElementById('modal-anniv-num').textContent = untilAnn;
  document.getElementById('modal-anniv-lbl').textContent = 'дней';

  const evs = customEvents.map(ev => ({ ...ev, days: daysUntilEvent(ev) })).sort((a,b) => a.days - b.days).slice(0,5);
  document.getElementById('upcoming-list').innerHTML = evs.map(ev => `<div class="upcoming-row"><span>${ev.name}</span><strong>${ev.days === 0 ? 'сегодня' : ev.days + ' дн.'}</strong></div>`).join('');

  const s = getSeasonsCount(start, now);
  document.getElementById('season-winter').textContent = s.winter;
  document.getElementById('season-spring').textContent = s.spring;
  document.getElementById('season-summer').textContent = s.summer;
  document.getElementById('season-autumn').textContent = s.autumn;
  const cs = getCurrentSeason();
  document.getElementById('season-now').textContent = `Сейчас ${cs.emoji} ${cs.name} · до следующего ${daysUntilNextSeason()} дн.`;

  const totalDaysRaw = Math.floor(diff / 86400000);
  const totalWeeks = Math.floor(totalSec / (86400*7));
  const totalHours = Math.floor(totalSec / 3600);
  const totalMinutes = Math.floor(totalSec / 60);
  document.getElementById('equiv-days').textContent = fmtNum(Math.max(0, totalDaysRaw));
  document.getElementById('equiv-weeks').textContent = fmtNum(totalWeeks);
  document.getElementById('equiv-hours').textContent = fmtNum(totalHours);
  document.getElementById('equiv-minutes').textContent = fmtNum(totalMinutes);
  document.getElementById('equiv-seconds').textContent = fmtNum(totalSec);

  document.getElementById('ny-count').textContent = countNewYears(start, now);
  document.getElementById('year-pct').textContent = Math.min(100, Math.round((totalDaysRaw / 365) * 100)) + '%';
  document.getElementById('miss-total').textContent = missData.v + missData.s;
}
function toggleTimeMenu() { document.getElementById('timeDotsMenu').classList.toggle('show'); }
function openTimeBgUpload() { document.getElementById('timeDotsMenu').classList.remove('show'); document.getElementById('timeBgInput').click(); }
async function handleTimeBgUpload(event) {
  const file = event.target.files[0]; if (!file) return;
  const base64 = await compressImage(file, 900);
  localStorage.setItem(`bg_${currentTimeMode}`, base64);
  updateTimeModal(); showToast('Фон обновлен!');
}
function removeTimeBg() {
  document.getElementById('timeDotsMenu').classList.remove('show');
  if (!localStorage.getItem(`bg_${currentTimeMode}`)) { showToast('Фона нет'); return; }
  if (!confirm('Убрать фон из окна времени?')) return;
  localStorage.removeItem(`bg_${currentTimeMode}`);
  updateTimeModal(); showToast('Фон убран');
}
function updateBgOverlay(val) { document.getElementById('timeOverlay').style.opacity = val / 100; localStorage.setItem('bg_overlay', val); }

// ===== ROUND DATES MODAL =====
function openRoundDates() { calDate = new Date(); openModal('roundDatesModal'); renderRoundDates(); }
function closeRoundDates() { closeModal('roundDatesModal'); }
function calPrevMonth() { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); }
function calNextMonth() { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); }

function renderRoundDates() {
  const start = currentTimeMode === 'together' ? startTogether : startFriends;
  const now = new Date(); now.setHours(0,0,0,0);
  const totalDays = Math.max(0, Math.floor((now - start) / 86400000) + 1);
  const milestone = getCurrentMilestone(totalDays);
  const targetDate = new Date(start.getTime() + milestone * 86400000);
  const daysLeft = milestone - totalDays;
  const prevMilestone = MILESTONES[MILESTONES.indexOf(milestone) - 1] || 0;

  document.getElementById('rd-target-title').textContent = `Цель: ${milestone} дней`;
  document.getElementById('rd-target-date').textContent = targetDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  document.getElementById('rd-target-fill').style.width = Math.min(100, ((totalDays - prevMilestone) / (milestone - prevMilestone)) * 100) + '%';
  document.getElementById('rd-target-hint').textContent = daysLeft > 0 ? `Осталось ${daysLeft} ${plural(daysLeft,'день','дня','дней')}` : 'Цель достигнута!';

  renderCalendar();

  const dotsGrid = document.getElementById('dots-grid');
  dotsGrid.innerHTML = '';
  const dotCount = Math.min(milestone, 1000);
  const step = milestone / dotCount;
  for (let i = 0; i < dotCount; i++) {
    const dayNum = Math.round(i * step);
    const d = document.createElement('div');
    d.className = 'dot';
    if (dayNum < totalDays) d.classList.add('past');
    else if (dayNum === totalDays) d.classList.add('today');
    else d.classList.add('future');
    dotsGrid.appendChild(d);
  }

  const list = document.getElementById('rd-milestones');
  list.innerHTML = MILESTONES.map(m => {
    const passed = totalDays >= m;
    const isCurrent = m === milestone;
    const dt = new Date(start.getTime() + m * 86400000);
    const days = m - totalDays;
    return `<div class="rd-mile ${passed ? 'passed' : ''} ${isCurrent ? 'current' : ''}">
      <span>${m} дней</span>
      <strong>${passed ? '✓' : (days + ' дн.')}</strong>
    </div>`;
  }).join('');
}

function renderCalendar() {
  const year = calDate.getFullYear(), month = calDate.getMonth();
  document.getElementById('cal-month-label').textContent = calDate.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  const grid = document.getElementById('cal-grid'); grid.innerHTML = '';

  const start = currentTimeMode === 'together' ? startTogether : startFriends;
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const now = new Date(); now.setHours(0,0,0,0);
  const totalDays = Math.max(0, Math.floor((now - start) / 86400000) + 1);
  const milestone = getCurrentMilestone(totalDays);
  const targetDate = new Date(start.getTime() + milestone * 86400000);
  targetDate.setHours(0,0,0,0);

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0).getDate();
  let offset = firstDay.getDay(); // 0=Вс
  offset = (offset + 6) % 7; // Пн=0

  for (let i = 0; i < offset; i++) {
    const e = document.createElement('div'); e.className = 'cal-day empty'; grid.appendChild(e);
  }
  for (let d = 1; d <= lastDay; d++) {
    const cur = new Date(year, month, d); cur.setHours(0,0,0,0);
    const el = document.createElement('div'); el.className = 'cal-day'; el.textContent = d;
    if (cur < startDay) el.classList.add('future');
    else if (cur > targetDate) el.classList.add('future');
    else if (cur.getTime() === now.getTime()) el.classList.add('today');
    else if (cur.getTime() === targetDate.getTime()) el.classList.add('milestone');
    else if (cur < now) el.classList.add('past');
    else el.classList.add('future');
    grid.appendChild(el);
  }
}

function downloadICS() {
  const start = currentTimeMode === 'together' ? startTogether : startFriends;
  const now = new Date();
  const totalDays = Math.max(0, Math.floor((now - start) / 86400000) + 1);
  const milestone = getCurrentMilestone(totalDays);
  const targetDate = new Date(start.getTime() + milestone * 86400000);
  const y = targetDate.getFullYear();
  const m = String(targetDate.getMonth() + 1).padStart(2, '0');
  const d = String(targetDate.getDate()).padStart(2, '0');
  const ymd = `${y}${m}${d}`;
  const title = currentTimeMode === 'together' ? `Наши ${milestone} дней вместе ❤️` : `Наши ${milestone} дней дружбы`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Наши зайчики//RU',
    'BEGIN:VEVENT',
    `UID:milestone-${milestone}-${ymd}@zaychiki`,
    `DTSTAMP:${ymd}T000000Z`,
    `DTSTART;VALUE=DATE:${ymd}`,
    `DTEND;VALUE=DATE:${ymd}`,
    `SUMMARY:${title}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:Завтра круглая дата!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `nasha-data-${milestone}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  showToast('Файл календаря скачан!');
}

// ===== GALLERY =====
function initGalleryDB() {
  if (!window.indexedDB) return;
  const req = indexedDB.open('GalleryDB', 1);
  req.onupgradeneeded = (e) => { e.target.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }); };
  req.onsuccess = (e) => { idb = e.target.result; loadPhotosFromDB(); };
}
function loadPhotosFromDB() {
  if (!idb) return;
  const tx = idb.transaction('photos', 'readonly');
  const r = tx.objectStore('photos').getAll();
  r.onsuccess = () => {
    dbPhotos.forEach(p => URL.revokeObjectURL(p.url));
    dbPhotos = r.result.map(item => ({ id: item.id, url: URL.createObjectURL(item.file) }));
    renderGallery();
  };
}
function handleUpload(event) {
  const files = event.target.files;
  if (!files || !files.length || !idb) return;
  const tx = idb.transaction('photos', 'readwrite');
  const store = tx.objectStore('photos');
  for (let i = 0; i < files.length; i++) store.add({ file: files[i] });
  tx.oncomplete = () => { loadPhotosFromDB(); playSound('pop'); };
}
function openGallery() { openModal('galleryModal'); renderGallery(); }
function closeGallery() { closeModal('galleryModal'); }
function renderGallery() {
  const grid = document.getElementById('galleryGrid'); if (!grid) return;
  grid.innerHTML = '';
  if (dbPhotos.length === 0) { grid.innerHTML = '<div class="gallery-empty">сдесь должно быть твоё красивое личико, котёнок</div>'; return; }
  dbPhotos.forEach(photo => {
    const div = document.createElement('div'); div.className = 'gallery-item';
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

// ===== NOTES =====
function openNotes() { openModal('notesModal'); renderNotes(); }
function closeNotes() { closeModal('notesModal'); }
function sendNote() {
  const text = document.getElementById('noteText').value.trim(); if (!text) return;
  localNotes.unshift({ id: Date.now(), text, notes: '' }); saveState();
  document.getElementById('noteText').value = '';
  renderNotes(); playSound('pop');
}
function renderNotes() {
  const grid = document.getElementById('notesGrid'); if (!grid) return;
  grid.innerHTML = localNotes.length
    ? localNotes.map(n => `<div class="note-item" onclick="openDetail('note', ${n.id})">${n.text}</div>`).join('')
    : '<div class="gallery-empty">Пусто...</div>';
}

// ===== WISHES =====
function openWishes() { openModal('wishesModal'); renderWishes(); }
function closeWishes() { closeModal('wishesModal'); }
function addWish() {
  const text = document.getElementById('wishText').value.trim(); if (!text) return;
  localWishes.push({ id: Date.now(), text, is_done: false, notes: '' }); saveState();
  document.getElementById('wishText').value = '';
  renderWishes(); playSound('pop');
}
function renderWishes() {
  const list = document.getElementById('wishesList'); if (!list) return;
  list.innerHTML = localWishes.length
    ? localWishes.map(w => `<div class="wish-item ${w.is_done ? 'done' : ''}" onclick="openDetail('wish', ${w.id})">${w.text}</div>`).join('')
    : '<div class="gallery-empty">Пусто...</div>';
  const done = localWishes.filter(w => w.is_done).length;
  const pct = localWishes.length ? Math.round((done / localWishes.length) * 100) : 0;
  document.getElementById('wishes-progress-fill').style.width = pct + '%';
  document.getElementById('wishes-progress-pct').textContent = pct + '%';
}

// ===== DATES =====
function openDates() { openModal('datesModal'); renderDates(); }
function closeDates() { closeModal('datesModal'); }
function addDate() {
  const title = document.getElementById('dateTitle').value.trim();
  const val = document.getElementById('dateValue').value;
  if (!title || !val) return;
  localDates.push({ id: Date.now(), title, date_value: new Date(val).toISOString(), notes: '' });
  saveState(); renderDates(); playSound('pop');
}
function renderDates() {
  const list = document.getElementById('datesList'); if (!list) return;
  list.innerHTML = localDates.length
    ? localDates.map(d => `<div class="date-item" onclick="openDetail('date', ${d.id})">${d.title}</div>`).join('')
    : '<div class="gallery-empty">Нет дат.</div>';
}

// ===== DETAILS =====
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
  if (currentDetailType === 'wish') { const i = localWishes.find(w => w.id === currentDetailId); if (i) i.notes = notes; }
  else if (currentDetailType === 'note') { const i = localNotes.find(n => n.id === currentDetailId); if (i) i.notes = notes; }
  else if (currentDetailType === 'date') { const i = localDates.find(d => d.id === currentDetailId); if (i) i.notes = notes; }
  saveState(); closeDetail(); showToast('Сохранено!'); playSound('pop');
}
function deleteDetailItem() {
  if (!confirm('Точно удалить?')) return;
  if (currentDetailType === 'wish') { localWishes = localWishes.filter(w => w.id !== currentDetailId); renderWishes(); }
  else if (currentDetailType === 'note') { localNotes = localNotes.filter(n => n.id !== currentDetailId); renderNotes(); }
  else if (currentDetailType === 'date') { localDates = localDates.filter(d => d.id !== currentDetailId); renderDates(); }
  saveState(); closeDetail();
}

// ===== SETTINGS / EVENTS =====
function openSettings() { renderDateConfig(); openModal('settingsModal'); }
function closeSettings() { closeModal('settingsModal'); }

function renderDateConfig() {
  const list = document.getElementById('dateConfigList'); if (!list) return;
  list.innerHTML = customEvents.map(ev => `
    <div class="date-config-row">
      <div class="dcr-info">
        <div class="dcr-name">${ev.name}</div>
        <div class="dcr-date">${String(ev.day).padStart(2,'0')}.${String(ev.month).padStart(2,'0')}</div>
      </div>
      <div class="dcr-actions">
        <button class="dcr-btn" onclick="deleteEvent(${ev.id})">🗑</button>
      </div>
    </div>
  `).join('');
}
function addCustomEvent() {
  const name = prompt('Название события (например, Первое свидание):');
  if (!name) return;
  const dateStr = prompt('Дата в формате ДД.ММ (например, 14.02):');
  if (!dateStr) return;
  const m = dateStr.match(/^(\d{1,2})[.\-/](\d{1,2})$/);
  if (!m) { showToast('Неверный формат. Нужно ДД.ММ'); return; }
  const day = parseInt(m[1], 10), month = parseInt(m[2], 10);
  if (day < 1 || day > 31 || month < 1 || month > 12) { showToast('Некорректная дата'); return; }
  customEvents.push({ id: Date.now(), name, day, month });
  saveState(); renderDateConfig(); showToast('Событие добавлено!'); playSound('pop');
}
function deleteEvent(id) {
  if (!confirm('Удалить событие?')) return;
  customEvents = customEvents.filter(e => e.id !== id);
  saveState(); renderDateConfig(); showToast('Удалено');
}

// ===== STUBS =====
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
function secretBunny() { showToast('🐰 Секретный зайчик передаёт привет!'); playSound('ding'); }

// ===== TRAIL =====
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

document.addEventListener('click', (e) => {
  if (!e.target.closest('.time-modal-actions')) document.getElementById('timeDotsMenu').classList.remove('show');
});

// ===== INIT =====
initGalleryDB();
renderNames();
renderMiss();
renderSections();
tick();
setInterval(tick, 1000);
