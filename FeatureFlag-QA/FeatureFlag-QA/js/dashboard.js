/* dashboard.js – every number is calculated from LocalStorage at render time. */
PAGES.dashboard = () => {
  const fs = Store.getFeatures(), s = TestEngine.stats(), on = fs.filter(f => f.enabled).length;
  const card = (l, v, c = '') => `<div class="card stat ${c}"><span>${l}</span><strong>${v}</strong></div>`;
  const recent = Store.getHistory().slice(-6).reverse();
  const mod = [...fs].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 6);
  view(`<div class="grid stats">${card('Total features', fs.length)}${card('Active features', on, 'ok')}${card('Disabled features', fs.length - on, 'bad')}
      ${card('Tests executed', s.total)}${card('Passed tests', s.passed, 'ok')}${card('Failed tests', s.failed, 'bad')}${card('Pass rate', s.pct + '%')}</div>
    <div class="actions"><button class="btn primary" id="run">▶ Run all tests</button><a class="btn" href="features.html?add=1">+ Add feature</a>
      <a class="btn" href="test-cases.html">View test cases</a><a class="btn" href="reports.html">Open reports</a></div>
    <div class="grid two"><div class="card"><h3>Feature status</h3><div class="chart"><canvas id="c1"></canvas></div></div>
      <div class="card"><h3>Test execution results</h3><div class="chart"><canvas id="c2"></canvas></div></div></div>
    <div class="grid two"><div class="card table-wrap"><h3>Recent test executions</h3><table><thead><tr><th>Test</th><th>Status</th><th>Time</th></tr></thead><tbody>
      ${recent.length ? recent.map(r => `<tr><td>${esc(r.id)}</td><td>${badge(r.status)}</td><td>${fmt(r.timestamp)}</td></tr>`).join('') : '<tr><td colspan="3" class="empty">No tests run yet. Use “Run all tests”.</td></tr>'}</tbody></table></div>
      <div class="card table-wrap"><h3>Recently modified features</h3><table><thead><tr><th>Feature</th><th>Status</th><th>Updated</th></tr></thead><tbody>
      ${mod.length ? mod.map(f => `<tr><td>${esc(f.name)}</td><td>${badge(f.enabled ? 'PASS' : 'FAIL').replace(/PASS|FAIL/, f.enabled ? 'ON' : 'OFF')}</td><td>${fmt(f.updatedAt)}</td></tr>`).join('') : '<tr><td colspan="3" class="empty">No features yet.</td></tr>'}</tbody></table></div></div>`);
  chart('c1', 'doughnut', ['Enabled', 'Disabled'], [{ data: [on, fs.length - on], backgroundColor: ['#16a34a', '#94a3b8'] }]);
  chart('c2', 'doughnut', ['Passed', 'Failed'], [{ data: [s.passed, s.failed], backgroundColor: ['#16a34a', '#dc2626'] }]);
  $('#run').onclick = () => { TestEngine.notify(TestEngine.runAll()); PAGES.dashboard(); };
};
