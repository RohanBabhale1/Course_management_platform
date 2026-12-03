/**
 * student-dashboard.js
 * Shows the student's enrolled courses with stats.
 */

let enrolledCourses = [];

document.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await loadEnrolledCourses();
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
    document.getElementById('sidebarName').textContent = user.name || 'User';
    document.getElementById('sidebarEmail').textContent = user.email || '';
    document.getElementById('heroGreeting').textContent =
      `Good ${getTimeOfDay()}, ${(user.name || 'there').split(' ')[0]} 👋`;

    if (user.photo) {
      document.getElementById('userAvatar').src = user.photo;
      document.getElementById('sidebarAvatar').src = user.photo;
    }
  } catch (err) {
    window.location.href = '/login.html';
  }
}

async function loadEnrolledCourses() {
  try {
    const res = await fetch('/api/enroll/my');
    if (!res.ok) throw new Error('Failed to load courses');
    enrolledCourses = await res.json();
    renderCourses();
    updateStats();
  } catch (err) {
    showToast('Failed to load your courses', 'error');
  }
}

function renderCourses() {
  const list  = document.getElementById('moduleList');
  const empty = document.getElementById('emptyState');

  // Detach before wiping so it isn't destroyed
  if (empty && list.contains(empty)) {
    list.removeChild(empty);
  }

  if (enrolledCourses.length === 0) {
    list.innerHTML = '';
    if (empty) {
      list.appendChild(empty);
      empty.style.display = 'block';
    }
    return;
  }

  list.innerHTML = '';

  enrolledCourses.forEach((course, idx) => {
    const item = document.createElement('div');
    item.className = 'module-item enrolled-border';
    item.innerHTML = `
      <div class="module-index module-enrolled-idx">${idx + 1}</div>
      <div class="module-body">
        <div class="module-title">${escapeHtml(course.title)}</div>
        <div class="module-meta">By ${escapeHtml(course.teacherName || 'Teacher')} · ${escapeHtml(course.description)}</div>
      </div>
      <span class="module-badge badge-enrolled">Enrolled</span>
    `;
    list.appendChild(item);
  });
}

async function updateStats() {
  let totalCourses = 0;
  try {
    const res = await fetch('/api/courses');
    if (res.ok) {
      const all = await res.json();
      totalCourses = all.length;
    }
  } catch {}

  document.getElementById('statTotal').textContent    = enrolledCourses.length;

  const pct = totalCourses > 0 ? Math.round((enrolledCourses.length / totalCourses) * 100) : 0;
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressPct').textContent =
    `${enrolledCourses.length} of ${totalCourses} course${totalCourses !== 1 ? 's' : ''} enrolled (${pct}%)`;
}

function bindEvents() {
  document.getElementById('logoutBtn').addEventListener('click', logout);
}


async function logout() {
  await fetch('/auth/logout', { method: 'POST' });
  window.location.href = '/login.html';
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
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
