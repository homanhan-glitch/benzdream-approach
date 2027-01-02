(() => {
'use strict';
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>Array.from(p.querySelectorAll(s));
const cars=window.BDCars, keys=Object.keys(cars), slug=document.body.dataset.car, params=new URLSearchParams(location.search);
const ask='BenzDream_Consult.html?', price='BenzDream_PriceAndPromotion_2026.html?', stock='BenzDream_Stock.html?model=';
const norm=x=>String(x).normalize('NFC').toLowerCase().replace(/[\s·.-]/g,'').replace(/일렉트릭|electric/g,'전기');
const won=n=>n?(n%10000===0?(n/10000).toLocaleString('ko-KR')+'만 원':n.toLocaleString('ko-KR')+'원'):'가격 확인 필요';
const menu=$('.z-burger'), drop=$('#z-menu');
function openMenu(on){drop.hidden=!on;menu.setAttribute('aria-expanded',on)}
menu.onclick=()=>openMenu(drop.hidden);
document.addEventListener('click',e=>{if(!menu.contains(e.target)&&(!drop.contains(e.target)||e.target.closest('a')))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drop.hidden){openMenu(false);menu.focus()}});
const v=$('.z-film video');
if(v){
 const toggle=$('.z-pause'), small=matchMedia('(max-width:680px)');
 function setup(play){v.muted=true;v.src='assets/salon/'+(small.matches?'tall':'wide')+'.mp4';if(play)v.play().catch(sync)}
 function sync(){toggle.textContent=v.paused?'▶':'Ⅱ';toggle.setAttribute('aria-label',v.paused?'영상 재생':'영상 일시 정지')}
 v.onplaying=()=>{v.style.opacity=1;sync()};v.onpause=sync;
 toggle.onclick=()=>v.paused?v.play().catch(sync):v.pause();
 small.onchange=()=>setup(!v.paused);setup(!matchMedia('(prefers-reduced-motion:reduce)').matches&&!navigator.connection?.saveData);
 const rail=$('.z-rail');$$('.z-arrows button').forEach((b,i)=>b.onclick=()=>rail.scrollBy({left:(i?1:-1)*((rail.firstElementChild?.clientWidth||260)+20),behavior:'smooth'}));
}
if($('#z-find')){
 const inp=$('#z-find');inp.value=params.get('q')||'';
 function filter(){
  const tokens=inp.value.trim().split(/\s+/).map(norm);
  for(const f of $$('.z-family')){
   let n=0;for(const a of $$('a',f)){const g=cars[a.dataset.key];const hay=norm([a.textContent,g.name,g.q,g.cat,...g.trims.map(t=>t.name)].join(' '));a.hidden=!tokens.every(w=>hay.includes(w));if(!a.hidden)n++}
   f.hidden=!n;
  }
  $('#z-no').hidden=!!$('.z-family:not([hidden])');
 }
 inp.oninput=filter;$('#z-no button').onclick=()=>{inp.value='';filter();inp.focus()};filter();
}
function trims(g,all=false){
 const list=g.trims.slice();
 if(!list.length||all)g.archive.forEach(t=>list.push({...t,id:'archive-'+t.code,archive:true,plans:[]}));
 return list;
}
function options(el,arr,val){el.replaceChildren(...arr.map(([k,n])=>new Option(n,k)));if(arr.some(a=>String(a[0])===String(val)))el.value=val}
function query(key,t,plan=-1){
 const q=new URLSearchParams({model:key});if(t){q.set('trim',t.id);q.set('plan',plan)}return q.toString();
}
let stockFeed;
const stockKey=n=>norm(n).replace(/mercedes|airmatic®?/g,'').replace(/é/g,'e').replace(/^(maybachs(?:580|680))4matic$/,'$1');
function displayStock(box,t){
 const name=stockKey;
 const y=t.year.replace('MY','20');
 const notice=t.apply?'이 모델은 계약 후 배정 신청이 필요합니다. 배정 여부와 일정은 별도 확인됩니다.':'실제 배정과 인도 일정은 계약 전에 다시 확인해 주세요.';
 box.innerHTML='<h3>전국 재고</h3><p></p><div class="z-sw"></div><p class="z-note"></p>';
 $('.z-note',box).textContent=notice;
 const state=$('p',box);state.textContent='색상 확인 중';
 const label=s=>s.replace(/^(ARTICO 가죽|아티코 인조 가죽|천연 가죽|가죽),? /,'');
 function fill(feed){
  let pairs=[],stamp=feed?.date||'',jan=window.BDDelivery,scope='전국 재고';
  const excluded=(feed?.availability_overrides||[]).some(r=>r.year===y&&r.status==='unavailable'&&r.model_pattern==='^E 200(?: |$)'&&/^E 200\b/.test(t.name));
  const recent=jan?.rows?.filter(a=>a[1]===y&&a[2]===t.list&&name(a[0])===name(t.stockname));
  if(!excluded&&jan&&(!stamp||stamp<jan.date)&&recent?.length){
   stamp=jan.date;scope='1월 출고 가능일 기준 · 예정 포함';pairs=recent.map(a=>a.slice(3).join('|'));
  }else if(!excluded&&feed&&(!jan||stamp>=jan.date)){
   const hits=Object.entries(feed.models).filter(([n])=>name(n)===name(t.stockname));if(hits.length===1){
    pairs=Object.entries(hits[0][1].year_groups?.[y]?.colors||{}).filter(([,v])=>v?.available===true||Number(v?.total??v)>0).map(([k])=>k);
   }
  }
  if(!excluded&&jan&&stamp<jan.date){stamp=jan.date;scope='1월 출고 가능일 기준'}
  state.textContent=(stamp?stamp.replaceAll('-','.')+' 기준 · ':'')+(pairs.length?scope+' · 외장 / 실내':excluded?'안내 가능한 재고 없음':'해당 연식은 출고 가능 일정과 색상을 개별 확인해 주세요.');
  if(t.badge&&pairs.length)state.textContent+=' 동일 연식·모델 통합 조회입니다.';
  const byPaint=new Map();
  for(const s of pairs){const [a,b]=s.split('|');if(!a||!b)continue;if(!byPaint.has(a))byPaint.set(a,new Set());byPaint.get(a).add(label(b))}
  for(const [a,list]of byPaint){const r=document.createElement('div');r.innerHTML='<b></b><span></span>';r.firstChild.textContent=a;r.lastChild.textContent=Array.from(list).join(' · ');$('.z-sw',box).append(r)}
 }
 stockFeed??=fetch('latest_stock.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
 stockFeed.then(fill).catch(()=>{state.textContent='재고를 불러오지 못했습니다. 상담 시 확인해 드립니다.'})
}
function pack(key,t,choice,btns){
 const p=$('#z-pack');p.replaceChildren();if(!t||t.archive)return;
 p.innerHTML='<div class="z-spec z-panel"><h3>주요 사양</h3><dl></dl></div><div class="z-stockbox z-panel"></div><section class="z-est z-panel" id="z-est"><div><h3>내 조건으로 계산하기</h3><label>구매 방식<select id="z-way"></select></label><label id="z-add" hidden><input type="checkbox"> 기존 E 300 미만 벤츠를 인증중고차로 매각</label><p class="z-note" id="z-elig"></p><div class="z-fields"></div></div><div class="z-total"><span>예상 차량 가격</span><strong></strong><div class="z-results" aria-live="polite"></div><p class="z-note"></p><a class="z-btn">이 조건으로 상담 신청</a></div></section>';
 const spec=$('.z-spec',p);
 for(const [k,v]of t.items||[]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;$('dl',spec).append(dt,dd)}
 if(t.standard?.length){const d=document.createElement('details');d.innerHTML='<summary>기본 장비 더 보기</summary><p></p>';$('p',d).textContent=t.standard.join(' · ');spec.append(d)}
 if(!t.items?.length&&!t.standard?.length){const a=document.createElement('p');a.textContent='이 트림은 상세 사양을 별도로 확인해 드립니다. 연식과 생산 시기에 따라 장비가 달라질 수 있습니다.';spec.append(a)}
 if(t.ref||(!t.items?.length&&!t.standard?.length)){const a=document.createElement('a');a.className='z-btn z-light';a.href=t.ref||ask+query(key,t)+'&purpose=spec';a.textContent=t.ref?'해당 모델 상세 사양 보기':'이 트림 사양 문의';spec.append(a)}
 displayStock($('.z-stockbox',p),t);
 const plans=t.plans,way=$('#z-way'),more=$('#z-add'),check=$('input',more),fields=$('.z-fields',p),total=$('.z-total',p),results=$('.z-results',p);
 const cash=plans.findIndex(r=>/^현금( 구매)?$/.test(r[0])),lease=plans.findIndex(r=>/운용리스/.test(r[0]));
 const modes=plans.map((r,i)=>[String(i),r[0]]);if(!modes.length)modes.push(['-1','권장가 기준']);
 if(cash>=0)modes.push(['card','신한카드 할부']);modes.push(['lease','운용리스 비교']);
 options(way,modes,String(choice));if(way.value==='-1'&&plans.length)way.selectedIndex=0;
 const field=(id,n,value,limit)=>'<label>'+n+'<input id="'+id+'" type="number" min="0" max="'+limit+'" step="1" inputmode="numeric" placeholder="직접 입력" value="'+value+'"></label>';
 const term=months=>'<label>이용 기간<select id="z-months">'+months.map(v=>'<option value="'+v+'" '+(v===48?'selected':'')+'>'+v+'개월</option>').join('')+'</select></label>';
 const card=()=>way.value==='card',leasing=()=>way.value==='lease';
 function reset(keep=false){
  more.hidden=!(/^nov-model-(28|35|36)$/.test(t.id)&&Number(way.value)===cash&&cash>=0);
  check.checked=keep&&!more.hidden&&params.get('trade')==='1';
  fields.innerHTML=card()?field('z-paid','선납액 (만 원)',Math.max(0,Math.ceil(plans[cash][1]/10000)-20000),Math.floor(plans[cash][1]/10000)-100)+term([12,24,36,48,60]):leasing()?term([36,48,60])+'<label>연간 약정거리<select id="z-km"><option>1만 km</option><option selected>2만 km</option><option>3만 km</option></select></label>'+field('z-dep','반환 보증금 (만 원)',0,99999)+field('z-pre','선납금 (만 원)',0,99999)+field('z-auto','오토멤버스 월액 (원)','',99999999)+field('z-mbf','벤츠파이낸셜 월액 (원)','',99999999)+field('z-buyout','동일 만기 인수가 (만 원)','',99999):'';
  compute()
 }
 const num=v=>Math.round(v).toLocaleString('ko-KR')+'원';
 function compute(){
  const idx=card()?cash:leasing()?lease:Number(way.value),offer=plans[idx],extra=check.checked&&!more.hidden?Math.round(t.list*.07):0;
  const base=leasing()&&idx<0?t.list:(offer?.[1]||t.list);
  const value=extra?Math.floor((t.list-Math.round(t.list*offer[2]/100)-extra)/10000)*10000:base;
  const q=new URLSearchParams(query(key,t,idx));if(extra)q.set('trade','1');
  const get=s=>Number($('#z-'+s,fields)?.value||0),months=get('months');
  let text='',fine='차량 가격 기준입니다. 취득세·등록비·보험료와 금융 비용은 별도입니다.';
  $('span',total).textContent=leasing()?'비교 기준 차량가':card()?'현금 구매 기준 차량가':'예상 차량 가격';
  $('strong',total).textContent=won(value);results.replaceChildren();
  const line=(a,b)=>{const r=document.createElement('div');r.innerHTML='<span></span><b></b>';r.firstChild.textContent=a;r.lastChild.textContent=b;results.append(r)};
  if(value<t.list)line('권장가 대비 할인',num(t.list-value));
  $('#z-elig').textContent=!more.hidden?'본인·배우자의 대상 차량을 3개월 이상 보유하고 동일 파트너사에 매각하는 경우의 예시입니다. 6년 미만·15만 km 미만, 기존 E 300 제외. 1월 내 대상 거래와 출고 요건을 모두 확인해야 합니다.':leasing()?'같은 기간·거리·보증금·선납금 기준 견적서의 월액을 입력하세요. 조건을 바꾸면 새 견적서가 필요합니다.':card()?'벤츠파이낸셜 전용 할인과 중복하지 않습니다. 할부 원금 100만~2억 원, 개인 한도와 승인 조건에 따라 달라집니다.':'선택한 한 가지 조건만 적용합니다. 자격과 중복 제한은 구매 조건 비교에서 확인하세요.';
  if(extra)line('포함된 교체 혜택',num(extra));
  const valid=$$('input',fields).every(a=>a.validity.valid);
  if(card()){
   const amount=value-get('paid')*10000,rate=({12:4.3,24:4.4,36:4.5,48:4.6,60:4.7})[months];
   if(valid&&amount>=1e6&&amount<=2e8){
    const cost=amount*(months+1)*rate/2400;
    line(months+'개월 · 연 '+rate+'%',num(amount));line('월평균 납부 예상',num((amount+cost)/months));line('예상 수수료 합계',num(cost));line('선납 포함 예상 총액',num(value+cost));
    text='신한카드 '+months+'개월, 선납 '+get('paid')+'만 원 조건도 확인 부탁드립니다.';
   }else line('선납액을 확인하세요','원금 100만~2억 원');
   fine='2027.1.2 신한카드 확인 금리. 원금균등, 매달 1년의 1/12로 계산한 비교 예시입니다. 실제 수수료는 결제일에 따라 일할 계산됩니다. 카드 혜택·등록비 별도.';
  }
  if(leasing()){
   const dep=get('dep'),pre=get('pre'),buy=get('buyout');let cnt=0;
   for(const [id,n]of [['auto','오토멤버스'],['mbf','벤츠파이낸셜']]){
    const m=get(id);if(!m||!valid)continue;cnt++;
    const cost=pre*1e4+m*months;
    line(n+' 반납 시',num(cost));if(buy)line(n+' 인수 시',num(cost+buy*1e4));
   }
   if(!cnt)line('월 납입액',valid?'동일 조건 견적 요청 가능':'입력값 확인 필요');
   if(cnt===2)line('기간 전체 차액',num(Math.abs(get('auto')-get('mbf'))*months));
   fine='월 납입액은 금융사 확인 후 안내합니다. 보증금 전액 반환 가정, 선납금 포함. 인수 취득세·수수료·초과 주행료 등 별도입니다.';
   if(valid)text='운용리스 '+months+'개월, 연 '+$('#z-km').value.replace(' km',' 킬로미터')+', 보증금 '+dep+'만 원, 선납금 '+pre+'만 원 비교 부탁드립니다.';
  }
  $('.z-note',total).textContent=fine;
  btns[0].href=price+q+'#calc';if(text)q.set('calc',text);
  for(const a of [btns[1],$('a',total),...$$('.z-context')])a.href=ask+q;
 }
 way.onchange=()=>reset(false);check.onchange=compute;fields.oninput=e=>{if(leasing()&&!['z-auto','z-mbf','z-buyout'].includes(e.target.id))for(const a of $$('#z-auto,#z-mbf,#z-buyout',fields))a.value='';compute()};reset(true)
}

function choose(container,key,full){
 const g=cars[key],ts=trims(g,full);
 container.innerHTML='<label>연식·트림<select></select></label><div class="z-numbers"></div><div class="z-fine"></div><div class="z-actions"><a class="z-btn"></a><a class="z-btn z-light">상담 신청</a></div><div class="z-extras"></div>';
 const sel=$('select',container),nums=$('.z-numbers',container),btns=$$('.z-actions a',container);
 options(sel,ts.map(t=>[t.id,(t.archive?'이전 자료 · ':'')+t.year+' '+t.name]),params.get('trim'));
 sel.parentElement.hidden=!ts.length;
 const native=$$('#trims [data-trim]');
 function update(sync=true){
  const t=ts.find(t=>t.id===sel.value),current=t&&!t.archive,plans=current?t.plans:[],choice=params.get('trim')===t?.id?params.get('plan')??-1:-1;
  const q=query(key,t,choice),path=g.href+'?'+q;
  if(g.older&&t){
   const pics=container.closest('.z-detail,.z-modal'),historic=t.year!=='MY27',img=$('#z-image,.z-preview img',pics);
   if(img)img.src=historic?g.older:(key==='gls'&&t.name.includes('AMG')?'assets/gle-gls-my27/gls-amg-front-20261104.jpg':g.pic);
   const thumbs=$('.z-thumbs',pics);if(thumbs)thumbs.hidden=true;
  }
  if(full&&sync&&t){
   const trigger=native.find(b=>b.dataset.trim===t.code);
   if(trigger&&trigger.getAttribute('aria-pressed')!=='true')trigger.click();
   const old=$('.z-history');if(old){old.open=!!trigger;$('#z-year').hidden=!!trigger;$('.z-jump').hidden=!trigger}
  }
  nums.replaceChildren();
  function money(n,val){let el=document.createElement('div');el.innerHTML='<span></span><strong></strong>';el.firstChild.textContent=n;el.lastChild.textContent=won(val);nums.append(el)}
  if(t)money(current?'권장소비자가격':'해당 연식 권장가',t.list);
  for(const [n,val]of plans)if(!/재구매|타 브랜드|권장가/.test(n)&&val!==t.list)money(n,val);
  $('.z-fine',container).textContent=current?'1월 기준 · 개별 조건은 가격표에서 확인하세요. 금융 이자, 등록비와 보험료는 별도입니다.':'이전 연식 참고 자료입니다. 현재 주문 및 배정 가능 여부는 문의해 주세요.';
  btns[0].href=!full?path:current?price+q+'#calc':'BenzDream_Models.html';
  btns[0].textContent=!full?'상세 가이드':current?'구매 조건 비교':'다른 모델 보기';
  btns[1].href=ask+q;
  if(full){$$('.z-context').forEach(a=>a.href=ask+q);for(const row of $$('.z-row'))row.setAttribute('aria-current',row.dataset.code===t?.id?'true':'false');if($('#z-pack'))pack(key,t,choice,btns)}
  const ex=$('.z-extras',container);ex.replaceChildren();
  if(current){const a=document.createElement('a');a.href=stock+encodeURIComponent(t.name.split(' 4MATIC')[0].replace(/ electric$/i,''));a.textContent='전국 재고 확인';ex.append(a)}
  const b=document.createElement('a');b.href=ask+q+'&purpose=drive';b.textContent='시승 문의';ex.append(b);
 }
 sel.onchange=()=>{if(full){params.set('trim',sel.value);params.delete('plan');params.delete('trade');history.replaceState(null,'','?'+params+'#z-selected')}update()};update();
 if(full)for(const a of $$('.z-row'))a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();sel.value=a.dataset.code;sel.onchange();$('#z-selected').scrollIntoView();sel.focus({preventScroll:true})};

 if(full&&native.length)new MutationObserver(()=>{
  const act=native.find(t=>t.getAttribute('aria-pressed')==='true');
  const t=ts.find(i=>i.code===act?.dataset.trim);
  if(t&&t.id!==sel.value&&(!g.older||$('.z-history').open)){sel.value=t.id;update(false)}
 }).observe($('#trims'),{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
}
if($('#z-choice'))choose($('#z-choice'),slug,true);
$$('.z-thumbs button').forEach(b=>b.onclick=()=>{$('#z-image').src=$('img',b).src;$$('.z-thumbs button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
$$('.z-jump a[href^="#"]').forEach(a=>a.onclick=()=>{const d=$(a.hash)?.closest('details');if(d)d.open=true});
if(location.hash){const d=document.getElementById(location.hash.slice(1))?.closest('details');if(d)d.open=true}
$$('[data-preview]').forEach(b=>b.onclick=()=>{
 const d=document.createElement('dialog'),key=b.dataset.preview,g=cars[key];d.className='z-modal';
 d.innerHTML='<button type="button" aria-label="닫기" class="z-close">×</button><div class="z-preview"></div><div class="z-buy"><h2></h2><div></div></div>';
 $('.z-preview',d).append($('a>div',b.closest('.z-tile')).cloneNode(true));$('h2',d).textContent=g.name;
 document.body.append(d);choose($('.z-buy>div',d),key,false);$('.z-close',d).onclick=()=>d.close();d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};d.showModal()
});
if($('#z-model')){
 const model=$('#z-model'),trim=$('#z-trim'),method=$('#z-method'),time=$('#z-time'),msg=$('#z-message'),cover=$('#z-cover');
 const picked=keys.includes(params.get('model'))?params.get('model'):keys.find(k=>cars[k].trims.some(t=>t.id===params.get('trim')))||'';
 options(model,[['','차종 선택 상담'],...keys.sort((a,b)=>cars[a].name.localeCompare(cars[b].name,'ko')).map(k=>[k,cars[k].name])],picked);
 const radios=$$('.z-purpose input');(radios.find(i=>i.value===params.get('purpose'))||radios[0]).checked=true;
 let ts=[],t,previous='';
 function changeModel(init){
  const g=cars[model.value];ts=g?trims(g,init&&params.get('trim')?.startsWith('archive-')):[];
  options(trim,[['','트림을 추천받고 싶어요'],...ts.map(t=>[t.id,t.year+' '+t.name+(t.archive?' (이전 자료)':'')])],init?params.get('trim'):'');
  trim.disabled=!ts.length;cover.src=g?.pic||'assets/salon/wide.webp';cover.alt=g?.name||'강남대로 전시장';changeTrim(init);
 }
 function changeTrim(init){
  t=ts.find(x=>x.id===trim.value);
  const g=cars[model.value];if(g?.older)cover.src=t&&t.year!=='MY27'?g.older:g.pic;
  options(method,[['-1','구매 방식 비교 상담'],...(t?.plans||[]).map((a,i)=>[i,a[0]])],init?params.get('plan'):'-1');
  method.disabled=!t?.plans.length;compose()
 }
 function compose(){
  const g=cars[model.value],n=t?t.year+' '+t.name:g?.name||'벤츠 신차',offer=t?.plans[Number(method.value)];
  const trade=params.get('trade')==='1'&&params.get('trim')===t?.id&&/^nov-model-(28|35|36)$/.test(trim.value)&&offer?.[0]==='현금 구매';
  $('#z-guide').href=g?g.href+'?'+query(model.value,t,method.value):'BenzDream_Models.html';
  $('#z-summary').textContent=n;$('#z-caption').textContent=trade?'인증중고차 매각 조건 확인 요청':offer?offer[0]+' 기준 차량가 '+won(offer[1])+' · 적용 조건 별도 확인':t&&!t.archive?'권장소비자가격 '+won(t.list):'한호만 차장에게 직접 문의하세요.';
  const intent={quote:'구매 견적을 받고 싶습니다.',stock:'배정 가능한 색상과 출고 일정이 궁금합니다.',drive:'시승 가능한 날짜를 알려주세요.',spec:'트림별 기본 사양 차이가 궁금합니다.'}[$('.z-purpose input:checked').value];
  const plus=window.BDJan&&t&&!t.archive&&params.get('trim')===t.id&&params.get('plan')===method.value
    ?window.BDJan.compute(t.id,t.year,t.list,(offer?.[0]||'').replace(/^현금 구매$/,'현금'),window.BDJan.getParams(params)):null;
  const extraNames=plus?.items.map(o=>o.name+' '+o.rate+'%').join(' · ');
  if(extraNames){
   const discount=offer?.[2]?Math.round(t.list*offer[2]/100):t.list-(offer?.[1]||t.list);
   const final=Math.floor((t.list-discount-plus.total)/10000)*10000;
   $('#z-caption').textContent=(offer?.[0]||'권장가')+' · '+extraNames+' 적용 예상가 '+won(final)+' · 자격 확인 필요';
  }
  const calc=params.get('trim')===t?.id&&params.get('plan')===method.value&&/^(?:신한카드 (?:12|24|36|48|60)개월, 선납 \d{1,5}만 원 조건도 확인 부탁드립니다|운용리스 (?:36|48|60)개월, 연 [123]만 킬로미터, 보증금 \d{1,5}만 원, 선납금 \d{1,5}만 원 비교 부탁드립니다)\.$/.test(params.get('calc')||'')?' '+params.get('calc'):'';
  const line='한호만 차장님, '+n+(t?.archive?' (이전 연식 참고)':'')+' '+intent+(offer?' '+offer[0]+' 조건을 확인해 주세요.':'')+(extraNames?' '+extraNames+' 적용 여부도 확인 부탁드립니다.':trade?' 인증중고차 매각 대상 여부도 확인 부탁드립니다.':'') +calc+(time.value?' 구매 희망 시기는 '+time.value+'입니다.':'');
  if(!previous||msg.value===previous)msg.value=line;
  else if(msg.value.startsWith(previous))msg.value=line+msg.value.slice(previous.length);
  else $('#z-copy').textContent='직접 수정한 문장은 유지했습니다. 전송 전에 선택한 조건을 확인해 주세요.';
  previous=line;msg.oninput();
 }
 msg.oninput=()=>{$('#z-sms').href='sms:01021823479?body='+encodeURIComponent(msg.value)};
 $('#z-kakao').onclick=async()=>{const status=$('#z-copy');try{await navigator.clipboard.writeText(msg.value);status.textContent='복사했습니다. 카카오톡에 붙여 넣어 보내세요.'}catch{msg.focus();msg.select();status.textContent='문장을 직접 복사해 카카오톡에 붙여 넣어 주세요.'}};
 model.onchange=()=>changeModel(false);trim.onchange=()=>changeTrim(false);method.onchange=time.onchange=compose;radios.forEach(i=>i.onchange=compose);changeModel(true)
}
if($('#listing')&&$('#searchInput')){
 function connect(){
 for(const card of $$('#listing .model-card:not([data-linked])')){
  const name=$('.model-name',card)?.textContent.trim();if(!name)continue;
  const inJan=$('#z-scope')?.value==='jan'&&!$('#z-scope').parentElement.hidden;
  const rows=window.BDDelivery?.rows?.filter(r=>stockKey(r[0])===stockKey(name))||[];
  const match=keys.flatMap(k=>cars[k].trims.map(t=>[k,t])).filter(([k,t])=>stockKey(t.stockname)===stockKey(name)&&(!inJan||rows.some(r=>r[1]===t.year.replace('MY','20')&&r[2]===t.list)));
  const k=match[0]?.[0];if(!k||!match.every(m=>m[0]===k))continue;
  card.dataset.linked='1';let a=document.createElement('a');a.className='z-stock-link';a.textContent='이 모델 출고 상담';a.href=ask+query(k,match.length===1?match[0][1]:null)+'&purpose=stock';card.append(a);
 }}
 new MutationObserver(connect).observe($('#listing'),{childList:true});connect()
}
})();
