(()=>{
 'use strict';
 const b=document.getElementById('bs-burger'), menu=document.getElementById('bs-menu');
 if(!b||!menu)return;
 function set(open){b.setAttribute('aria-expanded',String(open));menu.hidden=!open}
 b.addEventListener('click',()=>set(menu.hidden));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){set(false);b.focus()}});
 document.addEventListener('click',e=>{if(!b.contains(e.target))set(false)});
 document.addEventListener('focusin',e=>{if(!b.contains(e.target)&&!menu.contains(e.target))set(false)});
 document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
   const t=document.getElementById(a.hash.slice(1));
   if(t&&t.tagName==='DETAILS')t.open=true;
 }));
 const q=new URLSearchParams(location.search).get('q'), field=document.querySelector('.bds-catalog #model-search');
 if(q&&field){field.value=q.slice(0,72);field.dispatchEvent(new Event('input'))}
})();
