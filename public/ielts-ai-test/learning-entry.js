/* Retire the old formula-based demo routes from the public learning flow. */
(function(){
  const routes={dashboard:'progress',library:'reading',studyplan:'notebook',writing:'writing',speaking:'speaking',notebook:'notebook',testcenter:'reading'};
  const oldGo=window.go;window.go=function(page){if(routes[page]){location.href='learning.html#'+routes[page];return}oldGo(page)};
  window.startModule=window.startFullMock=window.randomFullMock=window.startFreeMini=()=>{location.href='learning.html#reading'};
  window.analyseWriting=()=>{location.href='learning.html#writing'};
  window.analyseSpeaking=()=>{location.href='learning.html#speaking'};
  window.openCheckout=function(months){const p=window.BandLabPlanCatalog.getPlan(months);if(!p)return;const content=document.getElementById('checkoutContent');content.replaceChildren();const h=document.createElement('h3');h.textContent=p.months+' 個月 · NT$'+p.price.toLocaleString('zh-TW');content.append(h);const explanation=document.createElement('p');explanation.textContent='一次付款，使用 '+p.days+' 天，不自動續扣。正式商店連線尚未完成，目前不成立訂單、不收款或開通付費會員。雲端 AI 與本機教學工作台可先免費使用。';content.append(explanation);const a=document.createElement('a');a.href='learning.html';a.className='btn dark';a.textContent='先體驗四科教學與弱點重練 ↗';content.append(a);document.getElementById('checkoutModal').classList.add('show');};
  window.simulatePayment=()=>{window.toast('會員付款尚未開放，這個按鈕不會收款或開通會員。')};
})();
