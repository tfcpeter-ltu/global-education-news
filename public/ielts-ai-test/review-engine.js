(function () {
  'use strict';
  function priorities(records, manual, now = Date.now()) {
    const groups = new Map();
    const rows = [...(Array.isArray(records) ? records.slice(0, 200) : []), ...String(manual || '').split(/\n+/).filter(x => x.trim()).slice(0, 20).map(tag => ({ module: 'Personal', tag, when: now }))];
    for (const row of rows) {
      if (!row || typeof row.tag !== 'string') continue;
      const tag = row.tag.trim().slice(0, 160), module = typeof row.module === 'string' ? row.module.slice(0, 40) : 'Personal';
      if (!tag) continue;
      const key = module + '|' + tag;
      const entry = groups.get(key) || { module, tag, count: 0, latest: 0 };
      entry.count++;
      entry.latest = Math.max(entry.latest, Math.min(now, Math.max(0, Number(row.when) || 0)));
      groups.set(key, entry);
    }
    return [...groups.values()].sort((a, b) => b.count - a.count || b.latest - a.latest || a.tag.localeCompare(b.tag)).slice(0, 8);
  }
  function nextReview(previous, mastered, months, now = Date.now()) {
    const gaps = months === 3 ? [1, 3, 7, 14, 30] : [1, 3, 7];
    const stage = Number.isInteger(previous?.stage) ? Math.max(0, Math.min(gaps.length - 1, previous.stage)) : 0;
    const days = mastered ? gaps[stage] : 1;
    return { stage: mastered ? Math.min(stage + 1, gaps.length - 1) : 0, dueAt: now + days * 86400000, lastReviewedAt: now };
  }
  window.BandLabReviewEngine = { priorities, nextReview };
})();
