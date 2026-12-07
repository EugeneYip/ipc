/* Dependency-free local static server for browser acceptance tests. */
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const port=Number(process.env.IPC_TEST_PORT||8000);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid IPC_TEST_PORT');
const types={'.html':'text/html','.js':'text/javascript','.cjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.txt':'text/plain','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return}
  let file;
  try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))}
  catch{res.writeHead(400);res.end();return}
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
  fs.stat(file,(error,stat)=>{
    if(error){res.writeHead(404);res.end();return}
    if(stat.isDirectory())file=path.join(file,'index.html');
    fs.readFile(file,(readError,body)=>{
      if(readError){res.writeHead(404);res.end();return}
      res.writeHead(200,{'Content-Type':(types[path.extname(file)]||'application/octet-stream')+'; charset=utf-8','Cache-Control':'no-store','Content-Length':body.length});
      res.end(req.method==='HEAD'?undefined:body);
    });
  });
});
server.listen(port,'127.0.0.1',()=>console.log('IPC test server listening on http://127.0.0.1:'+port));
