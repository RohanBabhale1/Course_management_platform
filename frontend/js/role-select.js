/**
 * role-select.js
 * Handles first-time role selection.
 * POSTs role to /api/role, then redirects.
 */

// Verify user is logged in but has no role
(async function init() {
  try {
    const res = await fetch('/auth/user');
    if (!res.ok) { window.location.href = '/login.html'; return; }

    const user = await res.json();
    if (user.role === 'admin') { window.location.href = '/admin.html'; return; }
    if (!user || !user._id) { window.location.href = '/login.html'; return; }

    // If role already set, redirect away
    if (user.role === 'student') { window.location.href = '/student-dashboard.html'; return; }
    if (user.role === 'teacher') { window.location.href = '/teacher-dashboard.html'; return; }
  } catch (err) {
    window.location.href = '/login.html';
  }
})();

async function selectRole(role) {
  if (role === 'teacher') { window.location.href = '/teacher-application.html'; return; }
  const errorEl = document.getElementById('roleError');
  errorEl.style.display = 'none';

  // Visual feedback
  document.getElementById('studentCard').classList.remove('selected');
  document.getElementById('teacherCard').classList.remove('selected');
  document.getElementById(role === 'student' ? 'studentCard' : 'teacherCard').classList.add('selected');

  try {
    const res = await fetch('/auth/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Failed to set role');
    }

    // Redirect based on chosen role
    window.location.href = role === 'student' ? '/student-dashboard.html' : '/teacher-dashboard.html';
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
    document.getElementById('studentCard').classList.remove('selected');
    document.getElementById('teacherCard').classList.remove('selected');
  }
}