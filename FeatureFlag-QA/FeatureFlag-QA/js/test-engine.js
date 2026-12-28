/* test-engine.js – runs test cases, compares actual vs expected, stores results, and renders the Testing page. */
const TestEngine = {
  // Execute one test. PASS only if the real actual value equals the expected value.
  runOne(id) {
    const tc = TEST_CASES.find(t => t.id === id);
    if (!tc) throw new Error('Unknown test case ' + id);
    const t0 = performance.now(); let actual, status;
    try { actual = String(tc.run()); status = actual === tc.expected ? 'PASS' : 'FAIL'; }
    catch (e) { actual = 'ERROR: ' + e.message; status = 'FAIL'; } // missing fixture / crash is reported, never passed
    return { id, scenario: tc.scenario, expected: tc.expected, actual, status, timestamp: Store.now(), ms: Math.round(performance.now() - t0) };
  },
  // Run several tests, then save last results + append to history once
  run(ids) {
    const res = Store.getResults(), hist = Store.getHistory(), out = ids.map(id => this.runOne(id));
    out.forEach(r => { res[r.id] = { status: r.status, actual: r.actual, timestamp: r.timestamp }; hist.push(r); });
    Store.saveResults(res); Store.saveHistory(hist);
    return out;
  },
  runAll() { return this.run(TEST_CASES.map(t => t.id)); },
  rerunFailed() { const res = Store.getResults(); return this.run(TEST_CASES.filter(t => res[t.id] && res[t.id].status === 'FAIL').map(t => t.id)); },
  stats(hist = Store.getHistory()) {
    const total = hist.length, passed = hist.filter(r => r.status === 'PASS').length;
    return { total, passed, failed: total - passed, pct: total ? Math.round(passed / total * 1000) / 10 : 0 };
  },
  notify(out) { const p = out.filter(r => r.status === 'PASS').length; toast(`${p}/${out.length} tests passed`, p === out.length ? 'success' : 'error'); return out; }
};

PAGES.testing = () => {
  const res = Store.getResults();
  view(`<div class="actions"><button class="btn primary" id="all">▶ Run all tests</button><button class="btn" id="fail">↻ Rerun failed tests</button></div>
    <div class="card table-wrap"><table><thead><tr><th>ID</th><th>Scenario</th><th>Expected</th><th>Actual</th><th>Status</th><th>Executed</th><th></th></tr></thead><tbody>
    ${TEST_CASES.map(t => { const r = res[t.id] || {};
      return `<tr><td>${t.id}</td><td>${esc(t.scenario)}</td><td>${esc(t.expected)}</td><td>${esc(r.actual ?? '—')}</td><td>${badge(r.status || 'NOT RUN')}</td><td>${fmt(r.timestamp)}</td><td><button class="btn sm" data-run="${t.id}">Run</button></td></tr>`; }).join('')}
    </tbody></table></div>`);
  const done = out => { TestEngine.notify(out); PAGES.testing(); };
  $('#all').onclick = () => done(TestEngine.runAll());
  $('#fail').onclick = () => { const out = TestEngine.rerunFailed(); out.length ? done(out) : toast('No failed tests to rerun.', 'warning'); };
  document.querySelectorAll('[data-run]').forEach(b => b.onclick = () => done(TestEngine.run([b.dataset.run])));
};
