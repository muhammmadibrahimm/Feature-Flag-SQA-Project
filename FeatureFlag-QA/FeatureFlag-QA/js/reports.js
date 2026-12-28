/* reports.js – Test Reports page: totals, history, failed details, charts, CSV export of real execution data. */
PAGES.reports = () => {
  const hist = Store.getHistory(), s = TestEngine.stats(hist), rev = [...hist].reverse();
  const card = (l, v, c = '') => `<div class="card stat ${c}"><span>${l}</span><strong>${v}</strong></div>`;
  const row = r => `<tr><td>${fmt(r.timestamp)}</td><td>${esc(r.id)}</td><td>${esc(r.scenario)}</td><td>${esc(r.expected)}</td><td>${esc(r.actual)}</td><td>${badge(r.status)}</td></tr>`;
  const table = (rows, empty) => `<div class="table-wrap"><table><thead><tr><th>Timestamp</th><th>Test</th><th>Scenario</th><th>Expected</th><th>Actual</th><th>Status</th></tr></thead><tbody>
    ${rows.length ? rows.map(row).join('') : `<tr><td colspan="6" class="empty">${empty}</td></tr>`}</tbody></table></div>`;
  view(`<div class="grid stats">${card('Total executions', s.total)}${card('Passed', s.passed, 'ok')}${card('Failed', s.failed, 'bad')}${card('Pass percentage', s.pct + '%')}</div>
    <div class="actions"><button class="btn primary" id="csv">Export CSV report</button></div>
    <div class="grid two"><div class="card"><h3>Overall result</h3><div class="chart"><canvas id="c1"></canvas></div></div>
      <div class="card"><h3>Passed vs failed per test case</h3><div class="chart"><canvas id="c2"></canvas></div></div></div>
    <div class="card" style="margin-bottom:16px"><h3>Failed test details</h3>${table(rev.filter(r => r.status === 'FAIL').slice(0, 20), 'No failed tests recorded.')}</div>
    <div class="card"><h3>Execution history (latest 50)</h3>${table(rev.slice(0, 50), 'No executions yet. Run tests from the Automated Testing page.')}</div>`);
  chart('c1', 'doughnut', ['Passed', 'Failed'], [{ data: [s.passed, s.failed], backgroundColor: ['#16a34a', '#dc2626'] }]);
  const ids = TEST_CASES.map(t => t.id), count = (id, st) => hist.filter(r => r.id === id && r.status === st).length;
  chart('c2', 'bar', ids, [{ label: 'Passed', data: ids.map(i => count(i, 'PASS')), backgroundColor: '#16a34a' },
    { label: 'Failed', data: ids.map(i => count(i, 'FAIL')), backgroundColor: '#dc2626' }],
    { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } });
  $('#csv').onclick = () => {
    if (!hist.length) return toast('Nothing to export yet – run some tests first.', 'warning');
    const rows = [['Timestamp', 'Test ID', 'Scenario', 'Expected', 'Actual', 'Status', 'Duration (ms)'],
      ...hist.map(r => [r.timestamp, r.id, r.scenario, r.expected, r.actual, r.status, r.ms])];
    const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    download('featureflag-test-report.csv', '\ufeff' + csv, 'text/csv'); toast('CSV report downloaded.', 'success');
  };
};
