(() => {
 'use strict';
 const box=document.querySelector('#bd-price-search'), out=document.querySelector('#bd-hits');
 const status=document.querySelector('#bd-status'), expand=document.querySelector('#bd-expand');
 if(!box||!out||!status||!expand)return;
 const text=el=>el?.textContent.trim().replace(/\s+/g,' ')||'';
 const node=(tag,label,cls)=>{
   const e=document.createElement(tag);
   if(label)e.textContent=label;
   if(cls)e.className=cls;
   return e;
 };
 const compact=s=>s.normalize('NFKC').toLowerCase().replace(/(?:20|my)?(2[567])\s*년(?:식|형)?/g,'my$1')
   .replace(/[\s·-]/g,'').replaceAll('클래스','').replace(/일렉트릭|전기차?/g,'electric')
   .replace(/익스클루시브|익스클루시브형|익스/g,'exclusive').replace(/아방가르드|아방/g,'avantgarde')
   .replaceAll('마이바흐','maybach').replaceAll('에이엠지','amg').replaceAll('쿠페','coupe').replaceAll('é','e').replaceAll('카브리올레','cabriolet');
 const format=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:4});
 const man=won=>format.format(won/10000);
 const amount=won=>{
   const e=node('strong',man(won));
   e.append(node('small','만원'));
   return e;
 };
 const rows=[...document.querySelectorAll('.price-model tr[data-model-year]')].map(tr=>{
   const name=tr.querySelector('.m-main').innerHTML.replace(/<[^>]+>/g,' ').trim().replace(/\s+/g,' ').replace(/ ↗$/,'');
   const year=tr.dataset.modelYear,model=text(tr.querySelector('.m-sub')).replace(year,'').replace(/^\s*·?\s*/,'');
   const msrp=Number(text(tr.querySelector('.c-msrp')).split('원')[0].replaceAll(',',''));
   const listing=tr.dataset.listing,extra=tr.closest('details.bd-reserve')!==null;
   const offers=[...tr.querySelectorAll('.promo-price-option')].map(el=>{
     const label=text(el.querySelector('span')).split(' · ')[0].replace(/^현금 구매$/,'현금');
     const rate=Number(el.dataset.totalRate);
     const discount=Number(tr.dataset.discountKrw)||Math.round(msrp*rate/100);
     return {el,label,rate,discount,price:Number(el.dataset.purchasePrice)};
   });
   const search=compact([name,year,'20'+year.slice(-2),model,tr.dataset.nst||'',text(tr.closest('.price-model').querySelector('h3'))].join(' '));
   return {tr,name,year,model,listing,extra,offers,search,msrp};
 });
 // Keep the source rows as a readable five-column fallback and for the price-book importer.
 function renderRow({tr,year,model,offers,msrp}){
   const title=tr.querySelector('.c-name'), guide=title.querySelector(':scope > a');
   const name=title.querySelector('.m-main');
   name.querySelectorAll('br').forEach(e=>e.replaceWith(' '));
   const head=node('th','','bd-trim');head.scope='row';
   const line=node('div','','bd-model');
   line.append(node('span',year.slice(-2)+'년식','bd-my'),name);
   head.append(line);
   if(model)head.append(node('span',model,'bd-sub'));
   const list=node('div','권장가 ','bd-msrp');
   list.append(amount(msrp));head.append(list);
   if(guide)head.append(guide);
   const note=title.querySelector('.bd-status-note');
   if(note)head.append(note);
   const prices=node('td','','bd-terms');
   const grid=node('div','','bd-pair');
   const links=node('div','','bd-notes');
   const fin=tr.querySelector('.c-fin a');
   const condition=tr.querySelector('.c-real .buy-condition');
   if(!offers.length){
     grid.classList.add('bd-quote');
     grid.append(node('b','개별 견적'),node('span',year==='MY25'?'차량별 조건을 확인해 주세요.':'1월 적용 조건을 확인해 주세요.'));
     if(fin)grid.append(fin);
   }else{
     for(const {el,label,rate,discount,price} of offers){
       const cap=node('div','','bd-method');
       cap.append(node('span',label));
       if(rate)cap.append(node('b',rate+'%'));
       const flag=label==='벤츠파이낸셜'||/^(장기렌트|운용리스|할부)/.test(label);
       el.className='bd-option'+(flag?' bd-financed':'');
       el.replaceChildren(cap,amount(price));
       if(discount){
         const saving=node('div',man(discount)+'만원 할인','bd-save');
         el.append(saving);
       }else el.append(node('div','별도 할인 확인','bd-save'));
       grid.append(el);
     }
     if(offers.length===1 && fin){
       const inquiry=node('div','','bd-inquiry');
       inquiry.append(node('span',fin.hash==='#nov-lease'?'장기렌트':'금융 이용'));
       fin.textContent=fin.hash==='#nov-lease'?'상품별 상담 ↗':'금리·조건 보기 ↗';
       inquiry.append(fin);grid.append(inquiry);
     }
     if(offers.length===3)grid.classList.add('bd-three');
     if(offers[0].label==='대상 재구매'){
       const intro=node('p','고객별 혜택 중 한 가지 적용','bd-only');
       prices.append(intro);
       if(fin){fin.textContent='재구매 금융 · 24개월 무이자 조건 ↗';links.append(fin)}
     }
     if(condition)links.prepend(condition);
   }
   prices.append(grid);
   if(links.childNodes.length)prices.append(links);
   tr.replaceChildren(head,prices);
 }
 for(const table of document.querySelectorAll('.price-model .price-table')){
   const items=rows.filter(r=>table.contains(r.tr));
   if(!items.length||!items.every(r=>r.msrp>0&&r.offers.every(o=>o.price>0)))continue;
   const caption=node('caption',text(table.closest('.price-model').querySelector('h3'))+' 구매 조건');
   table.className='bd-compare';
   table.parentElement.className='bd-compare-wrap';
   table.querySelectorAll('colgroup,thead,.grp').forEach(el=>el.remove());
   const columns=node('colgroup');columns.append(node('col'),node('col'));
   table.prepend(caption,columns);
   items.forEach(renderRow);
 }
 function show(){
   const term=box.value.trim();
   const parts=term.replace(/([a-zA-Z])\s+(?=\d{2,3})/g,'$1').replace(/(2[567])\s+년/g,'$1년')
     .split(/\s+/).map(compact).filter(Boolean);
   out.replaceChildren();status.textContent='';expand.hidden=true;
   if(!term)return;
   const matches=rows.filter(r=>parts.every(part=>{
     if(/^my2[567]$/.test(part))return r.year.toLowerCase()===part;
     if(/^(a|c|e|g|s|v|cla|cle|gla|glb|glc|gle|gls|gt|sl|eqa|eqb|eqe|eqs)(\d{2,3})?$/.test(part)){
       const car=compact(r.name).replace(/^(mercedes(benz|amg|maybach)|maybach|amg)/,'');
       const tail=car.slice(part.length);
       return car.startsWith(part)&&(/\d$/.test(part)?/^(4matic|\D|$)/.test(tail):/^\d/.test(tail));
     }
     return r.search.includes(part);
   }));
   const first=matches.filter(r=>!r.extra), other=matches.filter(r=>r.extra);
   const explicit=parts.some(q=>/(my2[56]|202[56]|^\d{8}kr)/.test(q));
   const all=explicit||expand.getAttribute('aria-expanded')==='true';
   expand.hidden=explicit||!other.length;
   expand.textContent=all?'참고 가격 접기':'참고 가격 '+other.length+'개 더 보기';
   status.textContent=!matches.length?'일치하는 차종이 없습니다. E 300, GLC처럼 입력해 주세요.':
     first.length?first.length+'개 구성'+(all&&other.length?' · 참고 가격 '+other.length+'개':'')+' · 선택하면 세부 조건이 열립니다.':
     all?'참고 가격입니다. 재고를 별도로 확인해 주세요.':'현재 기본 목록에 없습니다. 이전 연식의 참고 가격을 확인하세요.';
   for(const {tr,name,year,model,offers,extra,listing,msrp} of all?[...first,...other]:first){
     const a=node('a','');a.href='#'+tr.id;
     const left=node('div','');
     left.append(node('small',year.slice(-2)+'년식'+(extra?' · 참고 가격':'')),node('strong',name));
     if(model)left.append(node('small',model));
     if(extra)left.append(node('small',listing==='absent'?'12월 31일 재고표 미등재':'재고 별도 확인'));
     const right=node('div','');
     if(offers.length)for(const opt of offers){
       right.append(node('small',opt.label+(opt.rate?' · '+opt.rate+'%':opt.discount?' · '+man(opt.discount)+'만원 할인':'')),node('strong',man(opt.price)+'만원'));
     }else right.append(node('small','권장가'),node('strong',man(msrp)+'만원'),node('small','개별 견적'));
     a.append(left,right);out.append(a);
   }
 }
 function reveal(){
   const target=document.getElementById(location.hash.slice(1));
   if(!target?.matches('tr[data-model-year]'))return;
   const d=target.closest('details');if(d)d.open=true;
   requestAnimationFrame(()=>target.scrollIntoView({block:'center',behavior:'instant'}));
 }
 addEventListener('hashchange',reveal);
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(a&&a.hash===location.hash&&document.getElementById(a.hash.slice(1))?.matches('tr[data-model-year]')){
     e.preventDefault();reveal();
   }
 });
 const reset=()=>{expand.setAttribute('aria-expanded','false');show()};
 expand.onclick=()=>{expand.setAttribute('aria-expanded',String(expand.getAttribute('aria-expanded')!=='true'));show()};
 box.addEventListener('input',reset);
 document.querySelectorAll('#bd-finder nav button').forEach(b=>b.onclick=()=>{box.value=b.textContent;reset();box.focus()});
 reset();if(location.hash)reveal();
 const scope=document.querySelector('#bd-scope');
 // Public inventory lacks trim codes. Never silently promote an edition by name alone.
 if(scope)fetch('latest_stock.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(data=>{
   if(data?.schema==='customer_availability_v2'&&/^\d{4}-\d{2}-\d{2}$/.test(data.date)&&data.date>scope.dataset.stockDate){
     scope.querySelector('span').textContent='26년식 분류는 12월 31일 기준입니다. '+Number(data.date.slice(5,7))+'월 '+Number(data.date.slice(8))+'일 새 재고표에서 입고 여부를 확인하세요.';
   }
 }).catch(()=>{});
})();
