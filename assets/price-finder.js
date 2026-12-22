(() => {
 const box=document.querySelector('#bd-price-search'), out=document.querySelector('#bd-hits');
 if(!box||!out)return;
 const compact=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'').replaceAll('클래스','').replaceAll('일렉트릭','electric').replaceAll('전기차','electric').replaceAll('전기','electric');
 const rows=[...document.querySelectorAll('.price-model tr[data-model-year]')].map(tr=>{
   const read=sel=>tr.querySelector(sel)?.textContent.trim().replace(/\s+/g,' ')||'';
   const name=tr.querySelector('.m-main').innerHTML.replace(/<[^>]+>/g,' ').trim(),year=tr.dataset.modelYear,model=read('.m-sub');
   return {tr,name,year,model,search:compact([name,year,model,tr.closest('.price-model').querySelector('h3').textContent].join(' '))};
 });
 const status=document.querySelector('#bd-status');
 const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
 function show(){
  const term=box.value.trim(), parts=term.replace(/([a-zA-Z])\s+(?=\d{3})/g,'$1').split(/\s+/).map(compact).filter(Boolean);
  out.replaceChildren();status.textContent='';
  if(!term)return;
  const list=rows.filter(r=>parts.every(part=>/^[a-z]+\d{3}$/.test(part)?new RegExp('(^|[^a-z])'+part+'(?=4matic|[^0-9]|$)').test(compact(r.name).replace(/^mercedes(benz|amg)/,'')):r.search.includes(part)));
  status.textContent=list.length?list.length+'개 트림 · 차종을 누르면 세부 조건이 열립니다.':'일치하는 차종이 없습니다. E 300, GLC처럼 입력해 주세요.';
  for(const {tr,name,year,model} of list){
   const a=node('a','');a.href='#'+tr.id;
   const left=node('div','');left.append(node('small',year+'  '+model.replace(year,'').trim()),node('strong',name));
   const right=node('div','');const cell=tr.querySelector('.c-real'),price=cell.cloneNode(true);
   price.querySelectorAll('.buy-condition,details').forEach(el=>el.remove());
   const options=[...cell.querySelectorAll('.promo-price-option')];
   if(options.length)for(const opt of options){
    const method=opt.querySelector('span').textContent.replace('벤츠파이낸셜 이용 시','벤츠파이낸셜').replace('현금 구매 시','현금');
    right.append(node('small',method),node('strong',opt.querySelector('strong').textContent));
   }else right.append(node('strong',price.textContent.trim()),node('small',cell.querySelector('.buy-condition')?.textContent||'상세 조건 확인'));
   a.append(left,right);out.append(a);
  }
 }
 function reveal(){const row=document.getElementById(location.hash.slice(1));if(row?.closest('.bd-december')){row.closest('.bd-december').open=true;row.scrollIntoView()}if(row?.matches('tr[data-model-year]')){const d=row.closest('details');if(d)d.open=true;row.scrollIntoView({block:'center'})}}
 addEventListener('hashchange',reveal);if(location.hash)reveal();
 box.addEventListener('input',show);
 document.querySelectorAll('#bd-finder button').forEach(b=>b.onclick=()=>{box.value=b.textContent;show();box.focus()});
 show();
})();
