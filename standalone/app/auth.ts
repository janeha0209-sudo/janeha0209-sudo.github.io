import {env} from "cloudflare:workers";
export function owner(req:Request){
 const pwd=env.ADMIN_PASSWORD;
 if(!pwd||pwd.length<12)return false;
 const encoder=new TextEncoder();
 const correct=encoder.encode("Basic "+btoa("owner:"+pwd));
 const given=encoder.encode(req.headers.get("authorization")||"");
 return correct.length===given.length&&crypto.subtle.timingSafeEqual(correct,given)
}
