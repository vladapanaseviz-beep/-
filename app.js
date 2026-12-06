// @ts-nocheck

// ===== ПОДКЛЮЧЕНИЕ К БАЗЕ ДАННЫХ =====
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
  { id: 'gifts',     title: 'Подарки',     photos: [] },
  { id: 'song',      title: 'Наша песня',  photos: [] },
  { id: 'chat',      title: 'Чат',         photos: [] },
  { id: 'numbers',   title: 'Наши числа',  photos: [] },
  { id: 'places',    title: 'Куда сходить', photos: [] },
  { id: 'timeline',  title: 'Таймлайн',    photos: [] },
  { id: 'questions', title: 'Вопросы дня', photos: [] },
  { id: 'achieve',   title: 'Достижения',  photos: [] },
  { id: 'wheel',     title: 'Колесо',      photos: [] }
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
let myMood = null;
let partnerMood = null;

// ===== БАЗА ДАННЫХ ДЛЯ ФОТО (IndexedDB) =====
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

// ===== ЗАГРУЗКА ЛОКАЛЬНЫХ НАСТРОЕК =====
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

function editName(who) {
  const current = who === 'v' ? names.v : names.s;
  const newName = prompt('Новое имя:', current);
  if (newName && newName.trim()) {
    if (who === 'v') names.v = newName.trim();
    else names.s = newName.trim();
    saveNames(); renderNames();
  }
}

function openSettings() { closeSidebar(); document.getElementById('settingsModal').classList.add('open'); renderNames(); }
function closeSettings() { document.getElementById('settingsModal').classList.remove('open'); }

// ===== АВТОРИЗАЦИЯ =====
async function tryLogin() {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const err = document.getElementById('login-error');

  if (!email || !password) {
    err.textContent = 'Введите email и пароль';
    return;
  }

  if (!db) {
    err.textContent = 'Нет подключения к базе';
    return;
  }

  err.textContent = 'Проверяем...';

  const { data, error } = await db.auth.signInWithPassword({
    email: email,
    password: password,
  });

  if (error) {
    err.innerHTML = `Ошибка:<br><span style="font-size:12px; color: red;">${error.message}</span>`;
  } else {
    document.getElementById('login').classList.add('hidden');
    err.textContent = '';
    setTimeout(() => { document.getElementById('login').style.display = 'none'; }, 700);
    fetchInitialData();
  }
}

document.getElementById('password').addEventListener('keypress', e => { if (e.key === 'Enter') tryLogin(); });

async function checkAuth() {
  if (!db) return;
  const { data: { session } } = await db.auth.getSession();
  if (session) {
    document.getElementById('login').classList.add('hidden');
    document.getElementById('login').style.display = 'none';
    fetchInitialData();
  }
}

async function logout() {
  if (db) await db.auth.signOut();
  location.reload();
}

// ===== НАВИГАЦИЯ =====
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }

function openGeneric(title, desc) {
  closeSidebar();
  document.getElementById('genericTitle').textContent = title;
  document.getElementById('genericDesc').textContent = desc;
  document.getElementById('genericModal').classList.add('open');
}
function closeGeneric() { document.getElementById('genericModal').classList.remove('open'); }

// ===== ГАЛЕРЕЯ =====
function openGallery() { closeSidebar(); document.getElementById('galleryModal').classList.add('open'); }
function closeGallery() { document.getElementById('galleryModal').classList.remove('open'); }

function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  grid.innerHTML = '';
  if (dbPhotos.length === 0) {
    grid.innerHTML = '<div class="gallery-empty">Здесь пока нет фотографий.<br>Нажмите «Добавить фото», чтобы начать.</div>';
    return;
  }
  dbPhotos.forEach((photo) => {
    const div = document.createElement('div');
    div.className = 'gallery-item';
    div.innerHTML = `<img src="${photo.url}" alt="Фото"><button class="note-delete-btn" onclick="deletePhoto(${photo.id})">✕</button>`;
    grid.appendChild(div);
  });
}

// ===== ЗАПИСОЧКИ =====
function openNotes() { closeSidebar(); document.getElementById('notesModal').classList.add('open'); renderNotes(localNotes); }
function closeNotes() { document.getElementById('notesModal').classList.remove('open'); }

