/**
 * teacher-dashboard.js
 * Course management table, create/edit/delete,
 * and view enrolled students per course.
 */

let courses = [];
let editingId = null;

document.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await loadCourses();
  bindEvents();
});

async function loadUser() {
  try {
    const res = await fetch('/auth/user');
    if (!res.ok) { window.location.href = '/login.html'; return; }
    const user = await res.json();
    if (user.role === 'admin') { const link = document.createElement('a'); link.href = '/admin.html'; link.textContent = 'Administration'; link.className = 'nav-link'; document.querySelector('.topnav-links')?.append(link); document.querySelector('.topnav-links .active').textContent = 'All Courses'; document.querySelector('.hero-sub').textContent = 'Manage all courses and enrollments across the platform.'; }
    if (!user.role) { window.location.href = '/role-select.html'; return; }
    if (!['teacher', 'admin'].includes(user.role)) { window.location.href = '/student-dashboard.html'; return; }

    document.getElementById('userName').textContent = user.name || 'Teacher';
    document.getElementById('heroGreeting').textContent = `Welcome back, ${(user.name || 'Teacher').split(' ')[0]} 👨‍🏫`;
    if (user.photo) document.getElementById('userAvatar').src = user.photo;
  } catch (err) {
    window.location.href = '/login.html';
  }
}

async function loadCourses() {
  try {
    const res = await fetch('/api/courses/my');
    if (!res.ok) throw new Error('Failed to load courses');
    courses = await res.json();
    renderTable();
    updateStats();
  } catch (err) {
    showToast('Failed to load courses', 'error');
  }
}

