/* Canvas artwork is procedural. The expensive court, cloth, wood and rail
   passes are cached at device resolution; only the balls move per frame. */
const $=id=>document.getElementById(id);
const table=$('table'), ctx=table.getContext('2d'), fixed=document.createElement('canvas');
const TAU=2*Math.PI;
const ballColors=['#fff7d7','#ffd449','#4388fe','#ff5b5a','#a769f0','#ff8a33','#2ac786','#bc345e','#22203a'];
let view={};
const circle=(g,x,y,r,fill,edge,width=1)=>{
  g.beginPath();g.arc(x,y,r,0,TAU);
  if(fill){g.fillStyle=fill;g.fill();}
  if(edge){g.lineWidth=width;g.strokeStyle=edge;g.stroke();}
};
// Province Pool / Night Ferry. Art uses integer canvas pixels, not a filter over the old game.
const night=(()=>{
const ink='#100f27',deep='#191532',slate='#373262',light='#fbf3da',gold='#ffcf72',cyan='#6de7d3',coral='#ff8469',cold='#abaee3',muted='#7675ad',wine='#bd4961',chalk='#fff9ea';
let W,H,c,g,seed;
function rand(max=1,min=0){seed=(seed*1664525+1013904223)>>>0;return min+(max-min)*seed/4294967296}
const R=Math.round,A=Math.abs,F=Math.floor,cos=Math.cos,sin=Math.sin,min=Math.min,max=Math.max,PI=Math.PI;
function box(x,y,w,h,t){if(w<=0||h<=0)return;g.fillStyle=t;g.fillRect(R(x),R(y),R(w),R(h))}
function dot(x,y,t){box(x,y,1,1,t)}
function line(x,y,X,Y,t,n=1){const l=max(1,Math.ceil(max(A(X-x),A(Y-y))));for(let i=0;i<=l;i++){box(x+(X-x)*i/l-(n>>1),y+(Y-y)*i/l-(n>>1),n,n,t)}}
function chain(xys,t,n=1){for(let i=2;i<xys.length;i+=2)line(xys[i-2],xys[i-1],xys[i],xys[i+1],t,n)}
function poly(p,t){let yl=H,yh=0;for(let i=1;i<p.length;i+=2){yl=min(yl,p[i]);yh=max(yh,p[i])}
for(let y=max(0,F(yl));y<min(H,yh);y++){let xs=[];
for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){let xi=p[i],yi=p[i+1],xj=p[j],yj=p[j+1];if((yi>y)!=(yj>y))xs.push(R((xj-xi)*(y-yi)/(yj-yi)+xi))}
xs.sort((a,b)=>a-b);for(let i=0;i<xs.length;i+=2)box(xs[i],y,xs[i+1]-xs[i],1,t)}}
function ell(x,y,w,h,t){h=max(1,R(h));for(let i=-h;i<=h;i++){const d=F((w+.3)*Math.sqrt(1-i*i/((h+.25)**2)));box(x-d,y+i,2*d+1,1,t)}}
const cir=(x,y,r,t)=>ell(x,y,r,r,t)
function star(x,y,t=light,d=3){box(x-d,y,d*2+1,1,t);box(x,y-d,1,d*2+1,t);if(d>=4)box(x-1,y-1,3,3,t);if(d>=5){box(x,y-1,1,3,chalk);box(x-1,y,3,1,chalk)}}
function diamond(x,y,r,t){for(let u=-r;u<=r;u++){let k=r-A(u);box(x-k,y+u,2*k+1,1,t)}}
function mix(a,b,alpha){let s='#';for(let i=1;i<7;i+=2)s+=R((1-alpha)*parseInt(a.slice(i,i+2),16)+alpha*parseInt(b.slice(i,i+2),16)).toString(16).padStart(2,'0');return s}
function glow(x,y,r,color,amount=.2){g.save();for(let i=5;i>0;i--){g.globalAlpha=amount*(6-i)/15;cir(x,y,r*i/5,color)}g.restore()}
function slot(canvas){c=canvas;W=c.width;H=c.height;g=c.getContext('2d');g.imageSmoothingEnabled=false;seed=9123543;return g}
function txt(s,x,y,t=light,z=1,a=0,shadow=false){
  const w=textwidth(s,z);x=R(x-w*a);y=R(y+10*z);
  g.font=z*12+'px Night,"PingFang SC","Microsoft YaHei",sans-serif';g.textBaseline='alphabetic';g.textAlign='left';
  if(shadow){g.fillStyle=ink;g.fillText(s,x,y+z)}g.fillStyle=t;g.fillText(s,x,y);return w
}
function textwidth(s,z=1){return Array.from(String(s)).reduce((sum,s)=>sum+(s.charCodeAt(0)<128?6:12),0)*z}
function key(s,x,y,t=cold){let w=textwidth(s)+10;box(x+1,y+1,w-2,16,ink);box(x+1,y-1,w-2,2,t);box(x,y,w,14,t);box(x+1,y,w-2,13,deep);txt(s,x+5,y,t);return w}
function shortcuts(items,x,y,align=0){let total=items.reduce((a,[s,t])=>a+textwidth(s)+textwidth(t)+31,0)-14;x-=total*align;for(let [s,t]of items){x+=key(s,x,y)+5; x+=txt(t,x,y,light,1,0,true)+16}}
function tick(x,y,t=gold,s=5){for(let i=-s;i<=s;i++)box(x,y+i,(s-A(i))*1.4+1,1,t)}
const numforms=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
function digit(k,x,y,t=ink,q=1){for(let i=0;i<5;i++)for(let j=0;j<3;j++)if(Number(numforms[k][i])&(4>>j))box(x+j*q,y+i*q,q,q,t)}
const ballpal=['#fff7d7','#ffd449','#4388fe','#ff5b5a','#a769f0','#ff8a33','#2ac786','#bc345e','#22203a'];
function ball(x,y,num,r,shadow=true){x=R(x);y=R(y);r=R(r);let col=ballpal[num>8?num-8:num],q=r>16?3:r>10?2:1;
if(shadow)ell(x+R(.13*r),y+R(.82*r),r*1.06,r*.42,'#11102897');
cir(x,y,r,ink);
for(let i=-r+1;i<r;i++){let w=F(Math.sqrt((r-.55)**2-i*i));for(let j=-w;j<=w;j++){
let l=Math.hypot(i+r*.36,j+r*.31)/r,mat=num>=9&&A(i+.14*j)>.56*r?light:col;let t=l>1.26?mix(mat,'#23174a',.55):l>1.03?mix(mat,'#291d56',.33):l<.45?mix(mat,'#fffbe8',num===8?.14:.29):mat;
if(i>r*.62&&i*i+j*j>(r-2)**2)t=mix(mat,'#c17bd2',.43);dot(x+j,y+i,t)}}
if(num){let k=r>13?.47:.55,xx=x+R(.05*r),yy=y+R(.07*r);if(num>9&&r>=6){q=max(1,F(r/7));ell(xx,yy,max(4*q,k*r),max(3*q,k*r),chalk);digit(1,xx-3*q,yy-F(2.5*q),ink,q);digit(num-10,xx+q,yy-F(2.5*q),ink,q)}
else if(num<10&&r>=5){q=r>=22?4:r>=16?3:r>=10?2:1;cir(xx,yy,max(3*q,k*r),chalk);digit(num,xx-F(1.5*q),yy-F(2.5*q),ink,q)}
else if(num===8)dot(xx,yy,light);
}
if(r>10){let u=x-R(.4*r),v=y-R(.56*r);ell(u,v,r*.14,r*.08,'#fff8d3');box(u+R(.21*r),v-2,2,2,light);line(x-R(.78*r),y-R(.31*r),u-3,v+1,'#fff6d8',1)}
else {box(x-F(r*.46),y-F(r*.57),r>5?2:1,1,light)}
}
function court(layout){
let {b,p,s,r}=layout;const pts=b.outline.map(p),idx=(x,y)=>x+y*W,border=r>5?12:r>4?10:8,bot=R(border*.48);
let df=new Float32Array(W*H).fill(99),ny=new Float32Array(W*H),inTable=new Uint8Array(W*H),tmax=border+bot+2;
for(let i=0;i<pts.length;i++){let [x,y]=pts[i],[X,Y]=pts[(i+1)%pts.length],dx=X-x,dy=Y-y,d=max(1,dx*dx+dy*dy);
for(let u=max(0,min(x,X)-tmax);u<=min(W-1,max(x,X)+tmax);u++){
for(let v=max(0,min(y,Y)-tmax);v<=min(H-1,max(y,Y)+tmax);v++){
let t=max(0,min(1,((u-x)*dx+(v-y)*dy)/d)),ox=u-(x+dx*t),oy=v-(y+dy*t),dist=Math.sqrt(ox*ox+oy*oy),j=idx(u,v);if(dist<df[j]){df[j]=dist;ny[j]=(oy+ox*.17)/(dist||1)}}}}
for(let y=0;y<H;y++){let xx=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){let [a,b]=pts[i],[q,u]=pts[j];if((b>y)!=(u>y))xx.push(R((q-a)*(y-b)/(u-b)+a))}xx.sort((a,b)=>a-b);for(let k=0;k<xx.length;k+=2)inTable.fill(1,idx(max(0,xx[k]),y),idx(min(W,xx[k+1]),y))}
for(let i=0;i<W*H;i++){
let x=i%W,y=F(i/W),d=df[i],k=ny[i],q=d/border,m=inTable[i],t;
if(d<=border||m){
if(!m)t=d>=border-1?ink:q>.8?k<-.2?'#ffc471':k<.5?'#e48144':'#a34f47':q>.69?k<-.4?'#ec7851':'#8f3653':q>.5?k<-.4?'#c8554f':k<.4?'#91304a':'#672741':q>.42?'#291934':q>.31?k<0?'#78ddae':'#429d85':q>.12?'#185354':'#0b333f';
else {let v=rand();t=d<=3&&k>.2?'#15505a':d<7&&k>.2?'#155e63':d<4&&k<-.1?'#268c7a':v<.12?'#187472':v<.17?'#26827a':v<.25?'#227d77':'#1e7875';
if(d>10&&((x+y)%83<7||(x+y)%83>79))t=rand()<.48?'#1f7774':'#1f7a76';
}
}else if(df[i-bot*W]<=border||inTable[i-bot*W])t=df[i-bot*W]>=border-1?ink:d<border+2?'#642749':d<border+4?'#391930':'#241731';
else if(df[i-(bot+5)*W-2]<=border)t='#0b0f2888';
if(t)dot(x,y,t)
}
let pr=R(b.pr*r);for(let i=0;i<b.pockets.length;i++){let [a,v]=p(b.pockets[i]);cir(a,v,pr+3,ink);cir(a,v,pr+2,'#ffbf61');cir(a,v+1,pr+1,'#ac5844');cir(a,v,pr,ink);cir(a,v,max(3,pr-2),'#07091a');box(a-3,v-pr-2,6,1,'#fff4c7');box(a-2,v+pr-1,5,1,'#4a2844')}
for(let i=0;i<pts.length;i+=5){let [x,y]=pts[i];let [x0,y0]=pts[(i+pts.length-1)%pts.length],[x1,y1]=pts[(i+1)%pts.length],a=Math.atan2(y1-y0,x1-x0)+PI*.5,dd=border*.62;
let u=R(x+cos(a)*dd),v=R(y+sin(a)*dd);if(inTable[idx(u,v)]){u=R(x-cos(a)*dd);v=R(y-sin(a)*dd)}
if(!inTable[idx(u,v)]&&df[idx(u,v)]>dd-1.5&&b.pockets.every(pt=>Math.hypot(p(pt)[0]-u,p(pt)[1]-v)>pr+6))diamond(u,v,1,'#ffc16e')
}}
function drawPot({numbers:cs,scratch,spotEight}){
  const art=$('potArt');art.width=320;art.height=204;slot(art);
  let x=160,y=96,q=1;seed+=cs.length*52;let xy=(u,v)=>[x+R(u*q),y+R(v*q)];
function p(ps,t){poly(ps.map((a,i)=>(i%2?y:x)+a*q),t)}
glow(x,y,145*q,'#ffd479',.52);
for(let i=0;i<42;i++){let u=rand(2*PI),a=rand(145,87),v=rand(1.2,.6),r=rand(2,1),t=[gold,coral,cyan,light][i%4];line(...xy(cos(u)*a,sin(u)*a*.74),...xy(cos(u)*a*(1+.13*v),sin(u)*a*(1+.13*v)*.74),t,r); if(i%5===0)star(...xy(cos(u)*a,sin(u)*a*.78),t,3)}
let main=[-119,-35,-80,-38,-87,-56,-41,-50,-35,-71,-10,-54,15,-78,21,-55,74,-65,68,-45,102,-51,89,-27,132,-24,98,-4,113,9,81,15,100,44,58,39,52,63,31,50,-13,68,-23,52,-69,59,-62,42,-114,46,-95,15,-126,-1,-94,-11];p(main,'#b03952');p(main.map((a,i)=>i%2?a-5:a),gold);
p([-115,-38,-85,-39,-88,-48,90,-48,86,-39,116,-39,94,-14,111,-4,93,2,84,40,-83,40,-92,6,-111,-5,-91,-11],ink);
p([-88,-43,87,-43,78,-38,-82,-38],wine);p([-83,32,81,32,72,37,-76,37],wine);

const count=cs.length, label=count?'进球':'白球落袋',n=String(count);
const lx=x-(count?65:71),z=3;
txt(label,lx,y-38,wine,z);txt(label,lx,y-41,light,z);
if(count){
  const dx=x+(count>9?9:17),dy=y-22;
  line(dx-6,dy-6,dx+6,dy+6,coral,3);line(dx-6,dy+6,dx+6,dy-6,coral,3);
  for(let i=0;i<n.length;i++)digit(+n[i],dx+14+i*21,dy-14,gold,6);
  const r=count<=3?18:count<=6?13:count<=9?9:8;
  const rows=count>9?2:1,cols=Math.ceil(count/rows),step=R(r*2+6);
  for(let i=0;i<count;i++){
    const row=F(i/cols),w=min(cols,count-row*cols);
    const a=x+(i%cols-(w-1)/2)*step,b=rows===1?y+19+(i%2?0:2):y+10+row*22;
    cir(a,b,r+3,ink);cir(a,b,r+2,gold);ball(a,b,cs[i],r,false)
  }
}else{ball(x-30,y+17,0,14,false);txt('犯规',x-6,y+4,coral,2)}
for(let [a,b]of [[-79,-31],[72,32],[83,-27],[-87,22]])star(x+a,y+b,light,4);
const message=[scratch&&count?'白球落袋 · 犯规':'',spotEight?'黑 8 复位':''].filter(Boolean).join('  ');
if(message){const w=textwidth(message);box(x-w/2-9,167,w+18,21,ink);txt(message,x,171,light,1,.5)}
}
function paintTable(fixed,view){
 const {w,h,c:b,x,y,s}=view,ratio=6/(b.r*s),art=document.createElement('canvas');
 art.width=R(w*ratio);art.height=R(h*ratio);slot(art);
 const p=([a,v])=>[R((x+a*s)*W/w),R((y+v*s)*H/h)];
 court({b,p,s:s*ratio,r:6});
 const target=fixed.getContext('2d');target.imageSmoothingEnabled=false;
 target.drawImage(art,0,0,fixed.width,fixed.height)
}
return {slot,txt,textwidth,box,dot,cir,ball,numforms,tick,star,diamond,key,shortcuts,paintTable,drawPot};
})();
function measure(c){
  const w=table.clientWidth,h=table.clientHeight;
  if(!w||!h)return false;
  const dpr=Math.min(3,window.devicePixelRatio||1,Math.sqrt(4300000/(w*h)));
  const pad=c.r*2.66+6;
  const s=Math.min((w-4)/(c.w+pad*2),(h-4)/(c.h+pad*2+9));
  if(s<=0)return false;
  const x=(w-c.w*s)/2,y=(h-c.h*s)/2-4*s;
  view={s,x,y,w,h,dpr,c};
  table.width=fixed.width=Math.round(w*dpr);table.height=fixed.height=Math.round(h*dpr);
  night.paintTable(fixed,view);
  return true;
}
/* Surface orientation is a rendering detail, never game state. Position
   arrays are already immutable samples from simulate(). Keep the poses in
   a WeakMap so a new rack cannot inherit a previous rack's orientation. */
