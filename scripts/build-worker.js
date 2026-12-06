import {
  readFile,
  writeFile,
  mkdir,
  readdir,
  copyFile,
  cp,
} from "node:fs/promises";
const assets = {};
for (const f of [
  "index.html",
  ...(await readdir("dist/client/assets")).map((n) => "assets/" + n),
])
  assets["/" + f] = await readFile("dist/client/" + f, "utf8");
const apiSource = await readFile("server/api.js", "utf8");
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
await copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
await cp("drizzle", "dist/drizzle", { recursive: true });
await writeFile(
  "dist/server/index.js",
  apiSource +
    "\nconst assets=" +
    JSON.stringify(assets) +
    ";\n" +
    `
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path.startsWith('/api/'))return api(request,{
 query:async(sql,args)=>(await env.DB.prepare(sql).bind(...args).all()).results,
 batch:async items=>env.DB.batch(items.map(([sql,args])=>env.DB.prepare(sql).bind(...args)))});
 const key=path==='/'?'/index.html':path;
 if(!Object.hasOwn(assets,key))return new Response('Not found',{status:404});
 return new Response(assets[key],{headers:{'Content-Type':key.endsWith('.js')?'application/javascript':key.endsWith('.css')?'text/css':'text/html; charset=utf-8'}});
}};`,
);
