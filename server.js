'use strict';
const http=require('http'),fs=require('fs'),path=require('path');const engine=require('./engine');
const PORT=Number(process.env.PORT)||3939;const DB=path.join(process.env.APPDATA||__dirname,'wbgc-broadcast-state.json');
let state=engine.initial();try{state={...state,...JSON.parse(fs.readFileSync(DB,'utf8'))};state.running=false;}catch{}
let history=[],clients=new Set();
function broadcast(persist=true){if(persist){try{fs.writeFileSync(DB,JSON.stringify(state,null,2))}catch(e){console.error(e.message)}}for(const c of clients){try{c.write('data: '+JSON.stringify(state)+'\n\n')}catch{clients.delete(c)}}}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
function start(port=PORT){return new Promise((resolve,reject)=>{const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/api/state'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(state));return}
 if(req.method==='GET'&&url.pathname==='/api/events'){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});res.write('data: '+JSON.stringify(state)+'\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return}
 if(req.method==='POST'&&url.pathname==='/api/action'){let body='';req.on('data',c=>{body+=c;if(body.length>100000)req.destroy()});req.on('end',()=>{try{const a=JSON.parse(body);if(a.type==='undo'){if(!history.length)throw Error('No hay jugadas para deshacer');state=history.pop();state.sequence++;state.animation=null;}else{const before=structuredClone(state);state=engine.action(state,a);if(!['scene','animation','clock','sponsor','tick'].includes(a.type)){history.push(before);if(history.length>150)history.shift()}}broadcast();res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true}));}catch(e){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}))}});return}
 const requested=url.pathname==='/'?'/index.html':url.pathname;const file=path.resolve(__dirname,'public','.'+requested);if(!file.startsWith(path.resolve(__dirname,'public')+path.sep)){res.writeHead(403);res.end();return}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end('Not found');return}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data)});
 });server.on('error',reject);server.listen(port,'0.0.0.0',()=>{console.log('WBGC Broadcast http://localhost:'+port);resolve(server)});});}
setInterval(()=>{if(!state.finished){state=engine.action(state,{type:'tick'});broadcast()}},1000).unref();
if(require.main===module)start();module.exports={start};
