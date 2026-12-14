import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
export const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const layout=new Function(read('src/rack.js')+';return eightLayout;')();
const data=JSON.parse(read('courts.json')).map(c=>{
  const {r,balls,pr,catch:catchRadius,margin}=layout(c);
  return {...c,eight:{r,balls,pr,catch:catchRadius,margin}};
});
export const shared='const COURTS='+JSON.stringify(data)+';\n'+read('src/engine.js')+'\n';
export function build() {
  const browser=shared+read('src/graphics.js')+'\n'+read('src/poster.js')+'\n'+read('src/client.js');
  new Function(browser);
  // Embed the small licensed display subset, including the OFL, in the page.
  const title=readFileSync(new URL('src/fonts/Night.woff',import.meta.url)).toString('base64');
  const css='/* '+read('src/fonts/Night-OFL.txt')+' */\n'+read('src/style.css').replace('NIGHT_DATA',title)
    .replace(/@art\(([a-z0-9-]+)\)/g,(_,name)=>
      'url(data:image/png;base64,'+readFileSync(new URL('src/art/'+name+'.png',import.meta.url)).toString('base64')+')');
  const html=read('src/index.html').replace('/* STYLE */',()=>css).replace('/* APP */',()=>browser);
  const worker=shared+'const PAGE='+JSON.stringify(html)+';\n'+read('src/server.js');
  mkdirSync('dist/server',{recursive:true});
  writeFileSync('dist/server/index.js',worker);
  cpSync('drizzle','dist/drizzle',{recursive:true});
  console.log('Built standalone Worker',Buffer.byteLength(worker),'bytes.');
}
if(import.meta.main)build();


