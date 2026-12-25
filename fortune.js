const {LunarUtil}=require('lunar-javascript')
const {GATE_FIVE_ELEMENTS,LIUJIA_XUN,JIAZI}=require('3meta/lib/data/constants')
const {calcStatus,getSeasonByMonthBranch,calcGrowth}=require('3meta/lib/analysis')
const {calculateHiddenStems}=require('3meta/lib/qimen/calculator')
const tomb={乙:6,丙:6,戊:6,丁:8,己:8,庚:8,辛:4,壬:4,癸:2}
const penalty={戊:3,己:2,庚:8,辛:9,壬:4,癸:4}
const controls={木:'土',土:'水',水:'火',火:'金',金:'木'}
const layers=['天盘干','天盘寄干','地盘干','地盘寄干']
function annotate(board,month,hour,chief,envoy,pos,yang,earth){
 const hidden=calculateHiddenStems(envoy.position,hour==='甲'?chief.heavenlyStem:hour,yang,hour,pos,earth)
 const season=getSeasonByMonthBranch(month)
 for(const p of board){
  const n=p.宫号
  p.暗干=hidden.get(n)
  p.特殊状态={入墓:[],击刑:[],刑墓并见:[],门迫:controls[GATE_FIVE_ELEMENTS[p.八门]]===p.五行,空亡:!!p.空亡地支.length,驿马:p.驿马}
  p.长生={}
  for(const k of layers){
   const 干=p[k]
   if(!干||n===5)continue
   const item={层:k,干}
   if(tomb[干]===n)p.特殊状态.入墓.push(item)
   if(penalty[干]===n)p.特殊状态.击刑.push(item)
   if(tomb[干]===n&&penalty[干]===n)p.特殊状态.刑墓并见.push(item)
   p.长生[k]=Object.fromEntries(p.地支.map(z=>[z,calcGrowth(干,z)]))
  }
  if(n!==5){
   const status=calcStatus(p.九星,p.八门,season)
   p.旺衰={季节:season,九星:status.star,八门:status.gate}
  }
 }
 // 热卜外圈每个角宫取两层，四正宫取天盘。与值使法暗干分开保存。
 const ring=['地盘干','天盘干','天盘干','天盘干','天盘干','地盘干','地盘干','天盘干','天盘干','天盘干','天盘干','地盘干']
 return [...'巳午未辰卯寅申酉戌丑子亥'].map((地支,i)=>{
   const p=board.find(c=>c.地支.includes(地支))
   return {地支,宫号:p.宫号,层:ring[i],干:p[ring[i]]}
 })
}
function fortune(board,original,day,year,sex,bySex){
 const locate=(gz)=>{
  const 天干=gz[0],地支=gz[1],干=LIUJIA_XUN[gz]||天干
  const find=(k,r)=>board.find(p=>p.宫号!==5&&(p[k]===干||p[r]===干))?.宫号
  const 天盘宫=find('天盘干','天盘寄干'),地盘宫=find('地盘干','地盘寄干'),地支宫=board.find(p=>p.地支.includes(地支)).宫号
  const 地盘为寄干=board.find(p=>p.宫号===地盘宫).地盘寄干===干
  const 落宫=[...new Set(天干==='甲'?[地支宫]:地盘为寄干?[天盘宫,地支宫]:[天盘宫,地盘宫,地支宫])].sort((a,b)=>a-b)
  return {干支:gz,天干十神:LunarUtil.SHI_SHEN[day[0]+天干],地支十神:LunarUtil.SHI_SHEN[day[0]+LunarUtil.ZHI_HIDE_GAN[地支][0]],取干:干,天盘宫,地盘宫,地盘为寄干,地支宫,落宫}
 }
 const yun=original.getEightChar().getYun(bySex&&sex==='女'?0:1,1)
 const birth=original.getSolar().getYear()
 const 大运=yun.getDaYun(9).slice(1).map(d=>{
  const 起年=d.getStartYear()
  const 流年=Array.from({length:10},(_,i)=>{
   const 年份=起年+i
   return {年份,虚岁:年份-birth+1,...locate(JIAZI[(年份-4)%60])}
  })
  return {起年,止年:起年+9,起始虚岁:起年-birth+1,...locate(d.getGanZhi()),流年}
 })
 return {性别:sex,年命:locate(year),日柱:locate(day),起运:{规则:bySex?'按性别与年干阴阳顺逆':'网页版对照，按年干阳顺阴逆，不区分性别',方向:yun.isForward()?'顺排':'逆排',起运年:大运[0].起年,依据:'按北京时间至节令的时辰数折算，三天一年。流年按公历年份标注，虚岁按出生年份起一岁。'},大运}
}
module.exports={annotate,fortune}
