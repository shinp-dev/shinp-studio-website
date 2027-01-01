import {stageData,points} from './stages.mjs';
export const P=stageData.physics;
// Web play only: keep paddle response unchanged; slow all ball trajectories.
export const WEB_BALL_SPEEDS=Object.freeze({beginner:0.2,intermediate:0.5,advanced:0.8});
export const DEFAULT_DIFFICULTY='beginner';
const {W,H,L,R,T,B,PY,PW,RAD,DT}=P;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const BALL_COL=['#a5ffe4','#ffe1ae','#b5dfff','#edbedf','#b2b8ff','#fba9b8'];
export class Game{
 constructor(stage,difficulty=DEFAULT_DIFFICULTY){if(!Object.hasOwn(WEB_BALL_SPEEDS,difficulty))throw new RangeError('Invalid difficulty');this.difficulty=difficulty;this.speed=WEB_BALL_SPEEDS[difficulty];this.stage=stage;this.seed=stage.seed>>>0||1;this.blocks=stage.blocks.map(([x,y,w,h,k,c])=>({x,y,w,h,k,c,active:true}));this.balls=[];this.parts=[];this.t=0;this.px=this.aim=270;this.chain=0;this.gold=0;this.regular=0;this.lost=0;this.serves=0;this.peak=0;this.lastserve=0;this.clear=null;this.serve(true)}
 random(){let x=this.seed;x^=x<<13;x^=x>>>17;x^=x<<5;this.seed=x>>>0;return this.seed/4294967296}
 add(x,y,vx,vy){this.balls.push({x,y,vx,vy,c:BALL_COL[Math.floor(this.random()*BALL_COL.length)],trail:[]});this.peak=Math.max(this.peak,this.balls.length)}
 target(){const a=this.blocks.filter(b=>b.active&&b.k!=='wall');if(!a.length)return [270,150];const mid=a.filter(b=>b.y>350);if(mid.length){const b=mid.reduce((p,q)=>q.y>p.y?q:p);return [b.x+b.w/2,b.y+10]}const gold=a.filter(b=>b.k==='gold');if(gold.length){const b=gold.reduce((p,q)=>Math.abs(q.x+8-this.px)<Math.abs(p.x+8-this.px)?q:p);return [b.x+8+18*this.random()-9,b.y+20]}const b=a.reduce((p,q)=>q.y-.45*Math.abs(q.x+8-this.px)>p.y-.45*Math.abs(p.x+8-this.px)?q:p);return [b.x+8,b.y+15]}
 serve(initial=false){this.serves++;this.lastserve=this.t;if(initial)this.px=this.aim=270;const v=(initial?780:870)*this.speed,[tx,ty]=initial?this.stage.initialTarget:this.target();const a=Math.atan2(tx-this.px,PY-15-ty);this.add(this.px,PY-11,Math.sin(a)*v,-Math.cos(a)*v)}
 // Change direction at a collision only, not during free flight. Keep the speed and the reflected signs.
 nudgeHorizontal(b){const speed=Math.hypot(b.vx,b.vy);if(!speed||Math.abs(b.vy)>=0.18*speed)return;const vertical=0.22+0.18*this.random(),signY=Math.sign(b.vy)||(this.random()<.5?-1:1);b.vy=signY*speed*vertical;b.vx=(Math.sign(b.vx)||1)*speed*Math.sqrt(1-vertical*vertical)}
 bump(b,ox,oy,k){const {x,y,w,h}=k,ds=[Math.abs(b.x-(x-RAD)),Math.abs(b.x-(x+w+RAD)),Math.abs(b.y-(y-RAD)),Math.abs(b.y-(y+h+RAD))];let axis;
 if(oy>=y+h+RAD&&b.vy<0)axis=3;else if(oy<=y-RAD&&b.vy>0)axis=2;else if(ox<=x-RAD&&b.vx>0)axis=0;else if(ox>=x+w+RAD&&b.vx<0)axis=1;else axis=ds.indexOf(Math.min(...ds));
 if(axis===0){b.x=x-RAD-.02;b.vx=-Math.abs(b.vx)}else if(axis===1){b.x=x+w+RAD+.02;b.vx=Math.abs(b.vx)}else if(axis===2){b.y=y-RAD-.02;b.vy=-Math.abs(b.vy)}else{b.y=y+h+RAD+.02;b.vy=Math.abs(b.vy)}this.nudgeHorizontal(b)}
 tick(draw=true){if(this.clear!==null)return;this.t+=DT;this.px=clamp(this.px+clamp(this.aim-this.px,-960*DT,960*DT),L+PW/2,R-PW/2);const spawned=[],live=[];
 for(const b of this.balls){const ox=b.x,oy=b.y;if(draw&&Math.floor(this.t*160)%2===0){b.trail.unshift([ox,oy]);if(b.trail.length>5)b.trail.pop()}b.x+=b.vx*DT;b.y+=b.vy*DT;
 if(b.x<L+RAD){b.x=L+RAD;b.vx=Math.abs(b.vx);this.nudgeHorizontal(b)}if(b.x>R-RAD){b.x=R-RAD;b.vx=-Math.abs(b.vx);this.nudgeHorizontal(b)}if(b.y<T+RAD){b.y=T+RAD;b.vy=Math.abs(b.vy);this.nudgeHorizontal(b)}
 if(b.vy>0&&oy<=PY-RAD&&b.y>=PY-RAD&&Math.abs(b.x-this.px)<=PW/2+RAD){const p=clamp((b.x-this.px)/(PW/2),-1,1),v=clamp(Math.hypot(b.vx,b.vy)*1.025,780*this.speed,1370*this.speed);let a=p*1.05;if(Math.abs(a)<.07)a=this.random()>.5?.07:-.07;b.vx=Math.sin(a)*v;b.vy=-Math.cos(a)*v;b.y=PY-RAD-.01}
 if(b.y>B+RAD+10){this.lost++;continue}
 for(const k of this.blocks){if(!k.active||b.x+RAD<k.x||b.x-RAD>k.x+k.w||b.y+RAD<k.y||b.y-RAD>k.y+k.h)continue;
 this.bump(b,ox,oy,k);if(k.k==='wall')break;k.active=false;this.chain++;if(k.k==='gold')this.gold++;else this.regular++;if(draw)this.parts.push({x:k.x+k.w/2,y:k.y+k.h/2,t:this.t,c:k.k==='gold'?'#ffd36a':k.c,k:k.k});
 if(k.k==='gold'){const count=k.y>350?24:20;for(let i=0;i<count;i++){const a=2*Math.PI*(i+.12*this.random())/count,v=(900+480*this.random())*this.speed;spawned.push([k.x+k.w/2,k.y+k.h/2,Math.cos(a)*v,Math.sin(a)*v])}}break}
 live.push(b)}
 this.balls=live;for(const x of spawned.slice(0,Math.max(0,80-live.length)))this.add(...x);if(!this.balls.length&&this.t-this.lastserve>.4)this.serve();if(this.chain===this.stage.count)this.clear=this.t;if(draw)this.parts=this.parts.filter(p=>this.t-p.t<.6)}
 get elapsedMs(){return Math.round((this.clear??this.t)*1000)}
 get score(){return points(this.regular,this.gold,this.clear!==null,this.elapsedMs)}
 result(){return {week:this.stage.week,round:this.stage.round,regular:this.regular,gold:this.gold,clear:this.clear!==null,elapsedMs:this.elapsedMs,score:this.score}}
}