async function sendNote() {
  const text = document.getElementById('noteText').value.trim();
  if (!text) return;
  document.getElementById('envelopeOverlay').classList.add('show');
  const newNote = { id: Date.now(), text: text, color: Math.random() > 0.5 ? 'rose' : 'blue', created_at: new Date().toISOString() };
  localNotes.unshift(newNote);
  saveLocalNotes();
  document.getElementById('noteText').value = '';
  if (db) { db.from('notes').insert([{ text: text, color: newNote.color }]).then(() => {}).catch(e => console.log('Error', e)); }
  setTimeout(() => {
    document.getElementById('envelopeOverlay').classList.remove('show');
    renderNotes(localNotes);
    if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
  }, 2500);
}

function renderNotes(notes) {
  const grid = document.getElementById('notesGrid');
  grid.innerHTML = '';
  if (!notes || notes.length === 0) { grid.innerHTML = '<div class="gallery-empty" style="padding: 20px;">Пока нет записочек. Напишите первую!</div>'; return; }
  notes.forEach(note => {
    const div = document.createElement('div');
    div.className = `note-item ${note.color === 'blue' ? 'blue' : ''}`;
    const date = new Date(note.created_at || Date.now()).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    div.innerHTML = `<button class="note-delete-btn" onclick="deleteNote(${note.id})">✕</button>${note.text}<span class="note-date">${date}</span>`;
    grid.appendChild(div);
  });
}

function deleteNote(id) {
  if (confirm('Удалить эту записочку?')) {
    localNotes = localNotes.filter(n => n.id !== id);
    saveLocalNotes();
    renderNotes(localNotes);
  }
}

// ===== ЖЕЛАНИЯ =====
function openWishes() { closeSidebar(); document.getElementById('wishesModal').classList.add('open'); renderWishes(localWishes); }
function closeWishes() { document.getElementById('wishesModal').classList.remove('open'); }

async function addWish() {
  const text = document.getElementById('wishText').value.trim();
  if (!text) return;
  const newWish = { id: Date.now(), text: text, is_done: false, created_at: new Date().toISOString() };
  localWishes.push(newWish);
  saveLocalWishes();
  document.getElementById('wishText').value = '';
  renderWishes(localWishes);
  if (db) { try { await db.from('wishes').insert([{ text: text, is_done: false }]); } catch (e) {} }
}

function renderWishes(wishes) {
  const list = document.getElementById('wishesList');
  list.innerHTML = '';
  if (!wishes || wishes.length === 0) {
    list.innerHTML = '<div class="gallery-empty">Список пуст. Добавьте первое желание!</div>';
    document.getElementById('wishes-progress-fill').style.width = '0%';
    document.getElementById('wishes-progress-pct').textContent = '0%';
    return;
  }
  const doneCount = wishes.filter(w => w.is_done).length;
  const pct = Math.round((doneCount / wishes.length) * 100);
  document.getElementById('wishes-progress-fill').style.width = pct + '%';
  document.getElementById('wishes-progress-pct').textContent = pct + '%';
  wishes.forEach(wish => {
    const div = document.createElement('div');
    div.className = `wish-item ${wish.is_done ? 'done' : ''}`;
    div.innerHTML = `<div class="wish-checkbox ${wish.is_done ? 'checked' : ''}" onclick="toggleWish(${wish.id}, ${wish.is_done})"></div><div class="wish-text">${wish.text}</div>`;
    list.appendChild(div);
  });
}

async function toggleWish(id, currentStatus) {
  if (navigator.vibrate) navigator.vibrate(15);
  if (!currentStatus) burstConfetti(20);
  const wish = localWishes.find(w => w.id === id);
  if (wish) {
    wish.is_done = !currentStatus;
    saveLocalWishes();
    renderWishes(localWishes);
  }
  if (db) { try { await db.from('wishes').update({ is_done: !currentStatus }).eq('text', wish.text); } catch (e) {} }
}

function randomWish() {
  const undone = localWishes.filter(w => !w.is_done);
  if (undone.length === 0) { alert('Все желания уже исполнены! Пора придумать новые 😊'); return; }
  const random = undone[Math.floor(Math.random() * undone.length)];
  alert(`Сегодня отличный день для того, чтобы:\n\n✨ ${random.text} ✨`);
  if (navigator.vibrate) navigator.vibrate([30, 50, 30]);
}

