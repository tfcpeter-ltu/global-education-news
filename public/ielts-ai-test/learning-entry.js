/* Retire the old formula-based demo routes from the public learning flow. */
(function(){
  const routes={dashboard:'progress',library:'reading',studyplan:'notebook',writing:'writing',speaking:'speaking',notebook:'notebook',testcenter:'reading'};
  const oldGo=window.go;window.go=function(page){if(routes[page]){location.href='learning.html#'+routes[page];return}oldGo(page)};
  window.startModule=window.startFullMock=window.randomFullMock=window.startFreeMini=()=>{location.href='learning.html#reading'};
  window.analyseWriting=()=>{location.href='learning.html#writing'};
  window.analyseSpeaking=()=>{location.href='learning.html#speaking'};
  window.simulatePayment=()=>{window.toast('會員付款尚未開放，這個按鈕不會收款或開通會員。')};
})();
