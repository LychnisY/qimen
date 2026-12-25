const $=id=>document.getElementById(id)
const cityData=require('tmap-citycoordinate').queryall()
const names=new Map(cityData.map(r=>[r.id,r.name]))
const places=new Map()
for(const {id,name,location,type} of cityData){
 const province=names.get(id.slice(0,2)+'0000')
 const city=names.get(id.slice(0,4)+'00')
 const label=[...new Set([province,city,name].filter(Boolean))].join(' / ')
 if(type!=='province'||['北京市','上海市','天津市','重庆市'].includes(name))
  places.set(label,Number(location.split(',')[0]))
}
function setupPlace(){
 $('place').oninput=()=>{
  const value=$('place').value.trim()
  $('lng').value=places.get(value)??''
  $('places').replaceChildren()
  if(value)for(const name of places.keys()){
   if(name.includes(value))$('places').append(new Option(name))
   if($('places').children.length>=40)break
  }
 }
 $('lng').oninput=()=>{if(places.get($('place').value)!==$('lng').valueAsNumber)$('place').value=''}
}
function label(p,k){
 const s=p.特殊状态,match=x=>s[x].some(v=>v.层===k)
 return match('刑墓并见')?'both':match('击刑')?'penalty':match('入墓')?'tomb':''
}
function description(p){
 const s=p.特殊状态
 const status=['击刑','入墓','刑墓并见'].map(k=>s[k].length?k+' · '+s[k].map(v=>v.层+v.干).join('、'):'').filter(Boolean)
 if(s.门迫)status.push('门迫 · '+p.八门+'克'+p.宫名)
 const growth=Object.entries(p.长生).map(([k,v])=>k+p[k]+' · '+Object.entries(v).map(([z,x])=>z+x).join('、'))
 return '<p>暗干 '+p.暗干+'　'+(p.旺衰?p.旺衰.季节+'季 · 星'+p.旺衰.九星+' / 门'+p.旺衰.八门:'')+'</p><p>'+(status.join('<br>')||'无刑、迫、墓')+'</p><p>'+growth.join('<br>')+'</p>'
}
function renderExtra(r){
 const ring=r.外圈干
 ;['top','left','right','bottom'].forEach((id,i)=>{
  $(id).innerHTML=ring.slice(i*3,i*3+3).map(x=>'<span title="'+x.层+'">'+x.地支+'<b>'+x.干+'</b></span>').join('')
 })
 const cells=Array.from($('grid').children)
 const name=n=>r.九宫.find(p=>p.宫号===n).宫名
 function clear(){
  $('focus').hidden=true
  $('selection').textContent=''
  cells.forEach(c=>c.classList.remove('picked'))
  document.querySelectorAll('#timeline button').forEach(c=>c.classList.remove('active'))
 }
 function mark(text,v,b){
  clear()
  b.classList.add('active')
  const value=text+' '+v.干支+' · '+v.落宫.map(name).join('、')
  $('focus').textContent=value
  $('focus').hidden=false
  const off=document.createElement('button')
  off.textContent='清除';off.onclick=clear;$('focus').append(off)
  $('selection').textContent=value+'　'+(v.干支[0]==='甲'?'甲仅高亮地支，遁'+v.取干+'供参考。':'')+'天盘 '+name(v.天盘宫)+' · 地盘 '+name(v.地盘宫)+(v.地盘为寄干?'（寄干，仅供参考）':'')+' · 地支 '+name(v.地支宫)
  cells.forEach((c,i)=>c.classList.toggle('picked',v.落宫.includes(r.九宫[i].宫号)))
 }
 const list=(id,items,click)=>{
  $(id).replaceChildren()
  items.forEach(v=>{
   const b=document.createElement('button')
   b.innerHTML=(v.起年||v.年份)+'<strong>'+v.干支+'</strong>'+v.天干十神+'<br>'+v.地支十神+'<div>'+(v.起始虚岁||v.虚岁)+'岁</div>'
   b.onclick=()=>click(v,b);$(id).append(b)
  })
 }
 function expand(v){
  $('yearTitle').textContent=v.起年+'–'+v.止年+' 年 · '+v.干支+'大运'
  list('years',v.流年,(x,b)=>mark(x.年份+' 流年',x,b))
  Array.from($('cycles').children).forEach((b,i)=>b.classList.toggle('expanded',r.大运[i]===v))
 }
 clear()
 $('yunTitle').textContent=r.性别+' · '+r.起运.方向+' · '+r.起运.起运年+' 年起运　按虚岁计，点击干支查看落宫。'+(r.时间.四柱反查区间?'反查按代表时刻估算起运。':'')
 list('cycles',r.大运,(v,b)=>{expand(v);mark(v.起年+' 大运',v,b)})
 const now=new Date().getFullYear()
 expand(r.大运.find(d=>d.起年<=now&&now<=d.止年)||r.大运[0])
 for(const key of ['年命','日柱']){
  const b=document.createElement('button')
  b.textContent=key+' '+r[key].干支
  b.onclick=()=>mark(key,r[key],b)
  $('yunTitle').append(b)
 }
 const jump=document.createElement('button');jump.textContent='查看九宫 ↑';jump.onclick=()=>$('focus').hidden?$('grid').scrollIntoView():$('focus').scrollIntoView()
 $('yunTitle').append(jump)
}
function library(get,open,toast){
 const key='guanxiang.v2'
 const read=()=>JSON.parse(localStorage.getItem(key)||'[]')
 function refresh(){
  $('records').replaceChildren()
  try{
   read().forEach(({r},i)=>$('records').append(new Option(r.时间.公历.slice(0,16)+' '+r.性别+' '+r.局.阴阳遁+r.局.局数,i)))
  }catch{toast('本机存储不可用，请使用 JSON 下载')}
  if(!$('records').length)$('records').append(new Option('暂无记录',''))
 }
 function write(rows){
  try{localStorage.setItem(key,JSON.stringify(rows));refresh();return true}
  catch{toast('存储失败，请下载 JSON');return false}
 }
 $('store').onclick=()=>{
  const {r,input}=get()
  try{if(write([{r,input},...read()]))toast('已保存至当前浏览器')}catch{toast('无法写入本机存储')}
 }
 $('restore').onclick=()=>{const x=read()[$('records').value];if(x)open(x)}
 $('remove').onclick=()=>{
  const rows=read(),i=$('records').value
  if(rows[i]&&confirm('删除选中的本机命盘和笔记？')){rows.splice(+i,1);write(rows)}
 }
 refresh()
}
module.exports={setupPlace,description,label,renderExtra,library}
