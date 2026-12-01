import test from 'node:test';
import assert from 'node:assert/strict';
import {isBlythGraduate,classifiedBlythRoster} from '../lib/blyth-graduation.ts';
import type {BlythRoster} from '../lib/blyth-progress.ts';
const profile=(entryYear:number,grade='高三')=>({name:'Demo',nameEn:'Demo',school:'Demo',entryYear,grade});
test('2026學年將2023及更早入學歸畢業區，2024至2026仍在學',()=>{
  for(const y of [2021,2022,2023])assert.equal(isBlythGraduate(profile(y),new Date('2026-12-01T00:00:00Z')),true);
  for(const y of [2024,2025,2026])assert.equal(isBlythGraduate(profile(y),new Date('2026-12-01T00:00:00Z')),false);
});
test('台灣九月換學年，在邊界前不提早歸入畢業區',()=>{
  assert.equal(isBlythGraduate(profile(2023),new Date('2026-08-31T15:59:59Z')),false);
  assert.equal(isBlythGraduate(profile(2023),new Date('2026-08-31T16:00:00Z')),true);
});
test('缺入學年保留來源超過三年判定，不把一般待確認歸為畢業',()=>{
  assert.equal(isBlythGraduate({...profile(0),grade:'年級待確認（已超過三年）'}),true);
  assert.equal(isBlythGraduate({...profile(0),grade:'年級待確認'}),false);
});
test('歸類不修改來源與輔導連結、歷史參照',()=>{
  const row:BlythRoster={source_id:'demo',profile:profile(2023),zone:'candidate',guidance_id:'existing',snapshot:'202612010900',updated_at:'2026-12-01T00:00:00Z'};
  const result=classifiedBlythRoster([row],new Date('2026-12-01T00:00:00Z'))[0];
  assert.equal(result.zone,'graduated');assert.equal(result.guidance_id,'existing');assert.equal(result.source_id,row.source_id);assert.equal(row.zone,'candidate');
});
