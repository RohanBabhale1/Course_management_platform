(async function init() {
  try {
    const res = await fetch('/auth/user');
    if (!res.ok) return; // Not logged in, stay on login page

    const user = await res.json();
    if (!user || !user._id) return;

    // Route based on role
    if (!user.role) {
      window.location.href = '/role-select.html';
    } else if (user.role === 'student') {
      window.location.href = '/student-dashboard.html';
    } else if (user.role === 'teacher') {
      window.location.href = '/teacher-dashboard.html';
    }
  } catch (err) {
    // Not logged in — stay on login page
  }
})();