// ===== КАЛЕНДАРЬ ДАТ =====
function openDates() { closeSidebar(); document.getElementById('datesModal').classList.add('open'); renderDates(localDates); }
function closeDates() { document.getElementById('datesModal').classList.remove('open'); }

async function addDate() {
  const title = document.getElementById('dateTitle').value.trim();
  const dateVal = document.getElementById('dateValue').value;
  const type = document.getElementById('dateType').value;
  const isYearly = document.getElementById('dateYearly').checked;
  
  if (!title || !dateVal) { alert('Заполните название и выберите дату!'); return; }

  const newDate = {
    id: Date.now(),
    title: title,
    date_value: new Date(dateVal).toISOString(),
    type: type,
    is_yearly: isYearly
  };

  localDates.push(newDate);
  saveLocalDates();
  
  document.getElementById('dateTitle').value = '';
  document.getElementById('dateValue').value = '';
  renderDates(localDates);

  if (db) {
    try {
      await db.from('dates').insert([{ 
        title: title, 
        date_value: newDate.date_value, 
        type: type, 
        is_yearly: isYearly 
      }]);
    } catch (e) { console.log('Ошибка синхронизации', e); }
  }
}

function renderDates(dates) {
  const list = document.getElementById('datesList');
  list.innerHTML = '';
  
  if (!dates || dates.length === 0) {
    list.innerHTML = '<div class="gallery-empty">Пока нет сохраненных дат. Добавьте первую!</div>';
    return;
  }

  const now = new Date();
  now.setHours(0,0,0,0);

  const sortedDates = dates.map(d => {
    let eventDate = new Date(d.date_value);
    let nextDate = new Date(eventDate);

    if (d.is_yearly) {
      nextDate.setFullYear(now.getFullYear());
      if (nextDate < now) {
        nextDate.setFullYear(now.getFullYear() + 1);
      }
    }
    
    const diffTime = nextDate - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return { ...d, diffDays, nextDate };
  }).sort((a, b) => a.diffDays - b.diffDays);

  sortedDates.forEach(date => {
    const div = document.createElement('div');
    div.className = `date-item ${date.diffDays <= 7 ? 'nearest' : ''}`;
    
    const dateStr = date.nextDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    let countdownText = '';
    if (date.diffDays === 0) countdownText = 'Сегодня!';
    else if (date.diffDays === 1) countdownText = 'Завтра';
    else countdownText = `${date.diffDays} дн.`;

    let icon = '✧';
    if (date.type === 'birthday') icon = '🎂';
    else if (date.type === 'anniversary') icon = '❤️';

    div.innerHTML = `
      <div class="date-item-info">
        <div class="date-item-title">${icon} ${date.title}</div>
        <div class="date-item-date">${dateStr} ${date.is_yearly ? '(каждый год)' : ''}</div>
      </div>
      <div class="date-item-countdown">
        ${countdownText}
      </div>
    `;
    list.appendChild(div);
  });
}

// ===== НАСТРОЕНИЕ =====
function openMoods() { closeSidebar(); document.getElementById('moodsModal').classList.add('open'); fetchMoods(); }
function closeMoods() { document.getElementById('moodsModal').classList.remove('open'); }

async function setMood(user, emoji) {
  if (!db) { alert('Нет подключения к базе'); return; }
  if (navigator.vibrate) navigator.vibrate(20);
  burstConfetti(15);
  await db.from('moods').insert([{ user_name: user, mood_emoji: emoji }]);
  fetchMoods();
}

