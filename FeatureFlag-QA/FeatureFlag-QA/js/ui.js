/* ui.js – shared helpers, sidebar shell, theme toggle, toasts, and the Settings page. */
Store.init();
const PAGES = {}, live = []; // PAGES[name]() renders a page; live = active Chart.js instances
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); // XSS-safe output
const fmt = d => (d ? new Date(d).toLocaleString() : '—');
const badge = s => `<span class="badge ${s === 'PASS' ? 'ok' : s === 'FAIL' ? 'bad' : 'idle'}">${esc(s)}</span>`;
const applyTheme = t => { document.documentElement.dataset.theme = t; };
applyTheme(Store.getSettings().theme);

function toast(msg, type = 'info') {
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = msg; t.setAttribute('role', 'status');
  $('#toasts').append(t); setTimeout(() => t.remove(), 3500);
}
function view(html) { live.splice(0).forEach(c => c.destroy()); $('#main').innerHTML = html; }
function chart(id, type, labels, datasets, extra = {}) {
  if (typeof Chart === 'undefined' || !$('#' + id)) return;
  Chart.defaults.color = getComputedStyle(document.documentElement).getPropertyValue('--text').trim();
  live.push(new Chart($('#' + id), { type, data: { labels, datasets },
    options: Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }, extra) }));
}
function download(name, text, mime) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const NAV = [['dashboard', 'Dashboard', '▦'], ['features', 'Features', '⚑'], ['testing', 'Automated Testing', '▶'],
  ['test-cases', 'Test Cases', '☑'], ['reports', 'Reports', '▤'], ['settings', 'Settings', '⚙']];

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page, cur = NAV.find(n => n[0] === page) || NAV[0];
  document.body.insertAdjacentHTML('afterbegin', `
    <aside class="sidebar">
      <div class="brand"><img src="../assets/images/logo.svg" alt=""><div><b>FeatureFlag QA</b><small>Feature Flag Testing &amp; Quality Assurance Framework</small></div></div>
      <nav aria-label="Main">${NAV.map(n => `<a href="${n[0]}.html"${n[0] === page ? ' class="active" aria-current="page"' : ''}><span aria-hidden="true">${n[2]}</span>${n[1]}</a>`).join('')}</nav>
      <button class="btn" id="theme">◐ Light / dark</button>
    </aside>
    <main><h1>${cur[1]}</h1><div id="main"></div></main><div id="toasts" aria-live="polite"></div>`);
  $('#theme').onclick = () => {
    const s = Store.getSettings(); s.theme = s.theme === 'dark' ? 'light' : 'dark';
    Store.saveSettings(s); applyTheme(s.theme); PAGES[page]();
  };
  PAGES[page]();
});

/* ---------- Settings page ---------- */
PAGES.settings = () => {
  view(`<div class="card" style="margin-bottom:16px"><h3>Appearance</h3>
      <label>Theme <select id="th"><option value="light">Light</option><option value="dark">Dark</option></select></label></div>
    <div class="card"><h3>Data management</h3><div class="actions">
      <button class="btn" id="exp">Export JSON backup</button>
      <button class="btn" id="impb">Import JSON backup</button><input type="file" id="imp" accept=".json,application/json" hidden>
      <button class="btn" id="rst">Restore sample features</button>
      <button class="btn danger" id="clr">Clear all data</button></div>
      <small>Data is stored only in this browser (LocalStorage).</small></div>`);
  $('#th').value = Store.getSettings().theme;
  $('#th').onchange = e => { const s = Store.getSettings(); s.theme = e.target.value; Store.saveSettings(s); applyTheme(s.theme); toast('Theme updated.', 'success'); };
  $('#exp').onclick = () => { download('featureflag-backup.json', JSON.stringify(Store.exportAll(), null, 2), 'application/json'); toast('Backup downloaded.', 'success'); };
  $('#impb').onclick = () => $('#imp').click();
  $('#imp').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch (x) { e.target.value = ''; return toast('Import failed: file is not valid JSON.', 'error'); }
    const err = Store.validateBackup(data); e.target.value = '';
    if (err) return toast('Import rejected: ' + err, 'error');
    if (!confirm('Replace ALL current data with this backup?')) return;
    Store.importAll(data); applyTheme(Store.getSettings().theme); toast('Backup imported.', 'success'); PAGES.settings();
  };
  $('#rst').onclick = () => {
    if (!confirm('Replace your features with the 8 default sample features?')) return;
    Store.restoreDefaults(); toast('Sample features restored.', 'success');
  };
  $('#clr').onclick = () => {
    if (!confirm('This permanently deletes ALL features, test results and settings. Continue?')) return;
    Store.clearAll(); applyTheme(Store.getSettings().theme); toast('All data cleared.', 'warning'); PAGES.settings();
  };
};
