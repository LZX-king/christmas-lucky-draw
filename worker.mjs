const prizes=['特等奖 · 99元','一等奖 · 88元','二等奖 · 66元','三等奖 · 20元','四等奖 · 一杯奶茶','五等奖 · 5元小红包']
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export default {
 async fetch(req,{DB,ADMIN_KEY}){
  const url=new URL(req.url)
  if(url.pathname!='/api'||req.method!='POST'||req.headers.get('content-type')!='application/json')return new Response(null,{status:404})
  if(Number(req.headers.get('content-length'))>2048)return reply({error:'请求过长'},413)
  const {action,name,num}=await req.json().catch(()=>null)||{}
  const key=req.headers.get('X-Key')
  const admin=!!ADMIN_KEY&&ADMIN_KEY.length>=24&&key===ADMIN_KEY
  if((key||action==='draw')&&!admin)return reply({error:'主持人口令无效'},403)
  if(action==='preview')return admin?reply({prizes}):reply({error:'请先登录'},403)
  if(action==='join'){
   const nick=typeof name==='string'?name.trim():''
   if(!nick||nick.length>20||/[\p{Cc}\p{Cf}]/u.test(nick)||!/^\d{1,6}$/.test(String(num))||!Number.isInteger(+num)||+num<1)
    return reply({error:'请检查昵称和序号'},400)
   const r=await DB.prepare('INSERT OR IGNORE INTO guests(name,num) SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM winners)').bind(nick,+num).run()
   if(!r.meta.changes)return reply({error:'昵称或序号重复，或活动已结束'},409)
  }else if(action==='draw'){
   // Select and lock all six results in one atomic statement.
   const r=await DB.prepare('INSERT INTO winners(num) SELECT num FROM guests WHERE NOT EXISTS(SELECT 1 FROM winners) AND (SELECT count(*) FROM guests)>=6 ORDER BY random() LIMIT 6').run()
   if(!r.meta.changes)return reply({error:'报名不足 6 人或已经开奖'},409)
  }else if(action!=='state')return reply({error:'未知操作'},400)
  const queries=['SELECT count(*) AS n FROM guests','SELECT name,num FROM winners JOIN guests USING(num) ORDER BY rank']
  if(admin)queries.push('SELECT name,num FROM guests ORDER BY num')
  const [count,wins,guests]=await DB.batch(queries.map(q=>DB.prepare(q)))
  const rows=r=>r?.results.map(v=>[v.name,v.num])||[]
  return reply({admin,prizes,count:count.results[0].n,wins:rows(wins),guests:rows(guests)})
 }
}