const ballPose=new WeakMap();
const rackPose=Array.from({length:16},(_,n)=>n===0
  ? [Math.cos(.28),.6*Math.sin(.28),.8*Math.sin(.28),0]
  : n>8?[Math.cos(.11),0,0,-Math.sin(.11)]:[1,0,0,0]);
const poseAt=(p,n)=>ballPose.get(p)||rackPose[n];
function advancePose(q,from,to,r){
  if(!from||!to)return q;
  const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.sqrt(dx*dx+dy*dy);
  if(!length)return q;
  // Orthographic camera, +Z towards the viewer. The no-slip rotation in
  // table space is about (-dy, dx, 0) by path length / radius radians.
  const half=length/(2*r),s=Math.sin(half)/length,a=-dy*s,b=dx*s,t=Math.cos(half);
  const [w,x,y,z]=q;
  return [t*w-a*x-b*y,t*x+a*w+b*z,t*y+b*w-a*z,t*z+a*y-b*x];
}
function unitPose(q){
  const len=Math.hypot(...q);return q.map(v=>v/len);
}
// One small checkpoint per tab, no room code, player key or coordinates.
// It is reused only when the authoritative resting layout matches exactly.
function layoutFingerprint(state){
  let h=state.id*101+state.shots;
  for(const p of state.balls){
    h=Math.imul(h^Math.round(p?p[0]*1000000:-1),16777619);
    h=Math.imul(h^Math.round(p?p[1]*1000000:-1),16777619);
  }
  return h;
}
const restoredRoll=new WeakSet();
let lastRoll;
try{lastRoll=JSON.parse(sessionStorage.getItem('pp-roll-v1'));}catch{}
function restoreRoll(state){
  if(!state.shots||!lastRoll||restoredRoll.has(state.balls))return;
  restoredRoll.add(state.balls);
  if(state.balls.some(p=>p&&ballPose.has(p))||lastRoll.id!==layoutFingerprint(state))return;
  state.balls.forEach((p,n)=>{
    const q=lastRoll.pose?.[n];
    if(p&&Array.isArray(q)&&q.length===4&&q.every(Number.isFinite)&&Math.abs(Math.hypot(...q)-1)<1e-6)
      ballPose.set(p,q);
  });
}
function prepareRoll(original,before,result,after){
  restoreRoll(original);
  const radius=boardFor(before).r,frames=result.frames;
  // Integrate every sample even when rAF skips frames, a tab is hidden, or
  // the match is paused. Applying turns in order is essential at a cushion.
  let poses=original.balls.map(poseAt);
  for(let t=0;t<frames.length;t++){
    const row=frames[t];
    for(let n=0;n<row.length;n++)if(row[n]){
      if(t)poses[n]=advancePose(poses[n],frames[t-1][n],row[n],radius);
      ballPose.set(row[n],poses[n]);
    }
  }
  const final=after.balls.map((p,n)=>{
    if(!p)return null;
    const q=frames.at(-1)[n]?unitPose(poses[n]):rackPose[n];
    ballPose.set(p,q);
    return q;
  });
  lastRoll={id:layoutFingerprint(after),pose:final};
  try{sessionStorage.setItem('pp-roll-v1',JSON.stringify(lastRoll))}catch{}
  // Fractional presentation uses only the remainder of the current segment.
  // No accumulation in display time, including on high-refresh screens.
  return (positions,i)=>{
    const row=frames[i];
    positions.forEach((p,n)=>{
      if(p&&row[n]&&p!==row[n])ballPose.set(p,advancePose(poseAt(row[n],n),row[n],p,radius));
    });
  };
}