function renderTable() {
  const tbody = document.getElementById('courseTableBody');
  const emptyState = document.getElementById('emptyState');
  const table = document.getElementById('courseTable');

  if (courses.length === 0) {
    table.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  table.style.display = 'table';
  emptyState.style.display = 'none';
  tbody.innerHTML = '';

  courses.forEach((course, idx) => {
    const tr = document.createElement('tr');
    const date = new Date(course.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td class="course-title-cell">${escapeHtml(course.title)}</td>
      <td class="course-desc-cell">${escapeHtml(course.description)}</td>
      <td>
        <span class="student-count-badge">
          👥 ${course.studentCount || 0}
        </span>
      </td>
      <td class="course-date">${date}</td>
      <td>
        <div class="module-actions">
          <button class="action-btn view-students" data-action="students">Students</button>
          <button class="action-btn edit" onclick="openEditForm('${course._id}')">Edit</button>
          <button class="action-btn delete" data-action="delete">Delete</button>
        </div>
      </td>
    `;
    tr.querySelector('[data-action="students"]').addEventListener('click', () => viewStudents(course._id, course.title));
    tr.querySelector('[data-action="delete"]').addEventListener('click', () => deleteCourse(course._id, course.title));
    tbody.appendChild(tr);
  });
}

function updateStats() {
  document.getElementById('statCourses').textContent = courses.length;
  const totalStudents = courses.reduce((sum, c) => sum + (c.studentCount || 0), 0);
  document.getElementById('statStudents').textContent = totalStudents;
}

function bindEvents() {
  document.getElementById('addCourseBtn').addEventListener('click', openAddForm);
  document.getElementById('cancelFormBtn').addEventListener('click', closeForm);
  document.getElementById('saveCourseBtn').addEventListener('click', saveCourse);
  document.getElementById('closePanelBtn').addEventListener('click', closeStudentsPanel);
  document.getElementById('logoutBtn').addEventListener('click', logout);
}

function openAddForm() {
  editingId = null;
  document.getElementById('editCourseId').value = '';
  document.getElementById('formTitle').textContent = 'Create New Course';
  document.getElementById('saveCourseBtn').textContent = 'Create Course';
  document.getElementById('fTitle').value = '';
  document.getElementById('fDescription').value = '';
  hideFormError();
  document.getElementById('courseFormPanel').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openEditForm(id) {
  const course = courses.find(c => c._id === id);
  if (!course) return;

  editingId = id;
  document.getElementById('editCourseId').value = id;
  document.getElementById('formTitle').textContent = 'Edit Course';
  document.getElementById('saveCourseBtn').textContent = 'Update Course';
  document.getElementById('fTitle').value = course.title || '';
  document.getElementById('fDescription').value = course.description || '';
  hideFormError();
  document.getElementById('courseFormPanel').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeForm() {
  document.getElementById('courseFormPanel').style.display = 'none';
  editingId = null;
  hideFormError();
}

async function saveCourse() {
  const title = document.getElementById('fTitle').value.trim();
  const description = document.getElementById('fDescription').value.trim();

  if (!title || !description) {
    showFormError('Please fill in all fields.');
    return;
  }

  const btn = document.getElementById('saveCourseBtn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    let res;
    if (editingId) {
      res = await fetch(`/api/courses/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
    } else {
      res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
    }

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Failed to save course');
    }

    closeForm();
    await loadCourses();
    showToast(editingId ? 'Course updated!' : 'Course created!', 'success');
  } catch (err) {
    showFormError(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = editingId ? 'Update Course' : 'Create Course';
  }
}

async function deleteCourse(id, title) {
  if (!confirm(`Delete course "${title}"? This cannot be undone.`)) return;
  try {
    const res = await fetch(`/api/courses/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete course');
    closeStudentsPanel();
    await loadCourses();
    showToast('Course deleted', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function viewStudents(courseId, courseTitle) {
  const panel = document.getElementById('studentsPanel');
  const title = document.getElementById('studentsPanelTitle');
  const list  = document.getElementById('studentsList');

  title.textContent = `Students — ${courseTitle}`;
  list.innerHTML = '<p class="students-empty">Loading...</p>';
  panel.style.display = 'block';

  try {
    const res = await fetch(`/api/courses/${courseId}/students`);
    if (!res.ok) throw new Error('Failed to fetch students');
    const students = await res.json();

    if (students.length === 0) {
      list.innerHTML = '<p class="students-empty">No students enrolled yet.</p>';
      return;
    }

    list.innerHTML = '';
    students.forEach(s => {
      const item = document.createElement('div');
      item.className = 'student-item';
      item.innerHTML = `
        <img src="${escapeHtml(s.photo || '')}" alt="${escapeHtml(s.name)}" referrerpolicy="no-referrer"/>
        <div class="student-item-info">
          <div class="student-item-name">${escapeHtml(s.name)}</div>
          <div class="student-item-email">${escapeHtml(s.email)}</div>
        </div>
        <button 
          class="action-btn delete" 
          data-action="remove"
          style="margin-left:auto;">
          Remove
        </button>
      `;
      item.querySelector('[data-action="remove"]').addEventListener('click', () => removeStudent(courseId, s._id, s.name));
      list.appendChild(item);
    });
  } catch (err) {
    list.innerHTML = `<p class="students-empty">${err.message}</p>`;
  }
}

async function removeStudent(courseId, studentId, studentName) {
  if (!confirm(`Remove ${studentName} from this course?`)) return;
  try {
    const res = await fetch(`/api/courses/${courseId}/students/${studentId}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to remove student');
    showToast(`${studentName} removed`, 'success');
    // Refresh the students panel and course list
    const courseTitle = document.getElementById('studentsPanelTitle').textContent.replace('Students — ', '');
    await viewStudents(courseId, courseTitle);
    await loadCourses(); // refreshes student count in table
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function closeStudentsPanel() {
  document.getElementById('studentsPanel').style.display = 'none';
}

async function logout() {
  await fetch('/auth/logout', { method: 'POST' });
  window.location.href = '/login.html';
}

function showFormError(msg) {
  const el = document.getElementById('formError');
  el.textContent = msg;
  el.style.display = 'block';
}

function hideFormError() {
  document.getElementById('formError').style.display = 'none';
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

window.openEditForm    = openEditForm;
window.deleteCourse    = deleteCourse;
window.viewStudents    = viewStudents;
window.removeStudent   = removeStudent;