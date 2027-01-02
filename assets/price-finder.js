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
// Every overview number and its eligibility text come from one actual trim.
 const fast=document.getElementById('bd-fast'),panel=document.getElementById('bd-panel');
 if(fast&&panel&&typeof panel.showModal==='function'){
   const byId=new Map(rows.filter(r=>!r.extra).map(r=>[r.tr.id,r]));
     function perks(r){
       const summary=window.BDJan.hints(r.tr.id,r.year,r.msrp);
       if(!summary)return null;
       const button=node('button',summary+'  →','bd-perks');
       button.type='button';button.dataset.calculate=r.tr.id;
       button.setAttribute('aria-label',r.name+' 추가 혜택 계산 '+summary);
       return button;
     }
   const families=[...fast.querySelectorAll('.bd-choice')].map(button=>({
     button,title:button.textContent,items:button.dataset.trims.split(' ').map(id=>byId.get(id)).filter(Boolean)
   }));
   const years=panel.querySelector('#bd-years'), detail=panel.querySelector('#bd-detail');
   const money=n=>man(n)+'만원';
   let cash=false;
   const regular=offer=>!offer.label.includes('재구매')&&!offer.label.includes('타 브랜드');
   const bestOffer=items=>{
     const options=items.flatMap(row=>row.offers.filter(o=>regular(o)&&(!cash||o.label==='현금')).map(offer=>({row,offer})));
     const byBenefit=(a,b)=>b.offer.discount/b.row.msrp-a.offer.discount/a.row.msrp||
       b.row.year.localeCompare(a.row.year)||a.offer.price-b.offer.price;
     if(options.length)return options.sort(byBenefit)[0];
     return {row:[...items].sort((a,b)=>a.msrp-b.msrp)[0],offer:null};
   };
   const interestFree=new Set(['17','28','35','36','46','101','106','107','110','111','112','114','116','121','125','126'].map(n=>'nov-model-'+n).concat('maybach-gls600-my26'));
   function renderBoard(){
     fast.querySelector('#bd-explain').textContent=cash?
       '현금 할인율이 가장 높은 트림 기준입니다. 차종을 눌러 금융 조건과 비교하세요.':
       '기본·금융 할인율이 가장 높은 트림 기준입니다. 재구매 등 고객별 혜택은 별도입니다.';
     for(const f of families){
       const {button,title,items}=f;
       if(!items.length){button.hidden=true;continue}
       const {row,offer}=bestOffer(items);
       const saved=offer?.discount>0;
       const special=!offer&&items.some(r=>r.offers.some(o=>o.label==='대상 재구매'));
       const method=saved?offer.label:!offer&&!special?'개별 견적':special?'재구매 혜택 확인':'할인 별도 확인';
       const benefit=saved?(offer.rate?offer.rate+'% 할인':money(offer.discount)+' 할인'):'권장가';
       const price=saved?offer.price:row.msrp;
       const lead=node('span','','bd-choice-info');
       lead.append(node('b',title),node('small',row.year.slice(-2)+'년식 · '+method));
       if(interestFree.has(row.tr.id)&&!cash)lead.append(node('em','무이자 조건 확인','bd-perk'));
       if(row.tr.id==='nov-model-19'||row.tr.id==='nov-model-9')lead.append(node('em','보조금 별도','bd-perk'));
       const value=node('span','','bd-choice-value');
       value.append(node('b',benefit,saved?'bd-discount':''),node('strong',money(price)));
       button.replaceChildren(lead,value);
       button.dataset.pick=row.tr.id;
       button.dataset.vehiclePrice=price;
       button.dataset.benefit=offer?.discount||0;
       button.title=row.name+' · '+method;
       button.onclick=()=>openFamily(f,row);
     }
   }
   function openFamily({items,title},featured){
     panel.querySelector('h2').textContent=title;
     const ordered=[featured,...items.filter(r=>r!==featured)];
     const tabs=[...new Set(items.map(r=>r.year))].sort().reverse();
     years.replaceChildren();years.hidden=tabs.length===1;
     const selectYear=year=>{
       years.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.year===year)));
       const list=ordered.filter(r=>!year||r.year===year);
       const intro=panel.querySelector('.bd-panel-intro');
       intro.textContent=list.length+'개 구성'+(list.some(r=>r.year==='MY26')?' · 26년식은 12월 31일 재고 기준':'')+' · 이자와 등록비 별도';
       detail.replaceChildren();
       for(const r of list){
         const part=node('section','','bd-trim-card');
         part.dataset.source=r.tr.id;
         const label=node('div','','bd-label');
         label.append(node('span',r.year.slice(-2)+'년식'));
         if(r===featured)label.append(node('b','대표 트림'));
         const title=node('h3',r.name);
         part.append(label,title);
         if(r.model)part.append(node('p',r.model,'bd-variant'));
         part.append(node('p','권장가 '+money(r.msrp),'bd-full-price'));
         if(!r.offers.length)part.append(node('p','할인 조건은 개별 견적에서 확인해 주세요.','bd-variant'));
         if(r.offers.some(o=>!regular(o)))part.append(node('p','고객별 자격에 따라 한 가지 조건만 적용합니다.','bd-variant'));
         for(const o of r.offers){
           if(o.label==='권장가 기준')continue;
           const offer=node('div','','bd-figures'), method=node('div','');
           method.append(node('b',o.label),node('small',(o.rate?o.rate+'% · ':'')+money(o.discount)+' 할인'));
           offer.append(method,amount(o.price));part.append(offer);
         }
         const perk=perks(r);if(perk)part.append(perk);
         const more=node('div','','bd-see');
         const calc=node('a','내 조건으로 계산 →');
         calc.href='#calc';calc.dataset.calculate=r.tr.id;
         more.append(calc);
         const anchor=node('a','가격표에서 보기');anchor.href='#'+r.tr.id;more.append(anchor);
         const seen=new Set();
         for(const a of r.tr.querySelectorAll('a[href]')){
           if(seen.has(a.hash||a.href))continue;
           seen.add(a.hash||a.href);
           const extra=node('a',a.hash==='#nov-warranty'?'재구매 자격·금융 조건':a.hash==='#nov-rates'?'금리·조건':text(a));
           extra.href=a.getAttribute('href');more.append(extra);
         }
         if(interestFree.has(r.tr.id)){
           const link=node('a','무이자 할부 조건 ↗');link.href='#nov-finance';more.append(link);
           part.append(node('p','무이자 할부는 선수금과 할인 중복 적용 여부를 따로 확인해 주세요.','bd-variant'));
         }
         part.append(more);detail.append(part);
       }
       panel.querySelector('.bd-panel-scroll').scrollTop=0;
     };
     for(const y of ['',...tabs]){
       const b=node('button',y?y.slice(-2)+'년식':'전체 연식');
       b.type='button';b.dataset.year=y;b.onclick=()=>selectYear(y);years.append(b);
     }
     selectYear('');
     panel.showModal();
     panel.querySelector('.bd-close').focus({preventScroll:true});
   }
   panel.querySelector('.bd-close').onclick=()=>panel.close();
   panel.addEventListener('click',e=>{
     if(e.target.closest('a'))panel.close();
     else if(e.target===panel){
       const rect=panel.getBoundingClientRect();
       if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)panel.close();
     }
   });
   for(const b of fast.querySelectorAll('.bd-controls button')){
     b.onclick=()=>{
       for(const peer of b.parentElement.children)peer.setAttribute('aria-pressed',String(peer===b));
       if(b.dataset.kind){
         fast.querySelector('#bd-groups').classList.toggle('bd-one',b.dataset.kind!=='all');
         fast.querySelectorAll('.bd-group').forEach(g=>g.hidden=b.dataset.kind!=='all'&&g.dataset.category!==b.dataset.kind);
       }else{cash=b.dataset.mode==='cash';renderBoard()}
     };
   }
   renderBoard();fast.hidden=false;
