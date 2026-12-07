(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const month=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit'}).format(new Date());
 const norm=s=>String(s||'').normalize('NFKD').replace(/Mercedes-Benz/g,'').replace(/Mercedes-AMG/g,'AMG').replace(/Mercedes-Maybach/g,'Maybach').toLowerCase().replace(/[^a-z0-9+]/g,'');
 const money=v=>(Math.floor(v/10000)).toLocaleString('ko-KR')+'만원';
 const url=o=>/^BenzDream_PriceAndPromotion_2026\.html(?:#[\w-]+)?$/.test(o?.url||'')?o.url:'BenzDream_PriceAndPromotion_2026.html#price-models';
 function match(offers,t){
  const list=offers.filter(o=>o.year===t.year);
  const exact=list.find(o=>o.nst===t.nst&&norm(o.name)===norm(t.name));if(exact)return exact;
  if(t.nst){const byCode=list.filter(o=>o.nst===t.nst);if(byCode.length&&new Set(byCode.map(url)).size===1)return byCode[0];}
  const byName=list.filter(o=>norm(o.name)===norm(t.name));return byName.length&&new Set(byName.map(url)).size===1?byName[0]:null;
 }
 function render(el,t,o,m){
  if(!el)return;
  const current=m===month();o=current?o:null;
  const prices=o?.conditional_prices?.length?o.conditional_prices:(o&&Number.isFinite(o.rate)&&t.price?[{condition:o.rate?'안내된 구매 조건':'권장가 기준 · 추가 혜택 별도',rate:o.rate,price:Math.floor(t.price*(100-o.rate)/100/10000)*10000}]:[]);
  el.classList.add('bd-linked-promotion');
  el.innerHTML=`<p class="bd-promo-label">${esc(t.year)} · ${esc(t.name)}</p><h3>${o?esc(o.display_label||(o.rate?o.rate+'% 할인':'현금 구매는 권장가 기준')):'최신 구매 조건 상담'}</h3><p>${o?esc(o.condition):'원하시는 차량의 구매 혜택을 상담에서 안내해 드립니다.'}</p>${prices.length?`<dl>${prices.map(p=>`<div><dt>${esc(p.condition)}${p.rate&&!String(p.condition).includes(p.rate+'%')?' · '+p.rate+'%':''}</dt><dd>${money(p.price)}</dd></div>`).join('')}</dl>`:''}${o?.mou_special?`<details class="bd-mou-special"><summary>MOU 대상 고객 · 추가 7% 구매가</summary><p class="bd-promo-small">${esc(o.mou_special.note)}</p>${o.mou_special.prices?.length?`<dl>${o.mou_special.prices.map(p=>`<div><dt>${esc(p.condition)} · 총 ${esc(p.rate)}%</dt><dd>${money(p.price)}</dd></div>`).join('')}</dl>`:'<p>기본 구매 조건 확인 후 최종 가격을 안내해 드립니다.</p>'}<p class="bd-promo-small">기본·벤츠파이낸셜 할인에 MOU 7%를 더한 가격입니다. 재구매·인증중고차 매각·장기 재고는 각 조건 충족 시 추가 적용합니다. 위탁·전시차는 구분합니다.</p><a href="BenzDream_PriceAndPromotion_2026.html#dec7-mou">특별 7% 조건 자세히 ↗</a></details>`:''}${o?.aged_stock_note?`<p class="bd-promo-small">${esc(o.aged_stock_note)}</p>`:""}<p class="bd-promo-small">${o?esc(m.replace('-','.'))+' 프로모션 · ':''}VAT 포함 · 만원 미만 절삭. 차량·벤츠파이낸셜·고객 조건별로 적용되며 등록비·금융비용은 별도입니다.</p><a href="${url(o)}">해당 차종 가격·적용 조건 확인 ↗</a>`;
 }
 window.BenzDreamPromotions={match,render};
 const style=document.createElement('style');style.textContent='.bd-linked-promotion{box-sizing:border-box;padding:22px;margin:18px 0;border:1px solid #bcd2c5;background:#edf6f0;color:#1d3428;text-align:left;min-width:0;overflow-wrap:anywhere}.bd-linked-promotion h3{font-size:24px;line-height:1.4;margin:8px 0}.bd-linked-promotion p,.bd-linked-promotion a{font-size:18px;line-height:1.65}.bd-linked-promotion .bd-promo-label,.bd-linked-promotion .bd-promo-small{font-size:16px}.bd-mou-special{margin-top:16px;border-top:2px solid #9bb9a6;padding-top:14px}.bd-mou-special summary{font-size:19px;line-height:1.5;cursor:pointer;font-weight:700}.bd-linked-promotion dl{margin:12px 0}.bd-linked-promotion dl>div{padding:12px 0;border-top:1px solid #cbdcd1}.bd-linked-promotion dt{font-size:17px;line-height:1.5}.bd-linked-promotion dd{margin:4px 0;font-size:28px;font-weight:700}.bd-linked-promotion a{display:inline-block;padding:10px 0;text-underline-offset:4px}.bd-live-promo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.bd-live-promo-grid .bd-linked-promotion{margin:0}@media(max-width:650px){.bd-live-promo-grid{grid-template-columns:1fr}.bd-linked-promotion{padding:18px}}';document.head.append(style);
 let data=null;
 function draw(){document.querySelectorAll('[data-promotion-model]').forEach(el=>{const t={name:el.dataset.promotionModel,year:el.dataset.promotionYear,price:Number(el.dataset.promotionPrice)};render(el,t,data?match(data.offers,t):null,data?.month);});}
 async function load(){try{const res=await fetch('assets/current-promotions.json?v='+Date.now(),{cache:'no-store'});if(!res.ok)throw Error('source');const next=await res.json();if(!Array.isArray(next.offers))throw Error('data');data=next;}catch{data=null;}draw();}
 if(document.querySelector('[data-promotion-model]')){draw();load();setInterval(load,300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});}
})();
