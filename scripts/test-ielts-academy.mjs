import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const all=e=>[e,...(e.children||[]).flatMap(all)];
class Element{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.classList={add:x=>this.className=(this.className||'')+' '+x}}append(...c){this.children.push(...c)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}focus(){}click(){this.onclick?.()}querySelectorAll(){return all(this).filter(e=>e.className==='demo-steps').flatMap(e=>e.children)}}
const root=new Element('div'),cta=new Element('a'),tabs=['writing','reading','listening','speaking'].map(id=>{const b=new Element('button');b.dataset.demo=id;return b});let speechCalls=0;
const context={document:{getElementById:id=>id==='demo-panel'?root:cta,createElement:tag=>new Element(tag),createTextNode:text=>({textContent:text}),querySelectorAll:()=>tabs},SpeechSynthesisUtterance:class{constructor(text){this.text=text}}};context.window={speechSynthesis:{cancel(){},speak(){speechCalls++}}};vm.runInNewContext(fs.readFileSync('public/ielts-ai-test/academy.js','utf8'),context);
const find=text=>all(root).find(e=>e.textContent===text);
for(const tab of tabs){tab.click();assert.equal(root.attrs['aria-labelledby'],'tab-'+tab.dataset.demo);assert.equal(cta.href,'learning.html#'+tab.dataset.demo);assert.equal(tab.attrs['aria-selected'],'true');assert.equal(tab.tabIndex,0);for(const step of ['02 看懂示範','03 練一次','01 抓出卡點']){find(step).click();assert.equal(find(step).attrs['aria-pressed'],'true')}}
tabs[0].click();find('03 練一次').click();find('Public transport is very important and really useful.').click();assert.ok(all(root).some(e=>e.className==='demo-feedback'&&e.textContent.startsWith('再想一下')));find('An evening bus enables students without a car to attend classes.').click();assert.ok(all(root).some(e=>e.className?.includes('correct')));
tabs[2].click();find('02 看懂示範').click();find('▶ 合成語音試聽').click();assert.equal(speechCalls,1);
tabs[3].onkeydown({key:'Home',preventDefault(){}});assert.equal(tabs[0].attrs['aria-selected'],'true');
context.location={pathname:'/en/ielts-ai-test/'};vm.runInNewContext(fs.readFileSync('public/ielts-ai-test/academy-en.js','utf8'),context);vm.runInNewContext(fs.readFileSync('public/ielts-ai-test/academy.js','utf8'),context);
for(const tab of tabs){tab.click();for(const label of ['01 Identify the gap','02 Understand the model','03 Try it']){find(label).click();assert.ok(!all(root).some(e=>/[\u3400-\u9fff]/.test(e.textContent||'')),'English demo must use reviewed English in every state')}}
const html=fs.readFileSync('public/ielts-ai-test/index.html','utf8');for(const text of ['不收費、不需要密碼','並非 IELTS 官方網站','91023087','NT$3,500','NT$6,000','NT$8,000','https://cdielts.gelielts.com/','教學示例 · 非即時評分'])assert.ok(html.includes(text));assert.ok(!html.includes('app1.js'));assert.ok(!html.includes('simulatePayment'));assert.ok(!fs.readFileSync('public/ielts-ai-test/academy.js','utf8').includes('fetch('));
console.log('PASS: four subject demos, diagnostic/model/retry transitions, evidence-based retry feedback, keyboard tabs, zero-API sample playback, approved prices and safety disclosures');
