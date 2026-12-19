'use strict';

function todayInGuangxi(){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts();
  const fields=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return [fields.year,fields.month,fields.day].join('-');
}
function period(start,end,today){
  return start>today?'future':end<today?'past':'current';
}
function updateEvents(){
  const date=todayInGuangxi();
  if($('#schedule')){
    const events=JSON.parse($('#schedule').textContent);
    const live=events.filter(e=>period(e.start,e.end,date)==='current');
    const next=events.filter(e=>date<e.start).sort((a,b)=>a.start.localeCompare(b.start))[0];
    $('#today').textContent='今日昭平　'+date.slice(5,7)+' 月 '+date.slice(8)+' 日';
    $('#current-event').textContent=live.length?live[0].title:next?next.title:'这周末，给自己留半天';
    $('#expiry').textContent=live.length?'至 '+live[0].end+' · 查看全部 '+live.length+' 条活动':next?next.start+' 开始 · 查看活动日历':'看看本地周末玩法';
    $('.diary').href=live.length?'/events/':next?'/events/#future':'/weekend/';
  }
  if($('#period')){
    const selected=$('#period button[aria-pressed=true]').dataset.period;
    let count=0;
    for(const card of $$('#event-list [data-from]')){
      card.hidden=period(card.dataset.from,card.dataset.until,date)!==selected;
      if(!card.hidden)count++;
    }
    $('#empty-calendar').hidden=count>0;
  }
}
function showPeriod(){
  const box=$('#period');
  if(box)choose([...box.children].find(b=>b.dataset.period===location.hash.slice(1))||box.firstElementChild);
  updateEvents();
}
for(const b of $$('[data-period]'))b.onclick=()=>{
  history.replaceState(null,'','#'+b.dataset.period);showPeriod();
};
if($('#schedule')||$('#period')){
  showPeriod();
  window.addEventListener('pageshow',showPeriod);
  document.addEventListener('visibilitychange',updateEvents);
  setInterval(updateEvents,60000);
}
for(const b of $$('#discovery button'))b.onclick=()=>{
  choose(b);
  const key=b.dataset.group;
  for(const group of $$('[data-collection]'))group.hidden=group.dataset.collection!==key;
  const [path,label]={first:['sights','更多景点'],near:['weekend','更多玩法'],eat:['food','更多美食']}[key];
  $('#more-discover').href='/'+path+'/';
  $('#more-discover span').textContent=label;
};
for(const b of $$('[data-interest]'))b.onclick=()=>{
  choose(b);
  for(const card of $$('[data-id]')){
    card.hidden=!!b.dataset.interest&&!rows[card.dataset.id].interests.includes(b.dataset.interest);
  }
};
function printPage(){
  if(window.print)window.print();
  else notice('请使用浏览器的打印或分享功能');
}
wire('#print',printPage);
wire('#print-money',printPage);
wire('#correct',()=>{$('#feedback').showModal();$('#feedback textarea').focus()});
wire('#correction-copy',()=>{
  const message=$('#feedback textarea').value.trim();
  if(!message){$('#feedback textarea').focus();return}
  copy('诗画昭平 · '+document.title+'\n'+(localHost?location.pathname:location.origin+location.pathname)+'\n'+message,$('#correction-copy'));
});
$('#feedback').addEventListener('close',()=>$('#feedback textarea').value='');

if($('#matcher')){
  const form=$('#matcher');
  function recalc(){
    const duration=$('#duration').value, area=$('#area').value, interest=$('#interest').value;
    const eligible=catalog.filter(r=>r.section==='trips'&&(!duration||r.duration===duration)&&
      (!area||r.area===area)&&(!interest||r.interests.includes(interest)));
    $('#match-info').textContent=eligible.length?
      '共 '+eligible.length+' 条匹配的编辑路线，点击查看顺序和交通建议。':
      '暂无同时满足这些条件的路线。可去掉一个条件或清除筛选。';
    const results=$('#matches');
    results.replaceChildren();
    for(const r of eligible){
      const card=node('article'), a=node('a',undefined,'card'),frame=node('div',undefined,'frame');
      const text=node('div',undefined,'text');
      const img=node('img');img.alt='';img.loading='lazy';img.src=r.thumb?'/static/img/'+r.thumb+'.webp':'/static/logo.svg';
      a.href=r.url;
      frame.append(img,node('span',r.duration+' · '+r.area));
      text.append(node('h3',r.title),node('p',r.intro),node('small',r.interests.join(' · ')));
      a.append(frame,text);card.append(a);results.append(card);
    }
  }
  form.onchange=recalc;
  form.onreset=()=>setTimeout(recalc);
  form.onsubmit=e=>e.preventDefault();
  recalc();

  const bill=$('#amounts'),storeKey='zp3-budget';
  const inputs=[...bill.querySelectorAll('input')];
  try{
    const previous=JSON.parse(localStorage.getItem(storeKey)||'{}');
    for(const field of inputs)if(typeof previous[field.name]==='string')field.value=previous[field.name];
  }catch{}
  const money=new Intl.NumberFormat('zh-CN',{style:'currency',currency:'CNY'});
  function budget(save=false){
    if(!bill.checkValidity()){
      $('#money').textContent='人数和天数至少为 1，数量使用整数，费用不能为负数，最多保留两位小数。';
      $('#print-money').disabled=true;
      return;
    }
    $('#print-money').disabled=false;
    const cost=Object.fromEntries(inputs.map(f=>[f.name,Number(f.value)]));
    const {people,days,rooms,nights,ticket,meal,hotel,ride,extra}=cost;
    const fees={'门票':ticket*people,'餐饮':meal*people*days,'住宿':hotel*rooms*nights,'交通':ride,'其他':extra};
    const total=Object.values(fees).reduce((a,b)=>a+b,0);
    const out=$('#money');
    out.replaceChildren(node('strong',money.format(total)),node('p',people+' 人 · '+days+' 天 · 人均 '+money.format(total/people)));
    for(const [name,amount] of Object.entries(fees)){
      const line=node('div',name);line.append(node('span',money.format(amount)));out.append(line);
    }
    if(save){
      try{localStorage.setItem(storeKey,JSON.stringify(Object.fromEntries(new FormData(bill))))}
      catch{$('#money-note').textContent='当前浏览器未保存预算。'}
    }
  }
  bill.onsubmit=e=>e.preventDefault();
  bill.oninput=()=>budget(true);
  wire('#reset-money',()=>{
    bill.reset();try{localStorage.removeItem(storeKey)}catch{}budget();
  });
  budget();
}