// Render only the visible hemisphere. Inverse-rotate its normals to sample
// the sphere's painted latitude band and antipodal number medallions.
// Light, contact shadow and the specular reflection stay in camera space.
const rollTiles=[];
let rollGrid=null,numberInk=null;
function makeNumberInk(){
  // The 3×5 figures use the same alphabet at the table, in the seats and
  // on the burst. Sampling these solids survives a 10 px mobile diameter.
  const alpha=new Uint8ClampedArray(16*64*64*4);
  for(let n=1;n<=15;n++){
    const name=String(n),sx=n>9?7:11,sy=9;
    for(let i=0;i<name.length;i++){
      const glyph=night.numforms[+name[i]];
      const left=32-(n>9?24:16)+(i?27:0);
      for(let y=0;y<45;y++)for(let x=0;x<sx*3;x++){
        if(Number(glyph[Math.floor(y/sy)]) & (4>>Math.floor(x/sx)))
          alpha[((y+10)*1024+n*64+left+x)*4+3]=255
      }
    }
  }
  return alpha
}
function hemisphere(size){
  const pixels=new Float32Array(size*size*4);
  let count=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const a=(x+.5)*2/size-1,b=(y+.5)*2/size-1,d=a*a+b*b;
    if(d>=1)continue;
    pixels[count++]=(y*size+x)*4;
    pixels[count++]=a;pixels[count++]=b;pixels[count++]=Math.sqrt(1-d);
  }
  return {size,pixels,count};
}
function paintSurface(n,q,size){
  let tile=rollTiles[n];
  if(!tile||tile.size!==size){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const g=canvas.getContext('2d');
    tile=rollTiles[n]={canvas,g,size,image:g.createImageData(size,size)};
  }
  if(tile.q===q)return tile.canvas;
  tile.q=q;
  if(!rollGrid||rollGrid.size!==size)rollGrid=hemisphere(size);
  if(!numberInk)numberInk=makeNumberInk();
  const {pixels,count}=rollGrid,rgba=tile.image.data,scale=size/2;
  const [w,x,y,z]=q;
  const xx=1-2*(y*y+z*z),xy=2*(x*y+w*z),xz=2*(x*z-w*y);
  const yx=2*(x*y-w*z),yy=1-2*(x*x+z*z),yz=2*(y*z+w*x);
  const zx=2*(x*z+w*y),zy=2*(y*z-w*x),zz=1-2*(x*x+y*y);
  const stripe=n>8,base=parseInt(ballColors[stripe?n-8:n].slice(1),16);
  const red=base>>>16,green=(base>>8)&255,blue=base&255;
  const badge=n===8?.53:stripe?.54:.51,edge=Math.sqrt(1-badge*badge),uv=31/badge;
  for(let j=0;j<count;j+=4){
    const at=pixels[j],a=pixels[j+1],b=pixels[j+2],c=pixels[j+3];
    const u=xx*a+xy*b+xz*c,v=yx*a+yy*b+yz*c,k=zx*a+zy*b+zz*c;
    let R=red,G=green,B=blue;
    if(!n){
      // Small muted-red sight spots give the otherwise plain cue ball a roll.
      const dot=clamp(.5+(Math.max(Math.abs(u),Math.abs(v),Math.abs(k))-.9907)*scale*6,0,1);
      R-=dot*72;G-=dot*166;B-=dot*153;
    }else{
      if(stripe){
        const ivory=clamp(.5+(Math.abs(v)-.56)*scale,0,1);
        R+=(255-R)*ivory;G+=(253-G)*ivory;B+=(246-B)*ivory;
      }
      const cap=clamp(.5+(Math.abs(k)-edge)*scale*2,0,1);
      if(cap>0){
        const fx=clamp(31.5+(k>0?u:-u)*uv,0,62.99),fy=clamp(31.5+v*uv,0,62.99);
        const x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,p=(y0*1024+n*64+x0)*4+3;
        const ink=((numberInk[p]*(1-tx)+numberInk[p+4]*tx)*(1-ty)+
          (numberInk[p+4096]*(1-tx)+numberInk[p+4100]*tx)*ty)/255;
        R+=(255-242*ink-R)*cap;G+=(249-231*ink-G)*cap;B+=(234-213*ink-B)*cap;
      }
    }
    // Restrict the light to four bands; the texture rotates, the light stays still.
    const d=(a+.31)**2+(b+.36)**2, dim=d>1.62?.57:d>1.08?.78:1;
    const gleam=(a+.38)**2*0.5+(b+.55)**2<.010;
    rgba[at]=gleam?255:R*dim;rgba[at+1]=gleam?248:G*dim;rgba[at+2]=gleam?226:B*dim+34*(1-dim);rgba[at+3]=255;
  }
  tile.g.putImageData(tile.image,0,0);
  return tile.canvas;
}
function sphere(g,x,y,r,n,q=rackPose[n]){
  g.save();g.translate(x,y);g.imageSmoothingEnabled=false;
  g.fillStyle='#0e12258c';g.fillRect(-r*.72,r*.64,r*1.68,r*.57);
  circle(g,0,0,r,'#141027');
  const size=clamp(Math.round(r*view.s*view.dpr*2.3),19,38);
  const a=r*.925;
  g.drawImage(paintSurface(n,q,size),-a,-a,2*a,2*a);
  g.restore()
}
function trace(c,game,a) {
  const [x,y]=game.balls[0],u=Math.cos(a),v=Math.sin(a),r=c.r,grid=edgesFor(c);
  for(let d=0;d<1610;d+=2.2) {
    const xx=x+u*d,yy=y+v*d;
    for(let i=1;i<game.balls.length;i++){
      const b=game.balls[i];if(!b)continue;
      const dx=b[0]-xx,dy=b[1]-yy;
      if(dx*dx+dy*dy<r*r*4&&dx*u+dy*v>0)return {xx,yy,b,n:i};
    }
    if(c.pockets.some(([a,b])=>(xx-a)**2+(yy-b)**2<(r*c.catch)**2))return {xx,yy,pot:true};
    for(const e of near(grid,xx,yy)){
      const k=closest(e,xx,yy);
      if(k.d2<r*r&&k.a*u+k.b*v<0)return {xx,yy,normal:k};
    }
  }
  return {xx:x+u*1000,yy:y+v*1000};
}
function sight(g,c,state,a,player){
  let color=player?'#98f5e7':'#ffe1a0';
  const r=c.r,[x,y]=state.balls[0];
  const {xx,yy,b,n,pot,normal}=trace(c,state,a);
  const illegal=b&&!allowedTarget(state,n);
  if(illegal)color='#ff8f82';
  g.save();g.lineCap='round';
  g.strokeStyle=illegal?color:'#fdf9dcbe';g.lineWidth=Math.max(1.25/view.s,r*.098);
  g.beginPath();g.setLineDash([r*.36,r*.56]);g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();g.setLineDash([]);
  circle(g,xx,yy,r*.97,'#fffcdd1a',pot||illegal?color:'#fffde0b8',Math.max(1.1/view.s,r*.09));
  const line=(x0,y0,x1,y1,alpha=1)=>{
    g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.strokeStyle=color;
    g.globalAlpha=alpha;g.stroke();g.globalAlpha=1;
  };
  if (b) {
    const a2=Math.atan2(b[1]-yy,b[0]-xx);
    const d=r*(1.4+5.4*Math.max(0,Math.cos(a-a2)));
    line(b[0],b[1],b[0]+d*Math.cos(a2),b[1]+d*Math.sin(a2),.93);
    const tangent=Math.sin(a-a2)*r*5;
    line(xx,yy,xx-Math.sin(a2)*tangent,yy+Math.cos(a2)*tangent,.6);
  } else if(normal) {
    const n=Math.atan2(normal.b,normal.a),deflect=2*n+Math.PI-a;
    line(xx,yy,xx+r*4.5*Math.cos(deflect),yy+r*4.5*Math.sin(deflect),.55);
  }
  g.restore();
}

