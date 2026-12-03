let page = 1;
let total = 0;
const $ = id => document.getElementById(id);
const element = (tag, text, cls) => { const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; return el; };
async function api(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401) { location.href = '/login.html'; throw new Error('Please sign in.'); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed.');
  return data;
}
function message(text, error = false) { $('message').textContent = text; $('message').className = error ? 'error' : 'success'; }
function button(text, action, cls = '') { const el = element('button', text, cls); el.type = 'button'; el.onclick = async () => { el.disabled = true; try { await action(); } catch (err) { message(err.message, true); } finally { el.disabled = false; } }; return el; }
async function review(user, decision) {
  const note = prompt(decision === 'approve' ? 'After checking the evidence, record how you verified this teacher:' : 'Reason for this decision (visible to the applicant):');
  if (note === null) return;
  if (!note.trim() || note.length > 1000) throw new Error('A review note of 1-1000 characters is required.');
  await api(`/api/admin/users/${user._id}/teacher`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, note }) });
  await load(); message('Teacher permissions updated.');
}
async function remove(user) {
  if (!confirm(`Delete ${user.name} (${user.email})? Their courses and enrollments will be deleted and future sign-in blocked. This cannot be undone here.`)) return;
  await api(`/api/admin/users/${user._id}`, { method: 'DELETE' });
  await load(); message('User deleted and sign-in blocked.');
}
async function load() {
  $('users').setAttribute('aria-busy', 'true');
  try {
    const data = await api(`/api/admin/users?page=${page}&status=${encodeURIComponent($('filter').value)}`);
    total = data.total;
    if (page > 1 && !data.users.length) { page--; return await load(); }
    $('users').replaceChildren();
    $('total').textContent = `${total} users`;
    $('page').textContent = `Page ${page} of ${Math.max(1, Math.ceil(total / 50))}`;
    $('previous').disabled = page <= 1; $('next').disabled = page * 50 >= total;
    if (!data.users.length) $('users').append(element('p', 'No users match this view.'));
    for (const user of data.users) {
      const card = element('article', '', 'card');
      const title = element('h2', user.name); title.append(element('span', user.role || 'New user', 'badge'));
      if (user.isDemo) title.append(element('span', 'Demo', 'badge'));
      card.append(title, element('p', user.email));
      const app = user.teacherApplication || {};
      if (app.status && app.status !== 'none') {
        card.append(element('p', `Teacher application: ${app.status}`), element('p', `Institution: ${app.institution || 'Not supplied'}`), element('p', app.qualifications || '', 'prewrap'));
        if (app.evidenceUrl?.startsWith('https://')) { const link = element('a', 'Open credential / profile evidence'); link.href = app.evidenceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; card.append(link); }
        if (app.submittedAt) card.append(element('p', `Submitted: ${new Date(app.submittedAt).toLocaleString()}`, 'muted'));
        if (app.reviewNote) card.append(element('p', `Review note: ${app.reviewNote}`, 'prewrap'));
      }
      const actions = element('div', '', 'actions');
      if (user.role !== 'admin') {
        if (app.status === 'pending') actions.append(button('Approve teacher', () => review(user, 'approve')), button('Reject', () => review(user, 'reject'), 'secondary'));
        if (app.status === 'approved') actions.append(button('Revoke teacher access', () => review(user, 'revoke'), 'secondary'));
        actions.append(button('Delete user', () => remove(user), 'danger'));
      }
      card.append(actions); $('users').append(card);
    }
    if ($('auditPanel').open) await loadAudit();
  } finally { $('users').setAttribute('aria-busy', 'false'); }
}
async function loadAudit() {
  const entries = await api('/api/admin/audit'); $('audit').replaceChildren();
  for (const entry of entries) $('audit').append(element('p', `${new Date(entry.createdAt).toLocaleString()} | ${entry.actor?.email || 'Administrator'} | ${entry.action} | ${entry.target}${entry.note ? ' | ' + entry.note : ''}`, 'audit-row'));
  if (!entries.length) $('audit').append(element('p', 'No administrative actions yet.'));
}
$('filter').onchange = () => { page = 1; load().catch(err => message(err.message, true)); };
$('refresh').onclick = () => load().catch(err => message(err.message, true));
$('previous').onclick = () => { page--; load().catch(err => message(err.message, true)); };
$('next').onclick = () => { page++; load().catch(err => message(err.message, true)); };
$('auditPanel').ontoggle = () => { if ($('auditPanel').open) loadAudit().catch(err => message(err.message, true)); };
$('logout').onclick = async () => { await fetch('/auth/logout', { method: 'POST' }); location.href = '/login.html'; };
(async () => { try { const user = await api('/auth/user'); if (user.role !== 'admin') { location.href = '/login.html'; return; } $('identity').textContent = `Signed in as ${user.email}`; await load(); } catch (err) { message(err.message, true); } })();
