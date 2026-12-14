// The world, live table, text sprites, hit regions and cue occupy independent
// layers. Every visible command maps to a native focusable control.
const poster=(()=>{
const stage=$('stage'),floor=$('floor'),ink=$('ink'),rackPositions=[];
const {txt,box,dot,cir,ball,tick,diamond,key,shortcuts}=night;
const N='#100f27',D='#171632',I='#fff4d8',Y='#ffcf72',A='#6de7d3',S='#b5b6e6',M='#8685b9',V='#403760';
const R=Math.round, min=Math.min,max=Math.max;
let w=640,h=360,scale=1,tall=false,tableRect,artKey='',surface='',homeFocus=0,screenRect;
function target(id,x,y,width,height){
  const el=typeof id==='string'?$(id):id;
  const px=n=>R(n*scale)+'px';
  Object.assign(el.style,{left:px(x),top:px(y),width:px(width),height:px(height)});
  return el;
}
function resize(){
  const sw=stage.clientWidth,sh=stage.clientHeight;
  if(!sw||!sh)return;
  tall=sw/sh<1.17;
  scale=tall?min(sw/264,sh/480):min(sw/640,sh/360);
  w=R(sw/scale);h=R(sh/scale);
  const home=currentScreen==='home',pick=currentScreen==='pick',prefs=currentScreen==='prefs';
  const playing=currentScreen==='play'||prefs&&prefsFrom!=='home';
  const board=pick?boards.get(pickId):boardFor(game);
  const name=home?'home':pick?'pick':'play';
  stage.dataset.scene=name;
  stage.dataset.orientation=tall?'tall':'wide';
  if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h;artKey=''}
  screenRect=[0,0,w,h];
  if(home){
    let width=tall?min(w,h*.594):min(w,h*2.03);
    let height=tall?min(h,w*2.36):min(h,w*.666);
    screenRect=[(w-width)/2,(h-height)/2,width,height]
  }
  target(floor,...screenRect);
  const cap=tall?min(h*.29,169):0;
  if(playing){
    const side=min(120,w*.18);
    const top=tall?min(119,h*.226):16;
    tableRect=tall?[2,top,w-4,h-top-min(176,h*.30)]:[side,top,w-side*2,h-54];
  }else if(pick){
    tableRect=tall?[w*.455,3,w*.53,cap]:[289,44,w-305,h-96]
  }else tableRect=[0,0,1,1];
  table.hidden=$('cueStage').hidden=!(pick||playing);
  target(table,...tableRect);target('cueStage',...tableRect);
  const id=[sw,sh,window.devicePixelRatio,currentScreen,prefsFrom,board.id].join(':');
  if(surface!==id){
    surface=id;artKey='';
    if(!table.hidden)measure(board)
  }
}
function button(x,y,width,height,label,active=false,big=false){
 const z=big?2:1;
 if(active){box(x,y+2,width,height,'#aa4b56');box(x,y,width,height,Y);tick(x+7,y+height/2,N,4);
 box(x+width-5,y,2,height,N)}
 txt(label,x+width/2,y+height/2-6*z,active?N:I,z,.5,!active)
}
const options=['start','onlineBtn','homeRules','settingsBtn'];
function home(){
  const [dx,dy,sw,sh]=screenRect,mid=tall?w/2:dx+sw*.293;
  const width=196,x=R(mid-width/2),step=tall?min(48,R(h*.081)):R(sh*.084),y0=R(dy+sh*(tall?.472:.495)),hh=tall?min(38,step-4):step-2;
  const labels=[game.shots&&game.won===null?'继续对局':'同屏双人','好友联机','玩法','设置'];
  if(tall)box(x-7,y0-8,width+14,step*4+9,'#10102ab8');
  for(let i=0;i<4;i++){
   const y=y0+i*step,on=i===homeFocus,el=target(options[i],x,y,width,hh);
   el.setAttribute('aria-label',labels[i]);
   if(on){
     box(x,y+2,width,hh,'#9c474e');box(x,y,width,hh,Y);
     box(x+width-7,y,3,hh,N);tick(x+9,y+hh/2,N,6);ball(x+width-24,y+hh/2,8,min(12,hh/2-1),false)
   }
   txt('0'+(i+1),x+26,y+hh/2-6,on?'#653447':M);
   txt(labels[i],x+48,y+hh/2-13,on?N:I,2,0,!on);
  }
  if(!tall){
    const by=R(dy+sh*.89);
    box(mid-93,by-4,186,23,N);
    shortcuts([['↑↓','选择'],['ENTER','确认']],mid,by,.5)
  }
}
function selectHome(i){homeFocus=i;update(true)}
for(let i=0;i<options.length;i++){
  const el=$(options[i]);
  el.addEventListener('focus',()=>selectHome(i));
  el.addEventListener('pointerenter',()=>selectHome(i));
}
function menuKey(e){
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  e.preventDefault();homeFocus=(homeFocus+(e.key==='ArrowUp'?3:1))%4;
  $(options[homeFocus]).focus({preventScroll:true});update(true)
 }else if(e.key==='Enter'||e.key===' '){
  e.preventDefault();if(!e.repeat)$(options[homeFocus]).click()
 }
}
function choose(){
 const list=COURTS.filter(matches),empty=list.length===0,b=boards.get(pickId);
 const search=!$('find').hidden,cap=tall?min(h*.29,169):0;
 const x0=tall?13:21,side=tall?w:276,col=tall?4:3,rows=Math.ceil(COURTS.length/col);
 const top=tall?cap+41:88,step=(h-top-(tall?53:42))/rows;
 const dx=R((side-x0*2)/col),ySearch=tall?cap+5:58;
 if(tall){
   box(0,cap,w,h-cap,N);box(0,0,w*.445,cap,'#111028bb')
   txt('< 返回',16,14,S);target('pickBack',5,3,86,31);
   txt('选桌',15,cap*.34,I,2);
   txt((COURTS.findIndex(c=>c.id===pickId)+1).toString().padStart(2,'0')+' / 34',16,cap*.34+29,Y);
 }else{
   box(0,0,side,h,'#14142b');box(side,0,5,h,N);box(side+5,0,1,h,'#68506b');
   txt('选桌',23,18,I,2);
   txt(String(COURTS.findIndex(c=>c.id===pickId)+1).padStart(2,'0')+' / 34',256,26,Y,1,1);box(21,53,232,1,V)
 }
 const label=$('pickLabel');label.textContent=empty?'没有匹配的球桌':b.name+'，'+b.pockets.length+' 袋';
 const sz=max(16,R(scale*12));
 if(search){
   const input=target('find',x0,ySearch,side-2*x0-32,26);input.style.fontSize=sz+'px';
   txt('×',side-x0-13,ySearch+1,I,2,.5);
   target('searchBtn',side-x0-28,ySearch-2,30,30).setAttribute('aria-label','关闭搜索')
 }else{
   if(!tall)key('/',x0+2,ySearch+6);
   txt('省名、简称或拼音',x0+(tall?6:26),ySearch+6,S);
   cir(side-x0-9,ySearch+10,4,A);cir(side-x0-9,ySearch+10,3,D);
   box(side-x0-6,ySearch+13,3,2,A);box(side-x0-4,ySearch+15,2,2,A);
   target('searchBtn',x0-4,ySearch-2,side-2*x0+4,30).setAttribute('aria-label','搜索球桌')
 }
 for(let i=0;i<COURTS.length;i++){
   const c=COURTS[i],j=list.indexOf(c),on=c.id===pickId,x=x0+dx*Math.floor(max(0,j)/rows),y=R(top+(max(j,0)%rows)*step);
   rackPositions[i]=[x,y];
   const el=target('court'+c.id,x-3,y,dx-3,step);
   el.hidden=j<0;el.tabIndex=on&&j>=0?0:-1;el.setAttribute('aria-checked',String(on&&j>=0));
   if(j<0)continue;
   if(on){box(x-3,y,dx-5,step-1,Y);tick(x,y+step/2-1,N,4);box(x+dx-13,y,2,step-1,N)}
   else dot(x+2,y+step/2,M);
   txt(c.name,x+(tall?9:13),y+step/2-6,on?N:I)
 }
 if(empty){
   txt('没有匹配的球桌',side/2,top+30,S,1,.5)
 }else if(tall){
   txt(b.name+' · '+b.pockets.length+' 袋',16,cap-25,A)
 }else{
   let mid=(w+286)/2;
   txt(b.name,mid-23,14,I,2,.5,true);txt(b.pockets.length+' 袋',mid+24,23,A,1,0,true)
 }
 $('pickStart').disabled=$('pickOnline').disabled=empty;
 const action=game.id===pickId&&game.won===null&&game.shots?'继续':'开球';
 $('pickStart').setAttribute('aria-label',action);
 box(0,h-(tall?50:36),w,1,V);
 if(tall){
   txt('好友联机',w*.24,h-31,empty?M:A,1,.5);
   target('pickOnline',5,h-47,w*.47,42);
   target('pickStart',w*.50,h-44,w*.46,39);button(w*.50,h-44,w*.46,36,action,!empty,true)
 }else{
   box(0,h-35,w,35,N);
   shortcuts([['ESC','返回'],['↑↓←→','选桌']],22,h-24);target('pickBack',11,h-35,81,34);
   txt('好友联机',w-201,h-24,empty?M:A);box(w-135,h-26,1,17,V);
   target('pickOnline',w-217,h-35,78,34);
   shortcuts([['ENTER',action]],w-115,h-24);
   target('pickStart',w-127,h-35,116,34)
 }
}
function seat(i,x,y){
 const active=game.turn===i,color=active?Y:S;
 if(active)tick(x,y+11,color,5);
 txt((i+1)+'P',x+12,y,color,2,0,true);
 const group=modern(game)?game.groups[i]:null;
 if(group!=null){
   const ids=remaining(game,i);
   txt(ids.length?groupLabel[group]:'黑 8',x+46,y+7,color,1,0,true);
   const row=ids.length?ids:[8],dx=min(tall?16:18,89/max(1,row.length-1));
   for(let j=0;j<row.length;j++)ball(x+7+dx*j,y+37,row[j],tall?7:8,false)
 }else if(!modern(game))txt(game.score[i]+' 分',x+43,y+7,color);
 else if(!game.shots&&active&&!tall)txt('开球',x+13,y+31,I,1,0,true);
 if(!tall)box(x-1,y+25,101,1,active?'#ac7253':V);
 if(room&&room.seat===i)txt('我',x+79,y+7,A,1,0,true)
}
function meter(x,y,len,num,focus){
 const count=max(8,Math.floor(len/6)),step=len/count;
 for(let i=0;i<count;i++){
   const t=i<R(count*num)?i<count*.66?A:i<count*.88?Y:'#ff8469':V;
   box(x+i*step,y,max(2,step-2),tall?12:9,t)
 }
 if(tall||focus){
   const at=x+R(num*len);diamond(at,y+(tall?16:13),3,I);
   box(at-1,y-2,2,tall?19:16,I)
 }
}
function play(){
 const sy=tall?min(h*.102,56):26;
 seat(0,tall?21:26,sy);seat(1,tall?w-116:w-124,sy);
 if(tall)box(w/2,sy+2,1,41,V);
 txt(boardFor(game).name,w/2,tall?19:3,I,1,.5,true);
 if(tall){
   const px=w-43;box(px,11,32,30,N);box(px+11,20,3,12,I);box(px+18,20,3,12,I);
   target('pause',px-6,5,43,42)
 }
 $('roomBtn').hidden=!room;
 if(room){
   const rx=tall?18:w-103,ry=tall?19:92;
   txt(room.both?'房间':'邀请好友',rx,ry,A,1,0,true);
   target('roomBtn',rx-9,ry-8,68,32)
 }
 const pull=!!drag?.active,ended=game.won!==null&&!film&&!pending;
 const msg=target('hint',tall?8:12,tall?h-min(162,h*.285):h-138,tall?w-16:100,tall?min(77,h*.148):91);
 msg.style.fontSize=max(14,R(scale*12))+'px';
 msg.style.textAlign=tall?'center':'left';
 msg.dataset.kind=!game.shots&&!pull&&!room&&!game.hand?'opening':'';
 const label=ended?'结算':'击球';
 hit.hidden=pull||hit.disabled;hit.setAttribute('aria-label',label);
 power.hidden=ended;
 const num=+power.value/100;
 if(tall){
   const bottom=min(86,h*.132),y=h-bottom;
   box(0,y,w,bottom,N);box(0,y,w,1,V);
   const length=hit.hidden?w-48:w-137;
   if(!ended){
     txt('力度',22,y+10,I);txt(power.value+'%',length+23,y+10,Y,1,1);
     meter(23,y+bottom*.5,length,num,document.activeElement===power);
     target(power,16,y+bottom*.24,length+15,bottom*.7)
   }
   target(hit,w-99,y+5,89,bottom-10);
   if(!hit.hidden)button(w-98,y+bottom/2-19,86,37,label,true,true)
 }else{
   const y=h-24,center=w/2;
   box(0,h-36,w,36,N);box(0,h-36,w,1,V);
   if(!ended){
     shortcuts([['←→','瞄准'],['↑↓','力度']],22,y);
     meter(center-77,y+2,120,num,document.activeElement===power);
     txt(power.value+'%',center+49,y,I);
     target(power,center-84,h-35,136,34)
   }
   if(!hit.hidden)shortcuts([['SPACE',label]],w-196,y);
   shortcuts([['ESC',room?'菜单':'暂停']],w-95,y);
   target(hit,w-205,h-35,88,35);target('pause',w-104,h-35,89,35)
 }
}
function avoidCue(shaft){
  const el=$('hint');
  if(el.hidden||!shaft){delete el.dataset.dodge;return}
  const x=parseFloat(el.style.left)-parseFloat(table.style.left);
  const y=parseFloat(el.style.top)-parseFloat(table.style.top);
  const width=parseFloat(el.style.width),height=parseFloat(el.style.height);
  const {cx,cy,x2,y2}=shaft;
  const clampY=v=>Math.max(0,Math.min(1,(v-cy)/(y2-cy||.0001)));
  const cross=v=>cx+(x2-cx)*clampY(v);
  const a=cross(y-7),b=cross(y+height+7);
  let side='';
  if(Math.max(cy,y2)>y-7&&Math.min(cy,y2)<y+height+7){
    if(tall){
      const center=x+width/2;
      const reach=Math.min(width/2,parseFloat(el.style.fontSize)*4.7);
      if(Math.max(a,b)>=center-reach&&Math.min(a,b)<=center+reach)
        side=cross(y+height/2)<center?'right':'left'
    }else if(Math.max(a,b)>x-12&&Math.min(a,b)<x+width+12)side='above'
  }
  if(side)el.dataset.dodge=side;else delete el.dataset.dodge
}