async function fetchMoods() {
  if (!db) return;
  const today = new Date(); today.setHours(0,0,0,0);
  const { data, error } = await db.from('moods').select('*').gte('created_at', today.toISOString()).order('created_at', { ascending: false });
  if (error) return;

  myMood = data.find(m => m.user_name === 'v');
  partnerMood = data.find(m => m.user_name === 's');
  
  document.getElementById('partner-mood-emoji').textContent = partnerMood ? partnerMood.mood_emoji : '—';
  document.getElementById('partner-mood-text').textContent = partnerMood ? 'Партнёр поделился настроением' : 'Партнёр еще не выбрал';

  const historyDiv = document.getElementById('mood-history');
  historyDiv.innerHTML = '';
  if (data.length === 0) {
    historyDiv.innerHTML = '<div class="gallery-empty">Пока нет записей</div>';
  } else {
    data.forEach(m => {
      const time = new Date(m.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      const name = m.user_name === 'v' ? 'Владик' : 'Сашенька';
      const div = document.createElement('div');
      div.className = 'mood-history-item';
      div.innerHTML = `<span class="mood-history-date">${name} в ${time}</span><span class="mood-history-emoji">${m.mood_emoji}</span>`;
      historyDiv.appendChild(div);
    });
  }
}

// ===== ТАЙМЛАЙН =====
function openTimeline() { closeSidebar(); document.getElementById('timelineModal').classList.add('open'); fetchTimeline(); }
function closeTimeline() { document.getElementById('timelineModal').classList.remove('open'); }

async function addEvent() {
  const title = document.getElementById('eventTitle').value.trim();
  const desc = document.getElementById('eventDesc').value.trim();
  const date = document.getElementById('eventDate').value;

  if (!title || !date) { alert('Заполните название и выберите дату!'); return; }

  const newEvent = {
    id: Date.now(),
    title: title,
    description: desc,
    event_date: new Date(date).toISOString()
  };

  localTimeline.push(newEvent);
  saveLocalTimeline();
  
  document.getElementById('eventTitle').value = '';
  document.getElementById('eventDesc').value = '';
  document.getElementById('eventDate').value = '';
  renderTimeline(localTimeline);

  if (db) {
    try { await db.from('timeline').insert([{ title: title, description: desc, event_date: newEvent.event_date }]); } catch (e) {}
  }
}

async function fetchTimeline() {
  if (!db) { renderTimeline(localTimeline); return; }
  const { data, error } = await db.from('timeline').select('*').order('event_date', { ascending: false });
  if (!error && data.length > 0) {
    localTimeline = data; saveLocalTimeline(); renderTimeline(localTimeline);
  } else {
    renderTimeline(localTimeline);
  }
}

function renderTimeline(events) {
  const list = document.getElementById('timelineList');
  list.innerHTML = '';
  if (!events || events.length === 0) {
    list.innerHTML = '<div class="gallery-empty">Пока нет воспоминаний. Добавьте первое!</div>';
    return;
  }
  
  const sorted = [...events].sort((a, b) => new Date(b.event_date) - new Date(a.event_date));

  sorted.forEach(ev => {
    const div = document.createElement('div');
    div.className = 'timeline-event';
    const dateStr = new Date(ev.event_date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    div.innerHTML = `
      <div class="timeline-dot"></div>
      <div class="timeline-date">${dateStr}</div>
      <div class="timeline-title">${ev.title}</div>
      ${ev.description ? `<div class="timeline-desc">${ev.description}</div>` : ''}
    `;
    list.appendChild(div);
  });
}

// ===== СИНХРОНИЗАЦИЯ СКУЧАЮ =====
let missData = { v: 0, s: 0 };
async function fetchMissData() {
  if (!db) return;
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const { data, error } = await db.from('miss_clicks').select('user_type').gte('created_at', today.toISOString());
    if (error) return;
    missData.v = data.filter(d => d.user_type === 'v').length;
    missData.s = data.filter(d => d.user_type === 's').length;
    renderMiss();
  } catch(e) {}
}

function renderMiss() {
  document.getElementById('miss-v').textContent = missData.v;
  document.getElementById('miss-s').textContent = missData.s;
  const total = missData.v + missData.s;
  let bW, rW;
  if (total === 0) { bW = 50; rW = 50; }
  else { bW = (missData.v / total) * 100; rW = (missData.s / total) * 100; }
  document.getElementById('miss-bar-blue').style.width = bW + '%';
  document.getElementById('miss-bar-rose').style.width = rW + '%';
}

async function addMiss(who) {
  if (who === 'v') missData.v++; else missData.s++;
  renderMiss();
  const el = document.getElementById(who === 'v' ? 'miss-v' : 'miss-s');
  el.classList.add('pop');
  setTimeout(() => el.classList.remove('pop'), 300);
  if (navigator.vibrate) navigator.vibrate(15);
  const total = missData.v + missData.s;
  if (total > 0 && total % 10 === 0) burstConfetti(30);
  if (db) { try { await db.from('miss_clicks').insert([{ user_type: who }]); } catch(e) {} }
}

// ===== ОБЛАЧНАЯ СИНХРОНИЗАЦИЯ =====
async function fetchInitialData() {
  if (!db) return;
  try {
    await fetchMissData();
    
    const resNotes = await db.from('notes').select('*').order('created_at', { ascending: false });
    if (!resNotes.error && resNotes.data.length > 0) {
      localNotes = resNotes.data; saveLocalNotes();
      if (document.getElementById('notesModal').classList.contains('open')) renderNotes(localNotes);
    }

    const resWishes = await db.from('wishes').select('*').order('created_at', { ascending: true });
    if (!resWishes.error && resWishes.data.length > 0) {
      localWishes = resWishes.data; saveLocalWishes();
      if (document.getElementById('wishesModal').classList.contains('open')) renderWishes(localWishes);
    }

    const resDates = await db.from('dates').select('*').order('date_value', { ascending: true });
    if (!resDates.error && resDates.data.length > 0) {
      localDates = resDates.data; saveLocalDates();
      if (document.getElementById('datesModal').classList.contains('open')) renderDates(localDates);
    }

    const resTimeline = await db.from('timeline').select('*').order('event_date', { ascending: false });
    if (!resTimeline.error && resTimeline.data.length > 0) {
      localTimeline = resTimeline.data; saveLocalTimeline();
      if (document.getElementById('timelineModal').classList.contains('open')) renderTimeline(localTimeline);
    }
  } catch(e) { console.log('Синхронизация не удалась', e); }
}

function initRealtime() {
  if (!db) return;
  db.channel('notes-channel').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notes' }, () => fetchInitialData()).subscribe();
  db.channel('miss-channel').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'miss_clicks' }, payload => {
    const newClick = payload.new;
    const today = new Date(); today.setHours(0,0,0,0);
    if (new Date(newClick.created_at) >= today) {
      if (newClick.user_type === 'v') missData.v++; else missData.s++;
      renderMiss();
    }
  }).subscribe();
  db.channel('wishes-channel').on('postgres_changes', { event: '*', schema: 'public', table: 'wishes' }, () => fetchInitialData()).subscribe();
  db.channel('dates-channel').on('postgres_changes', { event: '*', schema: 'public', table: 'dates' }, () => fetchInitialData()).subscribe();
  db.channel('moods-channel').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'moods' }, () => {
    if (document.getElementById('moodsModal').classList.contains('open')) fetchMoods();
  }).subscribe();
  db.channel('timeline-channel').on('postgres_changes', { event: '*', schema: 'public', table: 'timeline' }, () => fetchInitialData()).subscribe();
}

