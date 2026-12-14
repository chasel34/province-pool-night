const panel=$('panel'),content=$('content'),hit=$('hit'),power=$('power');
let game=fresh(22),angle=0,room=null,drag=null,film=null,pending=false,stopwatch=0;
let place=null,call=null;
let audio=null,volume=8,showGuide=true,reduced=false,pollId=0,epoch=0,toastTimer=0;
const inviteMode=/^#join=/i.test(location.hash);

function get(store,key){try{return window[store].getItem(key);}catch{return null;}}
function put(store,key,val){try{window[store].setItem(key,val);}catch{}}
function label(i){return room?(room.seat===i?'我':'好友'):['玩家一','玩家二'][i];}
function canPlay(){
  return currentScreen==='play'&&!pending&&!film&&game.won===null&&!panel.open&&(!room||room.both&&room.seat===game.turn&&!room.retry&&performance.now()>=stopwatch);
}
function virtualState(){
  if(!place||!game.hand)return game;
  const balls=game.balls.slice();balls[0]=place;
  return {...game,balls};
}
function canAim(){return canPlay()&&(!game.hand||!!place)&&(!onBlack(game)||call!==null);}
function defaultAngle(){
  const state=virtualState(),[x,y]=state.balls[0];
  let best=Infinity;
  for(let n=1;n<state.balls.length;n++){
    const p=state.balls[n];
    if(!p||!allowedTarget(state,n))continue;
    const a=Math.atan2(p[1]-y,p[0]-x),d=Math.hypot(p[1]-y,p[0]-x);
    const ray=trace(boardFor(state),state,a);
    const weight=ray.n===n?d:d+3000;
    if(weight<best){best=weight;angle=a;}
  }
}
function nextShot(resetPower=false){
  drag=null;place=null;call=null;
  if(!game.shots)power.value=modern(game)?BREAK_POWER:78;
  else if(resetPower||game.shots===1)power.value=modern(game)?NORMAL_POWER:78;
  defaultAngle();
}

// Scene changes never replace the current shot. Only an explicit new game,
// switching tables, or an accepted online room changes the match itself.
let currentScreen='home',prefsFrom='home',pickerFrom='home',pickId=11,query='',createId=11;
function go(name,focusId){
  clearPot();
  currentScreen=name;
  if(panel.open)panel.close();
  for(const section of ['home','pick','play','prefs'])$(section).hidden=section!==name;
  table.tabIndex=name==='play'?0:-1;
  table.setAttribute('aria-hidden',String(name!=='play'));
  $('toast').hidden=true;
  poster.resize();refresh();
  if(focusId)$(focusId)?.focus({preventScroll:true});
}
function paint(){
  if(table.hidden){cueCanvas.hidden=true;return}
  if(currentScreen==='pick'){
    draw(fresh(pickId),0,0,false,false);return
  }
  const f=film,active=canPlay();
  const keepCue=currentScreen==='play'&&panel.open;
  const previewAim=keepCue&&!f&&game.won===null&&(!game.hand||place)&&(!onBlack(game)||call!==null)&&(!room||room.both&&room.seat===game.turn);
  const shaft=draw(virtualState(),angle,+power.value/100,canAim()||previewAim,!!drag?.active,f?.positions,f?.glints,
    {guide:showGuide,black:active&&onBlack(game),call,free:active&&game.hand?(place?'placed':'choose'):null});
  if(currentScreen==='play')poster.avoidCue(shaft);
}
function refresh(){
  $('stage').dataset.reduce=String(reduced);
  const allowed=canPlay();
  const complete=game.won!==null&&!film&&!pending;
  hit.disabled=!canAim()&&!complete;
  power.disabled=!allowed||complete;
  table.classList.toggle('busy',!allowed);
  if(currentScreen==='play'){
    const tags=[0,1].map(i=>{
      const status=!modern(game)?game.score[i]+' 分':game.groups[i]===null?'待分色':
        remaining(game,i).length?groupLabel[game.groups[i]]+'，剩余 '+remaining(game,i).join('、'):'黑 8';
      return label(i)+'，'+status;
    });
    const score=boardFor(game).name+'。'+tags.join('；')+'。轮到'+label(game.turn);
    if($('score').textContent!==score)$('score').textContent=score;
    $('roomBtn').disabled=pending||!!film;
    $('pause').disabled=pending;
    $('pause').setAttribute('aria-label',room?'菜单':'暂停');
    // Show one instruction at a time, next to the cue controls. The detail line
    // is contextual, never a second action or a label on the other player's seat.
    let lead='',detail='',type='';
    if(pending)lead='正在同步球局…';
    else if(room?.retry)lead='连接中断，正在重连…';
    else if(room&&!room.both)lead='等待好友加入';
    else if(film)lead='';
    else if(game.won!==null)lead=label(game.won)+'获胜';
    else if(room&&room.seat!==game.turn)lead='等待好友击球';
    else if(room&&performance.now()<stopwatch)lead='等待桌上球停稳';
    else if(game.hand&&!place){lead='自由球';detail='点台内空位摆放白球'}
    else if(onBlack(game)&&call===null){type='target';lead='点袋口选袋'}
    else if(drag?.active){
      type='pull';lead=drag.cancel?'松手取消':'松手击球';
      if(!drag.cancel)detail='拖回起点取消'
    }else if(onBlack(game)){type='target';lead='已选 '+(call+1)+' 号袋';detail='点其他袋口改选'}
    else if(place){lead='点按瞄准';detail='点白球重摆'}
    else if(!game.shots){lead='点按瞄准';detail='后拉松手击球'}
    const hint=$('hint');
    hint.className=type;
    if($('prompt').textContent!==lead)$('prompt').textContent=lead;
    if($('detail').textContent!==detail)$('detail').textContent=detail;
    if(type==='target')hint.setAttribute('aria-label','黑 8，'+lead+'。'+detail);
    else hint.removeAttribute('aria-label');
    hint.hidden=!lead;
  }
  poster.update();paint()
}
function meter(){poster.update()}
function toast(text){
  const e=$('toast');clearTimeout(toastTimer);e.textContent=text;e.hidden=false;
  toastTimer=setTimeout(()=>e.hidden=true,2150);
}

