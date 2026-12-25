const {chart,date,lookup}=require('./engine')
const assert=require('node:assert/strict')
assert.throws(()=>date(2023,2,29,12,0))
assert.throws(()=>date(2023,-2,30,12,0,true))
assert.equal(date(2023,-2,1,12,0,true).toYmd(),'2023-03-22')
assert.deepEqual(chart(date(1995,7,21,14,30,true)),chart(date(1995,8,16,14,30)))
assert.throws(()=>lookup('甲甲乙乙丙丙丁丁'))
const cases=[[1901,1,1,0,0],[2100,12,31,23,59],[1995,8,16,14,30],[2024,2,4,16,26],[2024,2,4,16,28],[2024,2,4,23,0],[2024,6,21,4,50],[2023,12,31,23,59]]
for(const a of cases){
 const s=date(...a),stamp=s.toYmdHms().slice(0,16),p=chart(s)
 const hit=lookup(Object.values(p.四柱).join('')).find(({range:[x,y]})=>x<=stamp&&y>=stamp)
 assert.ok(hit,stamp)
 assert.deepEqual(chart(hit.s).九宫,p.九宫)
}
assert.equal(chart(date(2024,2,4,16,26)).时间.节气,'大寒')
assert.equal(chart(date(2024,2,4,16,28)).时间.节气,'立春')
const types=new Set()
for(let i=0;i<366;i++){
 const {九宫:b,局:j}=chart(date(2024,1,1,i%24,0).next(i))
 types.add(j.阴阳遁+j.局数)
 const pos=n=>b.find(p=>p.宫号===n)
 assert.equal(pos(j.值使落宫).八门,j.值使门)
 assert.equal(pos(j.值符落宫).八神,'值符')
 assert.ok([pos(j.值符落宫).九星,pos(j.值符落宫).寄星].includes(j.值符星))
 for(const k of ['九星','八神','八门','地盘干','天盘干'])assert.equal(new Set(b.map(p=>p[k])).size,9)
 assert.equal(b.filter(p=>p.驿马).length,1)
 assert.equal(b.flatMap(p=>p.空亡地支).length,2)
}
assert.equal(types.size,18)
console.log('18 局、366 日结构检查及历法和反查边界测试通过')
// Observed public web examples: 阴盘命理奇门, 自动定局, 早晚子时关闭.
const samples=[
 [[1990,1,1,12,0],115.42,3,'己巳丙子丙寅甲午','天心6开门6申辰巳丑','白己辅己杜 玄丁英丁景 地乙庚芮乙庚死 六戊冲戊伤 天壬柱壬惊 阴癸任癸生 蛇丙蓬丙休 符辛心辛开'],
 [[1990,8,1,12,0],115.42,-4,'庚午癸未戊戌戊午','天任4生门4申子丑午','符癸任戊生 天己冲壬伤 地戊辅庚乙杜 蛇辛蓬己休 玄壬英丁景 阴丙心癸开 六丁柱辛惊 白庚乙芮丙死'],
 [[1995,8,16,14,30],115.42,-3,'乙亥甲申己卯辛未','天冲9伤门2巳戌亥午','蛇壬任乙休 符戊冲辛生 天乙辅己丙伤 阴庚蓬戊开 地辛英癸杜 六丁心壬惊 白癸柱庚死 玄己丙芮丁景'],
 [[2026,12,25,15,43],115.42,8,'丙午庚子癸酉庚申','天辅1杜门1寅子丑丑','六乙柱癸惊 白丙心己开 玄庚蓬辛丁休 阴辛丁芮壬死 地戊任乙生 蛇己英戊景 符癸辅庚杜 天壬冲丙伤'],
 [[1990,1,1,23,0],115.42,8,'己巳丙子丙寅己亥','天芮9死门7巳辰巳丑','天己英癸伤 符辛丁芮己杜 蛇乙柱辛丁景 地癸辅壬生 阴丙心乙死 玄壬冲戊休 白戊任庚开 六庚蓬丙惊'],
 [[1990,1,1,23,0],null,6,'己巳丙子丁卯庚子','天英8景门6寅辰巳丑','阴己柱丙休 六戊心辛生 白壬蓬癸乙伤 蛇癸乙芮丁开 玄庚任己杜 符辛英庚惊 天丙辅壬死 地丁冲戊景']
]
const short={值符:'符',太阴:'阴',腾蛇:'蛇',九地:'地',九天:'天'}
for(const [args,longitude,num,gz,info,grid] of samples){
 const p=chart(date(...args),null,{method:'yin',longitude}),j=p.局
 assert.equal((j.阴阳遁==='阳遁'?1:-1)*j.局数,num)
 assert.equal(Object.values(p.四柱).join(''),gz)
 assert.equal(j.值符星+j.值符落宫+j.值使门+j.值使落宫+j.时驿马+j.时空亡+p.时间.月将,info)
 assert.equal(p.九宫.filter(c=>c.宫号!==5).map(c=>[short[c.八神]||c.八神[0],c.天盘干,c.天盘寄干,c.九星[1],c.地盘干,c.地盘寄干,c.八门[0]].join('')).join(' '),grid)
}
console.log('热卜网页版 6 组阴盘样例一致')
// 热卜公开页面逐宫对照，外圈按上、左、右、下排列。
const extraCases=[
 ['己丁乙己戊癸乙壬辛癸丙辛',1998,'乙亥甲戌癸酉壬申辛未庚午己巳戊辰','3戊戊'],
 ['戊己戊癸辛癸庚壬庚丙丁丙',1992,'甲申乙酉丙戌丁亥戊子己丑庚寅辛卯','4癸 2迫 7迫 6乙丙'],
 ['乙戊乙壬庚壬己辛己丁癸丁',1998,'癸未壬午辛巳庚辰己卯戊寅丁丑丙子','4壬壬 9辛 2己迫 3戊迫 8丁 1迫 6丙迫'],
 ['癸丙庚乙辛戊辛戊壬己癸丙',2030,'辛丑壬寅癸卯甲辰乙巳丙午丁未戊申','4癸迫 8己 6丙'],
 ['癸辛乙己癸戊辛丙庚壬戊丙',1998,'乙亥甲戌癸酉壬申辛未庚午己巳戊辰','4癸 9辛 6丙'],
 ['丙戊壬己癸庚癸庚丁辛丙戊',1998,'乙亥甲戌癸酉壬申辛未庚午己巳戊辰','9辛 2癸迫 3迫 8庚庚 1迫 6戊迫'],
 ['癸丙庚乙辛戊辛戊壬己癸丙',2005,'壬午癸未甲申乙酉丙戌丁亥戊子己丑','4癸迫 8己 6丙']
]
const all=[...samples,[[2000,5,20,16,10],115.42]]
const charts=all.map(([args,longitude],i)=>{
 const p=chart(date(...args),null,{method:'yin',longitude,sex:i===6?'女':'男'})
 const [ring,start,cycles,status]=extraCases[i]
 assert.equal(p.外圈干.map(v=>v.干).join(''),ring)
 assert.equal(p.起运.起运年,start)
 assert.equal(p.大运.map(v=>v.干支).join(''),cycles)
 assert.equal(p.九宫.map(({宫号,特殊状态:s})=>宫号+[...s.入墓,...s.击刑].map(v=>v.干).join('')+(s.门迫?'迫':'')).filter(v=>v.length>1).join(' '),status)
 const years=p.大运.flatMap(v=>v.流年)
 assert.equal(years.length,80)
 years.forEach((y,k)=>{
  assert.equal(y.年份,start+k)
  assert.equal(y.干支,'甲乙丙丁戊己庚辛壬癸'[(y.年份-4)%10]+'子丑寅卯辰巳午未申酉戌亥'[(y.年份-4)%12])
  assert.ok(y.落宫.every(n=>n>0&&n<=9)&&y.地支十神&&y.天干十神)
 })
 return p
})
const first=charts[2].大运[0],other=charts[6].大运[0]
assert.equal(first.流年.map(v=>v.干支).join(''),'戊寅己卯庚辰辛巳壬午癸未甲申乙酉丙戌丁亥')
assert.deepEqual(first.落宫,[1,2,7])
assert.deepEqual(first.流年[6].落宫,[2])
assert.equal(other.流年.map(v=>v.干支).join(''),'乙酉丙戌丁亥戊子己丑庚寅辛卯壬辰癸巳甲午')
assert.deepEqual(other.落宫,[3,6,9])
assert.deepEqual(other.流年[0].落宫,[4,7])
assert.deepEqual(other.流年[2].落宫,[3,6])
assert.equal(charts[6].局.局数,8)
assert.equal(Object.values(charts[6].四柱).join(''),'庚辰辛巳戊寅庚申')
const late=chart(date(1990,1,1,23,0),null,{split:true})
assert.equal(late.四柱.日,'丙寅')
assert.ok(lookup(Object.values(late.四柱).join(''),true).some(x=>x.range[0]==='1990-01-01 23:00'))
console.log('7 组外圈、刑迫墓和大运，2 组十年流年，5 组高亮落宫及午夜换日反查通过')
