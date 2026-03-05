// ============================================
//  ADMIN.JS — Admin Dashboard Logic
// ============================================

let db, storage;

async function initAdmin(firebaseInstance) {
  db = firebaseInstance.firestore();
  storage = firebaseInstance.storage();

  // Require admin access
  const ok = await requireAdmin();
  if (!ok) return;

  // Hide loading
  const loading = document.getElementById('loading-overlay');
  if (loading) loading.classList.add('hidden');

  // Load dashboard
  await loadDashboardStats();
  await loadMembersTable();
  await loadGalleryAdmin();
  await loadTeacherAdmin();
  await loadStructureAdmin();

  // Init forms
  initAddMemberForm();
  initGalleryUpload();
  initTeacherForm();
  initStructureForm();

  // Sidebar nav
  initAdminSidebar();
}

// ---- DASHBOARD STATS ----
async function loadDashboardStats() {
  try {
    const [membersSnap, gallerySnap] = await Promise.all([
      db.collection('members').get(),
      db.collection('gallery').get()
    ]);

    setEl('stat-members', membersSnap.size);
    setEl('stat-gallery', gallerySnap.size);
  } catch (e) { console.error(e); }
}

// ---- MEMBERS TABLE ----
async function loadMembersTable() {
  const tbody = document.getElementById('members-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6" class="text-center"><div class="spinner" style="margin:1rem auto;width:24px;height:24px;"></div></td></tr>';

  try {
    const snap = await db.collection('members').orderBy('name').get();
    if (snap.empty) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:2rem;">Belum ada anggota</td></tr>';
      return;
    }

    tbody.innerHTML = snap.docs.map(doc => {
      const d = doc.data();
      const avatar = d.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name)}&background=0f1428&color=4fc3f7&size=80&bold=true`;
      return `
        <tr data-id="${doc.id}">
          <td>
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <img src="${avatar}" alt="${d.name}" class="table-avatar" onerror="handleImgError(this)">
              <div>
                <div style="font-weight:600;">${d.name || '—'}</div>
                <div style="font-size:0.75rem;color:var(--text-muted);">${d.email || ''}</div>
              </div>
            </div>
          </td>
          <td><span class="tag">${d.role || 'Anggota'}</span></td>
          <td style="color:var(--text-secondary);font-size:0.85rem;font-style:italic;">"${d.quote ? d.quote.substring(0, 40) + '...' : '—'}"</td>
          <td>
            <div class="table-actions">
              <button class="btn-ghost" style="padding:0.4rem 0.8rem;font-size:0.8rem;" onclick="editMember('${doc.id}')">Edit</button>
              <button class="btn-danger" style="padding:0.4rem 0.8rem;font-size:0.8rem;" onclick="deleteMember('${doc.id}', '${d.name}')">Hapus</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  } catch (e) {
    console.error(e);
    tbody.innerHTML = '<tr><td colspan="6" style="color:var(--text-muted);text-align:center;padding:2rem;">Gagal memuat data</td></tr>';
  }
}

// ---- ADD MEMBER ----
function initAddMemberForm() {
  const btn = document.getElementById('add-member-btn');
  if (btn) btn.onclick = () => {
    clearMemberForm();
    openModal('member-modal');
  };

  const form = document.getElementById('member-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('[type=submit]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';

    try {
      const id = form.dataset.editId || null;
      const photoFile = document.getElementById('m-photo-input').files[0];
      let photoURL = document.getElementById('m-current-photo').value || '';

      if (photoFile) {
        photoURL = await uploadFile(photoFile, `members/${Date.now()}_${photoFile.name}`);
      }

      const data = {
        name: getValue('m-name'),
        role: getValue('m-role'),
        quote: getValue('m-quote'),
        bio: getValue('m-bio'),
        message: getValue('m-message'),
        instagram: getValue('m-instagram'),
        email: getValue('m-email'),
        photoURL,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      if (id) {
        await db.collection('members').doc(id).update(data);
        showToast('Anggota berhasil diperbarui ✅', 'success');
      } else {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        await db.collection('members').add(data);
        showToast('Anggota berhasil ditambahkan 🎉', 'success');
      }

      closeModal('member-modal');
      clearMemberForm();
      await loadMembersTable();
      await loadDashboardStats();
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan: ' + err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Simpan';
    }
  });
}

async function editMember(id) {
  try {
    const doc = await db.collection('members').doc(id).get();
    if (!doc.exists) return showToast('Data tidak ditemukan', 'error');
    const d = doc.data();

    setValue('m-name', d.name || '');
    setValue('m-role', d.role || 'Anggota');
    setValue('m-quote', d.quote || '');
    setValue('m-bio', d.bio || '');
    setValue('m-message', d.message || '');
    setValue('m-instagram', d.instagram || '');
    setValue('m-email', d.email || '');

    const preview = document.getElementById('m-photo-preview');
    if (preview && d.photoURL) {
      preview.src = d.photoURL;
      preview.style.display = 'block';
    }

    const hiddenPhoto = document.getElementById('m-current-photo');
    if (hiddenPhoto) hiddenPhoto.value = d.photoURL || '';

    const form = document.getElementById('member-form');
    if (form) form.dataset.editId = id;

    const modalTitle = document.querySelector('#member-modal .modal-title');
    if (modalTitle) modalTitle.textContent = 'Edit Anggota';

    openModal('member-modal');
  } catch (e) {
    showToast('Gagal memuat data', 'error');
  }
}

