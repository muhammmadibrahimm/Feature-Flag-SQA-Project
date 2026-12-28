/* features.js – Feature Management page: add / edit / delete / toggle / search / filter. */
PAGES.features = () => {
  let editId = null;
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  view(`<div class="toolbar"><input type="search" id="q" placeholder="Search features…" aria-label="Search features">
      <select id="st" aria-label="Filter by status"><option value="all">All statuses</option><option value="on">Enabled</option><option value="off">Disabled</option></select>
      <button class="btn primary" id="add">+ Add feature</button></div>
    <div class="card table-wrap"><table><thead><tr><th>Feature</th><th>Key / ID</th><th>Target group</th><th>On</th><th>Created</th><th>Updated</th><th>Actions</th></tr></thead><tbody id="rows"></tbody></table></div>
    <dialog id="dlg"><form id="frm"><h3 id="dt"></h3>
      <div class="f"><label for="fn">Feature name *</label><input id="fn" required maxlength="60"></div>
      <div class="f"><label for="fk">Feature key (a-z, 0-9, _) – generated from the name if empty</label><input id="fk" maxlength="60"></div>
      <div class="f"><label for="fd">Description</label><textarea id="fd" rows="2" maxlength="200"></textarea></div>
      <div class="f"><label for="fg">Target group</label><select id="fg">${GROUPS.map(g => `<option>${g}</option>`).join('')}</select></div>
      <div class="actions"><button class="btn primary">Save feature</button><button type="button" class="btn" id="cx">Cancel</button></div></form></dialog>`);

  const list = () => {
    const q = $('#q').value.trim().toLowerCase(), st = $('#st').value;
    const rows = Store.getFeatures().filter(f => (st === 'all' || (st === 'on') === f.enabled) &&
      (!q || [f.name, f.key, f.description, f.targetGroup].join(' ').toLowerCase().includes(q)));
    $('#rows').innerHTML = rows.length ? rows.map(f => `<tr>
      <td><strong>${esc(f.name)}</strong><br><small>${esc(f.description)}</small></td>
      <td><code>${esc(f.key)}</code><br><small>${esc(f.id)}</small></td><td>${esc(f.targetGroup)}</td>
      <td><label class="switch"><input type="checkbox" data-t="${esc(f.id)}" ${f.enabled ? 'checked' : ''} aria-label="Toggle ${esc(f.name)}"><span></span></label></td>
      <td>${f.createdAt ? new Date(f.createdAt).toLocaleDateString() : '—'}</td><td>${fmt(f.updatedAt)}</td>
      <td><button class="btn sm" data-e="${esc(f.id)}">Edit</button> <button class="btn sm danger" data-d="${esc(f.id)}">Delete</button></td></tr>`).join('')
      : '<tr><td colspan="7" class="empty">No features match. Add a feature or clear the filters.</td></tr>';
  };
  const openForm = f => {
    editId = f ? f.id : null; $('#dt').textContent = f ? 'Edit feature' : 'Add feature';
    $('#fn').value = f ? f.name : ''; $('#fk').value = f ? f.key : ''; $('#fd').value = f ? f.description : '';
    $('#fg').value = f ? f.targetGroup : 'All Users'; $('#dlg').showModal();
  };

  $('#q').oninput = list; $('#st').onchange = list; $('#add').onclick = () => openForm(null); $('#cx').onclick = () => $('#dlg').close();
  $('#rows').onchange = e => {
    const id = e.target.dataset.t; if (!id) return;
    const all = Store.getFeatures(), f = all.find(x => x.id === id); if (!f) return;
    f.enabled = e.target.checked; f.updatedAt = Store.now(); Store.saveFeatures(all);
    toast(`${f.name} is now ${f.enabled ? 'ON' : 'OFF'}.`, 'success'); list();
  };
  $('#rows').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const all = Store.getFeatures();
    if (b.dataset.e) openForm(all.find(x => x.id === b.dataset.e));
    if (b.dataset.d) {
      const f = all.find(x => x.id === b.dataset.d);
      if (f && confirm(`Delete "${f.name}"? This cannot be undone.`)) { Store.saveFeatures(all.filter(x => x.id !== f.id)); toast('Feature deleted.', 'success'); list(); }
    }
  };
  $('#frm').onsubmit = e => {
    e.preventDefault();
    const name = $('#fn').value.trim(), key = $('#fk').value.trim() || slug(name);
    if (!name) return toast('Feature name is required.', 'error');
    if (!/^[a-z0-9_]+$/.test(key)) return toast('Key may only contain a-z, 0-9 and underscore.', 'error');
    if (key === FIXTURE_KEY) return toast('This key is reserved for the test engine.', 'error');
    const all = Store.getFeatures();
    if (all.some(f => f.key === key && f.id !== editId)) return toast('A feature with this key already exists.', 'error');
    const d = { name, key, description: $('#fd').value.trim(), targetGroup: $('#fg').value };
    if (editId) Object.assign(all.find(f => f.id === editId), d, { updatedAt: Store.now() });
    else all.push({ id: Store.uid(), enabled: false, createdAt: Store.now(), updatedAt: Store.now(), ...d });
    Store.saveFeatures(all); $('#dlg').close(); toast(editId ? 'Feature updated.' : 'Feature added (OFF by default).', 'success'); list();
  };
  list();
  if (/[?&]add=1/.test(location.search)) openForm(null);
};
