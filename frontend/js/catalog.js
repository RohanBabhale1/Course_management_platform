/**
 * catalog.js
 * Browse all courses, enroll/unenroll with confirm dialog.
 * Shows student count badge on each course.
 */

let allCourses = [];
let enrolledIds = new Set();
let pendingUnenrollId = null;

document.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await Promise.all([loadCourses(), loadEnrolled()]);
  renderCatalog();
  bindEvents();
});

async function loadUser() {
  try {
    const res = await fetch('/auth/user');
    if (!res.ok) { window.location.href = '/login.html'; return; }
    const user = await res.json();
    if (user.role === 'admin') { window.location.href = '/admin.html'; return; }
    if (!user.role) { window.location.href = '/role-select.html'; return; }
    if (user.role !== 'student') { window.location.href = '/teacher-dashboard.html'; return; }

    document.getElementById('userName').textContent = user.name || 'User';
    if (user.photo) document.getElementById('userAvatar').src = user.photo;
  } catch (err) {
    window.location.href = '/login.html';
  }
}

async function loadCourses() {
  try {
    const res = await fetch('/api/courses');
    if (!res.ok) throw new Error('Failed to load courses');
    allCourses = await res.json();
  } catch (err) {
    showToast('Failed to load catalog', 'error');
  }
}

async function loadEnrolled() {
  try {
    const res = await fetch('/api/enroll/my');
    if (!res.ok) return;
    const enrolled = await res.json();
    enrolledIds = new Set(enrolled.map(c => c._id));
  } catch (err) { /* silent */ }
}

function renderCatalog(filter = '') {
  const list  = document.getElementById('catalogList');
  const empty = document.getElementById('emptyState');

  const filtered = allCourses.filter(c =>
    c.title.toLowerCase().includes(filter.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(filter.toLowerCase())
  );

  document.getElementById('statAll').textContent      = allCourses.length;
  document.getElementById('statEnrolled').textContent = enrolledIds.size;

  if (filtered.length === 0) {
    list.innerHTML = '';
    if (empty) {
      list.appendChild(empty);
      empty.style.display = 'block';
    }
    return;
  }

  // Detach empty state BEFORE wiping innerHTML
  if (empty && list.contains(empty)) {
    list.removeChild(empty);
  }

  list.innerHTML = '';

  filtered.forEach((course, idx) => {
    const isEnrolled = enrolledIds.has(course._id);
    const item = document.createElement('div');
    item.className = `module-item ${isEnrolled ? 'enrolled-border' : ''}`;
    item.innerHTML = `
      <div class="module-index ${isEnrolled ? 'module-enrolled-idx' : ''}">${idx + 1}</div>
      <div class="module-body">
        <div class="module-title">${escapeHtml(course.title)}</div>
        <div class="module-meta">By ${escapeHtml(course.teacherName || 'Teacher')} · ${escapeHtml(course.description)}</div>
      </div>
      <div class="module-badge-wrap">
        <span class="student-badge-count">👥 ${course.studentCount || 0}</span>
        <span class="module-badge ${isEnrolled ? 'badge-enrolled' : 'badge-available'}">
          ${isEnrolled ? 'Enrolled' : 'Available'}
        </span>
      </div>
      <div class="module-actions">
        ${isEnrolled
          ? `<button class="action-btn unenroll" data-action="unenroll">Unenroll</button>`
          : `<button class="action-btn enroll" onclick="enroll('${course._id}')">Enroll</button>`
        }
      </div>
    `;
    item.querySelector('[data-action="unenroll"]')?.addEventListener('click', () => openUnenrollDialog(course._id, course.title));
    list.appendChild(item);
  });
}

async function enroll(courseId) {
  try {
    const res = await fetch(`/api/enroll/${courseId}`, { method: 'POST' });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Failed to enroll');
    }
    enrolledIds.add(courseId);
    // Update studentCount locally
    const course = allCourses.find(c => c._id === courseId);
    if (course) course.studentCount = (course.studentCount || 0) + 1;
    renderCatalog(document.getElementById('searchInput').value);
    showToast('Enrolled successfully!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openUnenrollDialog(courseId, title) {
  pendingUnenrollId = courseId;
  document.getElementById('dialogMsg').textContent = `Are you sure you want to unenroll from "${title}"?`;
  document.getElementById('dialogOverlay').style.display = 'flex';
}

async function confirmUnenroll() {
  if (!pendingUnenrollId) return;
  
  const courseId = pendingUnenrollId; // ← save it first
  closeDialog();                       
  
  try {
    const res = await fetch(`/api/enroll/${courseId}`, { method: 'DELETE' }); // ← use local var
    if (!res.ok) throw new Error('Failed to unenroll');
    enrolledIds.delete(courseId);
    const course = allCourses.find(c => c._id === courseId);
    if (course) course.studentCount = Math.max(0, (course.studentCount || 1) - 1);
    renderCatalog(document.getElementById('searchInput').value);
    showToast('Unenrolled successfully', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function closeDialog() {
  document.getElementById('dialogOverlay').style.display = 'none';
  pendingUnenrollId = null;
}

function bindEvents() {
  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('searchInput').addEventListener('input', e => renderCatalog(e.target.value));
  document.getElementById('dialogConfirm').addEventListener('click', confirmUnenroll);
  document.getElementById('dialogCancel').addEventListener('click', closeDialog);
  document.getElementById('dialogOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('dialogOverlay')) closeDialog();
  });
}

async function logout() {
  await fetch('/auth/logout', { method: 'POST' });
  window.location.href = '/login.html';
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => { t.className = 'toast'; }, 3000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

window.openUnenrollDialog = openUnenrollDialog;
window.enroll = enroll;