async function deleteMember(id, name) {
  if (!confirm(`Yakin hapus ${name}?`)) return;
  try {
    await db.collection('members').doc(id).delete();
    showToast(`${name} berhasil dihapus`, 'success');
    await loadMembersTable();
    await loadDashboardStats();
  } catch (e) {
    showToast('Gagal menghapus', 'error');
  }
}

function clearMemberForm() {
  const form = document.getElementById('member-form');
  if (form) {
    form.reset();
    delete form.dataset.editId;
  }
  const preview = document.getElementById('m-photo-preview');
  if (preview) { preview.src = ''; preview.style.display = 'none'; }
  const hiddenPhoto = document.getElementById('m-current-photo');
  if (hiddenPhoto) hiddenPhoto.value = '';
  const modalTitle = document.querySelector('#member-modal .modal-title');
  if (modalTitle) modalTitle.textContent = 'Tambah Anggota';
}

// ---- GALLERY ----
async function loadGalleryAdmin() {
  const grid = document.getElementById('gallery-admin-grid');
  if (!grid) return;

  grid.innerHTML = '<div class="spinner"></div>';
  try {
    const snap = await db.collection('gallery').orderBy('createdAt', 'desc').get();
    if (snap.empty) {
      grid.innerHTML = '<div class="empty-state"><span class="icon">🖼️</span><p>Belum ada foto</p></div>';
      return;
    }

    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(160px, 1fr))';
    grid.style.gap = '1rem';
    grid.innerHTML = snap.docs.map(doc => {
      const d = doc.data();
      return `
        <div class="gallery-item" style="height:160px;border-radius:12px;position:relative;overflow:hidden;border:1px solid var(--glass-border);">
          <img src="${d.url}" alt="${d.caption || ''}" style="width:100%;height:100%;object-fit:cover;">
          <div style="position:absolute;inset:0;background:rgba(0,0,0,0.5);opacity:0;transition:0.3s;display:flex;align-items:center;justify-content:center;gap:0.5rem;"
            onmouseenter="this.style.opacity=1" onmouseleave="this.style.opacity=0">
            <button class="btn-danger" style="padding:0.4rem 0.8rem;font-size:0.75rem;" onclick="deleteGallery('${doc.id}')">Hapus</button>
          </div>
        </div>`;
    }).join('');
  } catch (e) {
    grid.innerHTML = '<div class="empty-state"><p>Gagal memuat galeri</p></div>';
  }
}

