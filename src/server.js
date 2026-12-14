/* Rooms store one authoritative state and the immediately preceding shot.
   Clients submit aim/power, an optional called pocket and a legal cue placement.
   Never accept an outcome, score, or any object-ball positions. */
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>alphabet[n&31]).join('');
}
const TTL=24*60*60*1000;
const respond=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(error,status=400)=>respond({error},status);
async function api(request,db) {
  if(request.method!=='POST') return fail('仅接受 POST 请求',405);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return fail('请求格式错误');
  if(Number(request.headers.get('content-length')||0)>1500)return fail('请求过长',413);
  let body;
  try {
    const raw=await request.text();
    if(raw.length>1500)return fail('请求过长',413);
    body=JSON.parse(raw);
  } catch {return fail('请求格式错误');}
  if(!body||typeof body!=='object')return fail('请求格式错误');
  const {op,key,code,id,rev,angle,power,place,call}=body;
  if(typeof key!=='string'||!/^[0-9a-f]{40}$/.test(key))return fail('身份凭证无效',403);
  const now=Date.now();
  // Never expose player credentials in URLs, responses or error bodies.
  const sha=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  const tag=Array.from(new Uint8Array(sha),v=>v.toString(16).padStart(2,'0')).join('');
  const view=(row,seat)=>respond({code:row.code,seat,rev:row.rev,both:!!row.guest,
    game:JSON.parse(row.state),last:row.last?JSON.parse(row.last):null,
    delay:Math.max(0,row.until_ms-Date.now())});
  if(op==='create'){
    if(!boards.has(id))return fail('请选择球桌');
    const code=randomCode(), game=fresh(id);
    await db.batch([
      db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE touched < ? LIMIT 32)').bind(now-TTL),
      db.prepare('INSERT INTO rooms(code,host,state,touched) VALUES(?,?,?,?)').bind(code,tag,JSON.stringify(game),now)
    ]);
    return respond({code,seat:0,rev:0,both:false,game,last:null,delay:0});
  }
  if(typeof code!=='string'||!/^[A-HJ-NP-Z2-9]{12}$/.test(code))return fail('请输入 12 位房间码');
  const row=await db.prepare('SELECT * FROM rooms WHERE code = ?').bind(code).first();
  if(!row||row.touched<now-TTL)return fail('房间不存在或已过期',404);
  let seat=tag===row.host?0:tag===row.guest?1:-1;
  if(op==='join'){
    if(seat>=0)return view(row,seat);
    if(row.guest)return fail('房间已有两位玩家',409);
    const res=await db.prepare('UPDATE rooms SET guest=?,rev=rev+1,touched=? WHERE code=? AND guest IS NULL AND rev=?').bind(tag,now,code,row.rev).run();
    if(res.meta.changes!==1)return fail('房间已有人加入，请刷新',409);
    row.guest=tag;row.rev++;return view(row,1);
  }
  if(seat<0)return fail('此设备没有该房间的席位',403);
  if(op==='poll')return row.rev===rev ? respond({rev,rowUnchanged:true,delay:Math.max(0,row.until_ms-now)}) : view(row,seat);
  if(!row.guest)return fail('等待好友加入',409);
  if(row.rev!==rev)return fail('球局已更新',409);
  if(row.until_ms>now)return fail('请等桌上球停稳',409);
  const before=JSON.parse(row.state);
  let next,last=null,until=now;
  if(op==='shot'){
    if(before.won!==null||before.turn!==seat)return fail('还没轮到你',409);
    if(!Number.isFinite(angle)||Math.abs(angle)>8||!Number.isFinite(power)||power<.02||power>1)return fail('击球参数无效');
    let input;
    try{input=prepareShot(before,place,call);}catch(e){return fail(e.message);}
    const result=simulate(input,angle,power,false,call);
    next=result.after;
    last={angle,power,player:seat,place:place??null,call:call??null,points:result.points,scratch:result.scratch};
    until=now+Math.ceil(result.seconds*1000);
  } else if(op==='rematch'){
    if(before.won===null)return fail('本局尚未结束',409);
    next=fresh(before.id,1-before.won);
  } else return fail('不支持此操作');
  const encoded=JSON.stringify(next),action=last?JSON.stringify(last):null;
  const write=await db.prepare('UPDATE rooms SET rev=rev+1,state=?,last=?,until_ms=?,touched=? WHERE code=? AND rev=?').bind(encoded,action,until,now,code,rev).run();
  if(write.meta.changes!==1)return fail('球局已更新',409);
  return view({...row,rev:rev+1,state:encoded,last:action,until_ms:until},seat);
}
export default {
  async fetch(request,env) {
    const path=new URL(request.url).pathname;
    if(path==='/api/room'){
      try{return await api(request,env.DB);}
      catch {return fail('联机服务暂时不可用，请稍后重试',503);}
    }
    if(path==='/'||path==='/index.html')return new Response(PAGE,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
    return new Response('Not found',{status:404});
  }
};
