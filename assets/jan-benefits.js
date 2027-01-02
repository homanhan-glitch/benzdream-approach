// January eligibility, keyed to the verified model year and base price.
(() => {
 'use strict';
 const bands={"nov-model-9":["MY27",52900000,1,0,""],"nov-model-10":["MY27",55800000,1,0,""],"nov-model-11":["MY27",58900000,1,0,""],"nov-model-12":["MY27",63700000,1,0,""],"nov-model-13":["MY27",67700000,1,0,""],"price-my27-17834612-kr1":["MY27",59900000,1,0,""],"price-my27-17834612-kr2":["MY27",62900000,1,0,""],"nov-model-19":["MY27",69900000,1,0,""],"nov-model-18":["MY27",70800000,1,0,""],"nov-model-17":["MY26",79500000,2,0,""],"nov-model-22":["MY26",66300000,1,0,""],"nov-model-40":["MY27",81000000,1,0,""],"nov-model-39":["MY27",77500000,1,0,""],"price-my27-21400512-kr4":["MY27",87500000,1,0,""],"nov-model-36":["MY27",100100000,1,0,"upgrade"],"nov-model-35":["MY27",94800000,1,0,"upgrade"],"price-my27-21405612-kr3":["MY27",101100000,1,0,""],"price-my27-21406112-kr9":["MY27",112200000,1,0,""],"nov-model-38":["MY27",117200000,1,0,""],"nov-model-37":["MY27",129500000,1,0,""],"nov-model-27":["MY26",87200000,1,0,""],"nov-model-28":["MY26",94800000,1,0,"upgrade"],"nov-model-31":["MY26",100000000,1,0,""],"price-my26-21406312-kr4":["MY26",148400000,2,0,""],"nov-model-55":["MY27",317000000,2,2,"s"],"nov-model-56":["MY27",336000000,2,2,"s"],"nov-model-57":["MY27",407000000,2,2,"s"],"nov-model-49":["MY27",154000000,2,2,"s"],"nov-model-50":["MY27",162400000,2,2,"s"],"nov-model-52":["MY27",195400000,2,2,"s"],"nov-model-51":["MY27",175400000,2,2,"s"],"nov-model-53":["MY27",220000000,2,2,"s"],"nov-model-54":["MY27",270000000,2,2,"s"],"nov-model-47":["MY26",317000000,2,0,""],"maybach-s680-my26":["MY26",403000000,9,7,""],"nov-model-43":["MY26",193000000,2,0,""],"nov-model-45":["MY26",260000000,2,0,""],"nov-model-75":["MY27",84100000,1,0,""],"nov-model-72":["MY27",77600000,1,0,""],"nov-model-76":["MY27",105200000,1,0,""],"nov-model-73":["MY27",100800000,1,0,""],"nov-model-77":["MY27",116600000,2,0,""],"nov-model-74":["MY27",110600000,2,0,""],"nov-model-78":["MY27",149500000,2,0,""],"nov-model-79":["MY27",212600000,2,0,""],"price-my27-19238212-kr3":["MY27",283100000,2,0,""],"nov-model-80":["MY27",161800000,2,0,""],"nov-model-60":["MY26",83100000,1,0,""],"nov-model-63":["MY26",104000000,1,0,""],"nov-model-65":["MY26",115000000,2,0,""],"nov-model-64":["MY26",109100000,2,0,""],"sec_AMG_GT":["MY26",149500000,2,0,""],"nov-model-68":["MY26",164000000,2,0,""],"price-my26-23248112-kr7":["MY26",250000000,2,0,""],"nov-model-71":["MY26",344000000,9,7,""],"nov-model-92":["MY27",90000000,1,0,"except"],"nov-model-93":["MY27",94800000,1,0,"except"],"price-my27-25460512-kr5":["MY27",82200000,1,1,""],"nov-model-98":["MY27",77000000,1,1,""],"nov-model-95":["MY27",95500000,1,1,""],"nov-model-94":["MY27",82500000,1,1,""],"nov-model-97":["MY27",96900000,1,1,""],"nov-model-100":["MY27",97900000,1,1,""],"nov-model-96":["MY27",86600000,1,1,""],"price-my27-25467412-kr1":["MY27",105100000,1,1,""],"price-my27-25437412-kr1":["MY27",109800000,1,1,""],"nov-model-81":["MY26",82200000,1,1,""],"nov-model-90":["MY26",103600000,2,1,""],"gle-450-my27":["MY27",136700000,1,1,""],"jan-gle-450-my27-1":["MY27",140800000,1,1,""],"nov-model-101":["MY26",118000000,1,1,""],"nov-model-104":["MY26",139000000,1,1,""],"nov-model-107":["MY26",142500000,1,1,""],"nov-model-106":["MY26",134000000,1,1,""],"nov-model-110":["MY26",166000000,2,1,""],"nov-model-111":["MY26",170000000,2,1,""],"nov-model-123":["MY27",199700000,2,0,"except"],"nov-model-124":["MY27",228200000,2,0,"except"],"price-my27-46560112-kr1":["MY27",219000000,2,0,"except"],"price-my27-46560112-kr2":["MY27",238500000,2,0,"except"],"nov-model-125":["MY27",275000000,2,0,"except"],"nov-model-126":["MY27",301000000,2,0,"except"],"jan-gls-450-my27-0":["MY27",155100000,2,0,""],"jan-gls-450-my27-1":["MY27",152000000,2,0,""],"jan-gls-450-my27-2":["MY27",161200000,2,0,""],"jan-gls-450-my27-3":["MY27",158100000,2,0,""],"nov-model-112":["MY26",154000000,2,0,""],"nov-model-113":["MY26",154000000,2,0,""],"nov-model-114":["MY26",193400000,2,0,""],"nov-model-121":["MY26",262600000,2,0,"except"],"nov-model-116":["MY26",210000000,2,0,""],"maybach-gls600-my26":["MY26",295000000,9,7,""],"nov-model-138":["MY27",70800000,1,0,""],"nov-model-139":["MY27",76700000,1,0,""],"nov-model-135":["MY26",192000000,9,7,""],"nov-model-137":["MY26",235000000,9,7,""],"price-my27-44781313-kr1":["MY27",124000000,1,2,"v"]};
 const names={mou:'MOU 제휴', returning:'벤츠 재구매', conquest:'타 브랜드 보유', sale:'인증중고차 매각', upgrade:'E 300 교체', special:'특별 재구매', sell3:'특별 매각'};
 function eligible(id,year,msrp,label=''){
   const b=bands[id];
   if(!b||b[0]!==year||b[1]!==msrp||/장기렌트|운용리스|전용|고잔가/.test(label))return {};
   const [, , rep,other,group]=b, opts={};
   if(group!=='except')opts.mou=2;
   const owned=/재구매/.test(label),rival=/타 브랜드/.test(label);
   if(group==='s'){
     if(!owned&&!rival)Object.assign(opts,{returning:2,sale:1,conquest:2});
     return opts;
   }
   if(!owned&&!rival&&rep)opts.returning=rep;
   if(!owned&&!rival&&other)opts.conquest=other;
   if(!rival&&rep&&group!=='v')opts.sale=1;
   if(group==='upgrade'&&label==='현금')opts.upgrade=5;
   return opts;
 }
 function compute(id,year,msrp,label,requested){
   const rates=eligible(id,year,msrp,label), want=new Set(requested);
   if(want.has('upgrade')&&rates.upgrade){want.add('sale');want.add('returning')}
   if(want.has('sale')&&rates.sale&&rates.returning)want.add('returning');
   if(want.has('returning')&&rates.returning)want.delete('conquest');
   const picks=Object.keys(rates).filter(k=>want.has(k));
   const items=picks.map(k=>({key:k,name:names[k],rate:rates[k],won:Math.round(msrp*rates[k]/100)}));
   return {items,picks,total:items.reduce((s,x)=>s+x.won,0),pct:items.reduce((s,x)=>s+x.rate,0)};
 }
 function getParams(q){
   return q.get('jan')==='202701'?(q.get('add')||'').split(','):q.get('trade')==='1'?['upgrade']:[];
 }
 function hints(id,year,msrp){
   const rates=eligible(id,year,msrp);
   if(!bands[id]||!Object.keys(rates).length)return '';
   const a=[];
   if(rates.mou)a.push('MOU +2%');
   if(bands[id][4]==='s')a.push('특별 매각·제휴 포함 최대 11%');
   else if(rates.returning)a.push('재구매 +'+rates.returning+'%');
   if(rates.conquest)a.push('타 브랜드 +'+rates.conquest+'%');
   return a.join('  ·  ');
 }
 window.BDJan={eligible,compute,hints,getParams,names};
})();