// Render a complete horizontal cue into its own small transparent canvas.
// Rotate around the projected cue-ball center, not the table or screen center.
// The strip includes the longest possible pull and the offset power ticks;
// the only visual boundary is the browser viewport.
const cueCanvas=$('cue');
function drawCue(c,state,a,power,pull){
  const r=c.r,[x,y]=state.balls[0];
  const {s}=view;
  const len=Math.min(510,view.w*.55/s);
  const start=(1.56+(pull?5.9*power:0))*r;
  const margin=16*s+3;
  const width=Math.ceil((Math.max(len+7.46*r,13*r))*s+2*margin);
  const height=2*Math.ceil(3*r*s+margin);
  const pivotX=width-margin,pivotY=height/2;
  const cx=view.x+x*s,cy=view.y+y*s;
  const density=Math.max(2,view.dpr),pw=Math.ceil(width*density),ph=Math.ceil(height*density);
  if(cueCanvas.width!==pw||cueCanvas.height!==ph){
    cueCanvas.width=pw;cueCanvas.height=ph;
  }
  const style=cueCanvas.style;
  style.width=width+'px';style.height=height+'px';
  style.left=cx-pivotX+'px';style.top=cy-pivotY+'px';
  style.transformOrigin=pivotX+'px '+pivotY+'px';
  style.transform='rotate('+a+'rad)';
  const g=cueCanvas.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,pw,ph);
  g.save();g.scale(pw/width,ph/height);g.translate(pivotX,pivotY);g.scale(s,s);
  // A short linear power scale follows the moving cue, not the screen edge.
  g.save();g.lineCap='round';
  for(let j=0;j<16;j++){
    const dx=-(3.2+j*.59)*r;
    g.beginPath();g.moveTo(dx,-1.7*r);g.lineTo(dx,-(2+.05*j)*r);
    g.strokeStyle=j<Math.round(power*16)?'#ffda51':'#f8ffe558';g.lineWidth=.23*r;g.stroke();
  }
  g.restore();
  g.translate(-start,0);
  const cuePath=(from,to,fill,dy=0)=>{
    const thickness=d=>r*(.155+.28*d/len);
    const a=thickness(from),b=thickness(to);
    g.beginPath();g.moveTo(-from,-a+dy);g.lineTo(-to,-b+dy);g.lineTo(-to,b+dy);g.lineTo(-from,a+dy);g.closePath();g.fillStyle=fill;g.fill();
  };
  cuePath(0,len,'#1c152b',r*.17);
  cuePath(0,len,'#a75240');cuePath(0,len*.56,'#ffe59e',-.08*r);
  cuePath(0,.67*r,'#fff0c9');cuePath(0,.33*r,'#72ecdb');
  cuePath(len*.58,len,'#833848');
  for(const d of [.55,.58,.94])cuePath(len*d,len*(d+.024),'#361f32');
  for(const d of [.61,.64,.96])cuePath(len*d,len*(d+.016),'#ffd57b');
  g.restore();
  return {cx,cy,x2:cx-Math.cos(a)*(start+len)*s,y2:cy-Math.sin(a)*(start+len)*s};
}
function draw(game,a,power,canAim,pull=false,positions=null,glints=[],options={}){
  const c=boardFor(game);
  if(view.c!==c&&!measure(c))return;
  const {x,y,s,dpr}=view;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,table.width,table.height);
  ctx.drawImage(fixed,0,0);
  ctx.setTransform(dpr*s,0,0,dpr*s,dpr*x,dpr*y);
  cueCanvas.hidden=!canAim||!!positions;
  const shaft=cueCanvas.hidden?null:drawCue(c,game,a,power,pull);
  if(shaft&&options.guide!==false)sight(ctx,c,game,a,game.turn);
  if(!positions&&options.black){
    c.pockets.forEach(([px,py],i)=>{
      const selected=options.call===i;
      if(options.call!=null&&!selected)return;
      circle(ctx,px,py,c.r*c.pr*1.12,selected?'#071517':null,selected?'#ffe39d':'#fff3beb8',Math.max(2/s,c.r*(selected?.26:.15)));
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=selected?'#ffdc89':'#fff1cc';
      ctx.font=c.r*2.1+'px Night,monospace';ctx.fillText(String(i+1),px,py);
    });
  }
  if(!positions&&options.free){
    const [cx,cy]=game.balls[0];circle(ctx,cx,cy,c.r*1.45,null,'#ffdc8d',Math.max(1.7/s,c.r*.14));

  }
  for(const p of glints){
    ctx.globalAlpha=1-p.f;
    for(let k=0;k<13;k++){
      const theta=k*TAU/13,range=(2.35+p.f*(1.8+k%3))*c.r;
      const cx=p.x+Math.cos(theta)*range,cy=p.y+Math.sin(theta)*range;
      ctx.fillStyle=['#ffcd72','#ff8469','#fcf1d8'][k%3];
      ctx.fillRect(cx,cy,c.r*.4,c.r*.4)
    }
  }
  ctx.globalAlpha=1;
  if(!positions)restoreRoll(game);
  const balls=positions||game.balls;
  for(let i=balls.length-1;i>=0;i--){
    const pos=balls[i];if(!pos)continue;
    ctx.globalAlpha=!i&&options.free==='choose'&&!positions ? .50 : 1;
    sphere(ctx,pos[0],pos[1],c.r,i,poseAt(pos,i));
  }
  ctx.globalAlpha=1;
  return shaft;
}

