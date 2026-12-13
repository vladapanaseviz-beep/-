// @ts-nocheck

let db = null;
try {
  if (typeof supabase !== 'undefined') {
    const SUPABASE_URL = 'https://wwxlxitzczxtuvucvjprl.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_RKfHCA4XjW-zTaZWe9pQOw_h4KtdXTt';
    db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
} catch (e) { console.warn('Работаем без облака:', e); }

// === КАНВАС ДЛЯ ЧАСТИЦ (Снег, Листья, Сердечки) ===
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');
let particles = [];
let currentParticleMode = 'heart'; // heart, snow, leaf

function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function initParticles(mode) {
  currentParticleMode = mode;
  particles = [];
  const count = mode === 'heart' ? 20 : 30;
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
      ctx.fillStyle = '#E8457F'; // Розовый
      ctx.font = `${p.size}px Arial`;
      ctx.fillText('❤️', -p.size/2, p.size/2);
    } else if (currentParticleMode === 'snow') {
      ctx.fillStyle = '#FFFFFF'; 
      ctx.beginPath(); ctx.arc(0, 0, p.size/3, 0, Math.PI*2); ctx.fill();
    } else if (currentParticleMode === 'leaf') {
      ctx.fillStyle = '#D97706'; // Оранжевый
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

// === НАСТРОЙКИ ТЕМ ===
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

// === ЗАГРУЗКА СВОИХ КАРТИНОК (Сжатие) ===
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
        resolve(elem.toDataURL('image/jpeg', 0.7)); // Сжимаем до 70% качества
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

// === ЛОГИКА ОБЫЧНЫХ ФУНКЦИЙ (Счетчики, Списки и т.д.) ===
// (Сюда копируется вся предыдущая логика: addMiss, renderSections, openModal, closeModal и т.д.)

// === ДОБАВЛЯЕМ ЛОГИКУ ДЛЯ ВРЕМЕНИ И СНЕГА ===
let currentTimeMode = 'together';
function openTimeModal(mode) {
  currentTimeMode = mode;
  document.getElementById('timeModal').classList.add('open');
  
  // Включаем снег или листья
  initParticles(mode === 'together' ? 'snow' : 'leaf');
  
  // Ставим фон, если загружен
  const bg = localStorage.getItem(`bg_${mode}`);
  const wrapper = document.getElementById('timeBgWrapper');
  if (bg) wrapper.style.backgroundImage = `url(${bg})`;
  
  updateTimeModal();
}

function updateBgOverlay(val) {
  document.getElementById('timeOverlay').style.opacity = val / 100;
  localStorage.setItem('bg_overlay', val);
}

function closeTimeModal() {
  document.getElementById('timeModal').classList.remove('open');
  initParticles('heart'); // Возвращаем сердечки
}

// === КОНТЕКСТНОЕ МЕНЮ (У пальца) ===
let longPressTimer, currentSelectedId = null;
const contextMenu = document.getElementById('contextMenu');

document.querySelectorAll('.section-card').forEach(card => {
  card.addEventListener('touchstart', (e) => {
    longPressTimer = setTimeout(() => {
      currentSelectedId = card.getAttribute('data-id');
      const touch = e.touches[0];
      
      // Позиционируем меню
      contextMenu.style.left = Math.min(touch.clientX, window.innerWidth - 200) + 'px';
      contextMenu.style.top = Math.min(touch.clientY, window.innerHeight - 250) + 'px';
      contextMenu.classList.add('show');
      
      if (navigator.vibrate) navigator.vibrate(30);
      card.style.transform = 'scale(1.02)';
      card.style.border = '2px solid var(--rose)';
    }, 500);
  }, { passive: true });

  card.addEventListener('touchend', () => {
    clearTimeout(longPressTimer);
    card.style.transform = 'none';
    card.style.border = 'none';
  });

  card.addEventListener('touchmove', () => {
    clearTimeout(longPressTimer);
  });
});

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
