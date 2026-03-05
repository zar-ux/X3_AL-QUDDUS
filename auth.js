// ============================================
//  AUTH.JS — Firebase Authentication Handler
// ============================================

// Called after Firebase SDK is loaded on each page
function initAuth(firebase) {
  const auth = firebase.auth();

  // Observe auth state
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      APP.currentUser = user;
      // Get role from Firestore
      const db = firebase.firestore();
      try {
        const doc = await db.collection('users').doc(user.uid).get();
        if (doc.exists) {
          APP.userRole = doc.data().role || 'member';
        } else {
          // Create user doc if not exists
          await db.collection('users').doc(user.uid).set({
            email: user.email,
            displayName: user.displayName || '',
            role: 'member',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          APP.userRole = 'member';
        }
      } catch (e) {
        console.warn('Could not fetch user role:', e);
      }

      // Update UI for logged-in state
      updateAuthUI(true);
    } else {
      APP.currentUser = null;
      APP.userRole = null;
      updateAuthUI(false);
    }
  });
}

function updateAuthUI(isLoggedIn) {
  const loginBtns = document.querySelectorAll('[data-auth-login]');
  const logoutBtns = document.querySelectorAll('[data-auth-logout]');
  const userMenus = document.querySelectorAll('[data-auth-user]');
  const adminLinks = document.querySelectorAll('[data-auth-admin]');

  loginBtns.forEach(btn => {
    btn.style.display = isLoggedIn ? 'none' : '';
  });
  logoutBtns.forEach(btn => {
    btn.style.display = isLoggedIn ? '' : 'none';
    btn.onclick = () => signOut();
  });
  userMenus.forEach(el => {
    el.style.display = isLoggedIn ? '' : 'none';
    if (isLoggedIn && APP.currentUser) {
      const nameEl = el.querySelector('[data-user-name]');
      const emailEl = el.querySelector('[data-user-email]');
      if (nameEl) nameEl.textContent = APP.currentUser.displayName || 'Anggota';
      if (emailEl) emailEl.textContent = APP.currentUser.email;
    }
  });
  adminLinks.forEach(el => {
    el.style.display = (isLoggedIn && APP.userRole === 'admin') ? '' : 'none';
  });
}

// ---- LOGIN FORM ----
function initLoginForm(firebase) {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.querySelector('#email').value.trim();
    const password = form.querySelector('#password').value;
    const btn = form.querySelector('[type=submit]');

    btn.disabled = true;
    btn.textContent = 'Masuk...';

    try {
      await firebase.auth().signInWithEmailAndPassword(email, password);
      showToast('Berhasil masuk! 👋', 'success');
      const redirect = new URLSearchParams(window.location.search).get('redirect') || 'index.html';
      setTimeout(() => window.location.href = redirect, 1000);
    } catch (err) {
      showToast(getAuthError(err.code), 'error');
      btn.disabled = false;
      btn.textContent = 'Masuk';
    }
  });
}

// ---- REGISTER FORM ----
function initRegisterForm(firebase) {
  const form = document.getElementById('register-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.querySelector('#name').value.trim();
    const email = form.querySelector('#email').value.trim();
    const password = form.querySelector('#password').value;
    const btn = form.querySelector('[type=submit]');

    if (!name || !email || !password) {
      showToast('Isi semua field!', 'error');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Mendaftar...';

    try {
      const cred = await firebase.auth().createUserWithEmailAndPassword(email, password);
      await cred.user.updateProfile({ displayName: name });
      await firebase.firestore().collection('users').doc(cred.user.uid).set({
        email,
        displayName: name,
        role: 'member',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      showToast('Akun berhasil dibuat! 🎉', 'success');
      setTimeout(() => window.location.href = 'index.html', 1200);
    } catch (err) {
      showToast(getAuthError(err.code), 'error');
      btn.disabled = false;
      btn.textContent = 'Daftar';
    }
  });
}

// ---- SIGN OUT ----
async function signOut() {
  try {
    if (typeof firebase !== 'undefined') {
      await firebase.auth().signOut();
    }
    APP.currentUser = null;
    APP.userRole = null;
    showToast('Berhasil keluar', 'info');
    setTimeout(() => window.location.href = 'index.html', 800);
  } catch (e) {
    console.error(e);
  }
}

// ---- REQUIRE AUTH ----
function requireAuth(redirectTo = 'login.html') {
  return new Promise((resolve) => {
    if (typeof firebase === 'undefined') return resolve(false);
    firebase.auth().onAuthStateChanged(user => {
      if (!user) {
        window.location.href = `${redirectTo}?redirect=${encodeURIComponent(window.location.pathname)}`;
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}

function requireAdmin() {
  return new Promise((resolve) => {
    if (typeof firebase === 'undefined') return resolve(false);
    firebase.auth().onAuthStateChanged(async user => {
      if (!user) {
        window.location.href = 'login.html';
        return resolve(false);
      }
      const db = firebase.firestore();
      const doc = await db.collection('users').doc(user.uid).get();
      if (!doc.exists || doc.data().role !== 'admin') {
        showToast('Akses ditolak. Hanya admin!', 'error');
        setTimeout(() => window.location.href = 'index.html', 1500);
        return resolve(false);
      }
      resolve(true);
    });
  });
}

// ---- ERROR MESSAGES ----
function getAuthError(code) {
  const errors = {
    'auth/user-not-found': 'Email tidak ditemukan',
    'auth/wrong-password': 'Password salah',
    'auth/invalid-email': 'Format email tidak valid',
    'auth/email-already-in-use': 'Email sudah digunakan',
    'auth/weak-password': 'Password minimal 6 karakter',
    'auth/too-many-requests': 'Terlalu banyak percobaan, coba lagi nanti',
    'auth/network-request-failed': 'Koneksi bermasalah',
  };
  return errors[code] || 'Terjadi kesalahan, coba lagi';
}

// ---- GOOGLE SIGN IN ----
async function signInWithGoogle(firebase) {
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await firebase.auth().signInWithPopup(provider);
    const user = result.user;

    const db = firebase.firestore();
    const doc = await db.collection('users').doc(user.uid).get();
    if (!doc.exists) {
      await db.collection('users').doc(user.uid).set({
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        role: 'member',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    showToast(`Selamat datang, ${user.displayName}! 👋`, 'success');
    const redirect = new URLSearchParams(window.location.search).get('redirect') || 'index.html';
    setTimeout(() => window.location.href = redirect, 1000);
  } catch (err) {
    showToast(getAuthError(err.code), 'error');
  }
}
