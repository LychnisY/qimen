const {Solar,Lunar,LunarYear}=require('lunar-javascript')
const calc=require('3meta/lib/qimen/calculator')
const {JIAZI,YANGDUN_JIEQI,POST_HORSE_MAP,PALACE_BRANCHES,GONG_NAME,PALACE_FIVE_ELEMENTS}=require('3meta/lib/data/constants')
const layout=[4,9,2,3,5,7,8,1,6]
const nums='〇一二三四五六七八九'
function date(y,m,d,h,i,lunar=false){
  if(![y,m,d,h,i].every(Number.isInteger)||y<1901||y>2100||h<0||h>23||i<0||i>59||d<1) throw Error('请输入 1901–2100 年内有效的日期和时间')
  try{
    if(lunar) return Lunar.fromYmdHms(y,m,d,h,i,0).getSolar()
    if(m>=1&&m<=12&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()) return Solar.fromYmdHms(y,m,d,h,i,0)
  }catch{}
  throw Error('该日期不存在，请检查月份和天数')
}
function pillars(l,split=false){
  return [l.getYearInGanZhiExact(),l.getMonthInGanZhiExact(),split?l.getDayInGanZhiExact2():l.getDayInGanZhiExact(),l.getTimeInGanZhi()]
}
// Each matching sexagenary year spans parts of two civil years.
// Split a double-hour at a solar term if the term changes the chart.
function lookup(input,split=false){
  const key=input.replace(/[\s，,、]/g,'')
  const parts=key.match(/../g)
  if(key.length!==8||!parts.every(p=>JIAZI.includes(p))) throw Error('请按年、月、日、时输入四组有效干支，例如 乙亥 甲申 己卯 辛未')
  const [year,,day,hour]=parts, out=[]
  const start='子丑寅卯辰巳午未申酉戌亥'.indexOf(hour[1])*2-1
  for(let y=1900;y<=2100;y++){
    if((y-1864)%60!==JIAZI.indexOf(year))continue
    const jan=Solar.fromYmd(y,1,1)
    const offset=(JIAZI.indexOf(day)-JIAZI.indexOf(jan.getLunar().getDayInGanZhi())+60)%60
    for(let n=offset;n<405;n+=60){
      for(const h of split&&start===-1?[0,23]:[start]){
      const base=jan.next(n)
      const at=k=>{
        const t=base.nextHour(h+Math.floor(k/60))
        return Solar.fromYmdHms(t.getYear(),t.getMonth(),t.getDay(),t.getHour(),k%60,0)
      }
      const length=split&&start===-1?60:120
      const first=at(0), last=at(length-1)
      const marks=[0,length]
      const term=last.getLunar().getPrevJieQi().getSolar()
      if(term.isAfter(first)){
        const delta=Math.ceil((term.getJulianDay()-first.getJulianDay())*1440-0.00001)
        if(delta>0&&delta<length)marks.splice(1,0,delta)
      }
      // 阴盘以农历日期取数，子时跨午夜时即使四柱相同也可能换局。
      if(h===-1)marks.push(60)
      const sorted=[...new Set(marks)].sort((a,b)=>a-b)
      sorted.slice(0,-1).forEach((a,j)=>{
        const b=sorted[j+1]-1,s=at(a)
        if(s.getYear()<1901||s.getYear()>2100||pillars(s.getLunar(),split).join('')!==key)return
        out.push({s:at(Math.ceil((a+b)/2)),range:[s,at(b)].map(v=>v.toYmdHms().slice(0,16))})
      })
      }
    }
  }
  return out
}
// NOAA fractional-year approximation, longitude positive east, clock UTC+8.
function solarClock(s,longitude){
  if(!Number.isFinite(longitude)||Math.abs(longitude)>180)throw Error('经度须在 -180 至 180 度之间')
  const y=s.getYear(),jan=Date.UTC(y,0,1),ms=Date.UTC(y,s.getMonth()-1,s.getDay(),s.getHour(),s.getMinute())
  const angle=2*Math.PI*(ms-jan-43200000)/(Date.UTC(y+1,0,1)-jan)
  const eq=229.18*(0.000075+0.001868*Math.cos(angle)-0.032077*Math.sin(angle)-0.014615*Math.cos(2*angle)-0.040849*Math.sin(2*angle))
  const seconds=Math.round((4*(longitude-120)+eq)*60)
  const t=new Date(ms+seconds*1000)
  return Solar.fromYmdHms(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate(),t.getUTCHours(),t.getUTCMinutes(),t.getUTCSeconds())
}
function chart(s,range=null,{method='chaibu',longitude=null,manual=0,sex="男",bySex=false,split=false,place=null}={}){
  const yin=method==='yin'
  if(!Number.isInteger(manual)||Math.abs(manual)>9)throw Error('局数无效')
  if(range&&longitude!==null)throw Error('四柱反查不重复校正时间')
  const clock=longitude===null?s:solarClock(s,longitude)
  const original=s.getLunar(),l=clock.getLunar()
  const [年,月]=pillars(original),[,,日,时]=pillars(l,split)
  const term=original.getPrevJieQi(), 节气=term.getName(),yang=manual?manual>0:!!YANGDUN_JIEQI[节气]
  const branch=x=>'子丑寅卯辰巳午未申酉戌亥'.indexOf(x[1])+1
  const parts=[branch(年),Math.abs(l.getMonth()),l.getDay(),branch(时)]
  const 元=yin?null:calc.getYuan(日), 阴阳遁=yang?'阳遁':'阴遁'
  const 局数=Math.abs(manual)||(yin?(parts.reduce((a,b)=>a+b,0)%9||9):calc.getJuShu(节气,元,yang))
  const next=original.getNextJieQi()
  const 月将='丑子亥戌酉申未午巳辰卯寅'['冬至 大寒 雨水 春分 谷雨 小满 夏至 大暑 处暑 秋分 霜降 小雪'.split(' ').indexOf(original.getPrevQi().getName())]
  const earth=calc.arrangeDiPan(局数,yang),旬首=calc.getXunShou(时)
  const chief=calc.getZhiFuInfo(旬首,earth)
  const pos=calc.getZhiFuLuoGong(时,旬首,earth,yang,'kun2').position
  const envoy=calc.getZhiShiInfo(时,chief.position,yang,'kun2')
  const sky=calc.arrangeTianPan(chief.star,pos,earth,yang,'kun2')
  const gods=calc.arrangeDeities(pos,yang,'kun2'),doors=calc.arrangeGates(envoy.position,envoy.gate,yang,'kun2')
  const 时空亡=l.getTimeXunKong(),时驿马=Object.entries(POST_HORSE_MAP).find(([k])=>k.includes(时[1]))[1]
  const 九宫=layout.map((宫号,i)=>{
    const name=GONG_NAME[宫号],branches=PALACE_BRANCHES[宫号],p=sky.get(宫号)
    const star=[p.star].flat()[0],q=star==='天芮',center=宫号===5
    return {宫号,宫名:name+nums[宫号]+'宫',方位:['东南','南','西南','东','中央','西','东北','北','西北'][i],五行:PALACE_FIVE_ELEMENTS[name],地支:branches,
      八神:gods.get(宫号)??null,九星:center?null:star,八门:doors.get(宫号)??null,天盘干:center?null:[p.heavenlyStem].flat()[0],地盘干:earth.get(宫号),
      寄星:q?'天禽':null,天盘寄干:q?earth.get(5):null,地盘寄干:宫号===2?earth.get(5):null,
      空亡地支:branches.filter(x=>时空亡.includes(x)),驿马:branches.includes(时驿马)}
  })
  const {annotate,fortune}=require('./fortune')
  const 外圈干=annotate(九宫,月[1],时[0],chief,envoy,pos,yang,earth)
  return {格式:'奇门出生盘/2.0',出生地:place,外圈干,...fortune(九宫,original,日,年,sex,bySex),规则:{
    暗干:'值使门起时干，符使同宫或甲时按 3meta 中宫规则处理，阳顺阴逆。独立于外圈十二位干。',
    落宫:'高亮取天盘含寄干、地盘主干和地支宫去重，地盘寄干位置另列。甲干另列遁干位置，高亮仅取地支宫。',
    刑迫墓:'天地盘及寄干逐一判断，门克宫为门迫。',盘式:yin?'阴盘命理奇门':'时家转盘 · 拆补法',定局:manual?'手动指定':yin?'年支序数 + 农历月 + 农历日 + 时支序数，除九余零取九，闰月沿用月数':'节气三元',取数:yin&&!manual?parts:null,时区:'固定 UTC+08:00，不校正夏令时',真太阳时:longitude===null?null:{东经度:longitude,算法:'NOAA 均时差近似，校正日时及农历取数，交节用原时刻'},换日:split?'早晚子时，午夜换日柱，子时干连续':'23:00 子初换日柱，农历日按午夜换',年月:'立春换年，按节换月',寄宫:'中五寄坤二，天禽随天芮，中宫保留原地盘干'},
    时间:{公历:s.toYmdHms(),农历:original.toString(),起盘时刻:clock.toYmdHms(),起盘农历:l.toString(),四柱反查区间:range,说明:range?'区间精度为分钟，公历取代表时刻，并非确切出生分钟':longitude===null?'北京时间':'真太阳时近似值',节气,交节:term.getSolar().toYmdHms(),下个节气:next.getName(),下次交节:next.getSolar().toYmdHms(),月将},
    四柱:{年,月,日,时},局:{阴阳遁,局数,元,旬首,遁干:chief.heavenlyStem,值符星:chief.star,值符落宫:pos,值使门:envoy.gate,值使落宫:envoy.position,时空亡,时驿马},
    读盘说明:'九宫按南上北下、从左至右逐行排列。落宫数字对应宫号。寄星与天盘寄干相配。空亡和驿马取时柱。null 表示该项无独立排布，空数组表示无命中。',九宫}
}
module.exports={chart,date,lookup,nums,LunarYear}
