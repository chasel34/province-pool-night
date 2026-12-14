/* Shared client and Worker simulation. Deterministic steps: 300 Hz for the break, 180 Hz afterwards.
   Coordinates are in table units; most tables span 1,000 units. */
const CELL = 84, BREAK_POWER = 89, NORMAL_POWER = 55;
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
// v1 rooms keep the old seven-ball geometry and scoring until rematch.
const legacyBoards = new Map(COURTS.map(c=>[c.id,{...c,pr:2.12,catch:2.13}]));
const boards = new Map(COURTS.map(c=>[c.id,{...c,...c.eight}]));
const modern=state=>state.rules==='eight';
const boardFor=state=>(modern(state)?boards:legacyBoards).get(state.id);
const grids = new Map();
function edgesFor(c) {
  if (grids.has(c)) return grids.get(c);
  const cells=new Map();
  const pad=c.r*1.12;
  for(let i=0;i<c.outline.length;i++){
    const [x,y]=c.outline[i], [u,v]=c.outline[(i+1)%c.outline.length];
    const dx=u-x,dy=v-y,len=dx*dx+dy*dy;
    if (!len) continue;
    const e={x,y,dx,dy,div:1/len};
    for(let ix=Math.floor((Math.min(x,u)-pad)/CELL);ix<=Math.floor((Math.max(x,u)+pad)/CELL);ix++)
      for(let iy=Math.floor((Math.min(y,v)-pad)/CELL);iy<=Math.floor((Math.max(y,v)+pad)/CELL);iy++){
        const key=ix*64+iy;
        if (!cells.has(key)) cells.set(key,[]);
        cells.get(key).push(e);
      }
  }
  grids.set(c,cells);
  return cells;
}
const near=(grid,x,y)=>grid.get(Math.floor(x/CELL)*64+Math.floor(y/CELL)) || [];
function closest(edge,x,y) {
  const t=clamp(((x-edge.x)*edge.dx+(y-edge.y)*edge.dy)*edge.div,0,1);
  const a=x-edge.x-t*edge.dx,b=y-edge.y-t*edge.dy;
  return {a,b,d2:a*a+b*b};
}
function inside(c,x,y) {
  let yes=false;
  for(let i=0,j=c.outline.length-1;i<c.outline.length;j=i++){
    const [u,v]=c.outline[i],[a,b]=c.outline[j];
    if ((v>y)!=(b>y)&&x<(a-u)*(y-v)/(b-v)+u) yes=!yes;
  }
  return yes;
}
const groupLabel=['全色','花色'];
const groupOf=n=>n>=1&&n<=7?0:n>=9&&n<=15?1:null;
function fresh(id,turn=0) {
  const c=boards.get(id);
  return {id,rules:'eight',turn,won:null,shots:0,groups:[null,null],hand:false,notice:'',balls:c.balls.map(p=>p.slice())};
}
function remaining(s,player=s.turn){
  const group=s.groups[player];
  return s.balls.flatMap((p,n)=>p&&groupOf(n)!==null&&(group===null||groupOf(n)===group)?[n]:[]);
}
function onBlack(s){return modern(s)&&s.shots>0&&!remaining(s).length;}
function allowedTarget(s,n){
  if(!modern(s))return n!==0;
  if(!s.shots)return n>0;
  if(onBlack(s))return n===8;
  return n>0&&n!==8&&(s.groups[s.turn]===null||groupOf(n)===s.groups[s.turn]);
}
function validPosition(c,balls,p,skip=0){
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return false;
  const [x,y]=p,r=c.r;
  if(!inside(c,x,y))return false;
  if(near(edgesFor(c),x,y).some(e=>closest(e,x,y).d2<(1.025*r)**2))return false;
  if(c.pockets.some(([a,b])=>(x-a)**2+(y-b)**2<((c.catch+.15)*r)**2))return false;
  return !balls.some((b,n)=>n!==skip&&b&&(b[0]-x)**2+(b[1]-y)**2<(2.01*r)**2);
}
function spot(c,balls,n=0){
  const [x,y]=c.balls[n===8?1:0],r=c.r;
  for(let j=0;j<700;j++){
    const angle=2.39996323*j,d=j===0?0:r*(1.07+.57*Math.sqrt(j));
    const p=[x+Math.cos(angle)*d,y+Math.sin(angle)*d];
    if(validPosition(c,balls,p,n))return p;
  }
  throw Error('No free spot');
}
// Only the shooter's intent travels over the wire. The server verifies any cue
// displacement and called pocket against the exact pre-shot state.
function prepareShot(s,place,call){
  const c=boardFor(s);
  if(s.hand){
    if(!validPosition(c,s.balls,place))throw Error('请在台内空位摆放白球');
  }else if(place!=null)throw Error('本杆不可摆放白球');
  if(onBlack(s)){
    if(!Number.isInteger(call)||call<0||call>=c.pockets.length)throw Error('请先为黑 8 选袋');
  }else if(call!=null)throw Error('本杆无需指定袋口');
  if(!s.hand)return s;
  const balls=s.balls.slice();balls[0]=place.slice();
  return {...s,balls};
}
function adjudicate(s,balls,pots,first,rails,railAfter,blackPocket,call){
  const player=s.turn,other=1-player,breaking=s.shots===0,black=pots.includes(8),scratch=pots.includes(0);
  const groups=s.groups.slice(),colors=pots.filter(n=>groupOf(n)!==null);
  const targetBlack=onBlack(s);
  let foul='',won=null,notice='',stay=false;
  if(scratch)foul='白球落袋';
  else if(!first)foul='未碰到目标球';
  else if(!allowedTarget(s,first))foul=first===8?'先碰了黑 8':targetBlack?'未先碰黑 8':'先碰了对方的球';
  else if(breaking&&!colors.length&&!black&&rails.size<4)foul='开球未进球且不足四颗目标球碰库';
  else if(!pots.length&&!railAfter)foul='碰球后未碰库';
  if(black&&!breaking){
    if(!targetBlack)notice='提前打进黑 8';
    else if(foul)notice='打进黑 8 时'+foul;
    else if(blackPocket!==call)notice='黑 8 进错袋口';
    won=notice?other:player;
    if(!notice)notice='黑 8 进指定袋';
  }else{
    if(black)balls[8]=spot(boardFor(s),balls,8);
    if(foul)notice=foul+' · 对方自由球';
    else if(breaking){
      stay=!!colors.length||black;
      notice=(black?'黑 8 复位 · ':'')+(stay?'继续击球，尚未分色':'换人 · 尚未分色');
    }else{
      if(groups[player]===null&&colors.length){
        groups[player]=groupOf(colors[0]);groups[other]=1-groups[player];
        notice='分色成功 · 继续打'+groupLabel[groups[player]];
      }
      stay=colors.some(n=>groupOf(n)===groups[player]);
      if(!notice)notice=stay?'继续击球':'换人';
    }
  }
  if(scratch)balls[0]=spot(boardFor(s),balls);
  return {id:s.id,rules:'eight',turn:won??(stay?player:other),won,groups,balls,
    shots:s.shots+1,hand:won===null&&!!foul,notice};
}
const scalePower=p=>115+p*1480;
function simulate(before,angle,power,animate=false,call=null) {
  const breaking=modern(before)&&before.shots===0,STEP=breaking?300:180;
  const speed=scalePower(power)*(breaking?1.6:1);
  const c=boardFor(before),r=c.r,r2=r*r,pot2=(r*c.catch)**2,grid=edgesFor(c);
  const bs=before.balls.map((p,i)=>p&&{x:p[0],y:p[1],i,vx:0,vy:0});
  bs[0].vx=Math.cos(angle)*speed;
  bs[0].vy=Math.sin(angle)*speed;
  let steps=0,active=true,first=0,railAfter=false,blackPocket=null;
  const rails=new Set();
  const frames=[],events=[],pots=[];
  const snapshot=()=>bs.map(b=>b?[b.x,b.y]:null);
  if (animate) frames.push(snapshot());
  function event(type,v,x,y,i) {
    if (animate)events.push({type,t:steps/STEP,v,x,y,i});
  }
  function rail(b){
    for(let index=0;index<c.pockets.length;index++){
      const [x,y]=c.pockets[index];
      if((b.x-x)**2+(b.y-y)**2<=pot2){
        if(b.i===8)blackPocket=index;
        event('pocket',1,x,y,b.i);
        pots.push(b.i);bs[b.i]=null;return;
      }
    }
    let best=r2,normal=null;
    for(const edge of near(grid,b.x,b.y)){
      const k=closest(edge,b.x,b.y);
      if(k.d2<best) {best=k.d2;normal=k;}
    }
    if (!normal)return;
    const len=Math.sqrt(best)||.0001,a=normal.a/len,d=normal.b/len;
    b.x+=a*(r+.002-len); b.y+=d*(r+.002-len);
    const v=b.vx*a+b.vy*d;
    if(v>=0)return;
    if(first){railAfter=true;if(b.i)rails.add(b.i);}
    b.vx-=1.79*v*a; b.vy-=1.79*v*d;
    if(v<-50)event('rail',-v/1100,b.x,b.y,b.i);
  }
  while(active&&steps<STEP*8){
    active=false;steps++;
    for(const b of bs)if(b&&(b.vx||b.vy)){
      b.x+=b.vx/STEP;b.y+=b.vy/STEP;
      rail(b);
    }
    // Push overlaps apart, then resolve rail contacts again at the corrected positions.
    for(let pass=0;pass<4;pass++){
      let collision=false;
      for(let i=0;i<bs.length;i++){
        const a=bs[i]; if(!a)continue;
        for(let j=i+1;j<bs.length;j++){
          const b=bs[j];if(!b)continue;
          const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
          if(d2>=4*r2)continue;
          const d=Math.sqrt(d2)||.0001,nx=dx/d,ny=dy/d;
          const push=(r*2-d)*.5+.002;
          a.x-=nx*push;a.y-=ny*push;
          b.x+=nx*push;b.y+=ny*push;
          const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
          if(v>0){
            if(!i&&!first)first=j;
            const impulse=v*.979;
            a.vx-=impulse*nx;a.vy-=impulse*ny;
            b.vx+=impulse*nx;b.vy+=impulse*ny;
            if(v>35)event('click',v/1100,b.x,b.y,b.i);
          }
          collision=true;
        }
      }
      if(!collision)break;
      for(const b of bs)if(b)rail(b);
    }
    for(const b of bs)if(b&&(b.vx||b.vy)){
      const speed=Math.sqrt(b.vx*b.vx+b.vy*b.vy);
      const next=speed-(238+.205*speed)/STEP;
      if(next<5){b.vx=0;b.vy=0;}
      else{b.vx*=next/speed;b.vy*=next/speed;active=true;}
    }
    if(animate&&steps%(STEP/60)===0)frames.push(snapshot());
  }
  const balls=snapshot(),scratch=!balls[0],points=pots.length-Number(scratch);
  let after;
  if(modern(before))after=adjudicate(before,balls,pots,first,rails,railAfter,blackPocket,call);
  else {
    const player=before.turn,score=before.score.slice();
    score[player]+=points;
    if(scratch)balls[0]=spot(c,balls);
    after={id:c.id,turn:points&&!scratch?player:1-player,score,shots:before.shots+1,balls,won:score[player]>=4?player:null};
  }
  if(animate&&steps%(STEP/60)!==0)frames.push(snapshot());
  return {after,frames,events,pots,scratch,points,seconds:steps/STEP,first,rails:rails.size,blackPocket};
}
