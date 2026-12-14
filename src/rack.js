/* Build-time placement. Keep the same geographic contour and pockets. Choose
   a clear break lane independent of orientation and the table's aspect ratio. */
const BALL_SCALE=.90, POCKET_WIDTH=1.80, CAPTURE=1.76;
const rackSequence=[1,9,2,10,8,3,4,11,5,12,13,6,14,15,7];
function eightLayout(c){
  const r=+(c.r*BALL_SCALE).toFixed(3);
  const edges=c.outline.map(([x,y],i)=>{
    const [u,v]=c.outline[(i+1)%c.outline.length],dx=u-x,dy=v-y;
    return {x,y,dx,dy,div:1/(dx*dx+dy*dy)};
  });
  function clearance([x,y]){
    let squared=Infinity;
    for(const e of edges){
      const t=Math.min(1,Math.max(0,((x-e.x)*e.dx+(y-e.y)*e.dy)*e.div));
      squared=Math.min(squared,(x-e.x-t*e.dx)**2+(y-e.y-t*e.dy)**2);
    }
    return Math.sqrt(squared)/r;
  }
  function isInside([x,y]){
    let yes=false;
    for(const {x:u,y:v,dx,dy} of edges)
      if ((v>y)!=(v+dy>y)&&x<(y-v)*dx/dy+u)yes=!yes;
    return yes;
  }
  const [cue,centre]=c.balls,base=Math.atan2(centre[1]-cue[1],centre[0]-cue[0]);
  let final=null, best=-Infinity;
  const spacing=2.008*r;
  for(const reverse of [false,true]){
    const from=reverse?centre:cue,to=reverse?cue:centre;
    const axis=reverse?base+Math.PI:base,ux=Math.cos(axis),uy=Math.sin(axis);
    for(const offset of [0,-1,1,-2,2,-3,3,-4,4])for(const shift of [0,-1,1,-2,2,-3,3]){
      const cx=to[0]+(ux*shift-uy*offset)*r,cy=to[1]+(uy*shift+ux*offset)*r;
      const a=Math.atan2(cy-from[1],cx-from[0]),dx=Math.cos(a),dy=Math.sin(a);
      const balls=[from.slice()];
      let i=0;
      for(let row=0;row<=4;row++)for(let col=0;col<=row;col++){
        const x=(row-2)*spacing*.8660254037844386,y=(col-row/2)*spacing;
        balls[rackSequence[i++]]=[cx+dx*x-dy*y,cy+dy*x+dx*y];
      }
      let margin=Infinity;
      for(const p of balls){
        margin=Math.min(margin,isInside(p)?clearance(p):0);
        if(margin<1.45)break;
      }
      if(margin<1.45)continue;
      const dist=Math.hypot(from[0]-cx,from[1]-cy)/r;
      if(dist<12)continue;
      let ok=true;
      for(let t=1;t<dist-3;t++){
        const p=[from[0]+dx*r*t,from[1]+dy*r*t];
        if(clearance(p)<2.4||!isInside(p)){ok=false;break;}
      }
      if(!ok)continue;
      const value=Math.min(margin,6.5)-.11*Math.abs(shift)-.085*Math.abs(offset)+Math.min(25,dist)*.043-(reverse?1:0);
      if(value>best){
        final={...c,r,balls,pr:POCKET_WIDTH,catch:CAPTURE,margin};
        best=value;
      }
    }
  }
  if(!final)throw Error('No safe rack for '+c.name);
  return final;
}
