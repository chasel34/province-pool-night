import {createServer} from 'node:http';
import {localDB} from './tests/local.mjs';
import {build} from './build.mjs';
build();
const worker=(await import('./dist/server/index.js')).default;
const DB=localDB();
const option=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const host=option('--host','127.0.0.1'),port=Number(option('--port',process.env.PORT||5173));
createServer(async(req,res)=>{
  try {
    const buf=[];for await (const chunk of req)buf.push(chunk);
    const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:buf.length?Buffer.concat(buf):undefined});
    const response=await worker.fetch(request,{DB});
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch(e){ console.error(e);res.writeHead(500);res.end('Internal error'); }
}).listen(port,host,()=>console.log('Province Pool http://'+host+':'+port));
