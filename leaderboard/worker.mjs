import {DurableObject} from 'cloudflare:workers';
import {MAX_BODY,validateEntry,updateTop,publicRows,rotate} from './core.mjs';
import {weekStart,stageForWeek} from '../games/tama-storm/stages.mjs';
const ORIGIN='https://shinp-studio.com';
const reply=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin','X-Content-Type-Options':'nosniff'}});
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(req.method==='OPTIONS'){if(req.headers.get('Origin')!==ORIGIN)return reply({error:'Forbidden'},403);return new Response(null,{status:204,headers:reply({}).headers})}
 if(url.pathname==='/ranking'&&req.method==='GET')return env.BOARD.getByName('weekly').fetch('https://internal/ranking');
 if(url.pathname==='/moderate'&&req.method==='POST'){
  const supplied=req.headers.get('Authorization')||'';
  if(!env.ADMIN_TOKEN||supplied.length>256)return reply({error:'Forbidden'},403);
  const h=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  const [a,b]=await Promise.all([h(supplied),h('Bearer '+env.ADMIN_TOKEN)]);
  if(a.reduce((v,x,i)=>v|(x^b[i]),0)!==0)return reply({error:'Forbidden'},403);
  if(Number(req.headers.get('Content-Length'))>1024)return reply({error:'Request too large'},413);
  const text=await req.text();if(text.length>1024)return reply({error:'Request too large'},413);
  return env.BOARD.getByName('weekly').fetch('https://internal/moderate',{method:'POST',body:text});
 }
 if(url.pathname!=='/submit'||req.method!=='POST')return reply({error:'Not found'},404);
 if(req.headers.get('Origin')!==ORIGIN||!req.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Forbidden'},403);
 if(!env.TURNSTILE_SECRET_KEY||!env.TURNSTILE_SITE_KEY)return reply({error:'ランキング認証の準備中です。'},503);
 if(Number(req.headers.get('Content-Length'))>MAX_BODY)return reply({error:'Request too large'},413);
 let body;try{const reader=req.body.getReader();let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BODY){await reader.cancel();return reply({error:'Request too large'},413)}parts.push(value)}const bytes=new Uint8Array(size);let offset=0;for(const b of parts){bytes.set(b,offset);offset+=b.length}body=JSON.parse(new TextDecoder().decode(bytes))}catch{return reply({error:'Invalid request'},400)}
 const checked=validateEntry(body);if(checked.error)return reply(checked,400);
 if(typeof body.token!=='string'||!body.token||body.token.length>2048)return reply({error:'認証してください。'},400);
 let v;try{const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET_KEY,response:body.token}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error('siteverify');v=await r.json()}catch{return reply({error:'認証サービスが混雑しています。'},503)}
 if(!v.success||v.hostname!=='shinp-studio.com'||v.action!=='tama-rank')return reply({error:'認証に失敗しました。もう一度確認してください。'},403);
 return env.BOARD.getByName('weekly').fetch('https://internal/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(checked)});
}};
export class RankBoard extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.env=env;this.last=new Map()}
 async fetch(req){
  const week=weekStart(), url=new URL(req.url);
  // Storage transaction serializes concurrent updates, leaves only ten current rows.
  if(req.method==='GET'&&url.pathname==='/ranking'){
   const state=await this.ctx.storage.transaction(async tx=>{const old=await tx.get('ranking'),next=rotate(old,week);if(old?.week!==week)await tx.put('ranking',next);return next});
   return reply({week,round:stageForWeek(week).round,siteKey:this.env.TURNSTILE_SITE_KEY??null,rows:publicRows(state.top),previous:state.previous});
  }
  if(req.method==='POST'&&url.pathname==='/moderate'){
   let data;try{data=await req.json()}catch{return reply({error:'Invalid request'},400)}
   if(data.week!==week||typeof data.nickname!=='string'||!Number.isSafeInteger(data.score))return reply({error:'Invalid entry'},400);
   const removed=await this.ctx.storage.transaction(async tx=>{const state=rotate(await tx.get('ranking'),week);const found=state.top.filter(x=>x.nickname===data.nickname&&x.score===data.score);if(found.length!==1)return 0;state.top=state.top.filter(x=>x.player!==found[0].player);await tx.put('ranking',state);return 1});
   return reply({removed},removed?200:409);
  }
  if(req.method!=='POST'||url.pathname!=='/submit')return reply({error:'Not found'},404);
  const data=await req.json(),now=Date.now();if(data.week!==week||data.round!==stageForWeek(week).round)return reply({error:'今週のステージに切り替わりました。'},409);
  const player=data.entry.player;
  if(now-(this.last.get(player)||0)<3000)return reply({error:'少し時間をおいて再度お試しください。'},429);
  if(this.last.size>1000)for(const [id,t]of this.last)if(now-t>60000)this.last.delete(id);
  if(this.last.size>2000)this.last.delete(this.last.keys().next().value);
  this.last.set(player,now);
  const result=await this.ctx.storage.transaction(async tx=>{const state=rotate(await tx.get('ranking'),week),r=updateTop(state.top,data.entry);state.top=r.top;await tx.put('ranking',state);return r});
  return reply({week,rank:result.rank,updated:result.updated,rows:publicRows(result.top)});
 }
}