// One calculation for all customer pages. Plan indexes remain the public URL values.
(() => {
  'use strict';
  const benefits = window.BDJan;
  function plans(t) {
    const options = t.plans.map(([title, price, pct], index) => ({
      index, title: title.replace(/^현금 구매$/, '현금'), price, pct: Number(pct) || 0
    })).filter(p => p.title !== '권장가 기준');
    if (!options.length || options.every(p => /재구매|타 브랜드/.test(p.title)) ||
        t.plans.some(p => p[0] === '권장가 기준')) {
      options.unshift({index:-1, title:'권장가 기준', price:t.list, pct:0});
    }
    return options;
  }
  function toggle(picks, key, on) {
    const excluded = on ? key === 'conquest' ? ['returning','sale','upgrade'] :
      key === 'mou' ? [] : ['conquest'] : key === 'returning' ? ['sale','upgrade'] :
      key === 'sale' ? ['upgrade'] : [];
    const next = picks.filter(k => k !== key && !excluded.includes(k));
    if (on) next.push(key);
    return next;
  }
  function quote(t, chosen, requested = []) {
    const options = plans(t);
    const plan = options.find(p => String(p.index) === String(chosen)) || options[0];
    const args = [t.id,t.year,t.list,plan.title];
    const rates = benefits.eligible(...args);
    const extra = benefits.compute(...args,requested);
    const base = plan.pct ? Math.round(t.list * plan.pct / 100) : t.list - plan.price;
    const raw = t.list - base - extra.total;
    const final = Math.floor(raw / 10000) * 10000;
    const query = new URLSearchParams({trim:t.id,plan:plan.index});
    if (extra.picks.length) {
      query.set('jan','202701');
      query.set('add',extra.picks.join(','));
      if (extra.picks.includes('upgrade')) query.set('trade','1');
    }
    return {options,plan,rates,extra,base,final,rounded:raw-final,query};
  }
  function conditions(t, result) {
    const {rates,extra,plan} = result;
    const has = k => extra.picks.includes(k);
    const notes = [];
    if (rates.returning && rates.conquest) notes.push('벤츠 재구매와 타 브랜드 보유 중 한 가지만 적용됩니다.');
    if (rates.mou) notes.push(has('mou') ? '제휴사 임직원·회원 자격과 등록 명의를 확인하고 등록 후 180일 보유해야 합니다. 법인 고정 할인과 중복되지 않습니다.' : 'MOU 제휴는 협약을 맺은 기업의 임직원과 단체 회원이 대상입니다.');
    if (has('returning')) notes.push('구매월 기준 최근 3개월 이내에 벤츠 차량을 보유한 이력이 필요합니다.');
    if (has('conquest') || /타 브랜드/.test(plan.title)) notes.push('구매월 1일까지 대상 차량을 보유해야 합니다. '+(/^V 300/.test(t.name)?'알파드·시에나·렉서스 LM·카니발이 대상입니다.':(rates.conquest>1 || /지정 타 브랜드/.test(plan.title)?'롤스로이스·벤틀리·':'')+'BMW(MINI 제외)·아우디·제네시스·볼보·포르쉐·랜드로버·렉서스가 대상입니다.'));
    if (has('sale')) notes.push('3개월 이상 보유한 차령 6년 미만, 15만 km 미만 차량을 동일 판매사의 인증중고차로 매각하는 조건입니다.');
    if (rates.upgrade) notes.push('E 300 교체는 지정 하위 차종 매각 시 재구매와 매각을 포함해 총 7%입니다. 기존 E 300은 제외됩니다.');
    if (/특별 매각/.test(plan.title)) notes.push('지정 차종 재구매 6%와 특별 매각 3%에 제휴 2%를 적용하면 최대 11%입니다.');
    if (!Object.keys(rates).length) notes.push('추가 혜택은 차량별로 확인해 드립니다.');
    if (/electric|EQ[A-Z]/i.test(t.name)) notes.push('전기차 보조금은 반영하지 않았습니다.');
    return notes.join(' ');
  }
  Object.assign(benefits,{plans,toggle,quote,conditions});
})();
