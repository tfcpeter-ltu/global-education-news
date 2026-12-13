(function(){
  const area = document.querySelector('.reader-search');
  const input = area.querySelector('input');
  const list = area.querySelector('ol');
  const more = area.querySelector('.reader-more');
  const normalize = (s) => s.normalize('NFKC').toLowerCase().replaceAll('臺','台');
  let results = [], offset=0;
  function append(){
    for(const [path,title,summary] of results.slice(offset,offset+20)){
      const li=document.createElement('li'), link=document.createElement('a'), p=document.createElement('p');
      link.href=path; link.textContent=title; p.textContent=summary;
      li.append(link,p); list.append(li);
    }
    offset+=20; more.hidden=offset>=results.length;
  }
  more.onclick=append;
  input.value=new URLSearchParams(location.search).get('q') || '';
  area.querySelector('form') .onsubmit=e=>{
    e.preventDefault();
    const url=new URL(location.href); url.searchParams.set('q',input.value); history.replaceState(null,'',url);
  };
  const prefix=location.pathname.replace(/\/search\/?$/, '');
  fetch(prefix+'/reader-index.json').then(r=>r.json()).then((rows)=>{
    function render(){
      const terms=normalize(input.value.trim()).split(/\s+/).filter(Boolean);
      results=terms.length?rows.filter(([path,title,desc])=>terms.every(t=>normalize(title+' '+desc+' '+path).includes(t)))
        .sort((a,b)=>Number(normalize(b[1]).includes(terms[0]))-Number(normalize(a[1]).includes(terms[0]))):[];
      area.querySelector('#matches') .textContent=String(results.length);
      list.replaceChildren(); offset=0; append();
    }
    input.oninput=render; render();
  }).catch(()=>{area.querySelector('#search-error') .hidden=false});
})();
