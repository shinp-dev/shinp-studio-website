import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stageData,stageForWeek,weekStart,points} from '../games/tama-storm/stages.mjs';
import {Game,P,WEB_BALL_SPEED} from '../games/tama-storm/engine.mjs';
import {validateEntry,updateTop,publicRows,rotate,cleanName,snapshot} from '../leaderboard/core.mjs';
assert.equal(WEB_BALL_SPEED,0.8);
const speedTest=new Game(stageData.stages[0]);
assert(Math.abs(Math.hypot(speedTest.balls[0].vx,speedTest.balls[0].vy)-780*0.8)<1e-6);
speedTest.serve(false);assert(Math.abs(Math.hypot(speedTest.balls[1].vx,speedTest.balls[1].vy)-870*0.8)<1e-6);
const at=Date.parse('2027-01-04T00:00:00+09:00');
assert.equal(weekStart(at-1),'2026-12-28');
assert.equal(weekStart(at),'2027-01-04');
assert.equal(stageForWeek('2027-01-04').round,6);
for(const s of stageData.stages){
 assert.equal(s.blocks.filter(b=>b[4]!=='wall').length,s.count);
 assert.equal(s.blocks.filter(b=>b[4]==='gold').length,s.goldCount);
 const a=new Game(s),b=new Game(s);
 for(let i=0;i<16000;i++){a.aim=b.aim=270+150*Math.sin(i*.004);a.tick(false);b.tick(false);assert(a.balls.length<=80)}
 assert.deepEqual(a.result(),b.result());assert.equal(a.regular+a.gold,a.chain);assert.equal(a.blocks.filter(x=>x.active&&x.k==='wall').length,s.blocks.filter(b=>b[4]==='wall').length);
}
const s=stageForWeek('2027-01-04'), good={week:s.week,round:s.round,player:'a'.repeat(32),nickname:'玉嵐先生',clear:true,regular:s.count-s.goldCount,gold:s.goldCount,elapsedMs:30000,videoConsent:true};
good.score=points(good.regular,good.gold,true,good.elapsedMs);
assert(validateEntry(good,at).entry);
for(const o of [{score:good.score+1},{clear:false},{regular:s.count+1},{elapsedMs:1},{week:'2026-12-28'},{nickname:'<script>'},{nickname:'https://example.com'},{nickname:'死ね'},{videoConsent:'yes'},{player:'oops'}])assert(validateEntry({...good,...o},at).error,JSON.stringify(o));
assert.equal(cleanName(' ＡＢ１２ '),'AB12');
const entry=validateEntry(good,at).entry;let top=[];
for(let i=0;i<15;i++)top=updateTop(top,{...entry,player:i.toString(16).padStart(32,'0'),score:i,createdAt:i}).top;
assert.equal(top.length,10);assert.equal(top[0].score,14);assert.equal(top[9].score,5);
let r=updateTop(top,{...top[5],score:100});assert.equal(r.rank,1);assert.equal(r.top.length,10);
assert.equal(updateTop(r.top,{...r.top[0],score:1}).updated,false);
const pub=publicRows(r.top);assert(!('player' in pub[0]));assert(!('videoConsent' in pub[0]));
const snap=snapshot([{...entry,videoConsent:false}],s.week);assert.equal(snap.rows[0].nickname,'匿名');
const next=rotate({week:s.week,top:r.top},'2027-01-11');assert.deepEqual(next.top,[]);assert.equal(next.previous.rows.length,3);assert.equal(next.previous.week,s.week);
const html=fs.readFileSync(new URL('../games/tama-storm/index.html',import.meta.url),'utf8');assert.equal((html.match(/<h1\b/g)||[]).length,1);assert(!html.includes('壁を編集'));assert(html.includes('ニックネーム'));
console.log('Tama Storm: 5 video-derived boards, physics determinism & wall durability, score bounds, top 10, consent and weekly rollover passed.');
