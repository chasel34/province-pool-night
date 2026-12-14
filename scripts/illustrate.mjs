// Source for the original terminal-room illustrations. Optional regeneration:
// node scripts/illustrate.mjs with @napi-rs/canvas available. No production dependency.
import {createCanvas,GlobalFonts} from '@napi-rs/canvas';
import {writeFileSync} from 'node:fs';
GlobalFonts.registerFromPath('src/fonts/Night.woff','FP');
const ink='#100f27',deep='#191532',slate='#373262',light='#fbf3da',gold='#ffcf72',cyan='#6de7d3',coral='#ff8469',cold='#abaee3',muted='#7675ad',wine='#bd4961',chalk='#fff9ea';
let W,H,c,g,seed;
function init(w=640,h=360){W=w;H=h;c=createCanvas(W,H);g=c.getContext('2d');g.imageSmoothingEnabled=false;seed=9123543;return c}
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
function bands(y,h,stops,size=4){for(let i=0;i<h;i+=size){let k=i/h*(stops.length-1),j=F(k);box(0,y+i,W,min(size,h-i),mix(stops[j],stops[j+1],k-j))}}
function glow(x,y,r,color,amount=.2){g.save();for(let i=5;i>0;i--){g.globalAlpha=amount*(6-i)/15;cir(x,y,r*i/5,color)}g.restore()}
const chars=new Map();
function map(txt){if(chars.has(txt))return chars.get(txt);let tmp=createCanvas(txt.length*12+4,16),ctx=tmp.getContext('2d');ctx.font='12px FP';ctx.fillStyle='white';ctx.fillText(txt,0,10);let n=R(ctx.measureText(txt).width),buf=ctx.getImageData(0,0,n,14).data;let dots=[];for(let y=0;y<14;y++)for(let x=0;x<n;x++)if(buf[(y*n+x)*4+3]>128)dots.push([x,y]);let o={n,dots};chars.set(txt,o);return o}
function txt(s,x,y,t=light,z=1,a=0,shadow=false){let {n,dots}=map(s);x=R(x-n*z*a);if(shadow)for(let [i,j]of dots)box(x+i*z,y+j*z+z,z,z,ink);for(let [i,j]of dots)box(x+i*z,y+j*z,z,z,t);return n*z}
// Horizon lake and clustered southern peaks.
function cloud(x,y,w,h,top,base){let pts=[0];for(let i=1;i<w-1;i++){let u=i/w,m=.84-.35*cos(u*13)+sin(24*u)*.13+cos(32*u)*.07;pts[i]=R(max(0,h*sin(u*PI)*m+rand(1.1,-1.1)))}
for(let i=0;i<w-1;i++)box(x+i,y-pts[i],1,pts[i]+1,top);
for(let j=0;j<9;j++){let u=rand(w*.69);box(x+u,y-j*2,rand(w*.32,w*.1),1,base)}
for(let s=0;s<3;s++)box(x+rand(w*.3,-w*.3),y-s*2,rand(w,w*.6),1,base)}
function pine(x,y,h,t,lit){h=R(h);let lean=rand(.05,-.06);line(x,y,x+h*lean,y-h,t,max(1,h/31));let ew=rand(.22,.12);for(let j=1;j<h*.92;j++){let w=ew*j*(.42+(j%(F(h/8)+2))/(h/8+2)*.63);let a=R(x+(h-j)*lean),dy=y-h+j;box(a-w,dy,2*w+1,1,t);if(j>h*.15)for(let d of [-1,1]){let r=rand(1.28,.69)*w;line(a,dy-r*.53,a+r*d,dy+rand(2),t,max(1,R(h/24)));if(lit&&d===1&&rand()<.29)box(a+r,dy,rand(3,1),1,lit)}}}
function ridge(ps,t,side,edge,bottom,trees=0){let top=[],offset=0;for(let i=2;i<ps.length;i+=2){
const [x,y,X,Y]=ps.slice(i-2,i+2);for(let u=x;u<X;u++){offset=offset*.76+rand(1.25,-1.25);let a=R(y+(Y-y)*(u-x)/(X-x)+offset+sin(u/4)*.9+sin(u/10.5)*1.45);top[u]=a;box(u,a,1,bottom-a,t)}}
for(let i=0;i<W;i++){let y=top[i];if(y==null)continue;let hl=top[i]-top[i-5];
if(hl>0&&rand()<.8){let h=rand(16,3),dx=rand(12,1);line(i,y,i-dx,min(bottom-1,y+h),side,rand(2,1));if(rand()<.4)line(i,y+4,i-dx*.65,y+h,side)}
if(hl>1&&rand()<.51)box(i,y,rand(5,1),1,edge);if(trees&&rand()<.18)pine(i,y+4,rand(trees,trees*.45),t,side)}
}
function hall(x,y,w,h,t,u,lit,n=1){x=R(x);y=R(y);let bh=R(h/(n+.6));for(let i=0;i<n;i++){
let ay=y-bh*(i+1),hw=R(w*(1-.11*i)*.5);box(x-hw*.63,ay,hw*1.26,bh+1,t);
for(let k=0;k<max(1,F(hw/4));k++)if(rand()>.22){let a=x-hw*.53+k*4;box(a,ay+bh*.33,2,bh*.4,lit);box(a,ay+bh*.5,2,1,u)}
let roof=[x-hw,ay-3,x-hw*.9,ay-1,x-hw*.61,ay-2,x-hw*.28,ay-bh*.52,x-hw*.14,ay-bh*.7,x+hw*.14,ay-bh*.7,x+hw*.28,ay-bh*.52,x+hw*.61,ay-2,x+hw*.9,ay-1,x+hw,ay-3,x+hw*.9,ay+1,x+hw*.62,ay+2,x-hw*.65,ay+2,x-hw*.93,ay+1];
poly(roof,t);chain(roof.slice(0,10),u);line(x-hw+1,ay,x+hw-1,ay,u);box(x-1,ay-bh*.7-2,3,2,t);
if(i===n-1)line(x,ay-bh*.7,x,ay-bh*.7-6,t)}
}
function moon(x,y,r,num=true){glow(x,y,r*2.6,'#ffccba',.42);for(let i=4;i>0;i--){g.globalAlpha=.067;cir(x,y,r+i*4,'#ffefca')}g.globalAlpha=1;
cir(x,y,r,light);for(let i=0;i<r;i++){let w=F(Math.sqrt((r+.24)**2-i*i));box(x-w,y+i,2*w+1,1,i>r*.8?'#ffbd86':i>r*.54?'#ffd596':i>r*.21?'#ffe4a9':'#ffedbd')}
ell(x-r*.26,y-r*.41,r*.34,r*.29,'#fff8e4');ell(x+r*.35,y-r*.55,r*.16,r*.09,'#fff8e4');box(x-r*.68,y-r*.22,r*.33,2,'#fff8e4');
if(num){const a=R(r*.29);for(let i of [-1,1]){cir(x,y+i*(a-1),a,'#493560');cir(x,y+i*(a-1),a*.49,'#ffebbd')}box(x-3,y-2,7,4,'#493560')}
}
function water(y,mx){bands(y,H-y,['#d07694','#774b8f','#494083','#302f65','#181938',ink],4);
for(let i=0;i<2400;i++){let a=rand(W),b=rand(H-y),w=rand(16,1);g.globalAlpha=rand(.44,.12);box(a,y+b,w,rand(1.6,1),rand()<.46?'#ffc6b0':'#312b67')}g.globalAlpha=1;
for(let i=0;i<200;i++){let q=rand(),w=rand(19,2),x=mx+rand(1,-1)*(10+q*90)-w/2;g.globalAlpha=.56-.38*q;box(x,y+q*(H-y),w,rand(2,1),rand()<.4?'#ffbc93':'#ffefba')}g.globalAlpha=1}
function scene({moonx=457,moony=97,numeral=true,tint=0}={}){seed=4632;
bands(0,220,['#171632','#2b285c','#584390','#a25a99','#fc837d','#ffd090'],3);
for(let i=0;i<258;i++){let x=rand(W),y=rand(155);let t=rand()<.24?'#ffddaf':'#8985c4';if(i%17===0)star(x,y,t,rand(3,1));else dot(x,y,t)}
for(let [x,y] of [[344,39],[563,70],[69,78]]){line(x,y,x+28,y-14,'#66528e');line(x,y,x+13,y-6,'#b887bc');star(x,y,light,2)}
moon(moonx,moony,40,numeral);
cloud(241,127,185,13,'#c676a3','#ef8b98');cloud(535,106,153,17,'#9e679b','#cc75a2');
cloud(96,142,220,16,'#ae679d','#dc7d9a');cloud(425,144,148,8,'#f68d8e','#ffab8c');
for(let i=0;i<58;i++)box(rand(W),rand(183,141),rand(50,3),rand(1.8,1),'#ffab8b');
water(220,moonx);
ridge([0,100,60,124,95,105,155,155,196,109,229,148,277,128,310,158,350,141,392,178,404,175,430,202,462,173,478,169,497,154,521,165,574,118,610,164,640,136],'#86528a','#ab6490','#ef8e8a',221);
for(let i=0;i<53;i++)box(rand(W),rand(218,196),rand(55,4),rand(2,1),'#a46292');
ridge([0,112,82,80,100,66,116,117,164,158,188,143,207,119,249,175,280,167,310,147,331,160,342,158,361,181,384,193,395,189,432,214,481,215,530,168,552,161,579,118,603,91,618,90,640,97],'#543e7c','#744886','#be6493',222,9);
ridge([0,96,35,65,48,81,65,150,104,91,125,81,139,98,183,168,204,163,230,197,264,188,289,168,305,184,323,181,373,222],'#342e63','#483b76','#72508d',229,13);
ridge([467,221,492,213,503,208,549,196,556,186,569,183,599,125,604,96,618,76,640,71],'#322b5c','#4a3771','#79508b',228,18);
for(let j=0;j<20;j++){let x=rand(424,315),y=rand(227,220);hall(x,y,rand(25,10),rand(14,8),'#372957','#885184',rand()<.6?'#fea777':'#dd6a76');box(x,y,2,1,coral)}
for(let j=0;j<18;j++){let x=rand(602,495),y=rand(230,218);hall(x,y,rand(27,12),rand(20,9),'#28214e','#84517e',gold)}
hall(553,210,61,82,'#251e48','#ac5778',gold,4);hall(529,221,40,25,'#211d45','#844568',gold);hall(574,221,47,32,'#201c43','#844568',gold);
for(let j=0;j<56;j++){let x=rand()<.48?rand(418,318):rand(604,495),y=rand(243,230);box(x,y,rand(4,1),1,rand()<.3?'#ffbb83':'#ed8784');box(x+rand(4,-4),y+rand(18,2),rand(6,2),1,'#bf708f')}
for(let x of [535,564,489,369,381,407]){glow(x,218,9,coral,.55);box(x-1,217,3,3,gold);box(x,218,1,1,light)}
for(let i=0;i<2;i++){let x=436+i*43,y=236+i*21;poly([x-12,y-3,x-6,y,x+9,y-1,x+13,y-4,x+9,y+2,x-8,y+2],deep);line(x,y,x,y-17,deep);poly([x-8,y-4,x-1,y-15,x-1,y-4],'#44255c');glow(x+5,y-3,5,'#ffac78',.6);box(x+4,y-5,2,3,gold);box(x+3,y+5,4,1,'#f89877')}
if(tint)box(0,0,W,H,'rgba(11,10,35,'+tint+')')}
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
function lantern(x,y,s=1){
let b=(a,d,w,h,t)=>box(x+a*s,y+d*s,w*s,h*s,t);line(x,y-100,x,y,ink,2);glow(x,y+9*s,30*s,'#ff6374',.26);glow(x,y+8*s,21*s,'#ff8543',.26);
b(-5,-2,11,3,ink);b(-4,-1,9,2,'#ac3d52');b(-6,2,13,15,'#992a51');b(-8,4,17,11,'#cd3351');b(-6,3,13,13,'#fc543f');b(-4,2,9,15,'#ff9751');b(-2,3,5,13,'#ffd271');for(let i of [4,8,12])b(-7,i,15,1,'#fd8650');
b(-5,17,11,3,ink);b(-3,17,7,1,'#9b4051');b(-1,20,3,8,'#c34055');b(-1,21,1,6,'#ff7f51');b(-2,21,5,1,gold);b(-2,27,5,2,'#a12c49');b(-2,28,1,2,coral)}
function roof(side=1,l=180,h=63){
let v=x=>side===1?x:W-x;let pts=[0,h,l*.18,h*.82,l*.54,h*.54,l*.8,h*.24,l-5,h*.07,l,0,0,0];
let rev=p=>p.map((d,i)=>i%2?d:v(d));
poly(rev(pts),ink);
for(let j of [0,6,15]){let pp=pts.map((d,i)=>i%2===1?d-j:d);chain(rev(pp.slice(0,10)),j===0?'#482648':'#2d2245',3);chain(rev(pp.slice(0,10)),j===0?'#ab4d62':'#513057')}
for(let a=0;a<l;a+=13){let b=h*(1-a/l);box(v(a)-3,b-14,6,10,ink);box(v(a)-4,b-6,8,3,'#422242');box(v(a)-2,b-6,4,1,'#a14558');box(v(a)-1,b-3,3,1,'#79334b')}
}
function inkTitle(x,y,z=4){let bits=Array.from({length:19},()=>Array(79).fill(0)),origin=0;
let bar=(a,b,w,h)=>{for(let v=b;v<b+h;v++)for(let u=origin+a;u<origin+a+w;u++)bits[v][u]=1};
let diag=(a,b,d,e,k=2,h=k)=>{let n=max(A(d-a),A(e-b));for(let i=0;i<=n;i++)bar(R(a+(d-a)*i/n),R(b+(e-b)*i/n),k,h)};
// Hand lettering on a 19×17 pixel grid. The diagonals deliberately overshoot.
bar(8,0,3,5);diag(4,1,1,4,3,2);diag(13,0,16,3,2);diag(12,3,1,8,3,2);
bar(4,7,13,2);bar(4,7,3,11);bar(14,7,3,11);bar(5,10,10,2);bar(5,13,10,2);bar(5,16,10,2);
origin=20;bar(2,0,15,2);bar(2,0,3,8);bar(14,0,3,8);bar(8,0,3,8);bar(2,3,15,2);bar(2,6,15,2);diag(6,8,0,12,3);diag(10,8,16,12,3);bar(5,11,3,4);diag(5,14,2,16,3);bar(11,11,3,7);
origin=40;bar(8,0,3,4);bar(10,1,7,2);bar(3,4,13,2);bar(3,4,3,7);bar(13,4,3,7);bar(3,7,13,1);bar(3,9,13,2);bar(0,12,19,2);bar(8,10,3,8);diag(5,14,1,16,3);diag(11,14,15,16,3);
origin=60;bar(0,2,7,2);bar(2,2,3,13);bar(0,8,7,2);diag(0,15,5,13,2,2);bar(7,4,12,2);bar(11,0,3,18);bar(9,16,3,2);diag(15,0,17,2,2);diag(7,7,8,9,2);diag(9,11,6,14,2);diag(16,7,14,9,2);diag(13,10,17,15,2);
let pixels=[];bits.forEach((row,b)=>row.forEach((p,a)=>{if(p)pixels.push([a,b])}));
function pass(offX,offY,zpad,t){for(const [a,b] of pixels)box(x+z*a+offX-zpad,y+z*b+offY-zpad,z+zpad*2,z+zpad*2,t)}
pass(0,8,4,'#100e28');pass(0,3,4,'#100e28');pass(0,0,3,'#100e28');pass(0,7,1,'#823052');pass(0,4,1,'#e45a58');pass(0,0,1,'#291531');
for(let [a,b]of pixels){let u=x+a*z,v=y+b*z,t=b<7?'#fff5d3':b<12?'#ffdf9e':b<15?'#ffbf75':'#ff9a68';box(u,v,z,z,t);if(!bits[b-1]?.[a])box(u,v,z,1,'#fff8ef');if(!bits[b+1]?.[a])box(u,v+z-1,z,1,'#e57351')}
for(let [a,b] of [[6,1],[3,17],[33,0],[73,4],[56,13]])star(x+a*z,y+b*z,light,4)
}
function baseScene(){scene();
ridge([0,119,36,148,90,162,161,162,190,175,217,196,251,212,282,215,305,237,326,241,357,253],'#191936','#31264d','#62385a',256,23);
poly([0,233,326,246,358,256,291,263,308,268,257,272,322,286,367,300,374,360,0,360],'#171730');
for(let i=0;i<85;i++)box(rand(362,237),rand(266,248),rand(34,4),rand(3,1),'#201b3d');
for(let j=0;j<11;j++)pine(rand(70,-11),316,rand(110,53),'#100e26','#262449');
for(let j=0;j<8;j++)pine(rand(340,247),238,rand(58,20),'#181731','#2a2242');
for(let j=0;j<7;j++)pine(rand(648,585),262,rand(120,40),'#15142d','#372149');
roof(1,183,64);roof(-1,135,52);
lantern(29,76,1.55);lantern(608,70,1.6);lantern(568,34,.92);
for(let j=0;j<2;j++){let a=j===0?0:624;box(a,0,16,360,ink);box(a+(j===0?13:0),47,3,279,'#482342');box(a+(j===0?14:0),56,1,251,'#8c3453');for(let i of [59,115,253,267,283])box(a-2,i,22,6,ink)}
// Vanishing billiards ledge, in foreground only.
poly([0,322,640,254,640,360,0,360],ink);poly([0,327,640,259,640,360,0,360],'#943752');
line(0,328,639,260,'#f8a062',2);line(0,333,639,265,'#502345',4);line(0,337,639,269,ink,2);
poly([0,338,640,270,640,360,0,360],'#104054');poly([0,347,640,280,640,360,0,360],'#1b6871');line(0,347,639,279,'#2a9c91',2);
for(let i=0;i<345;i++){let x=rand(W),y=rand(H,348-x*.106);box(x,y,rand(3,1),1,rand()<.42?'#24777a':'#185965')}
for(let i=1;i<=6;i++)diamond(96*i,327-96*i*.106+4,2,gold);
ell(560,280,26,10,ink);ell(560,279,23,8,'#cd754e');ell(560,281,22,8,ink);ell(560,284,17,4,'#071426');
ball(390,305,9,18);ball(484,298,3,20);ball(598,306,6,18);ball(438,315,8,30);ball(537,329,0,24);
line(303,361,507,335,ink,8);line(303,361,507,335,'#af5d45',6);line(303,359,507,333,'#ffe09a',4);box(504,331,4,6,'#fff0c3');box(508,331,3,6,'#86ebe0');star(526,313,light,4);
for(let i=0;i<46;i++){let x=rand(330,12),y=rand(316,150);if(x>60&&x<245)continue;glow(x,y,4,gold,.23);dot(x,y,gold)}
}
function handheldBG(){
init(640,572);scene({moonx:542,moony:138,numeral:false,tint:.43});let origin=c;
init(264,572);g.drawImage(origin,-354,0);
for(let i=0;i<52;i++){let x=rand(W),y=rand(H,302);box(x,y,rand(10,2),1,'#61517c')}
for(let j=0;j<7;j++){pine(rand(38,-10),428,rand(120,45),'#15162f','#37204a');pine(rand(268,246),447,rand(155,38),'#14142e','#382449')}
roof(1,86,31);roof(-1,86,31);lantern(11,78,.91);lantern(251,78,.91);
for(let i=0;i<23;i++){let x=rand(W),y=rand(435,329);if(x>42&&x<205)continue;dot(x,y,'#ffba7b');glow(x,y,4,gold,.28)}
return c}
function darken(a){box(0,0,W,H,'rgba(11,10,35,'+a+')')}
function matchBG(){scene({moonx:549,moony:114,numeral:false,tint:.6});for(let j=0;j<13;j++){pine(rand(88,0),303,rand(140,32),'#191632','#30244a');pine(rand(650,583),303,rand(124,43),'#16152e','#30244a')}
for(let i=0;i<100;i++){let x=rand(W),y=rand(H);if(x<110||x>520)dot(x,y,'#664665')}
roof(1,92,33);roof(-1,92,33);lantern(18,82,1);lantern(622,82,1); 
}
function person(x,y,id,lit){
let color=lit?'#cd4655':'#434065',shade=lit?'#932547':'#292552',high=lit?'#ff8559':'#69618e',bright=lit?gold:'#a49ccf';
let b=(a,d,w,h,t)=>box(x+a,y+d,w,h,t);
b(-2,-200,4,174,ink);b(0,-200,1,174,shade);
if(lit)glow(x,y,81,coral,.31);
b(-12,-32,24,6,ink);b(-10,-31,20,5,shade);b(-9,-31,18,1,bright);b(-7,-36,14,5,ink);b(-4,-37,8,2,shade);
b(-14,-27,28,54,shade);b(-20,-24,40,48,shade);b(-24,-18,48,36,shade);b(-26,-11,52,22,shade);b(-23,-14,46,28,color);b(-19,-21,38,42,color);b(-14,-24,28,48,color);
b(-15,-21,30,42,high);b(-12,-24,24,48,high);b(-18,-13,36,26,high);b(-11,-21,22,42,bright);b(-14,-11,28,24,bright);
for(let i of [-19,-15,15,19])b(-20,i,40,1,color);b(-14,26,28,3,ink);b(-12,27,24,2,shade);b(-8,29,16,2,ink);b(-2,31,4,8,shade);b(-5,35,10,2,bright);
for(let i=-3;i<=3;i++)b(i,37,1,14+rand(11),i===0?high:rand()<.6?color:shade);
txt((id+1)+'P',x,y-12,ink,2,.5)}

