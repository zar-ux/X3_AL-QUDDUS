// ============================================
//  PROFILE.JS — Member Profile Page Logic
// ============================================

let db, storage;

async function initProfilePage(firebaseInstance) {
  db = firebaseInstance.firestore();
  storage = firebaseInstance.storage();

  const urlParams = new URLSearchParams(window.location.search);
  const memberId = urlParams.get('id');

  if (!memberId) {
    document.getElementById('profile-content').innerHTML = `
      <div class="empty-state" style="padding:8rem 2rem;">
        <span class="icon">❓</span>
        <p>Anggota tidak ditemukan</p>
        <a href="members.html" class="btn-secondary" style="display:inline-flex;margin-top:1.5rem;">← Kembali</a>
      </div>`;
    return;
  }

  await loadProfileData(memberId);
  initEditProfileForm(memberId, firebaseInstance);
}

async function loadProfileData(memberId) {
  try {
    const doc = await db.collection('members').doc(memberId).get();
    if (!doc.exists) {
      showEmptyProfile();
      return;
    }
    const d = doc.data();
    renderProfile(d, memberId);
  } catch (e) {
    console.error(e);
    showEmptyProfile();
  }
}

function renderProfile(d, memberId) {
  const loading = document.getElementById('loading-overlay');
  if (loading) loading.classList.add('hidden');

  const avatarSrc = d.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name)}&background=0f1428&color=4fc3f7&size=200&bold=true`;

  // Set elements
  const setById = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '—';
  };
  const setSrc = (id, src) => {
    const el = document.getElementById(id);
    if (el) el.src = src;
  };

  setSrc('profile-avatar', avatarSrc);
  setById('profile-name', d.name);
  setById('profile-role', d.role || 'Anggota Kelas');
  setById('profile-bio', d.bio || 'Belum ada bio.');
  setById('profile-quote', d.quote || '');
  setById('profile-message', d.message || 'Belum ada pesan kenangan.');

  document.title = `${d.name} — X.3 AL-QUDDUS`;

  // Socials
  const socialsEl = document.getElementById('profile-socials');
  if (socialsEl) {
    const links = [];
    if (d.instagram) links.push(`<a href="https://instagram.com/${d.instagram.replace('@','')}" target="_blank" class="social-link">📸 @${d.instagram.replace('@','')}</a>`);
    if (d.email) links.push(`<a href="mailto:${d.email}" class="social-link">✉️ ${d.email}</a>`);
    socialsEl.innerHTML = links.join('') || '<span style="color:var(--text-muted);font-size:0.875rem;">Belum ada akun sosial media</span>';
  }

  // Show edit button if owner or admin
  firebase.auth().onAuthStateChanged(async (user) => {
    if (!user) return;
    const userDoc = await db.collection('users').doc(user.uid).get();
    const isAdmin = userDoc.exists && userDoc.data().role === 'admin';
    const isOwner = user.email === d.email;

    if (isAdmin || isOwner) {
      const editBtn = document.getElementById('edit-profile-btn');
      if (editBtn) {
        editBtn.style.display = 'flex';
        editBtn.onclick = () => {
          populateEditForm(d);
          openModal('edit-profile-modal');
        };
      }
    }
  });
}

function populateEditForm(d) {
  const setValue = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || '';
  };
  setValue('ep-bio', d.bio);
  setValue('ep-quote', d.quote);
  setValue('ep-message', d.message);
  setValue('ep-instagram', d.instagram);
  setValue('ep-email', d.email);
  const hiddenPhoto = document.getElementById('ep-current-photo');
  if (hiddenPhoto) hiddenPhoto.value = d.photoURL || '';
  const preview = document.getElementById('ep-photo-preview');
  if (preview && d.photoURL) { preview.src = d.photoURL; preview.style.display = 'block'; }
}

function initEditProfileForm(memberId, firebaseInstance) {
  const form = document.getElementById('edit-profile-form');
  if (!form) return;

  setupImagePreview('ep-photo-input', 'ep-photo-preview');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';

    try {
      const photoFile = document.getElementById('ep-photo-input').files[0];
      let photoURL = document.getElementById('ep-current-photo').value || '';

      if (photoFile) {
        const ref = firebaseInstance.storage().ref(`members/${memberId}_${Date.now()}`);
        const snap = await ref.put(photoFile);
        photoURL = await snap.ref.getDownloadURL();
      }

      const updates = {
        bio: document.getElementById('ep-bio').value.trim(),
        quote: document.getElementById('ep-quote').value.trim(),
        message: document.getElementById('ep-message').value.trim(),
        instagram: document.getElementById('ep-instagram').value.trim(),
        email: document.getElementById('ep-email').value.trim(),
        photoURL,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await db.collection('members').doc(memberId).update(updates);
      showToast('Profil berhasil diperbarui! ✅', 'success');
      closeModal('edit-profile-modal');
      await loadProfileData(memberId);
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan Perubahan';
    }
  });
}

function showEmptyProfile() {
  const loading = document.getElementById('loading-overlay');
  if (loading) loading.classList.add('hidden');
  const content = document.getElementById('profile-content');
  if (content) content.innerHTML = `
    <div class="empty-state" style="padding:8rem 2rem;">
      <span class="icon">😶</span>
      <p>Profil tidak ditemukan</p>
      <a href="members.html" class="btn-secondary" style="display:inline-flex;margin-top:1.5rem;">← Kembali ke Anggota</a>
    </div>`;
}