// The option and price are inseparable. Never stack exclusive plans.
const calc=document.querySelector('#calc');
   if(calc){
     const get=id=>calc.querySelector('#bs-'+id);
     const group=get('family'),trim=get('trim'),methods=get('methods'),benefits=window.BDJan;
     const guides=new Map(),won=n=>n.toLocaleString('ko-KR')+'원';
     families.forEach((f,i)=>{
       const keys=f.button.dataset.guides.split(' ');
       f.items.forEach((r,j)=>guides.set(r.tr.id,keys[j]));
       group.add(new Option(f.title,i));
     });
     for(const r of byId.values()){
       const button=perks(r);
       if(button)r.tr.querySelector('.bd-terms')?.append(button);
     }
     const optionName=o=>o.label==='현금 + 지정 타 브랜드'?'현금 + 타 브랜드 보유':o.label;
     let message='',checked=[],view='';
     function line(label,value,add=false){
       const pair=node('div','',add?'bd-extra-cost':'');
       pair.append(node('dt',label),node('dd',value));get('lines').append(pair);
     }
     function update(){
       const r=byId.get(trim.value),choice=Number(methods.querySelector('input:checked').value);
       const o=r.offers[choice],known=o&&o.discount>0,label=o?.label||'';
       const args=[r.tr.id,r.year,r.msrp,label],rates=benefits.eligible(...args);
       const result=benefits.compute(...args,checked);
       checked=result.picks;
       const key=guides.get(r.tr.id), tag=r.tr.id+'-'+choice;
       if(tag!==view){
         view=tag;get('adds').replaceChildren();
         for(const [id,pct] of Object.entries(rates)){
           const item=node('label',''), box=node('input',''),body=node('span',(id==='mou'&&/특별 매각/.test(label)?'MOU·대상 플릿':benefits.names[id])+' ');
           box.type='checkbox';box.value=id;box.name='extra-'+id;
           body.append(node('strong','+'+pct+'%'),node('small','−'+won(Math.round(r.msrp*pct/100))));
           item.append(box,body);get('adds').append(item);
         }
       }
       get('adds').querySelectorAll('input').forEach(box=>box.checked=checked.includes(box.value));
       get('clear').hidden=!checked.length;
       get('gain').textContent=checked.length?'+'+result.pct+'%':'';
       const notes=[];
       if(rates.returning&&rates.conquest)notes.push('재구매와 타 브랜드 보유는 하나만 선택하세요.');
       if(rates.mou)notes.push('MOU는 제휴사 임직원·회원 대상입니다.');
       if(!Object.keys(rates).length)notes.push(/렌트|리스/.test(label)?'리스·렌트 전용 조건은 추가 할인과 별도로 확인합니다.':'이 트림은 추가 혜택을 개별 확인합니다.');
       if(checked.includes('mou'))notes.push('협약과 등록 명의 확인, 등록 후 180일 보유가 필요합니다. 법인 고정 할인은 합산하지 않습니다.');
       if(checked.includes('returning'))notes.push('구매월 기준 최근 3개월 내 벤츠 보유 이력이 필요합니다.');
       if(checked.includes('conquest'))notes.push('구매월 1일까지 보유해야 합니다. '+(r.name.startsWith('V 300')?'알파드·시에나·렉서스 LM·카니발 대상입니다.':'대상은 '+(rates.conquest>1?'롤스로이스·벤틀리·':'')+'BMW(MINI 제외)·아우디·제네시스·볼보·포르쉐·랜드로버·렉서스입니다.'));
       if(rates.upgrade)notes.push('E 300 교체는 지정 하위 차종을 매각할 때 재구매·매각 포함 총 7%입니다.');
       if(checked.includes('sale'))notes.push('보유 3개월 이상, 차령 6년 미만, 15만 km 미만, 동일 판매사 인증중고차 매각 기준입니다.');
       if(/특별 매각/.test(label))notes.push('지정 차종 재구매 6%와 특별 매각 3%에 제휴 2%까지 충족하면 최대 11%입니다.');
       if(checked.includes('upgrade'))notes.push('기존 E 300은 제외되며 행사 기간 내 신규 계약과 판매 완료가 필요합니다.');
       get('help').textContent=notes.join(' ');
       get('chosen').textContent='20'+r.year.slice(2)+'년식'+(r.model?' · '+r.model:'');
       get('name').textContent=r.name;get('lines').replaceChildren();
       line('권장 소비자가격',won(r.msrp));
       if(known)line(optionName(o)+(o.rate?' '+o.rate+'%':''),'−'+won(o.discount));
       result.items.forEach(x=>line(x.name+' +'+x.rate+'%','−'+won(x.won),true));
       const saved=(known?o.discount:0)+result.total, raw=r.msrp-saved;
       const final=Math.floor(raw/10000)*10000;
       if(raw!==final)line('만원 미만 절삭','−'+won(raw-final));
       const term=saved?(checked.length?'추가 혜택 적용 예상가':'할인 후 차량가'):'권장가 · 개별 견적';
       const pct=Number(o?.rate||0)+result.pct;
       const fixed=known&&!Number(o.rate);
       get('now').hidden=!result.total;
       get('now').replaceChildren(node('span',fixed?'예상 차량가':'총 '+pct+'% 적용 시'),node('b',won(final)));
       get('term').textContent=term+(result.total&&!fixed?' · '+pct+'%':'');get('final').textContent=won(final);
       const lines=[];
       if(!saved)lines.push('구매 조건을 확인해 드립니다.');
       if(known&&regular(o)&&label!=='현금')lines.push('해당 금융 상품 이용 시 적용되며, 이자와 수수료는 별도입니다.');
       if(checked.length||(known&&!regular(o)))lines.push('대상 및 중복 적용 요건 충족 시 예시입니다.');
       if(/electric|EQ[A-Z]/i.test(r.name))lines.push('전기차 보조금은 차감하지 않았습니다.');
       lines.push('부가세 포함, 옵션·등록비·보험료 별도입니다.');
       get('terms').textContent=lines.join(' ');
       const query=new URLSearchParams({trim:r.tr.id,plan:choice});
       if(checked.length){query.set('jan','202701');query.set('add',checked.join(','))}
       if(checked.includes('upgrade'))query.set('trade','1');
       const ask=new URLSearchParams(query);
       const item=window.BDCars?.[key]?.trims.find(v=>v.id===r.tr.id);
       if(item)ask.set('plan',item.plans.findIndex(p=>o&&p[1]===o.price&&p[0].replace(/^현금 구매$/,'현금')===label));
       get('ask').href='BenzDream_Consult.html?model='+encodeURIComponent(key)+'&'+ask;
       const dock=document.querySelector('.bs-dock a:last-child');if(dock)dock.href=get('ask').href;
       get('guide').href=key==='glb-electric'?'MY26_GLB_X244.html':'BenzDream_Guide_'+key+'.html';
       get('full').href='#'+r.tr.id;
       get('pointers').textContent='제휴와 매각을 함께 신청할 때에는 등록 명의와 증빙을 확인합니다.';
       message=['벤츠드림 2027년 1월',get('chosen').textContent+' '+r.name,...[...get('lines').children].map(d=>d.firstChild.textContent+' '+d.lastChild.textContent),term+' '+won(final),get('terms').textContent,get('help').textContent,'https://mb-hansdream.co.kr/BenzDream_PriceAndPromotion_2026.html?'+query+'#calc'].join('\n');
       get('copied').textContent='';get('backup').hidden=true;
     }
     function setTrim(){
       const r=byId.get(trim.value);
       methods.replaceChildren();checked=[];
       const choices=r.offers.filter(o=>o.label!=='권장가 기준');
       const list=choices.length&&choices.every(o=>!regular(o))||r.offers.some(o=>o.label==='권장가 기준')?[null,...choices]:choices.length?choices:[null];
       list.forEach((o,i)=>{
         const tag=node('label',''),select=node('input','');
         select.type='radio';select.name='bs-plan';select.value=o?r.offers.indexOf(o):-1;select.checked=i===0;
         tag.append(select,node('span',o?optionName(o)+(o.rate?' '+o.rate+'%':''):'권장가 기준'));methods.append(tag);
       });
       update();
     }
     function selectFamily(id){
       const chosen=families.findIndex(f=>f.items.some(r=>r.tr.id===id));
       if(chosen>=0)group.value=String(chosen);
       const f=families[Number(group.value)];
       trim.replaceChildren(...f.items.map(r=>new Option(r.year+' · '+r.name,r.tr.id)));
       if(chosen>=0)trim.value=id;
       setTrim();
     }
     get('adds').onchange=e=>{
       const k=e.target.value,enabled=e.target.checked;
       let remove=[];
       if(enabled)remove=k==='conquest'?['returning','sale','upgrade']:k==='mou'?[]:['conquest'];
       else remove=k==='returning'?['sale','upgrade']:k==='sale'?['upgrade']:[];
       checked=checked.filter(x=>x!==k&&!remove.includes(x));if(enabled)checked.push(k);update();
     };
     get('clear').onclick=()=>{checked=[];update();get('adds').querySelector('input')?.focus()};
     methods.onchange=()=>{checked=checked.filter(x=>x==='mou');update()};
     trim.onchange=setTrim;group.onchange=()=>selectFamily();
     get('copy').onclick=async()=>{
       try{await navigator.clipboard.writeText(message);get('copied').textContent='복사했습니다. 카카오톡에 붙여 넣어 주세요.'}
       catch{const t=get('backup');t.value=message;t.hidden=false;t.select();get('copied').textContent='아래 내용을 길게 눌러 복사하세요.'}
     };
     document.addEventListener('click',e=>{
       const a=e.target.closest('[data-calculate]');if(!a)return;
       e.preventDefault();if(panel.open)panel.close();
       selectFamily(a.dataset.calculate);
       requestAnimationFrame(()=>{calc.scrollIntoView({block:'start'});trim.focus({preventScroll:true})});
     });
     const param=new URLSearchParams(location.search),initial=param.get('trim');
     selectFamily(byId.has(initial)?initial:'nov-model-39');
     if(initial===trim.value){
       const active=[...methods.querySelectorAll('input')].find(v=>v.value===param.get('plan'));
       if(active){active.checked=true;checked=benefits.getParams(param);update()}
     }
     calc.hidden=false;
     if(location.hash==='#calc')requestAnimationFrame(()=>calc.scrollIntoView({block:'start'}));
   }
   if('IntersectionObserver' in window){
     const obs=new IntersectionObserver(([e])=>document.body.classList.toggle('bd-intro-active',e.isIntersecting));
     obs.observe(document.getElementById('bd-main'));
   }
 }

 function show(){
   const term=box.value.trim();
   const parts=term.replace(/([a-zA-Z])\s+(?=\d{2,3})/g,'$1').replace(/(2[567])\s+년/g,'$1년')
     .split(/\s+/).map(compact).filter(Boolean);
   document.body.classList.toggle('bd-searching',!!term);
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