function openPanel(title,body,mode=''){
  clearPot();
  if(drag)cancelDrag();
  $('stage').dataset.fromScene=currentScreen;
  panel.className=mode;$('heading').textContent=title;
  $('closeBtn').setAttribute('aria-label',mode==='rules'?'返回玩法':mode==='how'?'返回菜单':'关闭');
  content.innerHTML=body+'<p class="warn" role="alert" id="error"></p>';
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;refresh();
  const first=content.querySelector('[autofocus]')||content.querySelector('.action:not(:disabled)')||$('closeBtn');
  first.focus({preventScroll:true})
}
function dismiss(){
  if(pending)return;
  if(panel.open)panel.close();
  refresh();
}
function failHere(text){
  if(!panel.open||!$('error')){toast(text);return}
  const error=$('error'),input=$('code');
  error.classList.remove('progress');error.textContent=text;
  if(input){
    const reason=text.includes('过期')||text.includes('房间码');
    if(reason){
      input.setAttribute('aria-invalid','true');
      const tip=document.createElement('span');
      tip.textContent='检查房间码，或请好友发来新链接。';
      error.append(tip)
    }
  }
  if(error.getBoundingClientRect().bottom>panel.getBoundingClientRect().bottom)
    error.scrollIntoView({block:'nearest'})
}
function exitPanel(){
  if(panel.classList.contains('rules')&&panel.classList.contains('reading')&&smallRules.matches){
    panel.classList.remove('reading'); panel.scrollTop=0;
    const active=$('chapters').querySelector('[aria-current="true"]');
    active.focus({preventScroll:true});
    $('closeBtn').setAttribute('aria-label','返回玩法')
  }else if(panel.classList.contains('rules'))help();
  else if(panel.classList.contains('how')&&currentScreen!=='home')pauseMenu();
  else dismiss();
}
panel.addEventListener('cancel',e=>{e.preventDefault();exitPanel()});
panel.addEventListener('close',()=>{if(!panel.open)refresh()});
$('closeBtn').onclick=exitPanel;
panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const b=panel.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)exitPanel()
});
// The quick guide uses the same 8, striped balls, chalk trail and maple cue
// as the court. The words stand on their own for screen readers.
function lessonIcon(kind){
  const art={
    aim:'<path d="M-2 49 33 33" stroke="#081c1c" stroke-width="9"/><path d="M-2 48 33 32" stroke="#f4cd8e" stroke-width="6"/><path d="M27 35 33 32" stroke="#a1dce0" stroke-width="5"/>'+
      '<circle cx="47" cy="29" r="10" fill="#071f23"/><circle cx="47" cy="26" r="10" fill="#fff5df"/><ellipse cx="43" cy="21" rx="3" ry="1.6" fill="white"/>'+
      '<path d="M62 20 89 8" stroke="#ffda51" stroke-width="2.5" stroke-dasharray="2 6"/><path d="m78 6 12 1-7 10" stroke="#ffda51" stroke-width="3"/>',
    groups:'<g transform="translate(26 33) rotate(-10)"><circle cy="3" r="19" fill="#071f23"/><circle r="19" fill="#ffb322"/><circle r="10" fill="#fff2d2"/>'+
      '<path d="M-4 -3 0 -6 V6" stroke="#071f23" stroke-width="3"/><ellipse cx="-8" cy="-13" rx="4" ry="2" fill="white"/></g>'+
      '<g transform="translate(67 24) rotate(-13)"><circle cy="3" r="19" fill="#071f23"/><circle r="19" fill="#fff2d2"/>'+
      '<path d="M-16 -10 H16 Q22 0 16 10 H-16 Q-22 0 -16 -10" fill="#ea5638"/><circle r="9.5" fill="#fff2d2"/>'+
      '<path d="M-6 -3 -3 -6 V5 M1 -3 4 -6 V5" stroke="#071f23" stroke-width="2.5"/><ellipse cx="-8" cy="-13" rx="4" ry="2" fill="white"/></g>',
    win:'<circle cx="75" cy="17" r="15" stroke="#edc480" stroke-width="3" fill="#071616"/><circle cx="75" cy="17" r="9.5" stroke="#ffda51" stroke-width="2" stroke-dasharray="3 5"/>'+
      '<path d="M42 31 56 24" stroke="#ffda51" stroke-width="2.5" stroke-dasharray="2 5"/>'+
      '<g transform="translate(21 37) rotate(-20)"><circle r="18.5" fill="#08191f" stroke="#fff2d2" stroke-width="2"/><circle cx="1" cy="-1" r="10" fill="#fff2d2"/>'+
      '<circle cx="1" cy="-4.5" r="3" stroke="#071f23" stroke-width="2.5"/><circle cx="1" cy="2" r="3.5" stroke="#071f23" stroke-width="2.5"/><ellipse cx="-7" cy="-12" rx="3.5" ry="1.5" fill="white"/></g>'
  };
  return '<svg class="lesson-icon" aria-hidden="true" viewBox="-4 -2 102 64">'+art[kind]+'</svg>';
}
function mark(name){
  const strokes={
    rack:'M2 20 11 3Q12 1 13 3L22 20Q23 22 21 22H3Q1 22 2 20ZM12 11h.01M9 17h.01M15 17h.01',
    gear:'M8 4 9 2H15L16 4 19 6 21 6 23 11 21 13 21 16 22 18 18 22 15 21H10L7 22 3 19 4 16 3 13 1 11 3 6 6 6ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 3Q12 12 12 14M12 17h.01',
    home:'M1 12 12 2 23 12M4 10V22H9V15H15V22H20V10',
    undo:'M3 9A10 10 0 1 1 3 17M2 3 3 10 10 9',
    link:'M8 14 16 10M10 7 7 8A5 5 0 1 0 11 17L13 16M14 17 17 16A5 5 0 1 0 13 7L11 8',
    return:'M9 5 1 12 9 19M2 12H17Q25 12 21 20'
  };
  return '<svg aria-hidden="true" class="mark" viewBox="0 0 24 24"><path d="'+strokes[name]+'"/></svg>'
}
function help(){
  const steps=[['aim','瞄准出杆','点按瞄准，调好力度再点「击球」。<br>也可以向后拖，松手出杆。']];
  if(modern(game))steps.push(
    ['groups','认准自己的球','开球不分色。之后合法打进的第一颗彩球，<wbr>决定你打全色还是花色。'],
    ['win','先选袋，再打黑 8','清完自己的球，点选袋口。<br>把黑 8 打进这个袋就赢。']
  );
  else steps.push(['groups','七球快打','打进任意彩球得 1 分，先得 4 分就赢。下一局改打八球。']);
  openPanel('怎么玩','<ol class="lessons">'+steps.map(([icon,title,tip])=>
    '<li>'+lessonIcon(icon)+'<div><h3>'+title+'</h3><p>'+tip+'</p></div></li>').join('')+
    '</ol><div class="guide-actions"><button class="action" id="ok">知道了</button>'+
    '<button class="light" id="allRules">完整规则</button></div>','how');
  $('ok').onclick=currentScreen==='home'?dismiss:pauseMenu;
  $('allRules').onclick=fullRules;
}
const smallRules=matchMedia('(max-width:760px), (max-aspect-ratio: 1/1)');
function rulePicture(kind){
  if(kind==='foul')return '<div class="foul-example"><svg viewBox="0 0 322 74" aria-hidden="true">'+
    '<circle cx="28" cy="39" r="21" fill="#071f23"/><circle cx="28" cy="35" r="21" fill="#fff5df"/>'+
    '<path d="M58 35H179" stroke="#ff906c" stroke-dasharray="2 8"/><circle cx="209" cy="35" r="19" stroke="#ff906c"/>'+
    '<g transform="translate(253 34) rotate(-14)"><circle r="23" fill="#fff2d2" stroke="none"/>'+
    '<path fill="#ee573a" stroke="none" d="M-20 -12H20Q27 0 20 12H-20Q-27 0-20 -12"/>'+
    '<circle r="12" fill="#fff2d2" stroke="none"/><path d="M-8 -4 -4 -8V6 M1 -4 5 -8V6" stroke="#06191e"/></g>'+
    '<path d="M292 22 317 47M292 47 317 22" stroke-width="5" stroke="#ff906c"/></svg>'+
    '<p>你打全色，先碰了花色。<br>红线会提示首碰目标不对。</p></div>';
  if(kind==='break'){
    const balls=['#ffb322','#b8384a','#fc8548','#337bee','#0a1516','#29a968'];
    let i=0,out='';
    for(let j=0;j<3;j++)for(let k=0;k<=j;k++)
      out+='<circle cx="'+(35+j*36)+'" cy="'+(59+(k-j*.5)*39)+'" r="18" fill="'+balls[i++]+'"/>';
    return '<svg aria-hidden="true" class="lesson-icon" viewBox="0 0 255 120">'+out+'<circle cx="222" cy="59" r="19" fill="#fff5df"/><path d="M138 59H195" stroke="#fff2d2" stroke-dasharray="2 8"/></svg>'
  }
  if(kind==='source')return courtStamp(boardFor(game));
  return lessonIcon(kind)
}
function fullRules(){
  const book=[['击球','aim',[
    ['点按击球','点球桌瞄准，调好力度后点「击球」。'],
    ['拖杆击球','在球桌任意位置向瞄准方向的反方向拖动。<br>松手出杆，拖回起点可取消。'],
    ['键盘','方向键微调角度和力度，空格击球。']]]];
  if(modern(game))book.push(
    ['开球','break',[
      ['进球后','可以继续击球，但开球这一杆不分色。'],
      ['没进球','至少四颗目标球碰库才算合法开球。<br>否则，对方获得自由球。'],
      ['黑 8 落袋','开球时打进黑 8，黑 8 会复位。']]],
    ['分色','groups',[
      ['全色与花色','1–7 号是全色，9–15 号是花色。'],
      ['确定球组','开球后，第一颗合法打进的彩球决定球组。'],
      ['继续击球','合法打进自己的球，就可以继续出杆。']]],
    ['犯规与自由球','foul',[
      ['怎样才算合法','分色后先碰自己的球，再让任意球碰库或进袋。清台后的指袋规则，见「黑 8」。'],
      ['哪些情况算犯规','白球落袋、先碰错球、没碰到球，<wbr>或碰球后既没进球也没碰库。'],
      ['犯规之后','对方可以在台内自由摆放白球。']]],
    ['黑 8','win',[
      ['清完自己的球','点选一个袋口，再单独打进黑 8 获胜。<br>只有黑 8 需要指袋。'],
      ['判负','除开球外，提前打进黑 8、进错袋，<wbr>或打进黑 8 时犯规，都判负。'],
      ['开球例外','开球时打进黑 8，黑 8 会复位。']]]
  );
  else book.push(['旧局 · 七球快打','groups',[['得分','每打进一颗彩球得 1 分，先得 4 分获胜。'],['下一局','再来一局切换至八球。']]]);
  book.push(['球桌来源','source',[
    ['省级行政区轮廓','球桌轮廓取自 <a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener noreferrer">Natural Earth</a> 的省级行政区数据。'],
    ['球桌改形','为方便走球，仅取主要外轮廓并平滑狭窄处。游戏里的球桌不是标准地图。']]]);
  const back=mark('return');
  openPanel('完整规则',
    '<nav id="chapters" aria-label="规则主题">'+book.map(([name],i)=>'<button aria-controls="chapter"'+(i?'':' autofocus')+'>'+name+'</button>').join('')+
    '<button id="rulesBack">'+back+'返回玩法</button></nav>'+
    '<article id="chapter" aria-labelledby="subject">'+
      '<button id="indexBack">'+back+'完整规则</button>'+
      '<div id="article"></div><div class="pagination"><button id="prev"></button><button id="next"></button></div></article>','rules');
  const links=[...$('chapters').querySelectorAll('[aria-controls]')];
  let at=0;
  function select(i,enter=true){
    at=i;
    const [name,kind,parts]=book[i];
    links.forEach((b,k)=>b.setAttribute('aria-current',String(i===k)));
    $('article').innerHTML='<h3 id="subject" tabindex="-1">'+name+'</h3>'+rulePicture(kind)+
      parts.map(([question,answer])=>'<section><h4>'+question+'</h4><p>'+answer+'</p></section>').join('');
    $('prev').hidden=!i;$('prev').textContent=book[i-1]?.[0]||'';
    $('next').hidden=i===book.length-1;$('next').textContent=book[i+1]?.[0]||'';
    if(smallRules.matches&&enter){
      panel.classList.add('reading');$('closeBtn').setAttribute('aria-label','返回规则目录');
      $('subject').focus({preventScroll:true})
    }
    panel.scrollTop=0
  }
  links.forEach((b,i)=>{
    b.onclick=()=>select(i);
    b.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const k=e.key==='Home'?0:e.key==='End'?links.length-1:
        (i+(/Up|Left/.test(e.key)?-1:1)+links.length)%links.length;
      links[k].focus();select(k,false)
    }
  });
  $('indexBack').onclick=exitPanel;$('rulesBack').onclick=help;
  $('prev').onclick=()=>select(at-1);$('next').onclick=()=>select(at+1);
  select(0,false)
}
function pauseMenu(){
  if(resultTimer!=null){win();return}
  if(pending||currentScreen!=='play')return;
  const html='<p class="pause-caption">'+boardFor(game).name+'桌'+(room?' · 球局仍会同步':'')+'</p>'+
    '<div class="pause-menu"><button id="unpause" class="action">继续对局</button>'+
    '<div class="pause-row">'+(room?'<button id="roomOptions">'+mark('link')+'联机房间</button>':'<button id="mapOptions">'+mark('rack')+'选桌</button>')+
    '<button id="pauseSettings">'+mark('gear')+'设置</button><button id="helpBtn">'+mark('info')+'玩法</button></div>'+
    (room?'':'<div class="pause-row minor"><button id="resetBtn">'+mark('undo')+'重新开局</button><button id="homeBtn">'+mark('home')+'主菜单</button></div>')+'</div>';
  openPanel(room?'菜单':'暂停',html,'pause');
  $('unpause').onclick=dismiss;
  $('pauseSettings').onclick=()=>openSettings('pause');
  $('helpBtn').onclick=help;
  if(room){$('roomOptions').onclick=roomPanel;return}
  $('mapOptions').onclick=mapPicker;
  $('resetBtn').onclick=()=>confirmAction('重新开局？','本局会重新摆球。','开球',()=>localReset(game.id));
  $('homeBtn').onclick=()=>go('home','start')
}
$('pause').onclick=pauseMenu;
$('roomBtn').onclick=roomPanel;
$('start').onclick=()=>{audioUnlock();if(game.shots&&game.won===null)go('play','table');else mapPicker()};
$('homeRules').onclick=help;
$('onlineBtn').onclick=()=>{createId=game.id;onlineForm()};
$('settingsBtn').onclick=()=>openSettings('home');
function openSettings(from){prefsFrom=from;go('prefs','volume')}
function closeSettings(resume=false){
  if(prefsFrom==='home')go('home','settingsBtn');
  else {go('play','table');if(!resume)pauseMenu()}
}
$('resume').onclick=()=>closeSettings(true);
$('prefsBack').onclick=()=>closeSettings();
$('volume').oninput=()=>{
  volume=+$('volume').value;put('localStorage','pool-volume',String(volume));
  $('volume').setAttribute('aria-valuetext',volume?volume*10+'%':'静音');
  poster.update();audioUnlock();sound('click',.6)
};
function setting(name,value){
  if(name==='guides')showGuide=value;else reduced=value;
  $(name).setAttribute('aria-checked',String(value));
  put('localStorage','pool-'+name,String(+value));refresh();
}
for(const name of ['guides','reduce']){
  const enabled=()=>name==='guides'?showGuide:reduced;
  $(name).onclick=()=>setting(name,!enabled());
  $(name).onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setting(name,e.key==='ArrowRight')}
  }
}
$('prefs').addEventListener('focusin',()=>poster.update());
const spellings='beijing tianjin hebei shanxi neimenggu liaoning jilin heilongjiang shanghai jiangsu zhejiang anhui fujian jiangxi shandong henan hubei hunan guangdong guangxi hainan chongqing sichuan guizhou yunnan xizang shaanxi gansu qinghai ningxia xinjiang taiwan xianggang aomen'.split(' ');
const pinyin=new Map(COURTS.map((b,i)=>[b.id,spellings[i]]));
function matches(b){
  return !query||b.name.includes(query)||b.mark===query||pinyin.get(b.id).startsWith(query)
}
function preview(id,focus=false){
  pickId=id;
  poster.resize();refresh();
  if(focus)$('court'+pickId).focus({preventScroll:true})
}
function mapPicker(){
  if(room){roomPanel();return}
  pickerFrom=currentScreen;pickId=game.id;query='';$('find').value='';$('find').hidden=true;
  go('pick','court'+pickId);
}

