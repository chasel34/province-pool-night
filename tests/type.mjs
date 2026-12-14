// Run with node tests/type.mjs. Pure canvas projection & input-state tests.
// Optional contact sheet: node tests/type.mjs <output.png> with @napi-rs/canvas.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {read,shared} from '../build.mjs';
const output=process.argv[2];
const canvas=output?createRequire(import.meta.url)('@napi-rs/canvas'):null;
const art={};
if(canvas){
  canvas.GlobalFonts.registerFromPath('src/fonts/Night.woff','Night');
  for(const name of ['home','home-p','play','play-p','pick'])art[name]=await canvas.loadImage('src/art/'+name+'.png');
}
const noop=()=>{};
const paint={
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
  createLinearGradient:()=>({addColorStop:noop}),
  createRadialGradient:()=>({addColorStop:noop}),
  measureText:s=>({actualBoundingBoxAscent:25,actualBoundingBoxDescent:2,width:20*s.length})
};
const context=new Proxy(paint,{get:(obj,k)=>obj[k]??noop});
function element(id){
  const c=canvas&&['table','ink','floor','canvas','cue'].includes(id)?canvas.createCanvas(1,1):{getContext:()=>context};
  c.id=id;c.style={};c.classList={toggle:noop,contains:()=>false};c.value='';c.hidden=id==='find';
  c.setAttribute=c.removeAttribute=c.addEventListener=c.focus=c.append=noop;c.dataset={};
  if(id==='table'){
    c.handlers={};
    c.addEventListener=(key,fn)=>c.handlers[key]=fn;
    c.setPointerCapture=noop;
    c.getBoundingClientRect=()=>({left:parseFloat(c.style.left),top:parseFloat(c.style.top)});
  }
  Object.defineProperties(c,{clientWidth:{get:()=>parseFloat(c.style.width)},clientHeight:{get:()=>parseFloat(c.style.height)}});
  return c
}
const el=new Map(),by=id=>{if(!el.has(id))el.set(id,element(id));return el.get(id)};
const doc={getElementById:by,createElement:element,addEventListener:noop};
const path=canvas?.Path2D??class{moveTo(){}lineTo(){}quadraticCurveTo(){}closePath(){}};
const src=shared+read('src/graphics.js')+'\n'+read('src/poster.js')+'\n'+read('src/client.js').split('new ResizeObserver(')[0];
const run=new Function('document','window','location','matchMedia','devicePixelRatio','Path2D',src+`
  function project(screen,state={}){
    currentScreen=screen;pickId=state.id||32;game=fresh(pickId);
    $('power').value=state.power||89;$('volume').value=8;
    showGuide=state.guide!==false;angle=-1;room=state.room||null;call=state.call??null;drag=state.drag;
    query=state.query??'';$('find').hidden=!query;
    if(state.group){game.shots=2;game.groups=[0,1]}
    if(state.hand)game.hand=true;
    if(state.black){
      game.shots=8;game.groups=[0,1];
      for(let i=1;i<=7;i++)game.balls[i]=null;
    }
    if(state.won)game.won=0;
    prefsFrom='play';poster.resize();refresh();poster.update(true);
    return {game,view}
  }
  return {project,cleanCode,pretty};
`)(doc,{devicePixelRatio:1,addEventListener:noop},{hash:''},()=>({matches:false}),1,path);
const bounds=id=>{
  const s=by(id).style;
  return [s.left,s.top,s.width,s.height].map(parseFloat)
};
const rect=(id,w,h)=>{
  const [x,y,a,b]=bounds(id);
  assert.ok(x>=-1&&y>=-1&&a>0&&b>0&&x+a<=w+1&&y+b<=h+1,
    [id,w,h,x,y,a,b].join(' '));
};
// Apply the cue strip's real CSS offset, origin and rotation to the optional
// pixel checks. The canvas must not be drawn inside the table's clip rect.
function cueGeometry(){
  const cue=by('cue');
  const [left,top]=bounds('cueStage'),[x,y,w,h]=bounds('cue');
  const [ax,ay]=cue.style.transformOrigin.split(' ').map(parseFloat);
  const angle=parseFloat(cue.style.transform.slice(7));
  return {x:left+x+ax,y:top+y+ay,w,h,ax,ay,angle};
}
function compositeCue(g){
  if(by('cue').hidden)return;
  const c=cueGeometry();g.save();g.translate(c.x,c.y);g.rotate(c.angle);
  g.drawImage(by('cue'),-c.ax,-c.ay,c.w,c.h);g.restore()
}
const frames=[];
for(const [w,h] of [[320,568],[390,844],[390,660],[360,800],[768,1024],[844,390],[1366,768],[1440,810]]){
  Object.assign(by('stage').style,{width:w,height:h});
  function shot(mode,state={},capture=false){
    const out=run.project(mode,state);
    if(canvas&&capture&&[320,390].includes(w)&&[568,844].includes(h)){
      const frame=canvas.createCanvas(w,h),g=frame.getContext('2d');
      g.imageSmoothingEnabled=false;
      const scene=by('stage').dataset.scene;
      const asset=by('stage').dataset.orientation==='tall'?(scene==='home'?'home-p':'play-p'):scene;
      g.drawImage(art[asset],...bounds('floor'));
      if(state.query!=='杭州'&&!by('table').hidden)g.drawImage(by('table'),...bounds('table'));
      g.drawImage(by('ink'),0,0,w,h);compositeCue(g);
      frames.push(frame)
    }
    return out
  }
  shot('home',{},true);['start','onlineBtn','settingsBtn','homeRules'].forEach(id=>rect(id,w,h));
  shot('pick',{},true);['pickOnline','pickBack','pickStart','searchBtn'].forEach(id=>rect(id,w,h));
  const courts=[...el.keys()].filter(k=>/^court\d+$/.test(k));assert.equal(courts.length,34);
  courts.forEach(id=>rect(id,w,h));
  shot('pick',{query:'杭州'},true);
  assert.ok(by('pickStart').disabled&&by('pickOnline').disabled);
  assert.equal(by('pickLabel').textContent,'没有匹配的球桌');rect('find',w,h);
  shot('pick',{query:'jiangsu'});assert.ok(!by('pickStart').disabled);
  assert.equal(by('pickLabel').textContent,'江苏，7 袋');
  shot('prefs',{},true);['volume','guides','reduce','prefsBack','resume'].forEach(id=>rect(id,w,h));
  shot('play');assert.equal(by('prompt').textContent,'点按瞄准');assert.ok(!by('hit').hidden);
  ['pause','power','hit','hint'].forEach(id=>rect(id,w,h));
  shot('play',{room:{seat:0,both:true},group:true},true);rect('roomBtn',w,h);
  shot('play',{room:{seat:1,both:true}});assert.equal(by('prompt').textContent,'等待好友击球');
  assert.ok(by('hit').hidden);
  shot('play',{drag:{active:true},power:71});assert.ok(by('hit').hidden);assert.equal(by('prompt').textContent,'松手击球');
  shot('play',{drag:{active:true,cancel:true}});assert.equal(by('prompt').textContent,'松手取消');
  shot('play',{hand:true});assert.equal(by('prompt').textContent,'自由球');
  shot('play',{black:true});assert.equal(by('prompt').textContent,'点袋口选袋');assert.ok(by('hit').hidden);
  shot('play',{black:true,call:6,power:41},true);assert.equal(by('prompt').textContent,'已选 7 号袋');
  assert.ok(!by('hit').hidden);rect('hint',w,h);
  shot('play',{won:true});assert.ok(by('power').hidden&&!by('hit').hidden);
}
// Reproduce a diagonal cut across the bottom of the table, both through
// the drag prompt and through empty space, plus a wide-screen side exit.
for(const [w,h,id,dx,dy] of [[320,568,11,80,160],[390,844,14,90,170],
  [390,660,11,75,180],[390,844,14,170,140],[844,390,37,210,105],[1366,768,51,220,110]]){
  Object.assign(by('stage').style,{width:w,height:h});
  const {game,view}=run.project('play',{id,guide:dy!==140});
  const [l,t,vw,vh]=bounds('table'),{handlers}=by('table');
  assert.deepEqual(bounds('table'),bounds('cueStage'));
  const qx=l+view.x+view.s*game.balls[0][0],qy=t+view.y+view.s*game.balls[0][1];
  const pointer=(x,y)=>({button:0,isPrimary:true,pointerId:1,clientX:x,clientY:y});
  const aim=pointer(qx-dx*.39,qy-dy*.39);
  handlers.pointerdown(aim);handlers.pointerup(aim);
  for(const pulled of [false,true]){
    if(pulled){
      handlers.pointerdown(pointer(l+vw/2,t+vh/2));
      handlers.pointermove(pointer(l+vw/2+dx,t+vh/2+dy));
      assert.equal(by('prompt').textContent,'松手击球');
      if(dy===140)assert.equal(by('hint').dataset.dodge,undefined,'empty-space shot need not move the prompt');
      else if(w<400)assert.ok(by('hint').dataset.dodge,'drag prompt was not moved')
    }
    const c=cueGeometry();
    assert.ok(!by('cue').hidden);
    assert.ok(Math.hypot(c.x-qx,c.y-qy)<.01,'strip detached from cue ball');
    assert.ok(Math.abs(c.angle-Math.atan2(-dy,-dx))<1e-6);
    const tail=Math.min(510*view.s,vw*.55)+(pulled?7.46:1.56)*view.c.r*view.s;
    const px=c.x-(tail-4)*Math.cos(c.angle),py=c.y-(tail-4)*Math.sin(c.angle);
    assert.ok((px>l+vw||py>t+vh)&&px<w&&py<h,'fixture must pass through a canvas edge on screen');
    assert.ok(c.ax>tail&&c.ay>3*view.c.r*view.s,'butt or power ticks clipped');
    if(canvas){
      const layer=canvas.createCanvas(w,h),g=layer.getContext('2d');
      compositeCue(g);
      const image=g.getImageData(Math.floor(px)-1,Math.floor(py)-1,3,3).data;
      assert.ok(image.some((v,i)=>i%4===3&&v>130),'no cue pixels beyond the old clip edge')
    }
  }
  handlers.pointercancel();
  run.project('play',{id,room:{seat:1,both:true}});assert.ok(by('cue').hidden);
  run.project('home',{id});assert.ok(by('cue').hidden)
}
assert.match(read('src/style.css'),/#cueStage\{[^}]*overflow:visible;pointer-events:none/);
console.log('Cue: actual pointer aim + full pull, 6 fixtures, including empty space and guide off, strip bounds, drag prompt and inactive states passed.'+(canvas?' Out-of-table tail pixels verified.':''));
assert.equal(run.pretty(run.cleanCode('abCD 23ef-789K')),'ABCD 23EF 789K');
assert.ok(read('src/graphics.js').includes('fillText(String(i+1),px,py)'));
console.log('Canvas/controls: 8 sizes (320–1440), 34 buttons, search/empty, settings, drag/cancel, online, free ball, called 7, game over, room format passed.');
if(canvas){
  const sheet=canvas.createCanvas(6*390,568+844+10),g=sheet.getContext('2d');
  frames.forEach((v,i)=>g.drawImage(v,i%6*390,Math.floor(i/6)*578));
  writeFileSync(output,sheet.toBuffer('image/png'))
}

