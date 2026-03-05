// ============================================
//  FIREBASE CONFIG — X.3 AL-QUDDUS
//  Ganti dengan konfigurasi Firebase kamu!
// ============================================

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Import Firebase (CDN modules used in HTML)
// firebase/app, firebase/auth, firebase/firestore, firebase/storage
// are loaded via CDN in each HTML file.

// ============================================
//  GLOBAL APP STATE
// ============================================
window.APP = {
  currentUser: null,
  userRole: null,  // 'admin' | 'member' | null
  theme: localStorage.getItem('theme') || 'dark',
};

// ============================================
//  THEME MANAGER
// ============================================
function initTheme() {
  document.documentElement.setAttribute('data-theme', APP.theme);
  const toggleBtns = document.querySelectorAll('[data-theme-toggle]');
  toggleBtns.forEach(btn => {
    btn.textContent = APP.theme === 'dark' ? '☀️' : '🌙';
    btn.addEventListener('click', toggleTheme);
  });
}

function toggleTheme() {
  APP.theme = APP.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', APP.theme);
  document.documentElement.setAttribute('data-theme', APP.theme);
  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.textContent = APP.theme === 'dark' ? '☀️' : '🌙';
  });
}

// ============================================
//  TOAST NOTIFICATIONS
// ============================================
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = 'position:fixed;bottom:6rem;right:1.5rem;z-index:9001;display:flex;flex-direction:column;gap:0.5rem;';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

// ============================================
//  SCROLL REVEAL
// ============================================
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ============================================
//  PARTICLES ANIMATION
// ============================================
function initParticles(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = canvas.width = window.innerWidth;
  let H = canvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  });

  const particles = Array.from({ length: 60 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.5 + 0.3,
    dx: (Math.random() - 0.5) * 0.4,
    dy: (Math.random() - 0.5) * 0.4,
    alpha: Math.random() * 0.5 + 0.1,
  }));

  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(79, 195, 247, ${p.alpha})`;
      ctx.fill();
      p.x += p.dx;
      p.y += p.dy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;
    });

    // Draw subtle connections
    particles.forEach((p1, i) => {
      particles.slice(i + 1).forEach(p2 => {
        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        if (dist < 120) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(79, 195, 247, ${0.05 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.5;
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      });
    });

    requestAnimationFrame(draw);
  }
  draw();
}

// ============================================
//  CONFETTI
// ============================================
function launchConfetti(duration = 3000) {
  let canvas = document.getElementById('confetti-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'confetti-canvas';
    document.body.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#4fc3f7', '#9c6cf2', '#f0c060', '#ec4899', '#34d399'];
  const pieces = Array.from({ length: 120 }, () => ({
    x: Math.random() * canvas.width,
    y: -20,
    r: Math.random() * 8 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    angle: Math.random() * Math.PI * 2,
    speed: Math.random() * 3 + 2,
    spin: (Math.random() - 0.5) * 0.1,
    tilt: Math.random() * 10 - 5,
  }));

  const start = Date.now();
  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const elapsed = Date.now() - start;
    const progress = elapsed / duration;

    pieces.forEach(p => {
      p.y += p.speed;
      p.x += Math.sin(p.angle) * 1.5;
      p.angle += p.spin;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.max(0, 1 - progress * 1.5);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r / 2);
      ctx.restore();
    });

    if (elapsed < duration) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  frame();
}

// ============================================
//  LIGHTBOX
// ============================================
function initLightbox() {
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  if (!lb) return;

  document.querySelectorAll('[data-lightbox]').forEach(el => {
    el.addEventListener('click', () => {
      const src = el.querySelector('img')?.src || el.getAttribute('data-lightbox');
      if (lbImg) lbImg.src = src;
      lb.classList.add('open');
    });
  });

  lb.addEventListener('click', (e) => {
    if (e.target === lb || e.target.classList.contains('lightbox-close')) {
      lb.classList.remove('open');
    }
  });
}

// ============================================
//  MUSIC PLAYER
// ============================================
function initMusicPlayer(audioSrc) {
  const player = document.getElementById('music-player');
  if (!player) return;

  const audio = new Audio(audioSrc);
  audio.loop = true;
  audio.volume = 0.35;

  let isPlaying = false;
  const playBtn = player.querySelector('.play-btn');
  const muteBtn = player.querySelector('.mute-btn');
  const progressBar = player.querySelector('.player-progress-bar');

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (isPlaying) {
        audio.pause();
        playBtn.innerHTML = '▶';
        isPlaying = false;
      } else {
        audio.play().catch(() => {});
        playBtn.innerHTML = '⏸';
        isPlaying = true;
      }
    });
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      audio.muted = !audio.muted;
      muteBtn.innerHTML = audio.muted ? '🔇' : '🔊';
      muteBtn.classList.toggle('active', audio.muted);
    });
  }

  audio.addEventListener('timeupdate', () => {
    if (progressBar && audio.duration) {
      progressBar.style.width = (audio.currentTime / audio.duration * 100) + '%';
    }
  });

  return audio;
}

// ============================================
//  HAMBURGER MENU
// ============================================
function initHamburger() {
  const btn = document.querySelector('.hamburger');
  const nav = document.querySelector('.mobile-nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', () => {
    nav.classList.toggle('open');
  });
  document.querySelectorAll('.mobile-nav a').forEach(a => {
    a.addEventListener('click', () => nav.classList.remove('open'));
  });
}

// ============================================
//  MODAL HELPERS
// ============================================
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('open');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('open');
}

function initModals() {
  document.querySelectorAll('[data-modal-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal-overlay');
      if (modal) modal.classList.remove('open');
    });
  });
  document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.classList.remove('open');
    });
  });
}

// ============================================
//  ACTIVE NAV LINK
// ============================================
function setActiveNavLink() {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(a => {
    const href = a.getAttribute('href');
    a.classList.toggle('active', href === current || (current === '' && href === 'index.html'));
  });
}

// ============================================
//  COUNTER ANIMATION
// ============================================
function animateCounter(el, target, duration = 1500) {
  const start = 0;
  const startTime = Date.now();
  function update() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);
    el.textContent = Math.round(start + (target - start) * progress);
    if (progress < 1) requestAnimationFrame(update);
  }
  update();
}

// ============================================
//  IMAGE PREVIEW HELPER
// ============================================
function setupImagePreview(inputId, previewId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  if (!input || !preview) return;
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = e => {
        preview.src = e.target.result;
        preview.style.display = 'block';
      };
      reader.readAsDataURL(file);
    }
  });
}

// ============================================
//  DEFAULT AVATAR FALLBACK
// ============================================
function handleImgError(img) {
  img.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(img.alt || 'User')}&background=0f1428&color=4fc3f7&size=200&bold=true`;
}

// ============================================
//  ON DOM READY
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initScrollReveal();
  setActiveNavLink();
  initHamburger();
  initModals();
  initLightbox();
});
