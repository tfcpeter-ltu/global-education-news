import assert from 'node:assert/strict';
import {newTask, matchesVersion, validateWritingTransition} from '../lib/writing.ts';

// Postgres JSONB does not preserve object property order; arrays remain ordered.
const reorder = x => Array.isArray(x) ? x.map(reorder) : x && typeof x === 'object'
  ? Object.fromEntries(Object.keys(x).reverse().map(k => [k, reorder(x[k])])) : x;
const task = newTask('demo');
task.draft = 'Original English draft.';
task.versions.push({id:'v1',applicationId:task.applicationId,documentType:task.type,
  number:1,text:task.draft,createdAt:'2026-12-06',author:'Fictional student',summary:'Original',
  requirement:structuredClone(task.requirement),materialSnapshots:[]});
const previous = {writingTasks:[reorder(task)]};
assert.equal(matchesVersion(previous.writingTasks[0]),true);
const next = {writingTasks:[structuredClone(task)]};
next.writingTasks[0].draft = 'Revised English draft.';
next.writingTasks[0].versions.push({...structuredClone(task.versions[0]),id:'v2',number:2,text:next.writingTasks[0].draft});
assert.equal(validateWritingTransition(previous,next),null);
assert.equal(matchesVersion(next.writingTasks[0]),true);
const tampered = structuredClone(next);
tampered.writingTasks[0].versions[0].text = 'Tampered history';
assert.match(validateWritingTransition(previous,tampered),/歷史版本/);
const removed = structuredClone(next);
removed.writingTasks[0].versions.shift();
assert.match(validateWritingTransition(previous,removed),/歷史版本/);
const submitted = structuredClone(task);
submitted.submission={versionId:'v1',at:'2026-12-06',by:'Fictional student',receipt:'demo'};
assert.equal(validateWritingTransition({writingTasks:[reorder(submitted)]},{writingTasks:[submitted]}),null);
console.log('PASS: JSONB reload, append V2, immutable history, submitted-record key order.');