function backFromPicker(){
  if(!$('find').hidden){closeSearch();return}
  if(pickerFrom==='play'){go('play','table');pauseMenu()}else go('home','start')
}
$('pickBack').onclick=backFromPicker;
function startChoice(){
  if($('pickStart').disabled)return;
  audioUnlock();
  if(game.id===pickId&&game.won===null){go('play','table');return}
  if(game.shots>0&&game.won===null)confirmAction('换到'+boards.get(pickId).name+'？','本局不会保留。','换桌',()=>localReset(pickId));
  else localReset(pickId,game.id===pickId&&game.won!==null?1-game.won:0)
}
$('pickStart').onclick=startChoice;
$('pickOnline').onclick=()=>{createId=pickId;onlineForm()};
function openSearch(){
  $('find').hidden=false;poster.resize();refresh();$('find').focus({preventScroll:true})
}
function closeSearch(){
  $('find').hidden=true;query='';$('find').value='';preview(pickId,true);poster.update(true)
}
$('searchBtn').onclick=()=>$('find').hidden?openSearch():closeSearch();
$('find').oninput=()=>{
  query=$('find').value.trim().replace(/\s/g,'').toLowerCase();
  const found=COURTS.find(matches);preview(found?found.id:pickId)
};
for(const b of COURTS){
  const e=document.createElement('button');
  e.id='court'+b.id;e.dataset.table=b.id;e.setAttribute('aria-label',b.name+'，'+b.pockets.length+' 袋');
  e.setAttribute('role','radio');e.onclick=()=>preview(b.id,true);$('rack').append(e)
}
function moveChoice(key){
  const [dx,dy]={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key];
  const coords=poster.rackPositions,idx=COURTS.findIndex(b=>b.id===pickId),[x,y]=coords[idx];
  let next=null,best=Infinity;
  coords.forEach(([u,v],i)=>{
    if(!matches(COURTS[i]))return;
    const step=(u-x)*dx+(v-y)*dy,drift=Math.abs((u-x)*dy-(v-y)*dx);
    const score=step+drift*1.5;
    if(step>10&&step>drift*.36&&score<best){best=score;next=COURTS[i].id}
  });
  if(next!==null)preview(next,true)
}
function confirmAction(title,text,button,done){
  openPanel(title,'<p>'+text+'</p><div class="actions"><button class="light" id="cancel">取消</button><button class="action" id="go">'+button+'</button></div>');
  $('cancel').onclick=dismiss;$('go').onclick=done;
}
function localReset(id,turn=0){
  film=null;game=fresh(id,turn);
  put('localStorage','pool-table',String(id));
  nextShot(true);go('play','table');
}

