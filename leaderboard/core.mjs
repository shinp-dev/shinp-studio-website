import {stageForWeek,weekStart,points} from '../games/tama-storm/stages.mjs';
export const MAX_BODY=4096;
export function cleanName(value){
 if(typeof value!=='string')return null;
 const name=value.normalize('NFKC').trim().replace(/ +/g,' ');
 if([...name].length<1||[...name].length>16||!/^[\p{L}\p{N}\p{M} _ー・-]+$/u.test(name))return null;
 if(/(?:死ね|殺す|ころす|しね|fuck|bitch|nazi|http|www\.|電話番号)/iu.test(name))return null;
 return name;
}
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function validateEntry(body,now=Date.now()){
 const week=weekStart(now), stage=stageForWeek(week);
 if(!body||typeof body!=='object'||body.week!==week||body.round!==stage.round)return {error:'今週のステージで再度プレイしてください。'};
 const name=cleanName(body.nickname);
 if(!name)return {error:'ニックネームは1〜16文字の文字・数字などで入力してください。'};
 if(typeof body.player!=='string'||!/^[a-f0-9]{32}$/.test(body.player))return {error:'プレイ情報を再作成してください。'};
 if(!integer(body.regular,0,stage.count-stage.goldCount)||!integer(body.gold,0,stage.goldCount)||!integer(body.elapsedMs,1000,604800000)||typeof body.clear!=='boolean'||typeof body.videoConsent!=='boolean')return {error:'得点の形式が正しくありません。'};
 if(body.clear!==(body.regular+body.gold===stage.count)||body.clear&&body.elapsedMs<5000||body.regular+body.gold===0)return {error:'得点を確認できません。'};
 const score=points(body.regular,body.gold,body.clear,body.elapsedMs);
 if(body.score!==score)return {error:'得点を確認できません。'};
 return {entry:{player:body.player,nickname:name,score,elapsedMs:body.elapsedMs,clear:body.clear,videoConsent:body.videoConsent,createdAt:now},week,round:stage.round};
}
export function order(a,b){return b.score-a.score||a.elapsedMs-b.elapsedMs||a.createdAt-b.createdAt||a.player.localeCompare(b.player)}
export function updateTop(top,entry){const existing=top.find(x=>x.player===entry.player);if(existing&&order(existing,entry)<=0)return {top,rank:top.indexOf(existing)+1,updated:false};const sorted=[...top.filter(x=>x.player!==entry.player),entry].sort(order).slice(0,10);const i=sorted.findIndex(x=>x.player===entry.player);return {top:sorted,rank:i<0?null:i+1,updated:i>=0}}
export function publicRows(top){return top.map((x,i)=>({rank:i+1,nickname:x.nickname,score:x.score,clear:x.clear,elapsedMs:x.elapsedMs}))}
export function snapshot(top,week){return {week,round:stageForWeek(week).round,rows:top.slice(0,3).map((x,i)=>({rank:i+1,nickname:x.videoConsent?x.nickname:'匿名',score:x.score,videoConsent:x.videoConsent}))}}
export function rotate(state,week){if(state?.week===week)return state;return {week,top:[],previous:state?.week&&state.top.length?snapshot(state.top,state.week):state?.previous??null}}
