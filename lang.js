// Arabic is the page itself; English lives in data-en / data-en-ph.
{
  const els=[...document.querySelectorAll('[data-en]')], ph=[...document.querySelectorAll('[data-en-ph]')];
  els.forEach(e=>e._ar=e.innerHTML); ph.forEach(e=>e._ar=e.placeholder);
  const btn=document.getElementById('lang'), arTitle=document.title;
  const set=en=>{
    document.documentElement.lang=en?'en':'ar'; document.documentElement.dir=en?'ltr':'rtl';
    els.forEach(e=>e.innerHTML=en?e.dataset.en:e._ar); ph.forEach(e=>e.placeholder=en?e.dataset.enPh:e._ar);
    document.title=en?document.body.dataset.enTitle:arTitle;
    btn.textContent=en?'العربية':'English'; btn.lang=en?'ar':'en';
    try{localStorage.setItem('lang',en?'en':'ar')}catch{}
  };
  btn.addEventListener('click',()=>set(document.documentElement.lang!=='en'));
  let saved=null; try{saved=localStorage.getItem('lang')}catch{}
  if(saved==='en')set(true);
}
