export const NODES = Object.freeze({SW:{x:130,y:590},W:{x:130,y:360},NW:{x:130,y:130},N:{x:360,y:130},NE:{x:590,y:130},E:{x:590,y:360},SE:{x:590,y:590},S:{x:360,y:590}});
export const LEVELS = [
  {title:'公司就在对面',subtitle:'先保住奶茶，再谈上班。',destination:'西北 · 未来科技',route:['SW','W','NW'],side:['W','W'],end:'公司入口：请走另一侧。',brief:'按住 E 或「看导航」确认路线。沿西侧斑马线向北，绿灯起步，到安全岛可以歇一歇。'},
  {title:'请在街角右转',subtitle:'前方是未来科技，还是未来烤鸡？',destination:'东北 · 未来科技正门',route:['SW','W','NW','N','NE'],side:['W','W','N','N'],end:'恭喜抵达。您的工位在另外一栋。',brief:'先向北，再向东。转弯骑手和研究导航的骑手加入路口，停在安全区再确认下一步。'},
  {title:'重新规划人生',subtitle:'步行三十米，心理八万里。',destination:'东南 · 公司打卡处',route:['SW','W','NW','N','NE','E','SE'],side:['W','W','N','N','E','E'],end:'打卡机温馨提示：今天居家办公。',brief:'南侧施工，按导航绕行三边。注意叠罗汉和传送门的地面预告，安全岛永远安全。'}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mod=(n,m)=>((n%m)+m)%m;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function isSafe(p){
  if((p.x<=215||p.x>=505)&&(p.y<=215||p.y>=505)) return true;
  return ['W','N','E','S'].some(n=>distance(p,NODES[n])<=29);
}
export function signalAt(time,side){
  const phase=mod(time+({W:0,N:4,E:8,S:0}[side]||0),14);
  return {green:phase<8,countdown:Math.max(1,Math.ceil(phase<8?8-phase:14-phase))};
}
export function corridorAt(p){
  if(p.x>=86&&p.x<=174&&p.y>=210&&p.y<=510) return 'W';
  if(p.x>=546&&p.x<=634&&p.y>=210&&p.y<=510) return 'E';
  if(p.y>=86&&p.y<=174&&p.x>=210&&p.x<=510) return 'N';
  if(p.y>=546&&p.y<=634&&p.x>=210&&p.x<=510) return 'S';
  return null;
}
function polyline(points,travel){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=distance(a,b);
    if(travel<=len)return {x:a.x+(b.x-a.x)*travel/len,y:a.y+(b.y-a.y)*travel/len,angle:Math.atan2(b.y-a.y,b.x-a.x)};
    travel-=len;
  }
  return null;
}
export function trafficAt(time,level,side='W'){
  const vehicles=[];
  const lanes=[{axis:'x',lane:267,dir:1},{axis:'x',lane:451,dir:-1},
    {axis:'y',lane:267,dir:-1},{axis:'y',lane:451,dir:1}];
  if(level>0) lanes.push({axis:'x',lane:310,dir:1},{axis:'y',lane:310,dir:-1});
  const speed=level===0?105:level===1?121:139;
  const period=level===0?10.4:level===1?9.8:9.2;
  lanes.forEach((lane,i)=>{
    const count=level===0?1:2;
    for(let j=0;j<count;j++){
      const age=mod(time-i*.68-j*1.35,period),travel=age*speed;
      if(travel>900) continue;
      const axisPosition=lane.dir>0?-90+travel:810-travel;
      vehicles.push({x:lane.axis==='x'?axisPosition:lane.lane,y:lane.axis==='y'?axisPosition:lane.lane,
        angle:lane.axis==='x'?(lane.dir>0?0:Math.PI):(lane.dir>0?Math.PI/2:-Math.PI/2),color:(i+j)%2?'orange':'yellow',type:'straight'});
    }
  });
  if(level>0){
    const age=mod(time-2,12.5),p=polyline([{x:-90,y:285},{x:330,y:285},{x:400,y:255},{x:432,y:180},{x:432,y:-90}],age*122);
    if(p)vehicles.push({...p,type:'turn',color:'orange'});
    const age2=mod(time-4,14),stopStart=2.65,stopEnd=4.15;
    const x=age2<stopStart?810-age2*110:age2<=stopEnd?518:518-(age2-stopEnd)*110;
    if(x>=-90)vehicles.push({x,y:415,angle:Math.PI,type:'lost',color:'yellow',stopped:age2>=stopStart&&age2<=stopEnd,starting:age2>stopEnd-1&&age2<=stopEnd});
  }
  let event=null;
  if(level===2){
    const cycle=Math.floor(time/12),phase=time%12;
    const type=side==='W'?'stack':side==='N'?'portal':cycle%2?'portal':'stack';
    if(phase>=2&&phase<9){
      const age=phase-2;
      const start=side==='N'?{x:285,y:42,angle:Math.PI/2}:side==='E'?{x:678,y:285,angle:Math.PI}:{x:42,y:285,angle:0};
      const position=travel=>({x:start.x+Math.cos(start.angle)*travel,y:start.y+Math.sin(start.angle)*travel,angle:start.angle});
      event={type,t:age,...start,warning:age<1.2};
      if(type==='stack'){
        const travel=(age-1.2)*150;
        if(age>=1.2&&travel<750)vehicles.push({...position(travel),type:'stack',color:'yellow'});
      }else{
        for(let i=0;i<4;i++){
          const a=age-1.2-i*.45;
          if(a>=0&&a<4.2)vehicles.push({...position(a*160),type:'portal',color:i%2?'orange':'yellow'});
        }
      }
    }
  }
  return {vehicles,event};
}
export class Game {
  constructor(level=0){this.reset(level);this.s.mode='ready';}
  reset(level=0){
    const data=LEVELS[clamp(level,0,2)];
    this.s={mode:'playing',level:clamp(level,0,2),progress:0,time:0,worldTime:0,elapsed:0,hp:3,collisions:0,errors:0,ruleErrors:{route:0,signal:0,boundary:0},lookTime:0,looking:false,reducedMotion:false,
      player:{...NODES.SW,angle:-Math.PI/2,invulnerable:0},effect:null,event:null,vehicles:[],segment:null,entered:false,dashCooldown:0,dashRemaining:0,dashVector:{x:0,y:-1},seenEffects:new Set(),notice:'按导航走西侧斑马线，向北过街。',noticeTime:4,stars:0};
    this.route=data.route;this.sync();return this.s;
  }
  get state(){return this.s;}
  sync(){
    const s=this.s,data=LEVELS[s.level],index=Math.min(s.progress,data.side.length-1);
    const from=NODES[data.route[index]],to=NODES[data.route[index+1]],side=data.side[index];
    s.segment={from,to,side,axis:from.x===to.x?'y':'x',...signalAt(s.worldTime,side)};
    const flow=trafficAt(s.worldTime,s.level,side);s.vehicles=flow.vehicles;s.event=flow.event;
  }
  pause(){if(this.s.mode==='paused')this.s.mode=this.beforePause||'playing';else if(['playing','effect'].includes(this.s.mode)){this.beforePause=this.s.mode;this.s.mode='paused';this.s.looking=false;}}
  setLooking(value){this.s.looking=!!value&&this.s.mode==='playing';if(this.s.looking)this.s.dashRemaining=0;}
  skipEffect(){if(this.s.mode==='effect'&&this.s.effect.t>=.35&&this.s.effect.skippable)this.finishEffect();}
  say(message,duration=3){this.s.notice=message;this.s.noticeTime=duration;}
  rule(type,message){
    const s=this.s;s.errors++;s.ruleErrors[type]++;s.looking=false;s.mode='effect';s.entered=false;s.dashRemaining=0;
    s.effect={kind:'rule',t:0,duration:.55,x:s.player.x,y:s.player.y,message,skippable:false};
    this.say(message,3);
  }
  hit(vehicle){
    const s=this.s;if(s.player.invulnerable>0||s.mode!=='playing')return;
    s.hp--;s.collisions++;s.mode='effect';s.looking=false;s.dashRemaining=0;
    const kind=s.hp===0?'hit3':['turn','stack','portal'].includes(vehicle.type)?'hit2':'hit1';
    s.effect={kind,t:0,duration:kind==='hit3'?2.4:kind==='hit2'?1.3:.9,x:s.player.x,y:s.player.y,message:kind==='hit3'?'您已偏离地球。':'正在重新规划人生……',skippable:s.seenEffects.has(kind)};
    s.seenEffects.add(kind);this.say(s.effect.message,3);
  }
  finishEffect(){
    const s=this.s;if(!s.effect)return;
    const ruleMessage=s.effect.kind==='rule'?s.effect.message:null;
    if(s.hp<=0){s.mode='lost';s.effect=null;return;}
    s.player={...NODES[this.route[s.progress]],angle:s.player.angle,invulnerable:1.5};
    s.mode='playing';s.effect=null;s.entered=false;s.looking=false;s.dashRemaining=0;
    this.say(ruleMessage?ruleMessage+' 已回安全点。':'已回到安全点 · 奶茶还剩 '+s.hp+' 格',ruleMessage?4:2.5);this.sync();
  }
  update(dt,input={}){
    const s=this.s;dt=clamp(dt,0,.05);
    if(s.mode==='paused')return;
    s.time+=dt;
    if(s.mode==='effect'){
      s.effect.t+=dt;if(s.effect.t>=s.effect.duration)this.finishEffect();return;
    }
    if(s.mode!=='playing')return;
    s.worldTime+=dt;s.elapsed+=dt;s.noticeTime=Math.max(0,s.noticeTime-dt);
    s.player.invulnerable=Math.max(0,s.player.invulnerable-dt);s.dashCooldown=Math.max(0,s.dashCooldown-dt);
    this.sync();
    if(s.looking){s.lookTime+=dt;this.checkHit();return;}
    let dx=input.x||0,dy=input.y||0,len=Math.hypot(dx,dy);
    if(len>1){dx/=len;dy/=len;len=1;}
    if(len>.1)s.player.angle=Math.atan2(dy,dx);
    if(input.dash&&s.dashCooldown<=0){
      s.dashRemaining=.18;s.dashCooldown=2.5;
      s.dashVector={x:len>.1?dx/len:Math.cos(s.player.angle),y:len>.1?dy/len:Math.sin(s.player.angle)};
    }
    let speed=112;
    if(s.dashRemaining>0){dx=s.dashVector.x;dy=s.dashVector.y;speed=260;s.dashRemaining=Math.max(0,s.dashRemaining-dt);}
    // Small substeps prevent dashes from skipping a signal, stripe boundary, or vehicle.
    const steps=Math.max(1,Math.ceil(speed*dt/4));
    for(let i=0;i<steps;i++){
      const p={x:clamp(s.player.x+dx*speed*dt/steps,24,696),y:clamp(s.player.y+dy*speed*dt/steps,24,696)};
      if(!isSafe(p)){
        const corridor=corridorAt(p);
        if(corridor!==s.segment.side){
          this.rule(corridor?'route':'boundary',corridor?'走错斑马线啦，请跟着导航走。':'请走斑马线，奶茶不接受抄近路。');return;
        }
        const axis=s.segment.axis,coord=p[axis];
        if(coord<Math.min(s.segment.from[axis],s.segment.to[axis])-29||coord>Math.max(s.segment.from[axis],s.segment.to[axis])+29){
          this.rule('route','先到导航标记的安全点，再过下一段。');return;
        }
        if(!s.entered){
          if(!s.segment.green){this.rule('signal','红灯起步！被巨型夹子夹回来了。');return;}
          s.entered=true;
        }
      }
      s.player.x=p.x;s.player.y=p.y;
      if(this.checkHit())return;
      if(distance(p,s.segment.to)<=24&&s.entered){
        s.progress++;s.entered=false;
        if(s.progress>=LEVELS[s.level].side.length){
          s.mode='won';s.stars=s.collisions===0&&s.errors===0?3:s.collisions<=1&&s.errors<=1?2:1;
          s.looking=false;this.say(LEVELS[s.level].end,8);return;
        }
        this.say(s.progress%2?'安全岛已保存 · 可以看导航':'已到街角 · 看看下一步方向',2.8);this.sync();
      } else if(distance(p,s.segment.from)<=29) s.entered=false;
    }
  }
  checkHit(){
    const s=this.s;if(s.player.invulnerable>0||isSafe(s.player))return false;
    for(const v of s.vehicles){if(distance(v,s.player)<25){this.hit(v);return true;}}
    return false;
  }
}
