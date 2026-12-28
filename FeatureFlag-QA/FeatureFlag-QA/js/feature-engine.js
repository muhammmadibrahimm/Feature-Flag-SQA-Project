/* feature-engine.js – the ONE place where access rules live. The test engine calls this same function. */
function evaluateFeature(featureKey, userGroup) {
  const f = Store.getFeatures().find(x => x.key === featureKey);
  if (!f) return { accessible: false, code: 'NOT_FOUND', feature: null,
    reason: `Feature "${featureKey}" does not exist – safe default: disabled.` };
  if (!f.enabled) return { accessible: false, code: 'DISABLED', feature: f, reason: `"${f.name}" is switched OFF.` };
  if (f.targetGroup !== 'All Users' && f.targetGroup !== userGroup)
    return { accessible: false, code: 'GROUP_DENIED', feature: f,
      reason: `"${f.name}" is limited to ${f.targetGroup}; user belongs to ${userGroup}.` };
  return { accessible: true, code: 'OK', feature: f, reason: `"${f.name}" is ON and available to ${userGroup}.` };
}