function save(name){writeFileSync('src/art/'+name+'.png',c.toBuffer('image/png'))}
function guide(x,y){txt('P R O V I N C E   P O O L',x,y,gold,1,.5,true);box(x-113,y+5,28,1,'#dc825f');box(x+85,y+5,28,1,'#dc825f');diamond(x-113,y+5,2,gold);diamond(x+113,y+5,2,gold)}
init();baseScene();inkTitle(53,61,4);guide(212,149);save('home');
init(640,572);scene({moonx:452,moony:89,numeral:true,tint:.20});let phoneBg=c;
init();baseScene();let ledge=c;
init(264,572);g.drawImage(phoneBg,-354,0);roof(1,95,38);roof(-1,91,32);lantern(20,63,1);lantern(242,52,1);
inkTitle(13,159,3);guide(132,231);
for(let i=0;i<11;i++)pine(rand(70,-4),521,rand(116,63),'#14132a','#372349');
g.save();g.beginPath();g.moveTo(0,515);g.lineTo(264,486);g.lineTo(264,572);g.lineTo(0,572);g.closePath();g.clip();
g.drawImage(ledge,-369,230);g.restore();save('home-p');
init();matchBG();save('play');handheldBG();save('play-p');
init();scene({moonx:548,moony:78,numeral:false,tint:.45});roof(-1,148,55);lantern(608,62,1.45);
for(let j=0;j<14;j++)pine(rand(647,592),318,rand(135,40),'#18142e','#422952');
for(let j=0;j<10;j++)pine(rand(333,281),322,rand(101,33),'#18142e','#382048');
save('pick');
init();scene({moonx:575,moony:82,numeral:false,tint:.48});
for(let j=0;j<7;j++)pine(rand(72,-7),291,rand(112,43),ink,'#392552');
roof(1,200,71);roof(-1,200,71);lantern(25,94,1.3);lantern(614,90,1.3);
for(let i=0;i<52;i++){let x=rand()<.5?rand(170,30):rand(610,470),y=rand(219,98);dot(x,y,'#f2a47c')}
save('room');
for(let n of [0,1])for(let on of [false,true]){init(128,218);person(64,144,n,on);save('seat'+n+'-'+Number(on))}
