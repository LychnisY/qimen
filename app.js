const {chart,date,lookup,nums,LunarYear}=require('./engine')
const $=id=>document.getElementById(id)
const extra=require('./extras')
let mode=0, result, timer, current, rangeNow
const ids=['year','month','day','hour','minute','gz','method','manual','sex','direction','place','lng']
function capture(){return {mode,split:$('split').checked,solar:$('solar').checked,values:ids.map(k=>$(k).value)}}
function hint(){$('sexHint').textContent=$('direction').value==='web'?'网页对照按年干阳顺阴逆，不区分男女。':'阳男阴女顺排，阴男阳女逆排。'}
$('direction').onchange=hint
extra.setupPlace()
const pad=n=>String(n).padStart(2,'0')
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const compass='<svg viewBox="-50 -50 100 100" fill="currentColor" aria-hidden="true"><circle r="48" stroke="currentColor" fill="none"/><circle r="24" stroke="currentColor" fill="none"/><path d="M0 -20a20 20 0 0 1 0 40a10 10 0 0 1 0 -20a10 10 0 0 0 0 -20"/><circle cy="-10" r="3"/><circle cy="10" r="3" fill="#164b41"/>'+seq(8,i=>'<g transform="rotate('+i*45+')">'+seq(3,j=>'<path stroke="currentColor" stroke-width="3.5" transform="translate(0 '+(-42+j*6)+')" d="'+([5,0,6,7,2,1,4,3][i]&(1<<j)?'M-10 0H10':'M-10 0H-2M2 0H10')+'"/>')+'</g>')+'</svg>'
document.querySelector('.logo').innerHTML=compass
for(const [id,path] of [['copy','M8 8h12v13H8zM5 16H3V3h12v2'],['save','M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6']]){
 $(id).insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round"><path d="'+path+'"/></svg>')
}
function refresh(){
 const y=+$('year').value
 const leap=mode===1&&y>=1901&&y<=2100&&Number.isInteger(y)?LunarYear.fromYear(y).getLeapMonth():0
 const m=+$('month').value||8
 $('month').innerHTML=seq(12,i=>'<option value="'+(i+1)+'">'+(i+1)+'月</option>'+(leap===i+1?'<option value="-'+leap+'">闰'+leap+'月</option>':''))
 $('month').value=m<0&&-m!==leap?-m:m
}
for(const [id,len,offset,end,val] of [['day',31,1,'日',16],['hour',24,0,'时',14],['minute',60,0,'分',30]]){
 $(id).innerHTML=seq(len,i=>'<option value="'+(i+offset)+'">'+pad(i+offset)+end+'</option>')
 $(id).value=val
}
function dirty(){
 $('store').disabled=$('save').disabled=$('copy').disabled=true
 $('timeline').inert=true
 $('notes').disabled=true
 for(const k of ['prev','next','reset'])$(k).disabled=true
 $('status').textContent='输入已更改，下方仍是上次的命盘。请重新生成。'
 $('options').innerHTML=$('error').textContent=''
}
$('form').oninput=dirty
for(const sign of [1,-1])for(let j=1;j<=9;j++)$('manual').add(new Option((sign>0?'阳':'阴')+'遁'+nums[j]+'局',sign*j))
function sunSettings(){
 $('sun').hidden=mode===2
 $('geo').hidden=$('lng').disabled=mode===2||!$('solar').checked
}
$('solar').onchange=sunSettings
$('year').oninput=refresh
Array.from($('tabs').children).forEach((btn,i)=>btn.onclick=()=>{
 if(mode===i)return
 mode=i
 sunSettings()
 for(const b of $('tabs').children)b.classList.toggle('on',b===btn)
 $('fields').hidden=$('year').disabled=i===2
 $('bazi').hidden=i!==2
 $('submit').textContent=i===2?'反查出生时段':'生成命盘'
 refresh();dirty()
})
function show(s,range,notes=''){
 result=chart(s,range,{method:$('method').value,manual:+$('manual').value,sex:$('sex').value,split:$('split').checked,bySex:$('direction').value==='sex',place:$('lng').disabled?null:$('place').value||null,longitude:$('lng').disabled?null:$('lng').valueAsNumber})
 current=s;rangeNow=range
 $('notes').value=notes
 $('notes').disabled=$('timeline').inert=$('store').disabled=false
 for(const k of ['prev','next','reset'])$(k).disabled=false
 const {时间:t,局:j,四柱:g,九宫:board}=result
 $('stamp').textContent=(range?'反查 '+range.join(' 至 '):t.公历.slice(0,16))+'　·　农历 '+t.农历
 const summary=document.createElement('div')
 summary.className='summary'
 summary.textContent=result.规则.盘式+' · '+($('manual').value==='0'?'自动定局':'手动定局')+' · '+(result.规则.真太阳时?'真太阳时 ≈ '+t.起盘时刻.slice(0,16):'北京时间')
 $('stamp').append(summary)
 $('pillars').innerHTML=Object.entries(g).map(([k,v])=>'<div class="pillar"><span>'+k+'柱</span>'+v[0]+'<br>'+v[1]+'</div>').join('')
 $('facts').innerHTML=pairs({[t.节气]:t.交节.slice(0,16),[t.下个节气]:t.下次交节.slice(0,16),月将:t.月将,...(j.元?{三元:j.元}:{}),旬首:j.旬首+' 遁'+j.遁干,值符:j.值符星+' · '+nums[j.值符落宫]+'宫',值使:j.值使门+' · '+nums[j.值使落宫]+'宫','空亡 / 驿马':j.时空亡+' / '+j.时驿马})
 if(result.规则.取数)$('facts').innerHTML+=pairs({定局取数:result.规则.取数.join(' + ')+' → '+j.局数+' 局'})
 $('grid').innerHTML=board.map(p=>{
  if(p.宫号===5)return '<button class="cell center" aria-label="中五宫">'+compass+j.阴阳遁+nums[j.局数]+'局<div>中五 · 地'+p.地盘干+' 暗'+p.暗干+'</div></button>'
  const tag=x=>x?'<span class="mark">'+x+'</span>':''
  const stem=k=>'<span><em>'+k+'</em><span class="'+extra.label(p,k+'盘干')+'">'+p[k+'盘干']+'</span><sub class="'+extra.label(p,k+'盘寄干')+'">'+(p[k+'盘寄干']||'')+'</sub></span>'
  return '<button class="cell"><div class="cellhead"><span>'+p.宫名+' '+p.五行+'</span><span>暗 '+p.暗干+'</span></div><div class="line"><strong class="god">'+p.八神+'</strong><div>'+tag(p.空亡地支.length?'空':'')+tag(p.驿马?'马':'')+'</div></div><div class="line"><strong class="star">'+p.九星+(p.寄星?'<sub>禽</sub>':'')+'</strong>'+stem('天')+'</div><div class="line"><strong class="gate '+(p.特殊状态.门迫?'pressure':'')+'">'+p.八门+'</strong>'+stem('地')+'</div></button>'
 }).join('')
 Array.from($('grid').children).forEach((b,i)=>b.onclick=()=>{
  const p=board[i]
  modal(p.宫名+' · '+p.方位+' · '+p.五行,pairs({地支:p.地支.join('、'),八神:p.八神,九星:p.九星,八门:p.八门,天盘干:p.天盘干,地盘干:p.地盘干,寄星:p.寄星,天盘寄干:p.天盘寄干,地盘寄干:p.地盘寄干,空亡:p.空亡地支.join('、'),驿马:p.驿马?j.时驿马:null})+extra.description(p)+'<p>'+result.规则.寄宫+'。小字表示寄星或寄干。</p>')
 })
 extra.renderExtra(result)
 $('save').disabled=$('copy').disabled=false
 $('status').textContent=$('error').textContent=''
}
function pairs(obj){return Object.entries(obj).map(([k,v])=>'<div class="pair"><span>'+k+'</span>'+(v||'—')+'</div>').join('')}
function modal(title,body){
 $('detail').innerHTML='<h2>'+title+'</h2>'+body
 document.querySelector('dialog').showModal()
}
$('close').onclick=()=>document.querySelector('dialog').close()
$('help').onclick=()=>modal('排盘说明','<p>默认展示示例盘。请输入 1901–2100 年的北京时间，按分钟起盘。使用固定 UTC+8，不自动处理夏令时。可输入出生地经度，按 NOAA 均时差近似校正真太阳时，临近时辰边界请复核。四柱反查按北京时间，不重复校正。农历闰月在月份列表中单列。</p><p>阴盘命理模式按年支、农历月、农历日、时支相加除九取余，子为一，余零取九。闰月沿用月数。冬至起阳遁，夏至起阴遁。也可切换时家拆补法或手动指定局数。立春换年，按节换月，默认 23 点换日柱，勾选早晚子时后午夜换日柱，时干连续。农历日午夜换。中五寄坤二，天禽随天芮。南上北下，空、马分别表示时旬空亡和时驿马。</p><p>四柱反查会列出所有匹配时段。若时辰内有交节，会分段排盘。导出含出生信息，请仅向信任的对象分享。</p><p>外圈按热卜样例的十二地支位置列干。宫内暗干另按值使法计算。大运网页对照按年干阳顺阴逆，可切换按性别排运。出生地为地区中心近似值，可手动修正。</p><p>计算组件：tmap-citycoordinate 1.0.1、3meta 2.7.0、lunar-javascript 1.7.9。供传统文化研究参考。</p>')
$('form').onsubmit=e=>{
 e.preventDefault();dirty()
 try{
  if(mode!==2)show(date(...['year','month','day','hour','minute'].map(k=>+$(k).value),mode===1))
  else{
   const choices=lookup($('gz').value,$('split').checked)
   if(!choices.length)throw Error('未找到匹配时段，请检查四柱顺序、干支和换日口径。')
   $('options').textContent='请选择出生时段'
   choices.forEach(({s,range})=>{
    const b=document.createElement('button')
    b.type='button';b.textContent=range[0]+' 至 '+(range[1].slice(0,10)===range[0].slice(0,10)?range[1].slice(11):range[1])
    b.onclick=()=>{show(s,range);for(const c of $('options').children)c.classList.toggle('primary',c===b);focusBoard()}
    $('options').append(b)
   })
   return
  }
  focusBoard()
 }catch(err){$('error').textContent=err.message}
}
function focusBoard(){if(innerWidth<=940)document.querySelector('article').scrollIntoView({behavior:'smooth'})}
function toast(t){clearTimeout(timer);$('toast').textContent=t;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2300)}
const record=()=>({...result,笔记:$('notes').value})
const json=()=>JSON.stringify(record(),null,2)
function step(delta){
 const j=result.局
 const idx=j.局数-1+(j.阴阳遁==='阴遁'?9:0)
 const n=(idx+delta+18)%18
 $('manual').value=delta?(n>=9?-(n-8):n+1):0
 show(current,rangeNow,$('notes').value)
}
$('prev').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
$('reset').onclick=()=>step(0)
extra.library(()=>({r:record(),input:capture()}),({r,input})=>{
 $('tabs').children[input.mode].click()
 $('split').checked=input.split;$('solar').checked=input.solar
 ids.forEach((k,i)=>{$(k).value=input.values[i];if(k==='year')refresh()})
 sunSettings();hint();$('options').replaceChildren()
 const a=r.时间.公历.split(/[- :]/).map(Number)
 const s=require('lunar-javascript').Solar.fromYmdHms(...a)
 show(s,r.时间.四柱反查区间,r.笔记)
 focusBoard();toast('已打开本机命盘')
},toast)
$('save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([json()],{type:'application/json;charset=utf-8'}))
 a.download='奇门命盘-'+result.时间.公历.replace(/\D/g,'').slice(0,12)+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(json());toast('已复制命盘 JSON，可粘贴给 AI')}
 catch{modal('请手动复制','<textarea readonly style="width:100%;height:240px"></textarea>');const area=document.querySelector('textarea');area.value=json();area.select()}
}
refresh();show(date(1995,8,16,14,30))
$('status').textContent='示例命盘 · 修改出生信息后点击生成命盘'
