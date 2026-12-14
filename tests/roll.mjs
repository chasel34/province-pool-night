// node tests/roll.mjs. Optional PNG: node tests/roll.mjs <filename.png>
// The optional contact sheet uses @napi-rs/canvas, never shipped to the site.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {read,shared} from '../build.mjs';
const path=process.argv[2],canvas=path?createRequire(import.meta.url)('@napi-rs/canvas'):null;
const document={
  getElementById:()=>({getContext:()=>null}),
  createElement:()=>canvas?canvas.createCanvas(1,1):null,
};
const store=new Map();
const session={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const make=(cache=session)=>new Function('document','sessionStorage',shared+read('src/graphics.js')+
  ';view={s:1,dpr:1};return {fresh,simulate,boardFor,poseAt,rackPose,prepareRoll,restoreRoll,advancePose,sphere,paintSurface}')(document,cache);
const front=make(),{fresh,simulate,boardFor,poseAt,rackPose,prepareRoll,restoreRoll,advancePose,sphere,paintSurface}=front;
const same=(a,b,e=1e-10)=>a.every((v,i)=>Math.abs(v-b[i])<e);
const q=[1,0,0,0],r=17,d=Math.PI*r/2;
const dx=advancePose(q,[0,0],[d,0],r),dy=advancePose(q,[0,0],[0,d],r);
assert.ok(same(dx,[Math.SQRT1_2,0,Math.SQRT1_2,0]));
assert.ok(same(dy,[Math.SQRT1_2,-Math.SQRT1_2,0,0]));
assert.ok(same(advancePose(dx,[d,0],[0,0],r),q));
assert.ok(same(advancePose(q,[0,0],[d*4,0],r),[-1,0,0,0]));
assert.ok(!same(advancePose(dx,[0,0],[0,d],r),advancePose(dy,[0,0],[d,0],r)));
assert.equal(advancePose(q,[12,4],[12,4],r),q);
const state=fresh(11),[a,b]=state.balls;
const alpha=Math.atan2(b[1]-a[1],b[0]-a[0]);
const shot=simulate(state,alpha,.89,true),authority=simulate(state,alpha,.89);
assert.deepEqual(shot.after,authority.after);
const snapshot=JSON.stringify({state,shot,authority});
const interpolate=prepareRoll(state,state,shot,authority.after);
assert.ok(shot.events.some(e=>e.type==='rail'&&e.i===13));
const rail=shot.events.find(e=>e.type==='rail'&&e.i===13);
const hit=shot.events.find(e=>e.type==='click'&&e.i===13&&e.t>rail.t);
assert.ok(hit);
const frames=shot.frames;
function positions(t){
  const i=Math.floor(t),f=t-i;
  const row=frames[i],next=frames[i+1]||row;
  const p=row.map((v,n)=>v&&next[n]?[v[0]+(next[n][0]-v[0])*f,v[1]+(next[n][1]-v[1])*f]:v);
  interpolate(p,i);
  return p;
}
// Request presentation in an arbitrary order, including a mid-segment instant.
const early=positions(16.25),mid=positions(42.3);
positions(77.7);positions(117);positions(18.1);
for(let n=0;n<16;n++){
  assert.ok(same(poseAt(early[n],n),poseAt(positions(16.25)[n],n)));
  assert.ok(same(poseAt(mid[n],n),poseAt(positions(42.3)[n],n)));
  assert.ok(same(poseAt(authority.after.balls[n],n),poseAt(frames.at(-1)[n],n)));
  assert.ok(Math.abs(Math.hypot(...poseAt(authority.after.balls[n],n))-1)<1e-12);
}
for(const i of [22,23,24,25,26,75,76,77,78]){
  const p=frames[i][13],next=frames[i+1][13];
  assert.ok(same(advancePose(poseAt(p,13),p,next,boardFor(state).r),poseAt(next,13)));
}
assert.ok(!same(poseAt(frames[14][13],13),poseAt(frames[19][13],13)));
assert.equal(snapshot,JSON.stringify({state,shot,authority}));
const another=make(),copy=structuredClone(authority.after);
another.restoreRoll(copy);
for(let n=0;n<16;n++)assert.ok(same(another.poseAt(copy.balls[n],n),poseAt(authority.after.balls[n],n)));
const notSame=structuredClone(copy);notSame.balls[0][0]++;
another.restoreRoll(notSame);
assert.equal(another.poseAt(notSame.balls[13],13),another.rackPose[13]);
const follow=simulate(authority.after,1.9,.27,true);
prepareRoll(authority.after,authority.after,follow,follow.after);
for(let n=0;n<16;n++)assert.ok(same(poseAt(follow.frames[0][n],n),poseAt(authority.after.balls[n],n)));
assert.equal(poseAt(fresh(11).balls[13],13),rackPose[13]);
console.log('Roll: angle, axis, cushion rebound, re-contact, skipped frames, rest, next shot, reload, reset, no state mutation passed.');
if(canvas){
  const cols=[0,10,13,16,19,23,24,25,35,42,44,57,76,78,121,frames.length-1,frames.length],nums=[0,3,8,13,14];
  const sheet=canvas.createCanvas(cols.length*85+56,nums.length*94+96);
  const g=sheet.getContext('2d');
  g.fillStyle='#0c2426';g.fillRect(0,0,sheet.width,sheet.height);
  g.font='bold 20px Arial';g.fillStyle='#ffde9c';
  g.fillText('BEIJING  /  BREAK   89%      #13 rail at F24, collision at F77',25,32);
  g.fillStyle='#176a58';g.fillRect(0,82,sheet.width,sheet.height);
  g.textAlign='center';g.textBaseline='middle';g.font='bold 14px Arial';
  cols.forEach((frame,j)=>{
    const x=j*85+92;
    g.fillStyle='#deefdf';g.fillText(frame===frames.length?'REST':'F'+frame,x,62);
    nums.forEach((n,i)=>{
      const y=129+i*94;
      if(!j){g.fillStyle='#ecfcf7';g.fillText('#'+n,25,y)}
      const pos=frame===frames.length?authority.after.balls:frames[frame];
      sphere(g,x,y,32,n,poseAt(pos[n],n));
    });
  });
  const texture=(pose)=>Buffer.from(paintSurface(13,pose,64).getContext('2d').getImageData(0,0,64,64).data);
  const start=texture(rackPose[13]);
  assert.notDeepEqual(texture(poseAt(frames[23][13],13)),start);
  assert.deepEqual(texture(poseAt(frames.at(-1)[13],13)),texture(poseAt(authority.after.balls[13],13)));
  writeFileSync(path,sheet.toBuffer('image/png'));
  console.log('Rendered and verified a stripe change and final pixel-identical pose:',path);
}

