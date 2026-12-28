/* storage.js – ALL LocalStorage access lives here (keys: features, testCases, testHistory, settings). */
const GROUPS = ['All Users', 'Premium Users', 'Normal Users', 'Beta Users'];
const USER_GROUPS = GROUPS.slice(1); // simulated user groups

const Store = (() => {
  const KEYS = ['features', 'testCases', 'testHistory', 'settings'];
  const now = () => new Date().toISOString();
  const mk = (name, key, description, targetGroup, enabled) =>
    ({ id: 'f_' + key, name, key, description, enabled, targetGroup, createdAt: now(), updatedAt: now() });

  // Sample features – written only on first launch (or via "Restore defaults")
  const defaults = () => [
    mk('Dark Mode', 'dark_mode', 'Lets users switch the interface to a dark theme.', 'All Users', true),
    mk('Discount System', 'discount_system', 'Applies coupon and promo discounts at checkout.', 'Premium Users', true),
    mk('New Payment Method', 'new_payment_method', 'Digital wallet payments (rollout pending).', 'Beta Users', false),
    mk('Beta Checkout', 'beta_checkout', 'Redesigned one-page checkout.', 'Beta Users', true),
    mk('Wishlist', 'wishlist', 'Save products for later.', 'All Users', true),
    mk('Product Recommendations', 'product_recommendations', 'Personalised product suggestions.', 'Normal Users', true),
    mk('Guest Checkout', 'guest_checkout', 'Buy without creating an account.', 'All Users', false),
    mk('Loyalty Rewards', 'loyalty_rewards', 'Earn points on every order.', 'Premium Users', true)
  ];
  const seeds = { features: defaults, testCases: () => ({}), testHistory: () => [], settings: () => ({ theme: 'light' }) };

  // Safe read/write: corrupted or missing data never throws
  const read = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? fallback : v; }
    catch (e) { return fallback; }
  };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const validFeature = f => isObj(f) && typeof f.id === 'string' && typeof f.name === 'string' &&
    typeof f.key === 'string' && typeof f.enabled === 'boolean' && GROUPS.includes(f.targetGroup);

  return {
    now,
    uid: () => 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    // Seed only keys that do not exist yet -> user data survives refresh
    init() { KEYS.forEach(k => { if (localStorage.getItem(k) === null) write(k, seeds[k]()); }); },
    getFeatures() {
      const v = read('features', null);
      if (!Array.isArray(v)) { const d = defaults(); write('features', d); return d; } // corrupted -> recover
      return v.filter(validFeature);
    },
    saveFeatures: v => write('features', v),
    getResults() { const v = read('testCases', {}); return isObj(v) ? v : {}; },   // last result per test id
    saveResults: v => write('testCases', v),
    getHistory() { const v = read('testHistory', []); return Array.isArray(v) ? v.filter(isObj) : []; },
    saveHistory: v => write('testHistory', v.slice(-500)),
    getSettings() { const v = read('settings', {}); return Object.assign({ theme: 'light' }, isObj(v) ? v : {}); },
    saveSettings: v => write('settings', v),
    readRaw: k => read(k, null), // fresh read from LocalStorage (used to simulate a page reload)
    restoreDefaults: () => write('features', defaults()),
    clearAll() { KEYS.forEach(k => localStorage.removeItem(k)); this.init(); },
    exportAll() {
      return { app: 'FeatureFlag QA', exportedAt: now(), features: this.getFeatures(), testCases: this.getResults(),
        testHistory: this.getHistory(), settings: this.getSettings() };
    },
    // Returns an error message, or null when the backup is safe to import
    validateBackup(o) {
      if (!isObj(o)) return 'Backup must be a JSON object.';
      if (!Array.isArray(o.features)) return '"features" must be an array.';
      const keys = new Set();
      for (const f of o.features) {
        if (!validFeature(f)) return 'Invalid feature entry: ' + JSON.stringify(f).slice(0, 60);
        if (keys.has(f.key)) return 'Duplicate feature key: ' + f.key;
        keys.add(f.key);
      }
      if (o.testHistory !== undefined && !(Array.isArray(o.testHistory) && o.testHistory.every(isObj))) return '"testHistory" must be an array of objects.';
      if (o.testCases !== undefined && !isObj(o.testCases)) return '"testCases" must be an object.';
      if (o.settings !== undefined && !isObj(o.settings)) return '"settings" must be an object.';
      return null;
    },
    importAll(o) {
      write('features', o.features); write('testHistory', o.testHistory || []);
      write('testCases', o.testCases || {}); write('settings', Object.assign({ theme: 'light' }, o.settings || {}));
    }
  };
})();