function win(){
  if(game.won===null)return;
  const winner=room?label(game.won):(game.won+1)+'P';
  openPanel(winner+' 获胜','<div class="scoreBig">'+(modern(game)?game.notice:game.score.join(' : '))+'</div>'+
    '<p>'+boards.get(game.id).name+'桌 · 共 '+game.shots+' 杆</p>'+
    '<div class="actions"><button class="action" id="again">再来一局</button><button class="light" id="other">'+(room?'房间选项':'换球桌')+'</button></div>','result');
  $('heading').innerHTML='<span>'+winner+'</span>获胜';
  $('other').onclick=room?roomPanel:mapPicker;
  $('again').onclick=()=>room?command('rematch'):localReset(game.id,1-game.won);
}
function audioUnlock(){
  if(!volume)return;
  try{
    audio??=new(window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function sound(type,v=1){
  if(!volume||!audio||audio.state!=='running')return;
  const note={shot:[515,173,.091],click:[1170,620,.049],rail:[224,112,.086],pocket:[189,67,.21]}[type];
  const t=audio.currentTime;
  for(const k of [1,1.84]){
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=type==='rail'?'sine':'triangle';
    osc.frequency.setValueAtTime(note[0]*k,t);
    osc.frequency.exponentialRampToValueAtTime(note[1]*k,t+note[2]);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(.115*(volume/10)*clamp(v,.1,1)/(k*k),t+.003);
    gain.gain.exponentialRampToValueAtTime(.0001,t+note[2]);
    osc.connect(gain);gain.connect(audio.destination);
    osc.start(t);osc.stop(t+note[2]+.004);
  }
}

// A tally belongs to one local playback (including a server-authorized replay).
// A snapshot may include balls that vanished several turns ago; never use it
// to infer a pot. Advancing the event cursor, even on a skipped final frame,
// is the only way a tally can grow.
let potTimer, potAnimation, potAt=-Infinity, resultTimer;
function clearPot(){
  clearTimeout(potTimer);clearTimeout(resultTimer);resultTimer=null;
  potAnimation?.cancel();potAnimation=null;potAt=-Infinity;
  $('potFx').hidden=true;
  $('potReport').textContent=''
}
function showPot(tally){
  if(currentScreen!=='play'||panel.open||document.hidden)return;
  const {numbers,scratch,spotEight}=tally;
  const text=[];
  if(numbers.length){
    text.push('进球 ×'+numbers.length);
    for(const n of numbers)text.push(n===8?'黑 8':groupLabel[groupOf(n)]+n+' 号');
  }
  if(scratch)text.push('白球落袋，犯规');
  if(spotEight)text.push('黑 8 复位');
  const layer=$('potFx'),art=$('potArt');
  const first=layer.hidden;
  clearTimeout(potTimer);potAnimation?.cancel();potAnimation=null;
  poster.drawPot(tally);
  layer.hidden=false;$('potReport').textContent=text.join('，');
  potAt=performance.now();
  const duration=1550;
  if(!reduced&&art.animate){
    potAnimation=art.animate([
      {transform:first?'scale(.77) rotate(-5deg)':'scale(.98)',opacity:first?.42:1},
      {offset:.09,transform:'scale(1.075)',opacity:1},
      {offset:.17,transform:'scale(1)',opacity:1},
      {offset:.84,transform:'scale(1)',opacity:1},
      {transform:'scale(.98) translateY(-4%)',opacity:0}
    ],{duration,easing:'linear',fill:'forwards'})
  }
  potTimer=setTimeout(clearPot,duration)
}
function onPocket(tally,n,breaking){
  if(n===0)tally.scratch=true;
  else{
    tally.numbers.push(n);
    if(n===8&&breaking)tally.spotEight=true
  }
}
function finishWin(){
  // If the black drops just as the balls stop, allow the number to be seen
  // before the result curtain. No change to turn timing or room state.
  const wait=1050-(performance.now()-potAt);
  if(wait<=0){win();return}
  // Until the result opens, menu/room shortcuts reveal it early instead
  // of stealing its focus and stranding a completed match.
  const finished=game;
  resultTimer=setTimeout(()=>{
    resultTimer=null;
    if(game===finished&&currentScreen==='play'&&!panel.open)win()
  },wait)
}

function playback(a,p,authoritative,location=place,pocket=call){
  if(film)return;
  clearPot();
  const tally={numbers:[],scratch:false,spotEight:false};
  const before=prepareShot(game,location,pocket);
  const result=simulate(before,a,p,true,pocket);
  const rollFrame=prepareRoll(game,before,result,authoritative||result.after);
  let start=performance.now(),pausedAt=0;
  const f={positions:before.balls,glints:[]};film=f;
  let n=0;
  refresh();sound('shot',p);
  function render(now){
    if(film!==f)return;
    if(!room&&(panel.open||currentScreen!=='play')){
      if(!pausedAt)pausedAt=now;
      requestAnimationFrame(render);return;
    }
    if(pausedAt){start+=now-pausedAt;pausedAt=0}
    const t=Math.max(0,(now-start)/1000);
    const pos=t*60,i=Math.floor(pos),frac=pos-i;
    const done=i>=result.frames.length-1;
    let changed=false;
    while(n<result.events.length&&(done||result.events[n].t<=t)){
      const e=result.events[n++];
      if(t-e.t<.08)sound(e.type,e.v);
      if(e.type==='pocket'){
        onPocket(tally,e.i,modern(before)&&before.shots===0);
        changed=true;
        if(!reduced)f.glints.push({...e,f:0})
      }
    }
    if(changed)showPot(tally);
    if(done){
      film=null;game=authoritative||result.after;
      nextShot();refresh();
      if(game.won!==null){finishWin();return;}
      if(modern(game)){
        // The active seat already communicates ordinary hand-offs.
        if(game.hand||/^(分色成功|黑 8 复位)/.test(game.notice))toast(game.notice);
        return;
      }
      const points=result.points;
      const text=(points?label(before.turn)+' +'+points+' 分 · ':'')+(result.scratch?'白球落袋，换人':points?'继续击球':'换人');
      toast(text);
      return;
    }
    const x=result.frames[i],y=result.frames[i+1];
    f.positions=x.map((b,j)=>b&&y[j]?[b[0]+(y[j][0]-b[0])*frac,b[1]+(y[j][1]-b[1])*frac]:b);
    rollFrame(f.positions,i);
    f.glints=f.glints.filter(e=>(e.f=(t-e.t)/.38)<=1);
    paint();requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}
function fire(){
  if(!canAim())return;
  drag=null;audioUnlock();
  if(room)command('shot',{angle,power:+power.value/100,place,call});
  else playback(angle,+power.value/100);
}
hit.onclick=()=>game.won!==null?win():fire();
power.oninput=()=>{meter();paint();};
power.onfocus=power.onblur=()=>poster.update(true);
table.addEventListener('pointerdown',e=>{
  if(!canPlay()||e.button!==0||drag||!e.isPrimary)return;
  clearPot();audioUnlock();
  const bounds=table.getBoundingClientRect(),c=boardFor(game);
  const x=(e.clientX-bounds.left-view.x)/view.s,y=(e.clientY-bounds.top-view.y)/view.s;
  if(game.hand&&!place){
    if(!validPosition(c,game.balls,[x,y])){toast('请在台内空位摆球，避开球袋和其他球');return;}
    place=[x,y];defaultAngle();refresh();return;
  }
  if(place&&Math.hypot(x-place[0],y-place[1])<Math.max(c.r*1.24,8/view.s)){
    place=null;refresh();return;
  }
  if(onBlack(game)){
    const index=c.pockets.findIndex(([a,b])=>Math.hypot(a-x,b-y)<Math.max(c.r*2.25,15/view.s));
    if(index>=0){call=index;refresh();return;}
    if(call===null){toast('先点袋口指定黑 8 的目标袋');return;}
  }
  table.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,a:angle,p:power.value};
});
function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY,d=Math.hypot(dx,dy);
  if(d>8){
    drag.cancel=false;drag.active=true;angle=Math.atan2(dy,dx);
    power.value=clamp(Math.round((d-5)/Math.min(180,view.w*.39)*100),2,100);
    refresh();
  } else if(drag.active){
    drag.cancel=true;angle=drag.a;power.value=drag.p;refresh();
  }
}
table.addEventListener('pointermove',move);
table.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  move(e);const last=drag;drag=null;
  if(!canPlay()||last.cancel){refresh();return;}
  if(last.active){fire();return;}
  const b=table.getBoundingClientRect(),p=virtualState().balls[0];
  const dx=e.clientX-b.left-view.x-p[0]*view.s,dy=e.clientY-b.top-view.y-p[1]*view.s;
  if(Math.hypot(dx,dy)>3)angle=Math.atan2(dy,dx);
  refresh();
});
function cancelDrag(){if(!drag)return;angle=drag.a;power.value=drag.p;drag=null;refresh();}
table.addEventListener('pointercancel',cancelDrag);
table.addEventListener('lostpointercapture',cancelDrag);
window.addEventListener('blur',cancelDrag);
document.addEventListener('keydown',e=>{
  if(panel.open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    e.preventDefault();
    if(e.repeat)return;
    if(currentScreen==='prefs')closeSettings();
    else if(currentScreen==='pick')backFromPicker();
    else if(currentScreen==='play'){if(drag)cancelDrag();else pauseMenu()}
    return
  }
  if(currentScreen==='home'){
    poster.menuKey(e);
    return
  }
  if(currentScreen==='prefs'){
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      const ids=['volume','guides','reduce'];
      const index=ids.indexOf(document.activeElement.id);
      e.preventDefault();$(ids[(index+(e.key==='ArrowUp'?2:1))%3]).focus()
    }
    return
  }
  if(currentScreen==='pick'){
    const input=e.target===$('find'),onBall=!!e.target.dataset.table;
    if(e.key==='Enter'&&(onBall||input)){e.preventDefault();if(!e.repeat)startChoice();return}
    if((onBall||input&&e.key==='ArrowDown')&&/^Arrow/.test(e.key)){e.preventDefault();moveChoice(e.key);return}
    if(!input&&(/^[a-zA-Z]$/.test(e.key)||e.key==='/')){
      e.preventDefault();openSearch();
      if(e.key!=='/'){$('find').value=e.key;$('find').oninput()}
    }
    return
  }
  if(!canAim()||drag||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.target===power&&e.key!==' ')return;
  if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)fire();return;}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?.002:.012);angle=Math.atan2(Math.sin(angle),Math.cos(angle));}
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')power.value=+power.value+(e.key==='ArrowUp'?2:-2);
  else return;
  e.preventDefault();meter();paint();
});


