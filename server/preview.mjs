// Run the same Worker as production, with the preview server providing HTTP transport.
import {createServer} from 'node:http';
import worker from '../dist/server/index.js';

createServer(async (incoming,out) => {
  try {
    const request = new Request('http://localhost'+incoming.url,{headers:incoming.headers,method:incoming.method});
    const response = await worker.fetch(request,{},{waitUntil:()=>{}});
    out.writeHead(response.status,Object.fromEntries(response.headers));
    out.end(Buffer.from(await response.arrayBuffer()));
  } catch {out.writeHead(500);out.end();}
}).listen(Number(process.env.PORT)||4173,'0.0.0.0');
