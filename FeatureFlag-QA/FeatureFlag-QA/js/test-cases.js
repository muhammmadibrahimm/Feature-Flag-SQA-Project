/* test-cases.js – the 10 predefined test cases and the Test Cases page.
   Each run() executes the REAL evaluateFeature() and returns the actual result as a string.
   The engine compares it with `expected`. Nothing is random. */
const FIXTURE_KEY = 'qa_fixture_tmp';

// Fetch a feature that matches a precondition; if none exists, report the missing fixture (never auto-pass)
const need = (pred, label) => {
  const f = Store.getFeatures().find(pred);
  if (!f) throw new Error('Fixture missing: ' + label);
  return f;
};
const okGroup = f => (f.targetGroup === 'All Users' ? 'Normal Users' : f.targetGroup);
const can = (key, group) => evaluateFeature(key, group).accessible;

// Temporary feature for persistence / toggle tests – always removed afterwards
function withFixture(enabled, fn) {
  const t = Store.now();
  const fixture = { id: 'f_fixture', name: 'QA Fixture', key: FIXTURE_KEY, description: 'Temporary test feature',
    enabled, targetGroup: 'All Users', createdAt: t, updatedAt: t };
  Store.saveFeatures([...Store.getFeatures().filter(f => f.key !== FIXTURE_KEY), fixture]);
  const setEnabled = v => Store.saveFeatures(Store.getFeatures().map(f => (f.key === FIXTURE_KEY ? { ...f, enabled: v } : f)));
  try { return fn(setEnabled); }
  finally { Store.saveFeatures(Store.getFeatures().filter(f => f.key !== FIXTURE_KEY)); }
}

const TEST_CASES = [
  { id: 'TC-01', scenario: 'Enabled feature is accessible', pre: 'At least one feature is ON.',
    steps: ['Find an enabled feature', 'Evaluate it for a permitted user group'], expected: 'true',
    run() { const f = need(x => x.enabled, 'an enabled feature'); return can(f.key, okGroup(f)); } },
  { id: 'TC-02', scenario: 'Disabled feature is inaccessible', pre: 'At least one feature is OFF.',
    steps: ['Find a disabled feature', 'Evaluate it for a user group'], expected: 'false',
    run() { const f = need(x => !x.enabled, 'a disabled feature'); return can(f.key, okGroup(f)); } },
  { id: 'TC-03', scenario: 'Premium-only feature is accessible to Premium users', pre: 'An enabled feature targets Premium Users.',
    steps: ['Find enabled Premium-only feature', 'Evaluate for Premium Users'], expected: 'true',
    run() { const f = need(x => x.enabled && x.targetGroup === 'Premium Users', 'enabled Premium-only feature'); return can(f.key, 'Premium Users'); } },
  { id: 'TC-04', scenario: 'Premium-only feature is inaccessible to Normal users', pre: 'An enabled feature targets Premium Users.',
    steps: ['Find enabled Premium-only feature', 'Evaluate for Normal Users'], expected: 'false',
    run() { const f = need(x => x.enabled && x.targetGroup === 'Premium Users', 'enabled Premium-only feature'); return can(f.key, 'Normal Users'); } },
  { id: 'TC-05', scenario: 'All Users feature is accessible to every group when enabled', pre: 'An enabled feature targets All Users.',
    steps: ['Find enabled All Users feature', 'Evaluate for Premium, Normal and Beta users'], expected: 'true,true,true',
    run() { const f = need(x => x.enabled && x.targetGroup === 'All Users', 'enabled All Users feature'); return USER_GROUPS.map(g => can(f.key, g)).join(); } },
  { id: 'TC-06', scenario: 'Disabled feature stays inaccessible for every group', pre: 'At least one feature is OFF.',
    steps: ['Find a disabled feature', 'Evaluate for Premium, Normal and Beta users'], expected: 'false,false,false',
    run() { const f = need(x => !x.enabled, 'a disabled feature'); return USER_GROUPS.map(g => can(f.key, g)).join(); } },
  { id: 'TC-07', scenario: 'Feature configuration persists after reload', pre: 'LocalStorage is writable.',
    steps: ['Save a temporary enabled feature', 'Re-read "features" fresh from LocalStorage (simulated reload)', 'Check its enabled state'], expected: 'enabled=true',
    run() { return withFixture(true, () => { const r = (Store.readRaw('features') || []).find(f => f.key === FIXTURE_KEY); return 'enabled=' + (r ? r.enabled : 'missing'); }); } },
  { id: 'TC-08', scenario: 'Unknown feature key returns a safe disabled response', pre: 'No feature uses the key "no_such_feature_xyz".',
    steps: ['Evaluate "no_such_feature_xyz" for Premium Users', 'Check accessible flag and reason code'], expected: 'false/NOT_FOUND',
    run() { const r = evaluateFeature('no_such_feature_xyz', 'Premium Users'); return r.accessible + '/' + r.code; } },
  { id: 'TC-09', scenario: 'Switching OFF → ON updates the evaluation result', pre: 'A temporary OFF feature can be created.',
    steps: ['Create OFF feature and evaluate', 'Switch it ON', 'Evaluate again'], expected: 'false -> true',
    run() { return withFixture(false, set => { const a = can(FIXTURE_KEY, 'Normal Users'); set(true); return a + ' -> ' + can(FIXTURE_KEY, 'Normal Users'); }); } },
  { id: 'TC-10', scenario: 'Switching ON → OFF updates the evaluation result', pre: 'A temporary ON feature can be created.',
    steps: ['Create ON feature and evaluate', 'Switch it OFF', 'Evaluate again'], expected: 'true -> false',
    run() { return withFixture(true, set => { const a = can(FIXTURE_KEY, 'Normal Users'); set(false); return a + ' -> ' + can(FIXTURE_KEY, 'Normal Users'); }); } }
];

/* ---------- Test Cases page ---------- */
PAGES['test-cases'] = () => {
  const res = Store.getResults();
  const steps = t => `<ol>${t.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
  view(`<div class="card table-wrap"><table><thead><tr><th>ID</th><th>Scenario</th><th>Preconditions</th><th>Test steps</th><th>Expected</th><th>Actual</th><th>Status</th><th></th></tr></thead><tbody>
    ${TEST_CASES.map(t => { const r = res[t.id] || {};
      return `<tr><td>${t.id}</td><td>${esc(t.scenario)}</td><td>${esc(t.pre)}</td><td>${steps(t)}</td><td>${esc(t.expected)}</td><td>${esc(r.actual ?? 'Not run')}</td><td>${badge(r.status || 'NOT RUN')}</td><td><button class="btn sm" data-v="${t.id}">Details</button></td></tr>`; }).join('')}
    </tbody></table></div>
    <dialog id="dlg"><h3 id="dt"></h3><div id="db"></div><div class="actions"><button class="btn" id="cx">Close</button></div></dialog>`);
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    const t = TEST_CASES.find(x => x.id === b.dataset.v), r = res[t.id] || {};
    $('#dt').textContent = t.id + ' – ' + t.scenario;
    $('#db').innerHTML = `<p><b>Preconditions:</b> ${esc(t.pre)}</p><p><b>Steps:</b></p>${steps(t)}<p><b>Expected:</b> ${esc(t.expected)}</p><p><b>Actual:</b> ${esc(r.actual ?? 'Not run')}</p><p><b>Status:</b> ${badge(r.status || 'NOT RUN')}</p><p><b>Last executed:</b> ${fmt(r.timestamp)}</p>`;
    $('#dlg').showModal();
  });
  $('#cx').onclick = () => $('#dlg').close();
};
