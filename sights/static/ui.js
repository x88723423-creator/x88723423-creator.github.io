'use strict';
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const catalog=JSON.parse($('#catalog').textContent);
const rows=Object.fromEntries(catalog.map(r=>[r.slug,r]));
const slug=document.body.dataset.slug;
const wire=(sel,fn)=>{const el=$(sel);if(el)el.onclick=fn};
function node(tag,text,cls){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function choose(button){
  for(const b of button.parentElement.children)b.setAttribute('aria-pressed',b===button);
}
let timer;
function notice(message){
  clearTimeout(timer);
  const toast=$('#toast');
  toast.hidden=false;toast.textContent=message;
  timer=setTimeout(()=>toast.hidden=true,2400);
}
function menu(show){
  $('#menu').setAttribute('aria-expanded',show);
  $('#nav').classList.toggle('open',show);
}
wire('#menu',()=>menu(!$('#nav').classList.contains('open')));
document.addEventListener('click',e=>{if(!e.target.closest('header'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
window.addEventListener('scroll',()=>$('.up').hidden=scrollY<550,{passive:true});

if($('.hero')){
  const slides=[
    ['山水昭平','茶乡','一江碧水绕古镇，万亩茶山入画来。','scroll','黄姚古镇 · 意境绘','/sights/huangyao/'],
    ['古巷黄姚','旧街','走过青石板路，抬头看远山。','source2','黄姚古镇 · 实景','/sights/huangyao/'],
    ['山居人家','桂东','雨雾散去，山脚下的村庄醒了。','city6','昭平山野 · 实景','/about/#album']
  ];
  let i=0;
  function slide(offset){
    i=(i+offset+slides.length)%slides.length;
    const [title,seal,desc,pic,label,href]=slides[i];
    $('.hero').classList.toggle('real',i!==0);
    $('.painting').src='/static/img/'+pic+'.webp';
    $('.painting').alt=label;
    $('.hero h1 span').textContent=title;$('.hero h1 b').textContent=seal;
    $('.hero p').textContent=desc;$('.place span').textContent=label;
    $('.place').href=href;
    $('.controls strong').textContent='0'+(i+1);
    $('.controls i').style.setProperty('--fraction',(i+1)/3*100+'%');
  }
  wire('#prev',()=>slide(-1));wire('#next',()=>slide(1));
}
for(const d of $$('dialog')){
  d.querySelector('.close').onclick=()=>d.close();
  d.onclick=e=>{
    const r=d.getBoundingClientRect();
    if(e.target===d && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
  };
}
for(const b of $$('[data-filter]'))b.onclick=()=>{
  choose(b);
  for(const a of $$('[data-tag]'))a.hidden=!!b.dataset.filter&&b.dataset.filter!==a.dataset.tag;
};
const photos=[...$$('[data-photo]')];
let photoIndex=0;
function view(i){
  photoIndex=(i+photos.length)%photos.length;
  const b=photos[photoIndex],img=$('#viewer img');
  img.src='/static/img/'+b.dataset.photo+'.webp';img.alt=b.textContent;
  $('#viewer span').textContent=b.textContent+' · '+(photoIndex+1)+' / '+photos.length;
  if(!$('#viewer').open)$('#viewer').showModal();
}
photos.forEach((b,i)=>b.onclick=()=>view(i));
wire('#back',()=>view(photoIndex-1));wire('#forward',()=>view(photoIndex+1));
$('#viewer').onkeydown=e=>{
  if(e.key==='ArrowLeft')view(photoIndex-1);
  if(e.key==='ArrowRight')view(photoIndex+1);
};

function entry(row){
  const a=node('a',undefined,'result');a.href=row.url;
  const img=node('img');img.src=row.thumb?'/static/img/'+row.thumb+'.webp':'/static/logo.svg';img.alt='';img.loading='lazy';
  const label=node('div');label.append(node('b',row.title),node('small',row.kind+' · '+row.tag));
  a.append(img,label);return a;
}
const services=[
  ['交通 · 住宿 · 门票 · 常用电话','tools','city1-sm'],
  ['天气预报','tools/#weather','city6-sm'],
  ['地图 · 停车 · 充电 · 医院 · 药店 · 厕所','map','city1-sm'],
  ['茶产业数据','data','7'],['县情 · 实景相册','about','source3-sm'],
  ['乡镇图鉴','towns','city6-sm'],['活动日历与优惠','events','source1-sm'],
  ['选路线 · 旅行预算','planner','1'],['旅行夹 · 离线指南','book','source0-sm']
].map(([title,path,thumb])=>({title,url:'/'+path+(path.includes('#')?'':'/'),thumb,kind:'指南',tag:'便民服务'}));
function search(){
  const q=$('#term').value.trim().toLowerCase(),result=$('#results');
  const matches=[...catalog,...services].filter(r=>[r.title,r.kind,r.tag,r.intro,r.area,r.interests?.join(' ')].join(' ').toLowerCase().includes(q));
  result.replaceChildren(...matches.map(entry));
  if(!matches.length)result.append(node('p','没有匹配的条目，试试“古镇”或“茶”。'));
}
$('#term').oninput=search;
$('#term').onkeydown=e=>{
  if(e.key==='Escape'&&!e.isComposing){e.preventDefault();$('#finder').close()}
};
for(const b of $$('[data-term]'))b.onclick=()=>{$('#term').value=b.dataset.term;search()};
function openSearch(q=''){
  menu(false);$('#term').value=q;$('#finder').showModal();$('#term').focus();search();
}
wire('#search',()=>openSearch());
$('#hero-search')?.addEventListener('submit',e=>{e.preventDefault(); openSearch(e.target.elements.q.value)});


const state={plan:[],likes:[],history:[]};
function load(){
  for(const key in state){
    try{
      const data=JSON.parse(localStorage.getItem('zp-guide:'+key)||'[]');
      if(Array.isArray(data))state[key]=[...new Set(data.filter(id=>typeof id==='string'&&Object.hasOwn(rows,id)))];
    }catch{notice('存储不可用，更改仅在本页有效')}
  }
}
function save(key){
  try{localStorage.setItem('zp-guide:'+key,JSON.stringify(state[key]))}
  catch{notice('无法写入浏览器，关闭页面后更改会丢失')}
}
load();
if(slug){
  state.history=[slug,...state.history.filter(id=>id!==slug)].slice(0,30);
  save('history');
}
function sync(){
  for(const b of $$('[data-like]')){
    const liked=state.likes.includes(b.dataset.like);
    b.setAttribute('aria-pressed',liked);
    if(b.querySelector('span'))b.querySelector('span').textContent=liked?'已收藏':'收藏';
  }
  const add=$('[data-add]');
  if(add){
    const trip=['trips','weekend'].includes(rows[slug].section);
    const picked=trip?route().every(s=>state.plan.includes(s)):state.plan.includes(slug);
    add.querySelector('span').textContent=picked?'查看行程':trip?'采用路线':'加入行程';
    add.dataset.picked=picked?'yes':'no';
  }
}
function route(){return [...$$('.timeline a')].map(a=>a.pathname.split('/')[2])}
for(const b of $$('[data-like]'))b.onclick=()=>{
  const id=b.dataset.like,liked=state.likes.includes(id);
  state.likes=liked?state.likes.filter(k=>k!==id):[id,...state.likes];
  notice(liked?'已取消收藏':'已存入旅行夹');save('likes');sync();
};
wire('[data-add]',()=>{
  if($('[data-add]').dataset.picked==='yes'){location.href='/book/';return}
  const ids=['trips','weekend'].includes(rows[slug].section)?route():[slug];
  state.plan=[...new Set([...state.plan,...ids])];
  notice('已按顺序加入行程，重复条目已跳过');save('plan');sync();
});
sync();
let tab='plan';
function renderBook(){
  if(!$('#entries'))return;
  const container=$('#entries'),ids=state[tab];
  container.replaceChildren();
  $('#print').hidden=$('#shareplan').hidden=$('#copyplan').hidden=!ids.length||tab!=='plan';$('#clear').hidden=!ids.length;
  if(!ids.length)container.append(node('p',{plan:'打开攻略并选择“采用路线”，或在详情页逐个添加地点。',likes:'点击卡片上的爱心，收藏感兴趣的内容。',history:'浏览过的详情会显示在这里，最多保留 30 条。'}[tab],'blank'));
  ids.forEach((id,i)=>{
    const line=node('div',undefined,'bookrow'), tools=node('div',undefined,'rowtools');
    function action(text,fn,disabled=false){
      const b=node('button',text);b.disabled=disabled;
      b.setAttribute('aria-label',text+rows[id].title);
      b.onclick=()=>{fn();save(tab);renderBook()}; tools.append(b);
    }
    if(tab==='plan'){
      line.append(node('em',String(i+1).padStart(2,'0')));
      action('上移',()=>ids.splice(i-1,0,...ids.splice(i,1)),i===0);
      action('下移',()=>ids.splice(i+1,0,...ids.splice(i,1)),i===ids.length-1);
    }
    action('移除',()=>ids.splice(i,1));
    line.append(entry(rows[id]),tools);container.append(line);
  });
}
for(const b of $$('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab;choose(b);renderBook()};
wire('#clear',()=>{if(confirm('确认清空当前列表？')){state[tab]=[];save(tab);renderBook()}});
renderBook();
function sharedRoute(){
  if(!$('#incoming'))return;
  const params=new URLSearchParams(location.hash.slice(1));
  const ids=[...new Set((params.get('route')||'').split(',').filter(id=>
    Object.hasOwn(rows,id)&&rows[id].canPlan&&!['trips','weekend'].includes(rows[id].section)))];
  $('#incoming').hidden=!ids.length;
  $('#shared-list').replaceChildren(...ids.map(id=>entry(rows[id])));
  wire('#import-plan',()=>{
    state.plan=[...new Set([...state.plan,...ids])];
    save('plan');$('[data-tab="plan"]').click();
    history.replaceState(null,'',location.pathname);
    $('#incoming').hidden=true;
    notice('已加入我的行程，重复站点已跳过');
  });
}
sharedRoute();
window.addEventListener('hashchange',sharedRoute);
window.addEventListener('pageshow',e=>{if(e.persisted){load();sync();renderBook()}});
window.addEventListener('storage',()=>{load();sync();renderBook()});

async function copy(text,b){
  const label=b.innerHTML;
  try{await navigator.clipboard.writeText(text);b.textContent='已复制'}
  catch{window.prompt('请长按或选中复制',text);return}
  b.disabled=true;setTimeout(()=>{b.innerHTML=label;b.disabled=false},1600);
}
const localHost=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
wire('#copyplan',()=>copy('昭平行程\n'+state.plan.map((id,i)=>
  (i+1)+'. '+rows[id].title+(localHost?'':' '+location.origin+rows[id].url)).join('\n'),$('#copyplan')));
function share(url,trip=false){
  $('#url').value=url;$('#native').hidden=!navigator.share;
  $('#scope').textContent=localHost?'这是本机预览地址，仅本机可用。发布到公网后，链接和二维码将自动使用公开网址。':
    (trip?'只分享站点和顺序，不包含收藏与足迹。':location.pathname==='/book/'?'只分享旅行夹页面。分享自选站点请使用“分享路线”。':'扫码打开当前页面');
  $('#qr').replaceChildren();
  if(!localHost){
    try{
      const qr=qrcode(0,'M');qr.addData(url);qr.make();
      $('#qr').innerHTML=qr.createSvgTag(4,16);
    }catch{$('#qr').textContent='当前链接无法生成二维码，请复制链接。'}
  }
  $('#sharing').showModal();
}
for(const b of $$('[data-share]'))b.onclick=()=>share(location.pathname==='/book/'?location.origin+'/book/':location.href);
wire('#shareplan',()=>share(location.origin+'/book/#route='+state.plan.join(','),true));
wire('#copy',()=>copy($('#url').value,$('#copy')));
wire('#native',async()=>{try{await navigator.share({title:document.title,url:$('#url').value})}
 catch(e){if(e.name!=='AbortError')$('#scope').textContent='系统分享不可用，请复制链接。'}});

if($('#points')){
  let loaded=false;
  function showMap(b){
    choose(b);
    const name=b.textContent.trim(),town=b.dataset.zone==='黄姚';
    const point=town?{lng:111.20,lat:24.25}:{lng:110.8065,lat:24.1727};
    const params={keyword:name,city:'贺州市',src:'zhaopingGuide'};
    $('#mapname').textContent=name;
    $('#mapintro h3').textContent=name;
    $('#location-tip').textContent=b.dataset.tip;
    $('#navigate').href='https://uri.amap.com/search?'+new URLSearchParams({...params,callnative:0});
    if(!loaded)return;
    $('#amap').src='https://www.amap.com/ssr/embed/search?'+new URLSearchParams({...params,...point,platform:'pc'});
    $('#mapintro').hidden=true;$('#amap').hidden=false;
  }
  const points=[...$$('[data-map]')], layers=[...$$('[data-layer]')];
  function selectPoint(point){
    choose(layers.find(b=>b.dataset.layer===point.dataset.group));
    points.forEach(p=>p.hidden=p.dataset.group!==point.dataset.group);
    showMap(point);
  }
  function fromURL(){
    selectPoint(points.find(b=>b.dataset.map===location.hash.slice(1))||points[0]);
  }
  function pick(point){
    history.replaceState(null,'','#'+point.dataset.map);selectPoint(point);
  }
  for(const layer of layers)layer.onclick=()=>pick(points.find(b=>b.dataset.group===layer.dataset.layer));
  for(const point of points)point.onclick=()=>pick(point);
  wire('#loadmap',()=>{loaded=true;fromURL()});
  window.addEventListener('hashchange',fromURL);fromURL();
}
function conditions(code){
  if(code===0)return '晴';
  if(code<=2)return '晴间多云';
  if(code===3)return '阴';
  if(code<=48)return '雾';
  if(code<=57)return '毛毛雨';
  if(code<=67)return '雨';
  if(code<=77)return '雪';
  if(code<=82)return '阵雨';
  if(code<=86)return '阵雪';
  return '雷雨';
}
wire('#refresh',async()=>{
  const box=$('#forecast'),button=$('#refresh');
  button.disabled=true;box.textContent='正在查询县城天气…';
  const abort=new AbortController(),limit=setTimeout(()=>abort.abort(),8500);
  try{
    const params=new URLSearchParams({latitude:24.173,longitude:110.806,timezone:'Asia/Shanghai',
      current:'temperature_2m,weather_code',daily:'temperature_2m_max,temperature_2m_min,weather_code',forecast_days:3});
    const res=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:abort.signal});
    if(!res.ok)throw Error();
    const {daily,current}=await res.json();
    const now=node('b','县城 '+current.time.replace('T',' ')+'　'+conditions(current.weather_code)+' '+current.temperature_2m+'°C');
    const grid=node('div',undefined,'days');
    daily.time.forEach((d,i)=>grid.append(node('div',d.slice(5)+'　'+conditions(daily.weather_code[i])+'　'+Math.round(daily.temperature_2m_min[i])+'° ~ '+Math.round(daily.temperature_2m_max[i])+'°')));
    box.replaceChildren(now,grid);
  }catch{box.textContent='暂时无法取得天气，请稍后重试或查看下方中国天气网。'}
  finally{clearTimeout(limit);button.disabled=false}
});

if($('canvas[data-values]')){
  const canvas=$('canvas'),data=JSON.parse(canvas.dataset.values);
  let chart;
  function draw(b){
    choose(b);
    const key=b.dataset.key,unit=key==='area'?'万亩':'万吨',v=data.map(r=>r[key]);
    const pct=((v.at(-1)/v[0]-1)*100).toFixed(1);
    $('#summary').textContent=data.at(-1).year+' 年'+b.textContent+'为 '+v.at(-1)+' '+unit+'，比 '+data[0].year+' 年增长 '+pct+'%。';
    canvas.setAttribute('aria-label',data.map(r=>r.year+'年 '+r[key]+unit).join('，'));
    chart?.destroy();
    chart=new Chart(canvas,{type:'bar',data:{labels:data.map(r=>r.year),datasets:[{data:v,
      label:b.textContent+'（'+unit+'）',backgroundColor:['#b6cfae','#88af90','#5a8c70','#2d6148'],maxBarThickness:55,borderRadius:5}]},
      options:{animation:false,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,grace:'18%'}}},
      plugins:[{id:'numbers',afterDatasetsDraw(c){c.ctx.save();c.ctx.textAlign='center';c.ctx.fillStyle='#214d39';c.ctx.font='bold 14px sans-serif';c.getDatasetMeta(0).data.forEach((bar,i)=>c.ctx.fillText(v[i],bar.x,bar.y-8));c.ctx.restore()}}]});
  }
  for(const b of $$('[data-key]'))b.onclick=()=>draw(b);
  draw($('[data-key]'));
}
