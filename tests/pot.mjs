// node tests/pot.mjs — advance the actual client playback and room replay
// with a manual clock. The mock only replaces sound, pixels and wall-clock IO.
import assert from 'node:assert/strict';
import {shared,read} from '../build.mjs';
const client=read('src/client.js'),gfx=read('src/graphics.js');
const part=(a,b)=>client.slice(client.indexOf(a),client.indexOf(b,client.indexOf(a)+1));
const setup=new Function(shared+'\n'+gfx.slice(gfx.indexOf('function trace('),gfx.indexOf('function sight('))+
  part('function virtualState','function nextShot')+
  part('let potTimer','function fire()')+
  part('function pauseMenu()',"$('pause').onclick")+
  part('function roomPanel()','function leaveRoom()')+
  part('function apply(r)','function schedule(')+`
  let now=0,frame,game,film,room,angle,drag=null,stopwatch=0,place=null,call=null,reduced=false,currentScreen='play';
  const paints=[],reports=[],wins=[],panel={open:false},document={hidden:false};
  const performance={now:()=>now},timers=new Map();
  const setTimeout=(fn,ms)=>{const key={};timers.set(key,{fn,due:now+ms});return key};
  const clearTimeout=key=>timers.delete(key);
  const requestAnimationFrame=fn=>{frame=fn};
  const noop=()=>{},prepareRoll=()=>noop,paint=noop,sound=noop,refresh=noop,nextShot=noop,toast=noop;
  const win=()=>{wins.push(game.won);clearPot()};
  let animated=0;
  const nodes={potFx:{hidden:true},potArt:{animate(){animated++;return {cancel:noop}}},potReport:{set textContent(v){if(v)reports.push(v)}}};
  const $=key=>nodes[key];
  const poster={drawPot:value=>paints.push(structuredClone(value))};
  function tick(t){
    now=t;
    for(const [id,task] of timers)if(task.due<=t){timers.delete(id);task.fn()}
    const fn=frame;frame=null;fn?.(t);
  }
  function start(id,p,mode='local',still=false,offset=0){
    game=fresh(id);defaultAngle();angle+=offset;reduced=still;
    const result=simulate(game,angle,p,false);
    const response={rev:1,both:true,game:result.after,last:{angle,power:p,call:null,place:null},delay:0};
    if(mode==='local')playback(angle,p);
    else{
      room={rev:0,both:true};
      if(mode==='snapshot')response.rev=3;
      apply(response)
    }
    return response
  }
  function black(){
    const c=boards.get(11);
    game={...fresh(11),shots:9,balls:Array(16).fill(null),groups:[0,1]};
    const [x,y]=c.pockets[0];
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36,along=d=>[x+d*c.r*Math.cos(a),y+d*c.r*Math.sin(a)];
      if(![along(8),along(5.3)].every(p=>validPosition(c,[],p)))continue;
      game.balls[0]=along(8);game.balls[8]=along(5.3);
      // Legal black target but wrong called pocket: opponent wins.
      if(simulate(game,a+Math.PI,.17,false,1).after.won!==1)continue;
      playback(a+Math.PI,.17,null,null,1);return
    }
    throw Error('no black fixture')
  }
  return {start,tick,apply,black,pauseMenu,roomPanel,reports,paints,wins,nodes,get game(){return game},get animated(){return animated}};
`);
const single=setup();
single.start(44,.89);single.tick(975);assert.equal(single.reports.length,0);
single.tick(980);assert.deepEqual(single.paints[0].numbers,[7]);assert.match(single.reports[0],/进球 ×1，全色7 号/);
single.tick(3000);assert.ok(single.nodes.potFx.hidden);
const series=[];
for(const mode of ['local','replay']){
  const r=setup(),response=r.start(22,.89,mode);
  for(const t of [270,280,830,840,1320,1330,2000])r.tick(t);
  assert.deepEqual(r.paints.map(p=>p.numbers),[[7],[7,15],[7,15,13]]);
  assert.match(r.reports.at(-1),/进球 ×3.*花色13 号/);
  assert.deepEqual(r.game,response.game);
  if(mode==='replay'){r.apply(response);r.apply({rowUnchanged:true,rev:1});assert.equal(r.reports.length,3)}
  series.push(r.reports)
}
assert.deepEqual(series[0],series[1]);
const stale=setup();stale.start(22,.89,'snapshot');stale.tick(9000);assert.equal(stale.reports.length,0);
const skipped=setup();skipped.start(22,.89,'local',true);skipped.tick(3500);
assert.deepEqual(skipped.paints[0].numbers,[7,15,13]);assert.equal(skipped.animated,0);
const scratch=setup();scratch.start(12,.93);scratch.tick(750);scratch.tick(1550);scratch.tick(3000);
assert.match(scratch.reports.at(-1),/进球 ×1.*白球落袋，犯规/);assert.equal(scratch.game.hand,true);
const cue=setup();cue.start(45,.86);cue.tick(2500);
assert.deepEqual(cue.reports,['白球落袋，犯规']);
const spot=setup();spot.start(31,1,'local',false,.006);spot.tick(1450);spot.tick(1520);spot.tick(3000);
assert.match(spot.reports[1],/进球 ×2.*黑 8 复位/);assert.equal(spot.game.won,null);
assert.ok(spot.game.balls[8]);
const wrong=setup();wrong.black();wrong.tick(1000);assert.doesNotMatch(wrong.reports[0],/获胜|复位/);
assert.equal(wrong.game.won,1);wrong.tick(2200);assert.deepEqual(wrong.wins,[1]);
for(const open of ['pauseMenu','roomPanel']){
  const match=setup();match.black();match.tick(1000);
  assert.deepEqual(match.wins,[]);
  match[open]();assert.deepEqual(match.wins,[1]);
  match.tick(3000);assert.deepEqual(match.wins,[1]);
}
console.log('Pocket print: single / progressive triple / local and room replay parity / duplicate poll / snapshot / dropped frame / reduced motion / scratches / spotted and wrong-pocket 8 / early menu and room presses passed.');
