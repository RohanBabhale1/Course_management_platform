const form = document.getElementById('application');
const message = document.getElementById('message');
async function load() {
  const res = await fetch('/auth/user');
  if (!res.ok) { location.href = '/login.html'; return; }
  const user = await res.json();
  if (user.role === 'admin') { location.href = '/admin.html'; return; }
  const app = user.teacherApplication || {};
  if (user.role === 'student' && !['pending', 'rejected'].includes(app.status)) { location.replace('/student-dashboard.html'); return; }
  if (user.role === 'student') document.querySelector('header a').href = '/student-dashboard.html';
  const status = document.getElementById('status');
  status.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = ({ pending: 'Application pending review', approved: 'You are an approved teacher', rejected: 'Application not approved' })[app.status] || 'Tell us about your teaching experience';
  status.append(heading);
  if (app.reviewNote) { const note = document.createElement('p'); note.textContent = `Administrator feedback: ${app.reviewNote}`; status.append(note); }
  if (app.status === 'pending') { const note = document.createElement('p'); note.textContent = 'Check this page for a decision. You can continue using your student dashboard.'; status.append(note); }
  form.hidden = ['pending', 'approved'].includes(app.status);
  for (const field of ['institution', 'qualifications', 'evidenceUrl']) document.getElementById(field).value = app[field] || '';
}
form.onsubmit = async event => {
  event.preventDefault(); const button = document.getElementById('submit'); button.disabled = true; message.textContent = '';
  try {
    const data = Object.fromEntries(new FormData(form));
    const res = await fetch('/api/teacher-application', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await res.json(); if (!res.ok) throw new Error(result.message || 'Unable to submit application.');
    message.className = 'success'; message.textContent = 'Application submitted for administrator review.'; await load();
  } catch (err) { message.className = 'error'; message.textContent = err.message; } finally { button.disabled = false; }
};
load().catch(() => { message.textContent = 'Unable to load your application. Please refresh.'; });
