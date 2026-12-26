import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { buildReadershipSummary, HISTORY_START } from './lib/readership-summary.mjs';

const row = (dimensions, metrics) => ({ dimensionValues: dimensions.map(value => ({ value })), metricValues: metrics.map(value => ({ value: String(value) })) });
test('all-time countries are paginated, use the first recorded day and the same total denominator', async () => {
  const calls = [];
  const result = await buildReadershipSummary(async query => {
    calls.push(query);
    if (query.dimensions?.[0].name === 'pageTitle') return { rows: [row(['Weekly article', '/news/example/'], [50])] };
    if (query.dimensions?.[0].name === 'date') return { rows: [row(['20260821'], [5])] };
    if (!query.dimensions) return { rows: [row([], [200, 130])], metadata: { timeZone: 'Asia/Taipei' } };
    return { rowCount: 12, rows: query.offset === 0 ? Array.from({ length: 10 }, () => row(['Taiwan', 'TW'], [10])) : [row(['Canada', 'CA'], [15]), row(['(not set)', '(not set)'], [1])] };
  }, new Date('2026-12-25T20:00:00Z'));
  assert.deepEqual(calls[0].dateRanges, [{ startDate: '6daysAgo', endDate: 'today' }]);
  assert.equal(calls[1].dateRanges[0].startDate, HISTORY_START);
  for (const call of calls.slice(2)) assert.deepEqual(call.dateRanges, [{ startDate: '2026-08-21', endDate: 'today' }]);
  assert.equal(result.endDate, '2026-12-26');
  assert.equal(result.countries.length, 12);
  assert.equal(result.countries[10].share, 7.5);
  assert.equal(result.countries[11].name, '未識別地區');
  assert.equal(result.totalUsers, 130);
  assert.equal(result.audiencePeriod, 'all-time');
  assert.equal(calls.at(-1).offset, 10);
});

test('an empty property stays pending; API failure does not produce fabricated data', async () => {
  const result = await buildReadershipSummary(async () => ({}));
  assert.equal(result.audienceDisplay, 'pending');
  assert.equal(result.startDate, null);
  await assert.rejects(buildReadershipSummary(async () => { throw new Error('API unavailable'); }), /API unavailable/);
});

const source = fs.readFileSync(new URL('../src/components/ReadershipInsights.astro', import.meta.url), 'utf8');
const script = source.match(/<script is:inline>([\s\S]*?)<\/script>/)[1];
async function render(data) {
  const nodes = Object.fromEntries(['popular-articles', 'reader-countries', 'reader-period', 'reader-total-users', 'reader-geo-map'].map(id => [id, { innerHTML: '', textContent: '' }]));
  let mapRows;
  const google = { charts: { load() {}, setOnLoadCallback(fn) { fn(); } }, visualization: { arrayToDataTable(rows) { mapRows = rows; return rows; }, GeoChart: class { draw() {} } } };
  vm.runInNewContext(script, {
    document: { querySelector: () => ({ getAttribute: () => '/data/analytics-summary.json' }), getElementById: id => nodes[id], documentElement: { lang: 'en' } },
    fetch: async () => ({ ok: true, json: async () => data }), google,
    window: { google, addEventListener() {} }, setTimeout, clearTimeout
  });
  await new Promise(resolve => setImmediate(resolve));
  return { nodes, mapRows };
}
test('legacy weekly data is never shown as all-time; all countries reach the list and map', async () => {
  const countries = Array.from({ length: 13 }, (_, i) => ({ name: 'Canada', mapName: 'Canada', countryCode: 'CA', sessions: i + 1, share: 2 }));
  const legacy = await render({ status: 'ready', period: 'rolling-7-days', countries });
  assert.equal(legacy.nodes['reader-countries'].innerHTML, '');
  assert.equal(legacy.mapRows, undefined);
  const current = await render({ status: 'ready', audiencePeriod: 'all-time', audienceDisplay: 'ready', startDate: '2026-08-21', endDate: '2026-12-26', timeZone: 'Asia/Taipei', totalUsers: 130, countries });
  assert.equal((current.nodes['reader-countries'].innerHTML.match(/class="country-row"/g) || []).length, 13);
  assert.equal(current.mapRows.length, 14);
  assert.equal(current.nodes['reader-period'].textContent, '2026-08-21 – 2026-12-26 (Asia/Taipei)');
  assert.equal(current.nodes['reader-total-users'].textContent, '130');
});