// ===== КАРТОЧКИ И СЧЕТЧИКИ =====
let secretCount = 0;
function secretBunny() {
  secretCount++;
  if (secretCount === 5) { alert('🐰 Ты нашёл секретного зайчика!\nОн передаёт привет Сашеньке 💗'); secretCount = 0; burstConfetti(40); }
  setTimeout(() => { if (secretCount > 0) secretCount--; }, 3000);
}

const startTogether = new Date('2025-12-05T04:45:00');
const startFriends  = new Date('2025-10-28T11:05:00');

function pad(n) { return String(n).padStart(2, '0'); }

function diffParts(start, end = new Date()) {
  if (end < start) {
    return { y: 0, m: 0, d: 0, hh: 0, mm: 0, ss: 0 };
  }
  let y = end.getFullYear() - start.getFullYear();
  let m = end.getMonth() - start.getMonth();
  let d = end.getDate() - start.getDate();
  let hh = end.getHours() - start.getHours();
  let mm = end.getMinutes() - start.getMinutes();
  let ss = end.getSeconds() - start.getSeconds();

  if (ss < 0) { ss += 60; mm--; }
  if (mm < 0) { mm += 60; hh--; }
  if (hh < 0) { hh += 24; d--; }
  if (d < 0) {
    const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    d += prevMonthDays;
    m--;
  }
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

function tick() { 
  updateCounter('.counter-box.together', startTogether); 
  updateCounter('.counter-box.friends', startFriends); 
}
tick(); setInterval(tick, 1000);

let currentMode = 'together';
function openTimeModal(mode) { currentMode = mode; document.getElementById('timeModal').classList.add('open'); updateTimeModal(); }
function closeTimeModal() { document.getElementById('timeModal').classList.remove('open'); }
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
  const now = new Date(); const year = now.getFullYear();
  const month = mode === 'friends' ? 9 : 11; const day   = mode === 'friends' ? 28 : 5;
  let ann = new Date(year, month, day); if (ann < now) ann = new Date(year + 1, month, day);
  return Math.ceil((ann - now) / 86400000);
}
function fmtNum(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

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
  const untilAnn = daysUntilNextAnniversary(currentMode);
  document.getElementById('modal-anniv-num').textContent = untilAnn;
  document.getElementById('modal-anniv-lbl').textContent = currentMode === 'friends' ? 'дней до 28 октября' : 'дней до 5 декабря';
  const s = getSeasonsCount(start, now);
  document.getElementById('season-winter').textContent = s.winter; document.getElementById('season-spring').textContent = s.spring;
  document.getElementById('season-summer').textContent = s.summer; document.getElementById('season-autumn').textContent = s.autumn;
  const hours = Math.floor(totalSec / 3600); const minutes = Math.floor(totalSec / 60);
  document.getElementById('equiv-hours').textContent = fmtNum(hours); document.getElementById('equiv-minutes').textContent = fmtNum(minutes); document.getElementById('equiv-seconds').textContent = fmtNum(totalSec);
}

