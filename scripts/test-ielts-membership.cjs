const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const base = path.join(__dirname, '../public/ielts-ai-test');
const source = fs.readFileSync(path.join(base, 'app2.js'), 'utf8');
for (const locale of ['/', '/en/']) {
  const elements = new Map();
  const context = vm.createContext({ location: { pathname: locale }, document: { getElementById(id) { if (!elements.has(id)) elements.set(id, { innerHTML: '', textContent: '', classList: { add() {} } }); return elements.get(id); } }, profile: { member: 'demo', planMonths: 1 }, memberDays: () => 0, fmtMoney: n => 'NT$' + n.toLocaleString('zh-TW') });
  context.window = context;
  vm.runInContext(fs.readFileSync(path.join(base, 'plan-catalog.js'), 'utf8'), context);
  vm.runInContext(source.slice(source.indexOf('function renderPlans()'), source.indexOf('function simulatePayment(')), context);
  vm.runInContext('renderPlans();openPlanModal()', context);
  for (const [months, price] of [[1, 3500], [2, 6000], [3, 8000]]) {
    assert.match(elements.get('planCards').innerHTML, new RegExp(price.toLocaleString('zh-TW')));
    vm.runInContext(`openCheckout(${months})`, context);
    assert.match(elements.get('checkoutContent').innerHTML, new RegExp(price.toLocaleString('zh-TW')));
    assert.doesNotMatch(elements.get('checkoutContent').innerHTML, /NT\$3,000|NT\$9,000/);
  }
  assert.equal(context.BandLabPlanCatalog.getPlan(6), undefined);
  assert.notDeepEqual(Array.from(context.BandLabPlanCatalog.getPlan(1).features), Array.from(context.BandLabPlanCatalog.getPlan(2).features));
}
const context = vm.createContext({}); context.window = context;
vm.runInContext(fs.readFileSync(path.join(base, 'review-engine.js'), 'utf8'), context);
const { priorities, nextReview } = context.BandLabReviewEngine;
const now = 1800000000000;
const ranked = priorities([{module:'Reading',tag:'paraphrase',when:now-100},{module:'Reading',tag:'paraphrase',when:now-50},{module:'Writing',tag:'examples',when:now}], '', now);
assert.equal(ranked[0].tag, 'paraphrase'); assert.equal(ranked[0].count, 2);
assert.equal(priorities([], '', now).length, 0);
assert.equal(priorities([null, {tag:42}], 'education\n', now).length, 1);
assert.equal(nextReview({stage:3},true,2,now).dueAt,now+7*86400000);
assert.equal(nextReview({stage:3},true,3,now).dueAt,now+14*86400000);
assert.equal(nextReview({stage:4},true,3,now).dueAt,now+30*86400000);
assert.equal(nextReview({stage:4},false,3,now).dueAt,now+86400000);
assert.equal(nextReview({stage:4},false,3,now).stage,0);
console.log('PASS: approved prices in cards and checkout (both languages), tier differences, no unsupported six-month plan, real weakness ranking, spaced-review intervals');
