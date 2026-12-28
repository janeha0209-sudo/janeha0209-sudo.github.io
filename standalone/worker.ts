import * as api from "./app/api/studio/route";
import * as files from "./app/api/files/[key]/route";
import {owner,sameOrigin,json} from "./app/store";
import {sync} from "./notion";
export default {async fetch(req:Request,env:any){
 const url=new URL(req.url),path=url.pathname.replace(/\/$/,"");
 if((path==="/manage"||path==="/api/studio"&&url.searchParams.has("manage"))&&!owner(req))return new Response("Owner login required",{status:401,headers:{"WWW-Authenticate":'Basic realm="Jieun Ha Studio"',"Cache-Control":"no-store"}});
 if(path==="/api/notion"){
 if(req.method!=="POST"||!owner(req)||!sameOrigin(req))return json({error:"권한 없음"},403);
 try{return json({count:await sync()})}catch{return json({error:"GitHub의 Notion 데이터 연결을 확인해 주세요."},502)}
 }
 if(path==="/api/studio"&&["GET","POST","DELETE"].includes(req.method))return api[req.method](req);
 if(path.startsWith("/api/files/")&&req.method==="GET")return files.GET(req,{params:Promise.resolve({key:decodeURIComponent(path.split("/").pop()!)})});
 if(!["","/manage","/research","/papers","/talks","/teaching","/practice","/writing","/cv","/books","/contact"].includes(path))return env.ASSETS.fetch(req);
 const page=await env.ASSETS.fetch(new URL("/",url));
 return new Response(page.body,{headers:{"Content-Type":"text/html;charset=UTF-8","Cache-Control":"no-store","X-Frame-Options":"DENY","Referrer-Policy":"strict-origin-when-cross-origin"}})
}}
