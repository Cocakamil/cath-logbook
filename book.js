{
  // Clinic WhatsApp number, and closed days (0 Sunday ... 5 Friday, 6 Saturday)
  const PHONE='9647838332883', CLOSED=[5];
  const DAY=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'], DAYE=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MON=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'], MONE=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const $=i=>document.getElementById(i), en=()=>document.documentElement.lang==='en';
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
  const today=new Date();today.setHours(0,0,0,0);$('date').min=iso(today);
  let html='';
  for(let i=0,n=0;n<6;i++){
    const d=new Date(today);d.setDate(d.getDate()+i);
    if(CLOSED.includes(d.getDay()))continue;n++;
    const a=i===0?'اليوم':i===1?'غداً':DAY[d.getDay()], e=i===0?'Today':i===1?'Tomorrow':DAYE[d.getDay()];
    html+=`<label><input type="radio" name="day" value="${iso(d)}"><span data-en="<b>${e}</b>${d.getDate()} ${MONE[d.getMonth()]}"><b>${a}</b>${d.getDate()} ${MON[d.getMonth()]}</span></label>`;
  }
  $('days').innerHTML=html;
  const picked=()=>document.querySelector('[name=day]:checked');
  const err=(id,box,t)=>{$(id).textContent=t?t[en()?1:0]:'';$(box).classList.toggle('bad',!!t)};
  $('days').addEventListener('change',()=>{$('date').value='';err('e2','date')});
  $('date').addEventListener('change',()=>{if($('date').value&&picked())picked().checked=false;err('e2','date')});
  $('phone').addEventListener('input',()=>err('e3','phone'));
  $('name').addEventListener('input',()=>err('e1','name'));
  $('form').addEventListener('submit',ev=>{
    ev.preventDefault();
    const name=$('name').value.trim(), age=$('age').value.trim(), why=$('why').value.trim(), tel=$('phone').value.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[^\d+]/g,''), day=$('date').value||picked()?.value;
    const bad=!day?['اختر اليوم المناسب من فضلك','Please choose a day']:parse(day)<today?['اختر تاريخاً من اليوم فصاعداً','Choose today or a later date']:CLOSED.includes(parse(day).getDay())?['العيادة مغلقة في هذا اليوم، اختر يوماً آخر','The clinic is closed that day. Choose another day']:null;
    err('e2','date',bad);err('e1','name',name?null:['اكتب اسمك من فضلك','Please enter your name']);
    const short=$('phone').value.trim()&&tel.replace(/\D/g,'').length<10;
    err('e3','phone',short?['اكتب رقم الهاتف كاملاً أو اترك الخانة فارغة','Enter the full number or leave this empty']:null);
    if(!name)return $('name').focus();
    if(short)return $('phone').focus();
    if(bad)return (day?$('date'):$('days').querySelector('input')).focus();
    const d=parse(day), msg=['مرحباً، أودّ طلب موعد لدى د. كامل الكندي.','الاسم: '+name,age&&'العمر: '+age,tel&&'الهاتف: '+tel,`اليوم المناسب: ${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`,why&&'سبب الزيارة: '+why,'(طلب موعد: بانتظار تأكيد العيادة بالاتصال.)'].filter(Boolean).join('\n');
    const a=$('go');a.href='https://wa.me/'+PHONE+'?text='+encodeURIComponent(msg);a.textContent=en()?'If WhatsApp did not open, tap here':'إذا لم يُفتح واتساب، اضغط هنا';a.click();
  });
}
