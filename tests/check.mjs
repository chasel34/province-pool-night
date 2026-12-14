import assert from 'node:assert/strict';
import {shared,build} from '../build.mjs';
import {localDB} from './local.mjs';
build();
const {boards,legacyBoards,validPosition,simulate,fresh,inside,edgesFor,closest,near,prepareShot,onBlack,adjudicate,remaining,groupOf,allowedTarget}=new Function(shared+'return {boards,legacyBoards,validPosition,simulate,fresh,inside,edgesFor,closest,near,prepareShot,onBlack,adjudicate,remaining,groupOf,allowedTarget}')();
const worker=(await import('../dist/server/index.js')).default;
const DB=localDB();
const send=async body=>{
  const response=await worker.fetch(new Request('https://game.invalid/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{DB});
  const data=await response.json();
  return {status:response.status,...data};
};
const page=await worker.fetch(new Request('https://game.invalid/'),{DB});
assert.equal(page.status,200);assert.match(await page.text(),/黑 8/);
let seed=20261213;
function random(){seed=1664525*seed+1013904223>>>0;return seed/4294967296;}
function checkGame(game,c,where=''){
  const balls=game.balls;
  assert.equal(balls.length,16);
  assert.ok(balls[0],where+' missing cue');
  if(game.won===null)assert.ok(balls[8],where+' missing black');
  else assert.equal(balls[8],null);
  if(game.groups[0]!=null)assert.equal(game.groups[0]+game.groups[1],1);
  else assert.equal(game.groups[1],null);
  for(let i=0;i<16;i++){
    const p=balls[i];if(!p)continue;
    assert.ok(inside(c,p[0],p[1]),c.name+' outside '+where+' '+i+' '+p);
    for(const e of near(edgesFor(c),p[0],p[1])){
      const d=Math.sqrt(closest(e,p[0],p[1]).d2);
      assert.ok(d>c.r-.25,c.name+' cushion penetration '+where+' '+(c.r-d));
    }
    for(let j=i+1;j<16;j++){
      const b=balls[j];if(!b)continue;
      const d=Math.hypot(p[0]-b[0],p[1]-b[1]);
      assert.ok(d>2*c.r-.25,c.name+' ball penetration '+where+' '+(2*c.r-d));
    }
  }
}
assert.equal(boards.size,34);
const pocketFixtures=[];
function lined(c,k,a,lateral=0){
  const [x,y]=c.pockets[k],dx=Math.cos(a),dy=Math.sin(a),r=c.r;
  const position=d=>[x+r*(dx*d-lateral*dy),y+r*(dy*d+lateral*dx)];
  const cue=position(8),obj=position(5.3);
  if(![cue,obj].every(p=>validPosition(c,[],p)))return null;
  return {cue,obj,angle:a+Math.PI,power:.17};
}
function testPot(c,k,a,lateral=0,legacy=false,black=false){
  const fixture=lined(c,k,a,lateral);
  if(!fixture)return null;
  const {cue,obj,angle,power}=fixture;
  const s=legacy?{id:c.id,score:[0,0],shots:1,won:null,turn:0,balls:Array(8).fill(null)}:{...fresh(c.id),shots:1,balls:Array(16).fill(null)};
  s.balls[0]=cue;s.balls[black?8:1]=obj;
  const result=simulate(s,angle,power,true,black?k:null);
  const [x,y]=c.pockets[k];
  const pot=result.events.some(e=>e.type==='pocket'&&e.i===(black?8:1)&&e.x===x&&e.y===y);
  return {pot,result,s,...fixture};
}
for(const c of boards.values()){
  for(let k=0;k<c.pockets.length;k++){
    let success=null;
    for(let n=0;n<72;n++){
      const a=n*Math.PI/36,result=testPot(c,k,a);
      if(result?.pot){success={id:c.id,k,a};break;}
    }
    if(!success)console.log('UNREACHABLE',c.name,k,c.pockets[k]);
    else pocketFixtures.push(success);
  }
}
console.log('Playable pockets:',pocketFixtures.length);

assert.equal(pocketFixtures.length,215);
// A/B test: exact same cue/object positions, angle and 17% stroke. A straight
// shot must fall. The offset trajectory used to fall but now clips the jaw.
for(const [id,k,degrees,lateral] of [[44,2,0,1.7],[71,0,280,1.8],[62,0,235,1.6],[15,0,0,1.6],[14,1,300,1.8],[61,0,215,-1.8],[54,0,85,1.8]]){
  const c=boards.get(id),old=legacyBoards.get(id);
  const a=degrees*Math.PI/180;
  const center=testPot(c,k,a),jaw=testPot(c,k,a,lateral),prior=testPot(c,k,a,lateral,true);
  assert.ok(center?.pot&&prior?.pot&&jaw&&!jaw.pot&&jaw.result.after.balls[1]);
  assert.ok([jaw.cue,jaw.obj].every(p=>validPosition(old,[],p)));
  assert.ok(jaw.result.events.some(e=>e.type==='rail'&&e.i===1));
  assert.deepEqual(prior.cue,jaw.cue);assert.deepEqual(prior.obj,jaw.obj);
}
console.log('Seven v1/v2 pocket controls: center pots; offset bounces, previously captured.');
// Rule matrix, including simultaneous pots and break exceptions.
const breakState=fresh(44);
function rule(s,{pots=[],first=1,rails=[1,2,3,4],railAfter=rails.length>0,pocket=null,call=null}={}){
  const balls=s.balls.slice();for(const n of pots)balls[n]=null;
  return adjudicate(s,balls,pots,first,new Set(rails),railAfter,pocket,call);
}
const open=rule(breakState);
assert.equal(open.turn,1);assert.deepEqual(open.groups,[null,null]);assert.ok(!open.hand);
assert.ok(rule(breakState,{rails:[1,2,3]}).hand);
const openPot=rule(breakState,{pots:[9]});assert.equal(openPot.turn,0);assert.deepEqual(openPot.groups,[null,null]);
const blackBreak=rule(breakState,{pots:[8]});assert.equal(blackBreak.won,null);assert.ok(blackBreak.balls[8]);assert.equal(blackBreak.turn,0);
const blackScratch=rule(breakState,{pots:[8,0]});assert.ok(blackScratch.hand&&blackScratch.balls[8]&&blackScratch.balls[0]);
const stripes=rule(open,{pots:[12,4],first:12});assert.equal(stripes.turn,1);assert.deepEqual(stripes.groups,[0,1]);
const foulOpen=rule(open,{pots:[0,9],first:9});assert.equal(foulOpen.hand,true);assert.deepEqual(foulOpen.groups,[null,null]);
const solids=rule(openPot,{pots:[1]});assert.deepEqual(solids.groups,[0,1]);assert.equal(solids.turn,0);
assert.ok(rule(solids,{first:2,pots:[2]}).turn===0);
assert.ok(rule(solids,{first:2,pots:[10]}).turn===1);
assert.ok(rule(solids,{first:2,pots:[2,10]}).turn===0);
for(const config of [{first:0},{first:8},{first:10},{first:2,pots:[0]},{first:2,rails:[]}]) {
  const next=rule(solids,config);assert.ok(next.hand&&next.turn===1);
}
assert.equal(rule(solids,{pots:[8]}).won,1);
const last={...solids,balls:solids.balls.map((p,n)=>n>0&&n<7?null:p)};
assert.equal(rule(last,{first:7,pots:[7,8],call:1,pocket:1}).won,1);
const eight=rule(last,{first:7,pots:[7]});assert.ok(onBlack(eight));assert.equal(eight.turn,0);
assert.equal(rule(eight,{first:8,pots:[8],call:1,pocket:1}).won,0);
assert.equal(rule(eight,{first:8,pots:[8,0],call:1,pocket:1}).won,1);
assert.equal(rule(eight,{first:8,pots:[8],call:2,pocket:1}).won,1);
assert.equal(rule(eight,{first:11,pots:[8],call:1,pocket:1}).won,1);
assert.throws(()=>prepareShot(eight,null,null));assert.throws(()=>prepareShot(eight,null,99));
assert.throws(()=>prepareShot(solids,[0,0],null));assert.throws(()=>prepareShot(solids,null,0));
assert.throws(()=>prepareShot(foulOpen,foulOpen.balls[1],null));
assert.throws(()=>prepareShot(foulOpen,[-5,-5],null));
assert.throws(()=>prepareShot(foulOpen,boards.get(44).pockets[0],null));
assert.throws(()=>prepareShot(foulOpen,[Infinity,1],null));
assert.deepEqual(prepareShot(foulOpen,foulOpen.balls[0],null),foulOpen);
console.log('Break, assignment, mixed colors, legal shots, foul/ball in hand, black 8 matrix passed.');
const speed=[],tries=Number(process.argv[2]||80);
let games=0,shots=0,pots=0,scratches=0,seconds=0,defaultLegal=0;
for (const c of boards.values()){
  assert.ok(c.pockets.length>=5&&c.pockets.length<=7);
  let game=fresh(c.id);
  assert.equal(game.balls.filter(Boolean).length,16);assert.ok(c.margin>2.5);
  assert.equal(groupOf(13),1);assert.equal(groupOf(7),0);
  const center=game.balls[8];
  assert.ok(Math.hypot(...center.map((x,k)=>x-(game.balls[10][k]+game.balls[3][k])/2))<.001);
  assert.equal(game.balls.filter(p=>Math.abs(Math.hypot(p[0]-center[0],p[1]-center[1])-2.008*c.r)<.01).length,6);
  checkGame(game,c);
  for(let i=0;i<tries;i++){
    const cue=game.balls[0],targets=game.balls.slice(1).filter(Boolean),goal=targets[Math.floor(random()*targets.length)];
    const a=i%4?Math.atan2(goal[1]-cue[1],goal[0]-cue[0])+(.5-random())*.1:random()*6.28;
    const angle=i===0?Math.atan2(game.balls[1][1]-cue[1],game.balls[1][0]-cue[0]):a;
    const power=i===0?.89:.15+.85*random();
    const start=performance.now();
    const result=simulate(game,angle,power,false,onBlack(game)?0:null);
    speed.push(performance.now()-start);
    if(i===0){
      const replay=simulate(game,angle,power,true);
      assert.deepEqual(replay.after,result.after);assert.equal(result.first,1);
      assert.ok(!result.after.hand,c.name+' illegal default break');
      assert.ok(result.pots.length||result.rails>=4);defaultLegal++;
      assert.ok(replay.events.some(e=>e.type==='click'),c.name+' opening shot blocked');
    }
    shots++;seconds=Math.max(result.seconds,seconds);
    if(result.scratch)scratches++;
    if(result.after.hand)assert.equal(result.after.turn,1-game.turn);
    game=result.after;pots+=result.points;
    checkGame(game,c,'shot '+i);
    if(game.won!==null){games++;game=fresh(c.id,1-game.won);}
  }
}
speed.sort((a,b)=>a-b);
console.log('Physics: '+JSON.stringify({courts:boards.size,defaultLegal,games,shots,pots,scratches,seconds,p95ms:speed[Math.floor(speed.length*.95)]}));


// Find an actual stroke rather than modifying a match: try direct ghost-ball
// cuts, then a safety, finally a low-risk bank. No score or position injection.
function pickShot(state){
  const c=boards.get(state.id),targets=onBlack(state)?[8]:remaining(state);
  const candidates=[];
  for(const n of targets){
    const [x,y]=state.balls[n];
    for(let k=0;k<c.pockets.length;k++){
      const [a,b]=c.pockets[k],dist=Math.hypot(x-a,y-b);
      const dx=(a-x)/dist,dy=(b-y)/dist;
      const gx=x-dx*2*c.r,gy=y-dy*2*c.r;
      const cue=state.hand?[x-4*dx*c.r,y-4*dy*c.r]:state.balls[0];
      if(state.hand&&!validPosition(c,state.balls,cue))continue;
      const u=gx-cue[0],v=gy-cue[1],d=Math.hypot(u,v);
      const alignment=(u*dx+v*dy)/d;if(alignment<.35)continue;
      const angle=Math.atan2(v,u);
      candidates.push({angle,place:state.hand?cue:null,call:onBlack(state)?k:null,cost:d+dist+400*(1-alignment)});
    }
  }
  candidates.sort((a,b)=>a.cost-b.cost);
  let safe=null;
  const tryShot=data=>{
    const input=prepareShot(state,data.place,data.call);
    const {after}=simulate(input,data.angle,data.power,false,data.call);
    if(after.won===state.turn)return true;
    if(after.won!==null)return false;
    if(after.turn===state.turn&&!after.hand)return true;
    if(!safe||safe.foul&&!after.hand)safe={foul:after.hand,data};
    return false;
  };
  for(const {cost,...candidate} of candidates.slice(0,24)){
    for(const power of [.41,.56,.75]){
      const spec={...candidate,power};
      if(tryShot(spec))return spec;
    }
  }
  let origin=state.balls[0];
  if(state.hand&&!validPosition(c,state.balls,origin)){
    do origin=[random()*c.w,random()*c.h];while(!validPosition(c,state.balls,origin));
  }
  for(let i=0;i<28;i++){
    const [x,y]=state.balls[targets[Math.floor(random()*targets.length)]];
    const angle=Math.atan2(y-origin[1],x-origin[0])+(random()-.5)*.09;
    const spec={angle,power:.45+random()*.5,place:state.hand?origin:null,call:onBlack(state)?0:null};
    if(tryShot(spec))return spec;
  }
  assert.ok(safe);return safe.data;
}

seed=112358;
const host='b'.repeat(40),guest='c'.repeat(40),third='d'.repeat(40);
const a=await send({op:'create',id:44,key:host});
assert.equal(a.status,200);assert.equal(a.game.balls.length,16);
const {code}=a;
assert.ok(code&&code.length===12);
assert.equal((await send({op:'shot',key:host,code,rev:0,angle:1,power:.8})).status,409);
const b=await send({op:'join',key:guest,code});
assert.equal(b.seat,1);assert.equal(b.both,true);assert.equal(b.rev,1);
assert.equal((await send({op:'join',key:third,code})).status,409);
assert.equal((await send({op:'poll',key:third,code})).status,403);
assert.equal((await send({op:'join',key:host,code})).seat,0);
assert.equal((await send({op:'join',key:guest,code})).seat,1);
const init=await send({op:'poll',key:host,rev:0,code});
assert.deepEqual(init.game,b.game);assert.equal(init.both,true);
assert.ok(!JSON.stringify(init).includes(host));
const opening={op:'shot',key:host,code,rev:1,angle:1,power:.8};
assert.equal((await send({...opening,key:guest})).status,409);
assert.equal((await send({...opening,power:2})).status,400);
assert.equal((await send({...opening,angle:null})).status,400);
assert.equal((await send({...opening,place:init.game.balls[0]})).status,400);
assert.equal((await send({...opening,call:2})).status,400);
assert.equal((await send({op:'rematch',key:host,code,rev:1})).status,409);
const target=init.game.balls[1],cue=init.game.balls[0],first=Math.atan2(target[1]-cue[1],target[0]-cue[0]);
const shot={...opening,angle:first,power:.89,score:[99,0],groups:[1,0],won:0};
const results=await Promise.all([send(shot),send(shot)]);
assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
const r=results.find(r=>r.status===200);
const expected=simulate(init.game,first,.89).after;
assert.deepEqual(r.game,expected);assert.equal(r.rev,2);
const seen=await send({op:'poll',code,key:guest,rev:1});
assert.deepEqual(seen.game,r.game);
assert.equal(seen.last.angle,first);assert.equal(seen.last.power,.89);
assert.ok((await send({op:'poll',code,key:host,rev:2})).rowUnchanged);
assert.deepEqual((await send({op:'join',key:guest,code})).game,r.game);
assert.equal((await send({...shot,rev:2,key:r.game.turn?guest:host})).status,409);
let state=r.game,rev=r.rev,firedByGuest=false;
const settle=()=>DB.prepare('UPDATE rooms SET until_ms=0 WHERE code=?').bind(code).run();
for(let n=0;n<120&&state.won===null;n++){
  settle();
  const key=state.turn?guest:host;if(key===guest)firedByGuest=true;
  const spec=pickShot(state);
  const body={op:'shot',key,code,rev,...spec};
  if(onBlack(state)){
    assert.equal((await send({...body,call:null})).status,400);
    assert.equal((await send({...body,call:6})).status,400);
    assert.equal((await send({...body,call:1.5})).status,400);
  }
  const value=await send(body);
  assert.equal(value.status,200);
  const reply=await send({op:'poll',key:key===host?guest:host,code,rev});
  assert.deepEqual(reply.game,value.game);
  const {place,call,angle,power}=reply.last;
  const replay=simulate(prepareShot(state,place,call),angle,power,true,call);
  assert.deepEqual(replay.after,value.game);
  state=value.game;rev=value.rev;
}
assert.ok(firedByGuest&&state.won!==null);
assert.equal(state.notice,'黑 8 进指定袋');
console.log('Worker + SQLite: two clients, assignment, turn shifts, replay parity and called black 8 victory in '+state.shots+' shots.');
settle();
const again=await send({op:'rematch',key:guest,code,rev});
assert.equal(again.status,200);assert.deepEqual(again.game,fresh(44,1-state.won));
const foul=await send({op:'shot',key:again.game.turn?guest:host,code,rev:again.rev,angle:first,power:.02});
assert.equal(foul.status,200);assert.ok(foul.game.hand);
settle();
const free={op:'shot',key:foul.game.turn?guest:host,code,rev:foul.rev,angle:first,power:.6};
for(const invalid of [null,'bad',[],[0,0],foul.game.balls[8],boards.get(44).pockets[1]]){
  assert.equal((await send({...free,place:invalid})).status,400);
}
const placed=await send({...free,place:cue});
assert.equal(placed.status,200);
assert.deepEqual(placed.last.place,cue);
assert.deepEqual(placed.game,simulate(prepareShot(foul.game,cue,null),first,.6).after);
assert.deepEqual((await send({op:'join',code,key:guest})).game,placed.game);
settle();
// A v1 room found in persistent storage retains its own rules to game end.
const legacy={id:44,score:[0,0],shots:1,won:null,turn:0,balls:legacyBoards.get(44).balls};
DB.prepare('UPDATE rooms SET state=? WHERE code=?').bind(JSON.stringify(legacy),code).run();
const oldshot=await send({...opening,rev:placed.rev});
assert.equal(oldshot.status,200);
assert.deepEqual(oldshot.game,simulate(legacy,opening.angle,opening.power).after);
assert.equal(oldshot.game.balls.length,8);
DB.prepare('UPDATE rooms SET touched=1 WHERE code=?').bind(code).run();
assert.equal((await send({op:'join',key:guest,code})).status,404);
console.log('Refresh, occupancy, forged/stale actions, concurrency, rematch, ball-in-hand validation, legacy room and expiry passed.');