/* Only public room codes can appear in links. Seat credentials stay in
   per-tab storage, with a device fallback for returning after a tab closes. */
const cleanCode=value=>value.toUpperCase().replace(/[\s-]/g,'');
const pretty=code=>code.match(/.{1,4}/g).join(' ');
const randomKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),x=>x.toString(16).padStart(2,'0')).join('');
function linkFor(code){return location.origin+location.pathname+'#join='+code;}
function hash(roomCode,seat=0){
  try{history.replaceState(null,'',location.pathname+location.search+(roomCode?'#room'+seat+'='+roomCode:''));}catch{}
}
function existingKey(code,seat){
  const k='pp:'+code;
  if (seat===0||seat===1)return get('sessionStorage',k+':'+seat)||get('localStorage',k+':'+seat);
  return get('sessionStorage',k)||get('localStorage',k)||existingKey(code,0)||existingKey(code,1);
}
async function request(data){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
  try{
    const response=await fetch('/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),signal:controller.signal,cache:'no-store'});
    let value;
    try{value=await response.json();}catch{throw Error('联机服务未响应，请稍后重试');}
    if(!response.ok)throw Object.assign(Error(value.error||'联机失败'),{status:response.status});
    return value;
  } catch(e){if(e.name==='AbortError'||e.name==='TypeError')throw Error('网络不稳定，请重试');throw e;}
  finally{clearTimeout(timer);}
}
function courtStamp(c){
  // Real outline and pockets, including on tall/narrow tables. Use a separate
  // viewBox rather than scaling the game canvas or interrupting its current shot.
  const pad=45;
  const outline=c.outline.map(p=>p.join(',')).join(' ');
  const holes=c.pockets.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="38" fill="#06191e" stroke="#ffdf98" stroke-width="10"/>').join('');
  return '<svg class="court-stamp" viewBox="-45 -45 '+(c.w+pad*2)+' '+(c.h+pad*2)+'" aria-hidden="true">'+
    '<polygon points="'+outline+'" fill="#187963" stroke="#ebbd77" stroke-width="27"/>'+holes+'</svg>';
}
function onlineForm(code=''){
  if(room)return roomPanel();
  const c=boards.get(createId);
  const host='<button id="create" class="action" autofocus aria-label="创建房间" aria-describedby="hostCourt">创建房间</button>'+
    '<p id="hostCourt">'+c.name+' · '+c.pockets.length+' 袋</p>';
  openPanel(code?'加入房间':'好友联机',(code?'':host)+
    '<form id="joinForm" aria-label="用房间码加入">'+
    '<label for="code">12 位房间码</label><div class="code-row">'+
    '<input class="room" id="code" aria-describedby="error" maxlength="20" aria-label="房间码" placeholder="输入或粘贴" autocomplete="off" autocapitalize="characters" enterkeyhint="go" spellcheck="false"'+(code?' autofocus':'')+'>'+
    '<button type="submit" class="'+(code?'action':'light')+'" id="join">加入</button></div></form>','friend');
  const input=$('code');
  input.value=code?pretty(code):'';
  input.oninput=e=>{
    if(e.isComposing)return;
    const count=cleanCode(input.value.slice(0,input.selectionStart)).length;
    const raw=cleanCode(input.value);
    if(/^[A-Z0-9]{0,12}$/.test(raw)){
      input.value=raw?pretty(raw):'';
      const offset=count+Math.max(0,Math.floor((count-1)/4));
      input.setSelectionRange(offset,offset)
    }
    if(!pending){input.removeAttribute('aria-invalid');$('error').textContent=''}
  };
  input.onkeydown=e=>{
    if(e.isComposing||e.key!=='Backspace'||input.selectionStart!==input.selectionEnd)return;
    const caret=input.selectionStart;
    if(input.value[caret-1]===' ')input.setSelectionRange(caret-1,caret-1)
  };
  const recent=get('localStorage','pp-recent');
  if(recent&&/^[A-HJ-NP-Z2-9]{12}$/.test(recent)&&!code&&existingKey(recent)){
    const back=document.createElement('button');back.className='light';back.id='recentRoom';
    back.innerHTML=mark('undo')+'返回上次房间';back.onclick=()=>connect('join',recent);
    $('error').after(back);
  }else if(code){
    const back=document.createElement('button');back.className='light';back.id='friendBack';
    back.innerHTML=mark('return')+'返回';back.onclick=dismiss;
    $('error').after(back)
  }
  if($('create'))$('create').onclick=()=>connect('create');
  $('joinForm').onsubmit=e=>{
    e.preventDefault();
    if(pending)return;
    const code=cleanCode($('code').value);
    if(existingKey(code,0)){
      openPanel('选择席位','<p>你在这台设备上创建了这个房间。也可以在另一个窗口作为好友加入。</p><div class="actions"><button class="light" id="hostSeat">房主</button><button class="action" id="guestSeat">作为好友</button></div>','seats');
      $('hostSeat').onclick=()=>connect('join',code,0);
      $('guestSeat').onclick=()=>connect('join',code,1);
    }else connect('join',code);
  };
}

function roomPanel(){
  if(resultTimer!=null){win();return}
  if(!room)return;
  const link=linkFor(room.code),c=boardFor(game);
  const copyLabel=room.both?'复制房间链接':'复制邀请链接';
  openPanel(room.both?'联机房间':'邀请好友',
    '<p class="room-meta">'+c.name+' · '+c.pockets.length+' 袋</p>'+
    '<div class="signal" data-both="'+Number(room.both)+'">'+
    '<i class="guest light1" aria-hidden="true"></i><i class="guest light2" aria-hidden="true"></i>'+
    '<span class="room-label">房间码</span><div class="roomcode" aria-label="房间码 '+room.code+'">'+pretty(room.code)+'</div>'+
    '<span class="waiting">'+(room.both?'双方已入座':'等待好友加入')+'</span></div>'+
    '<button class="action" id="copy"><svg aria-hidden="true"><use href="#copyIcon"/></svg><span id="copyLabel">'+copyLabel+'</span></button>'+
    '<textarea id="inviteLink" class="room" aria-label="房间链接" readonly rows="2"></textarea>'+
    '<p class="room-life">房间闲置 24 小时后失效。</p>'+
    '<div class="actions"><button class="light" id="leave">退出房间</button><button class="light" id="back">回到球桌</button></div>','room-options');
  // Expose a selectable plain link before requesting native clipboard access.
  // Embedded browsers may leave that promise pending indefinitely.
  const field=$('inviteLink');
  field.value=link;field.hidden=true;
  // Keep the complete fallback visible when a narrow viewport wraps the URL.
  field.onclick=()=>field.select();
  $('copy').onclick=async()=>{
    const btn=$('copyLabel');
    field.hidden=false;field.style.height=Math.max(field.clientHeight,field.scrollHeight)+'px';
    field.focus({preventScroll:true});field.select();
    $('copy').classList.add('feedback');btn.textContent='已选中，手动复制';
    try{
      await navigator.clipboard.writeText(link);
      if(btn.isConnected)btn.textContent='已复制链接';
    }catch{
      if(btn.isConnected){$('copy').classList.remove('feedback');btn.textContent=copyLabel;}
      if(field.isConnected){field.select();failHere('请长按或复制以上链接')}
    }
  };
  $('back').onclick=dismiss;
  $('leave').onclick=()=>confirmAction('退出联机房间？','此设备会保留席位，可用原房间码重新加入。','退出',leaveRoom);
}
function leaveRoom(){
  epoch++;room=null;film=null;pending=false;stopwatch=0;
  clearTimeout(pollId);hash(null);game=fresh(game.id);nextShot(true);go('home','start');
}
async function connect(op,code,seat){
  if(pending)return;
  if(op==='join'&&!/^[A-HJ-NP-Z2-9]{12}$/.test(code)){failHere('请输入有效的 12 位房间码');return;}
  $('code')?.removeAttribute('aria-invalid');
  pending=true;refresh();
  if($('error')){$('error').classList.add('progress');$('error').textContent='连接中…'}
  for(const b of content.querySelectorAll('button'))b.disabled=true;
  const key=op==='join'?existingKey(code,seat)||get('sessionStorage','pp-pending:'+code)||randomKey():randomKey();
  if(op==='join')put('sessionStorage','pp-pending:'+code,key);
  const run=++epoch;
  try{
    const r=await request({op,key,code,id:createId});
    if(run!==epoch)return;
    put('sessionStorage','pp:'+r.code,key);
    put('sessionStorage','pp:'+r.code+':'+r.seat,key);
    put('localStorage','pp:'+r.code+':'+r.seat,key);
    put('sessionStorage','pp-pending:'+r.code,'');
    put('localStorage','pp-recent',r.code);
    room={code:r.code,seat:r.seat,rev:r.rev,both:r.both,key,retry:0};
    film=null;game=r.game;hash(r.code,r.seat);pending=false;nextShot(true);go('play','table');
    setDelay(r.delay);
    if(!room.both)roomPanel();else if(game.won!==null)win();else toast('已加入 · '+boards.get(game.id).name);
    schedule();
  } catch(e){
    if(run!==epoch)return;
    failHere(e.message);pending=false;refresh();
    for(const b of content.querySelectorAll('button'))b.disabled=false;
  }
}
function setDelay(ms){
  stopwatch=performance.now()+ms;
  if(ms>0)setTimeout(refresh,ms+70);
  refresh();
}
function apply(r){
  if(!room||r.rev<room.rev)return;
  const previous=room.rev,was=room.both;
  if(room.retry&&$('error')?.textContent==='连接中断，正在重连…')$('error').textContent='';
  room.retry=0;
  if(r.rowUnchanged||r.rev===previous){if(!drag)refresh();return;}
  room.rev=r.rev;room.both=r.both;
  if(!was&&room.both){
    if(panel.open&&panel.classList.contains('room-options')){
      const s=content.querySelector('.signal');
      if(s){s.dataset.both='1';s.querySelector('.waiting').textContent='双方已入座'}
      if(reduced||!s)dismiss();else setTimeout(()=>{if(s.isConnected&&panel.open&&!pending)dismiss()},650)
    }
    toast('好友已加入 · 你先开球');
  }
  stopwatch=performance.now()+r.delay;
  if(r.delay>0)setTimeout(refresh,r.delay+75);
  if(r.last&&r.rev===previous+1&&game.shots+1===r.game.shots&&game.won===null){
    playback(r.last.angle,r.last.power,r.game,r.last.place??null,r.last.call??null);
  }else{
    if(game.won!==null&&r.game.won===null){clearPot();dismiss();toast('新一局开始');}
    clearPot();game=r.game;nextShot();refresh();
    if(game.won!==null)win();
  }
}
function schedule(wait){
  clearTimeout(pollId);
  if(!room)return;
  pollId=setTimeout(poll,wait??(room.retry?Math.min(5600,900*room.retry):!room.both?1330:game.turn===room.seat&&game.won===null?3000:850));
}
async function poll(){
  if(!room)return;
  if(document.hidden||film||pending||room.fetching){schedule(800);return;}
  const current=room;current.fetching=true;
  try{
    const r=await request({op:'poll',key:current.key,code:current.code,rev:current.rev});
    if(room!==current||pending||film)return;
    apply(r);
  }catch(e){
    if(room!==current||pending||film)return;
    if([403,404].includes(e.status)){leaveRoom();toast(e.message);return;}
    if(++current.retry===1){cancelDrag();refresh();if(panel.open)failHere('连接中断，正在重连…')}
  }finally{current.fetching=false;if(room===current)schedule();}
}
async function command(op,extra={}){
  if(!room||pending||film)return;
  const current=room;pending=true;refresh();
  if($('again'))$('again').disabled=true;
  try{
    const r=await request({op,key:room.key,code:room.code,rev:room.rev,...extra});
    if(room!==current)return;
    pending=false;
    if(op==='rematch')dismiss();
    apply(r);schedule();
  }catch(e){
    if(room!==current)return;
    pending=false;failHere(e.message);refresh();
    if($('again'))$('again').disabled=false;
    schedule(20);
  }
}
function boot(){
  const stored=get('localStorage','pool-volume');
  volume=stored===null?(get('localStorage','pool-mute')==='1'?0:8):clamp(Number(stored)||0,0,10);
  $('volume').value=volume;
  $('volume').setAttribute('aria-valuetext',volume?volume*10+'%':'静音');
  showGuide=get('localStorage','pool-guides')!=='0';
  const movement=get('localStorage','pool-reduce');
  reduced=movement===null?matchMedia('(prefers-reduced-motion: reduce)').matches:movement==='1';
  $('guides').setAttribute('aria-checked',String(showGuide));$('reduce').setAttribute('aria-checked',String(reduced));
  const saved=Number(get('localStorage','pool-table'));
  if(boards.has(saved))game=fresh(saved);
  nextShot(true);go('home');
  const code=cleanCode(location.hash.slice(location.hash.indexOf('=')+1));
  if(/^[A-HJ-NP-Z2-9]{12}$/.test(code)){
    const seat=Number(location.hash.match(/^#room([01])=/)?.[1]);
    if(!inviteMode&&existingKey(code,seat)){
      openPanel('返回房间','<p>正在恢复球局…</p>');connect('join',code,seat)
    }else onlineForm(code)
  }else if(inviteMode){onlineForm();failHere('邀请链接中的房间码无效')}
}
new ResizeObserver(()=>{poster.resize();refresh()}).observe($('stage'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)schedule(10)});
boot();
// Redraw text painted before the local heading subset becomes available.
document.fonts?.load('24px Night','江苏').then(()=>poster.update(true)).catch(()=>{});