setInterval(() => { if (document.getElementById('timeModal').classList.contains('open')) updateTimeModal(); }, 1000);

(function initModalSwipe() {
  const modal = document.getElementById('timeModal');
  let startY = 0, currentY = 0, isDragging = false;
  modal.addEventListener('touchstart', (e) => { if (modal.scrollTop === 0) { startY = e.touches[0].clientY; isDragging = true; } }, { passive: true });
  modal.addEventListener('touchmove', (e) => { if (!isDragging) return; currentY = e.touches[0].clientY - startY; if (currentY > 0 && modal.scrollTop === 0) modal.style.transform = `translateY(${currentY}px)`; }, { passive: true });
  modal.addEventListener('touchend', () => { if (!isDragging) return; isDragging = false; if (currentY > 100) closeTimeModal(); modal.style.transform = ''; currentY = 0; });
})();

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
    <div style="padding: 14px 18px 6px;"><div style="font-size: 11px; letter-spacing: 3px; text-transform: uppercase; color: var(--ink-soft); margin-bottom: 12px;">Цвет раздела</div>
      <div class="color-picker">
        <div class="color-swatch rose-swatch ${currentColor==='rose'?'active':''}" onclick="setCardColor('${id}','rose')"></div>
        <div class="color-swatch blue-swatch ${currentColor==='blue'?'active':''}" onclick="setCardColor('${id}','blue')"></div>
        <div class="color-swatch mixed-swatch ${currentColor==='mixed'?'active':''}" onclick="setCardColor('${id}','mixed')"></div>
        <div class="color-swatch ${currentColor==='auto'?'active':''}" style="background: linear-gradient(135deg,#F2EDE4,#FFF); position: relative;" onclick="setCardColor('${id}','auto')"><span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:10px;color:var(--ink-soft);letter-spacing:1px;">авто</span></div>
      </div>
    </div>
    <button class="card-menu-close" onclick="closeCardMenu()">Закрыть</button>
  `;
  document.getElementById('cardMenu').classList.add('open'); if (navigator.vibrate) navigator.vibrate(15);
}
function closeCardMenu() { document.getElementById('cardMenu').classList.remove('open'); editingCardId = null; }
document.getElementById('cardMenu').addEventListener('click', (e) => { if (e.target.id === 'cardMenu') closeCardMenu(); });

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
    const isHidden = hidden.includes(id); const hasPhotos = sec.photos && sec.photos.length > 0;
    const card = document.createElement('div');
    card.className = 'section-card ' + colorClass + (hasPhotos ? '' : ' no-photo') + (editing ? ' editing' : '');
    card.dataset.id = id; if (isHidden) card.style.opacity = '0.4';
    const slides = document.createElement('div'); slides.className = 'card-slides';
    if (hasPhotos) { sec.photos.forEach(p => { const slide = document.createElement('div'); slide.className = 'card-slide'; slide.style.backgroundImage = `url('${p}')`; slides.appendChild(slide); }); }
    else { const slide = document.createElement('div'); slide.className = 'card-slide empty'; slides.appendChild(slide); }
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
  let pressTimer = null; let longPressed = false; let startX = 0, startY = 0, hasScrolled = false;
  function startLongPress() { pressTimer = setTimeout(() => { longPressed = true; if (navigator.vibrate) navigator.vibrate([30, 30, 30]); if (!editing) enterEditMode(id); }, 2000); }
  card.addEventListener('touchstart', (e) => {
    if (e.target.closest('.edit-dots-btn')) return;
    const t = e.touches[0]; startX = t.clientX; startY = t.clientY; longPressed = false; hasScrolled = false;
    if (!editing) startLongPress();
  }, { passive: true });
  card.addEventListener('touchmove', (e) => {
    const t = e.touches[0]; const dx = t.clientX - startX; const dy = t.clientY - startY;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) { hasScrolled = true; clearTimeout(pressTimer); }
  }, { passive: true });
  card.addEventListener('touchend', (e) => {
    clearTimeout(pressTimer); if (longPressed || hasScrolled) return;
    if (!editing) {
      if (id === 'gallery') openGallery(); else if (id === 'notes') openNotes();
      else if (id === 'wishes') openWishes(); else if (id === 'dates') openDates();
      else if (id === 'mood') openMoods(); else if (id === 'timeline') openTimeline();
      else openGeneric(title, 'Этот раздел скоро появится. Мы работаем над ним!');
    }
  });
  card.addEventListener('click', (e) => {
    if (e.target.closest('.edit-dots-btn')) return; if ('ontouchstart' in window) return;
    if (editing) openCardMenu(id);
    else {
      if (id === 'gallery') openGallery(); else if (id === 'notes') openNotes();
      else if (id === 'wishes') openWishes(); else if (id === 'dates') openDates();
      else if (id === 'mood') openMoods(); else if (id === 'timeline') openTimeline();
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
  const PAW_SVG = `<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><ellipse cx="11" cy="15" rx="5" ry="4.2"/><ellipse cx="5.5" cy="9" rx="2" ry="2.6"/><ellipse cx="16.5" cy="9" rx="2" ry="2.6"/><ellipse cx="8.5" cy="5.5" rx="1.7" ry="2.2"/><ellipse cx="13.5" cy="5.5" rx="1.7" ry="2.2"/></svg>`;
  let lastX = 0, lastY = 0, lastTime = 0; let colorToggle = 0;
  function spawnPaw(x, y) {
    const p = document.createElement('div'); p.className = 'trail-paw';
    const isBlue = colorToggle % 2; colorToggle++;
    p.style.color = isBlue ? 'rgba(59,130,246,0.55)' : 'rgba(232,69,127,0.55)';
    p.style.left = x + 'px'; p.style.top = y + 'px'; const rot = (Math.random() - 0.5) * 60;
    p.style.setProperty('--rot', rot + 'deg'); p.innerHTML = PAW_SVG; wrap.appendChild(p); setTimeout(() => p.remove(), 1300);
  }
  function handleMove(x, y) {
    const now = Date.now(); if (now - lastTime < 70) return;
    const dx = x - lastX; const dy = y - lastY;
    if (Math.sqrt(dx*dx + dy*dy) > 40) { spawnPaw(x, y); lastX = x; lastY = y; lastTime = now; }
  }
  function handleTap(x, y) { spawnPaw(x, y); lastX = x; lastY = y; lastTime = Date.now(); }
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; handleTap(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('touchmove', (e) => { const t = e.touches[0]; handleMove(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('mousedown', (e) => handleTap(e.clientX, e.clientY));
  document.addEventListener('mousemove', (e) => { if (e.buttons === 0) return; handleMove(e.clientX, e.clientY); });
})();

// ИНИЦИАЛИЗАЦИЯ
initGalleryDB();
renderSections();
renderNames();
renderMiss();
initRealtime();
// checkAuth();