function prefs(){
 box(0,0,w,h,'#100f2799');
 const width=tall?min(w-16,281):300,height=tall?332:315;
 const x=R((w-width)/2),y=R((h-height)/2),q=x+18,end=x+width-18;
 box(x,y,width,height,S);box(x+1,y+1,width-2,height-2,N);
 box(x+5,y+5,width-10,1,V);box(x+5,y+height-6,width-10,1,V);
 txt('设置',w/2,y+21,I,2,.5);
 for(let [idx,id,label]of [[0,'volume','音效音量'],[1,'guides','瞄准线'],[2,'reduce','减少动效']]){
  const yy=y+76+idx*52,el=$(id),focus=document.activeElement===el;
  if(focus)tick(q-3,yy+6,Y,4);
  txt(label,q+9,yy,focus?Y:I);
  target(el,id==='volume'?q+70:q,yy-13,id==='volume'?width-106:width-36,42);
  if(idx===0){meter(q+76,yy+1,end-q-111,+el.value/10,focus);txt(+el.value*10+'%',end,yy,I,1,1)}
  else{const enabled=idx===1?showGuide:reduced;txt(enabled?'[ 开 ]':'[ 关 ]',end,yy,enabled?A:S,1,1)}
 }
 const start=prefsFrom==='home';
 $('resume').hidden=start;const ww=(width-45)/2;
 target('prefsBack',q,y+height-67,start?width-36:ww,45);
 button(q,y+height-63,start?width-36:ww,35,'返回',start);
 if(!start){target('resume',end-ww,y+height-67,ww,45);button(end-ww,y+height-63,ww,35,'继续对局',true)}
}
function update(force=false){
 const id=[surface,currentScreen,game.shots,game.turn,game.won,game.id,!!film,!!place,call,room?.seat,room?.both,power.value,hit.disabled,power.disabled,!!drag?.active,!!drag?.cancel,pickId,query,$('find').hidden,$('volume').value,showGuide,reduced,document.activeElement?.id,homeFocus].join(':');
 if(id===artKey&&!force)return;
 artKey=id;
 const g=night.slot(ink);g.clearRect(0,0,w,h);
 ({home,pick:choose,play,prefs})[currentScreen]()
}
return {resize,update,rackPositions,drawPot:night.drawPot,avoidCue,menuKey};
})();