function initGalleryUpload() {
  const form = document.getElementById('gallery-upload-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const files = document.getElementById('gallery-files').files;
    const caption = getValue('gallery-caption');
    const btn = form.querySelector('[type=submit]');

    if (!files.length) return showToast('Pilih foto dulu!', 'error');
    btn.disabled = true;
    btn.textContent = `Mengupload 0/${files.length}...`;

    let uploaded = 0;
    for (const file of files) {
      try {
        const url = await uploadFile(file, `gallery/${Date.now()}_${file.name}`);
        await db.collection('gallery').add({
          url,
          caption: caption || '',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        uploaded++;
        btn.textContent = `Mengupload ${uploaded}/${files.length}...`;
      } catch (e) {
        console.error(e);
      }
    }

    showToast(`${uploaded} foto berhasil diupload 🖼️`, 'success');
    form.reset();
    btn.disabled = false;
    btn.textContent = 'Upload';
    await loadGalleryAdmin();
    await loadDashboardStats();
  });
}

async function deleteGallery(id) {
  if (!confirm('Hapus foto ini?')) return;
  try {
    await db.collection('gallery').doc(id).delete();
    showToast('Foto dihapus', 'success');
    await loadGalleryAdmin();
  } catch (e) {
    showToast('Gagal menghapus foto', 'error');
  }
}

// ---- TEACHER ----
async function loadTeacherAdmin() {
  const form = document.getElementById('teacher-form');
  if (!form) return;
  try {
    const doc = await db.collection('teacher').doc('wali_kelas').get();
    if (doc.exists) {
      const d = doc.data();
      setValue('t-name', d.name || '');
      setValue('t-title', d.title || '');
      setValue('t-message', d.message || '');
      const preview = document.getElementById('t-photo-preview');
      if (preview && d.photoURL) { preview.src = d.photoURL; preview.style.display = 'block'; }
      const hiddenPhoto = document.getElementById('t-current-photo');
      if (hiddenPhoto) hiddenPhoto.value = d.photoURL || '';
    }
  } catch (e) { console.error(e); }
}

function initTeacherForm() {
  const form = document.getElementById('teacher-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      const photoFile = document.getElementById('t-photo-input').files[0];
      let photoURL = document.getElementById('t-current-photo').value || '';
      if (photoFile) photoURL = await uploadFile(photoFile, `teacher/${Date.now()}_${photoFile.name}`);

      await db.collection('teacher').doc('wali_kelas').set({
        name: getValue('t-name'),
        title: getValue('t-title'),
        message: getValue('t-message'),
        photoURL,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      showToast('Data wali kelas disimpan ✅', 'success');
    } catch (e) {
      showToast('Gagal menyimpan: ' + e.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan';
    }
  });
}

// ---- CLASS STRUCTURE ----
async function loadStructureAdmin() {
  const container = document.getElementById('structure-list');
  if (!container) return;
  try {
    const snap = await db.collection('class_structure').orderBy('order').get();
    container.innerHTML = snap.docs.map(doc => {
      const d = doc.data();
      return `
        <div class="card" style="display:flex;align-items:center;gap:1rem;padding:1rem 1.5rem;cursor:default;">
          <img src="${d.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name)}&background=0f1428&color=4fc3f7&bold=true`}" 
            style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:1px solid var(--glass-border);" onerror="handleImgError(this)" alt="${d.name}">
          <div style="flex:1;">
            <div style="font-weight:600;">${d.name}</div>
            <div style="font-size:0.8rem;color:var(--accent-blue);font-family:var(--font-mono);">${d.position}</div>
          </div>
          <div style="display:flex;gap:0.5rem;">
            <button class="btn-ghost" style="padding:0.35rem 0.7rem;font-size:0.8rem;" onclick="editStructure('${doc.id}')">Edit</button>
            <button class="btn-danger" style="padding:0.35rem 0.7rem;font-size:0.8rem;" onclick="deleteStructure('${doc.id}', '${d.name}')">Hapus</button>
          </div>
        </div>`;
    }).join('') || '<div class="empty-state"><span class="icon">👥</span><p>Belum ada struktur kelas</p></div>';
  } catch (e) { console.error(e); }
}

function initStructureForm() {
  const addBtn = document.getElementById('add-structure-btn');
  if (addBtn) addBtn.onclick = () => {
    clearStructureForm();
    openModal('structure-modal');
  };

  const form = document.getElementById('structure-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      const id = form.dataset.editId || null;
      const photoFile = document.getElementById('s-photo-input').files[0];
      let photoURL = document.getElementById('s-current-photo').value || '';
      if (photoFile) photoURL = await uploadFile(photoFile, `structure/${Date.now()}_${photoFile.name}`);

      const data = {
        name: getValue('s-name'),
        position: getValue('s-position'),
        quote: getValue('s-quote'),
        photoURL,
        order: parseInt(getValue('s-order')) || 99,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      if (id) {
        await db.collection('class_structure').doc(id).update(data);
        showToast('Berhasil diperbarui ✅', 'success');
      } else {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        await db.collection('class_structure').add(data);
        showToast('Berhasil ditambahkan 🎉', 'success');
      }

      closeModal('structure-modal');
      clearStructureForm();
      await loadStructureAdmin();
    } catch (err) {
      showToast('Gagal: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan';
    }
  });
}

async function editStructure(id) {
  const doc = await db.collection('class_structure').doc(id).get();
  if (!doc.exists) return;
  const d = doc.data();
  setValue('s-name', d.name || '');
  setValue('s-position', d.position || '');
  setValue('s-quote', d.quote || '');
  setValue('s-order', d.order || '');
  const hiddenPhoto = document.getElementById('s-current-photo');
  if (hiddenPhoto) hiddenPhoto.value = d.photoURL || '';
  const form = document.getElementById('structure-form');
  if (form) form.dataset.editId = id;
  document.querySelector('#structure-modal .modal-title').textContent = 'Edit Struktur';
  openModal('structure-modal');
}

async function deleteStructure(id, name) {
  if (!confirm(`Hapus ${name}?`)) return;
  await db.collection('class_structure').doc(id).delete();
  showToast(`${name} dihapus`, 'success');
  await loadStructureAdmin();
}

function clearStructureForm() {
  const form = document.getElementById('structure-form');
  if (form) { form.reset(); delete form.dataset.editId; }
  document.querySelector('#structure-modal .modal-title').textContent = 'Tambah Struktur';
}

// ---- FILE UPLOAD HELPER ----
async function uploadFile(file, path) {
  const ref = storage.ref(path);
  const snap = await ref.put(file);
  return await snap.ref.getDownloadURL();
}

// ---- ADMIN SIDEBAR NAV ----
function initAdminSidebar() {
  const sections = document.querySelectorAll('[data-admin-section]');
  const links = document.querySelectorAll('[data-admin-link]');

  function showSection(name) {
    sections.forEach(s => {
      s.style.display = s.dataset.adminSection === name ? 'block' : 'none';
    });
    links.forEach(a => {
      a.classList.toggle('active', a.dataset.adminLink === name);
    });
    localStorage.setItem('admin-section', name);
  }

  links.forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      showSection(a.dataset.adminLink);
    });
  });

  const lastSection = localStorage.getItem('admin-section') || 'dashboard';
  showSection(lastSection);
}

// ---- DOM HELPERS ----
function getValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}
function setValue(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}
function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
