// Exercise the Worker-served page rather than reassembling source files.
// A deterministic clock and element doubles are enough for keyboard/shot flow;
// actual layout and rendering still need a visual pass in a browser.
import assert from 'node:assert/strict';
import {build} from '../build.mjs';
build();
const app=(await import('../dist/server/index.js')).default;
const response=await app.fetch(new Request('https://game.invalid/'),{});
assert.equal(response.status,200);
const html=await response.text();
assert.match(html,/省界桌球 · 夜航/);
assert.doesNotMatch(html,/@art\(|NIGHT_DATA|[A-HJ-NP-Z2-9]{4} [A-HJ-NP-Z2-9]{4} [A-HJ-NP-Z2-9]{4}/);
assert.ok(html.includes('data:image/png;base64,')&&html.includes('data:font/woff;base64,'));
const body=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)})},{get:(o,k)=>o[k]??noop});
const controls=new Map(),listeners={};
let nextFrame=undefined,time=0;
function make(tag='div',id=''){
  return {
    id,tagName:tag.toUpperCase(),hidden:false,open:false,style:{},dataset:{},
    get clientWidth(){return parseFloat(this.style.width)},get clientHeight(){return parseFloat(this.style.height)},
    focus(){doc.activeElement=this;this.on_focus?.()},click(){this.onclick?.()},
    setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    addEventListener(name,fn){this['on_'+name]=fn},
    classList:{toggle:noop,contains:()=>false},
    append(el){controls.set(el.id,el)},getContext:()=>ctx
  }
}
for(const [,tag,id] of html.matchAll(/<([a-zA-Z0-9]+)\b[^<>]*?\bid="([^"]+)"/g))controls.set(id,make(tag,id));
function by(id){return controls.get(id)}
const doc={activeElement:make(),hidden:false,addEventListener(k,f){listeners[k]=f},createElement:make,getElementById:by};
by('find').hidden=true;
Object.assign(by('stage').style,{width:390,height:844});
const run=new Function('document','window','location','matchMedia','ResizeObserver','requestAnimationFrame','performance','setTimeout','clearTimeout',body);
run(doc,{devicePixelRatio:2,addEventListener:noop},{hash:''},()=>({matches:false}),class{observe(){}},
    f=>{nextFrame=f},{now:()=>time},noop,noop);
const key=key=>listeners.keydown({key,target:doc.activeElement,preventDefault:noop});
const tick=ms=>{time=ms;const f=nextFrame;nextFrame=undefined;f?.(ms)};
assert.equal(by('start')['aria-label'],'同屏双人');
key('ArrowUp');key('Enter');assert.equal(by('prefs').hidden,false);
key('Escape');key('ArrowDown');key('Enter');
assert.equal(by('pick').hidden,false);
assert.equal(by('pickLabel').textContent,'吉林，6 袋');
assert.equal(Array.from(controls.keys()).filter(id=>/^court\d+$/.test(id)).length,34);
key('ArrowUp');assert.equal(by('pickLabel').textContent,'辽宁，7 袋');
key('/');assert.equal(by('find').hidden,false);
by('find').value='jilin';by('find').oninput();
assert.equal(by('pickLabel').textContent,'吉林，6 袋');
key('Enter');assert.equal(by('play').hidden,false);assert.equal(by('power').value,89);
key(' ');tick(332);assert.match(by('potReport').textContent,/进球 ×1，全色7 号/);
tick(898);assert.match(by('potReport').textContent,/进球 ×2/);
tick(1420);assert.match(by('potReport').textContent,/进球 ×3，全色7 号，花色15 号，花色13 号/);
tick(2400);assert.equal(by('hit').disabled,false);
console.log('Served entry: all artwork and font embedded; keyboard settings/back, 34 tables, search, Enter to play, Space opening, progressive 7 / 15 / 13 and next turn passed.');


