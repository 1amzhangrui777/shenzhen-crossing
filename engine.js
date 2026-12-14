const TILE=720;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mod=(n,m)=>((n%m)+m)%m;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const LOCAL_NODES={SW:{x:130,y:590},W:{x:130,y:360},NW:{x:130,y:130},N:{x:360,y:130},NE:{x:590,y:130},E:{x:590,y:360},SE:{x:590,y:590},S:{x:360,y:590}};
const CITY_JUNCTIONS=[
  {id:'A',name:'城中村路口',ox:0,oy:720,landmark:'阿姨早餐铺',roadName:'打工人路'},
  {id:'B',name:'奶茶街路口',ox:0,oy:0,landmark:'半杯奶茶',roadName:'奶茶街'},
  {id:'C',name:'便利店路口',ox:720,oy:0,landmark:'24小时便利店',roadName:'便利店街'},
  {id:'D',name:'烤鸡巷路口',ox:1440,oy:0,landmark:'未来烤鸡',roadName:'烤鸡巷'},
  {id:'E',name:'地铁口路口',ox:1440,oy:720,landmark:'地铁口煎饼',roadName:'地铁南路'},
  {id:'F',name:'公司园区路口',ox:720,oy:720,landmark:'未来科技打卡处',roadName:'科技园路'}
];
const SINGLE_JUNCTION={id:'J',name:'公司门前路口',ox:0,oy:0,landmark:'未来科技',roadName:'通勤路'};
const nodes={...LOCAL_NODES};
for(const j of CITY_JUNCTIONS)for(const [key,p]of Object.entries(LOCAL_NODES))nodes[`${j.id}_${key}`]={x:p.x+j.ox,y:p.y+j.oy};
export const NODES=Object.freeze(nodes);
const longRoute=['A_SW','A_W','A_NW','B_SW','B_W','B_NW','B_N','B_NE','C_NW','C_N','C_NE','D_NW','D_N','D_NE','D_E','D_SE','E_NE','E_E','E_SE','E_S','E_SW','F_SE','F_S','F_SW','F_W','F_NW'];
function routeSegments(route,junctions){
  return route.slice(1).map((key,i)=>{
    const previous=route[i],from=NODES[previous],to=NODES[key];
    const a=previous.includes('_')?previous.split('_'):['J',previous],b=key.includes('_')?key.split('_'):['J',key];
    const junction=junctions.find(j=>j.id===b[0])||junctions[0],axis=from.x===to.x?'y':'x';
    const kind=a[0]===b[0]?'cross':'walk';
    const side=kind==='walk'?'walk':(LOCAL_NODES[a[1]].x===130&&LOCAL_NODES[b[1]].x===130)?'W':(LOCAL_NODES[a[1]].x===590&&LOCAL_NODES[b[1]].x===590)?'E':(LOCAL_NODES[a[1]].y===130&&LOCAL_NODES[b[1]].y===130)?'N':'S';
    const direction=axis==='x'?(to.x>from.x?'向东':'向西'):(to.y>from.y?'向南':'向北');
    const island=['W','N','E','S'].includes(b[1]);
    return{from,to,fromKey:previous,toKey:key,kind,side,axis,junction,roadName:junction.roadName,instruction:kind==='walk'?`${direction}沿人行道，前往${junction.name}`:`${direction}过街，${island?'先到安全岛':'再到对面街角'}`};
  });
}
export const LEVELS=[
  {title:'公司就在对面',subtitle:'30秒，先保住奶茶。',destination:'西北 · 未来科技',route:['SW','W','NW'],deadline:30,width:720,height:720,junctions:[SINGLE_JUNCTION],end:'公司入口：请走另一侧。',brief:'30秒内沿西侧斑马线向北。绿灯起步，安全岛可以看导航。'},
  {title:'请在街角右转',subtitle:'45秒，骑手开始自由发挥。',destination:'东北 · 未来科技正门',route:['SW','W','NW','N','NE'],deadline:45,width:720,height:720,junctions:[SINGLE_JUNCTION],end:'恭喜抵达。您的工位在另外一栋。',brief:'45秒内先向北，再向东。电动车会变道和加速，还有小汽车；先看预警，再找空隙。'},
  {title:'单命六路口地狱',subtitle:'85秒，一撞就下班。',destination:'科技园路 · 未来科技打卡处',route:longRoute,deadline:85,width:2160,height:1440,junctions:CITY_JUNCTIONS,end:'打卡机温馨提示：今天居家办公。',brief:'85秒内穿过6个相连路口，只有一格奶茶，撞一次就失败。沿导航经过奶茶街、便利店、烤鸡巷和地铁口，最后到公司；第三关是地狱难度。'}
];
for(const level of LEVELS){level.segments=routeSegments(level.route,level.junctions);level.side=level.segments.map(s=>s.side);level.routeLength=level.segments.reduce((sum,s)=>sum+distance(s.from,s.to),0);}
function localPoint(p){return{x:mod(p.x,TILE),y:mod(p.y,TILE)};}
export function isSafe(p){const q=localPoint(p);if((q.x<=215||q.x>=505)&&(q.y<=215||q.y>=505))return true;return['W','N','E','S'].some(n=>distance(q,LOCAL_NODES[n])<=29);}
export function signalAt(time,side,options={}){if(side==='walk')return{green:true,countdown:0};const phase=mod(time+({W:0,N:4,E:8,S:0}[side]||0)+(options.phase||0),14),greenTime=8;return{green:phase<greenTime,countdown:Math.max(1,Math.ceil(phase<greenTime?greenTime-phase:14-phase))};}
export function corridorAt(p){const q=localPoint(p);if(q.x>=86&&q.x<=174&&q.y>=210&&q.y<=510)return'W';if(q.x>=546&&q.x<=634&&q.y>=210&&q.y<=510)return'E';if(q.y>=86&&q.y<=174&&q.x>=210&&q.x<=510)return'N';if(q.y>=546&&q.y<=634&&q.x>=210&&q.x<=510)return'S';return null;}
function hash(seed,id,salt=0){let h=(seed>>>0)^Math.imul(salt+1,0x9e3779b1);for(let i=0;i<id.length;i++){h=Math.imul(h^id.charCodeAt(i),16777619);h^=h>>>13;}h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return((h^(h>>>16))>>>0)/4294967296;}
function polyline(points,travel){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],len=distance(a,b);if(travel<=len)return{x:a.x+(b.x-a.x)*travel/len,y:a.y+(b.y-a.y)*travel/len,angle:Math.atan2(b.y-a.y,b.x-a.x)};travel-=len;}return null;}
function speedProfile(age,baseSpeed,level,seed,id,boostStart=2.1){
  const canBoost=level>0&&hash(seed,id,7)<(level===1?.38:.68),warning=level===1?.7:.5,duration=level===1?.95:1.1,mult=level===1?1.7:2.1;
  const extra=canBoost?baseSpeed*(mult-1)*clamp(age-boostStart,0,duration):0,boosting=canBoost&&age>=boostStart&&age<boostStart+duration;
  return{travel:baseSpeed*age+extra,speed:baseSpeed*(boosting?mult:1),baseSpeed,boostWarning:canBoost&&age>=boostStart-warning&&age<boostStart,boosting,boostAt:boostStart,boostWarningDuration:warning};
}
function laneProfile(age,lane,target,level,seed,id,start=2.6){
  const canChange=level>0&&hash(seed,id,6)<(level===1?.3:.64),warning=level===1?.75:.55,duration=level===1?.85:.65,t=(age-start)/duration,amount=canChange?smooth(t):0;
  return{lane:lane+(target-lane)*amount,laneTarget:target,changeWarning:canChange&&age>=start-warning&&age<start,changing:canChange&&t>=0&&t<1,laneVelocity:canChange&&t>0&&t<1?(target-lane)*6*t*(1-t)/duration:0,changeAt:start,changeWarningDuration:warning};
}
export function trafficAt(time,level,side='W',options={}){
  const seed=(options.seed??1)>>>0,junction=options.junction||SINGLE_JUNCTION,ox=junction.ox||0,oy=junction.oy||0,vehicles=[],prefix=junction.id||'J',period=level===0?10.4:level===1?10.2:9.1;
  const lanes=[{axis:'x',lane:267,dir:1},{axis:'x',lane:451,dir:-1},{axis:'y',lane:267,dir:-1},{axis:'y',lane:451,dir:1}];if(level>0)lanes.push({axis:'x',lane:310,dir:1},{axis:'y',lane:310,dir:-1});
  const global=v=>({...v,x:v.x+ox,y:v.y+oy,ox,oy,junction});
  lanes.forEach((lane,i)=>{for(let j=0;j<(level===2?2:1);j++){
    const phase=i*.68+j*1.35+(level>0?hash(seed,prefix+':phase:'+i)*1.8:0),clock=time-phase,cycle=Math.floor(clock/period),age=mod(clock,period),id=`${prefix}:bike:${i}:${j}:${cycle}`,baseSpeed=level===0?105:level===1?116+hash(seed,id)*12:139+hash(seed,id)*16;
    const motion=speedProfile(age,baseSpeed,level,seed,id,1.65+hash(seed,id,3)*1.25);if(motion.travel>900)continue;
    const target=lane.lane===267?310:lane.lane===310?267:lane.lane===451?408:451,change=laneProfile(age,lane.lane,target,level,seed,id,2.1+hash(seed,id,4)*1.2),position=lane.dir>0?-90+motion.travel:810-motion.travel;
    const vx=lane.axis==='x'?lane.dir*motion.speed:change.laneVelocity,vy=lane.axis==='y'?lane.dir*motion.speed:change.laneVelocity;
    vehicles.push(global({id,x:lane.axis==='x'?position:change.lane,y:lane.axis==='y'?position:change.lane,angle:Math.atan2(vy,vx),color:(i+j)%2?'orange':'yellow',type:'straight',radius:15,laneAxis:lane.axis,...motion,...change}));
  }});
  if(level>0){
    const turnPeriod=12.5,clock=time-2,cycle=Math.floor(clock/turnPeriod),age=mod(clock,turnPeriod),id=`${prefix}:turn:${cycle}`,mirrored=hash(seed,id,2)>.5,mainY=280+hash(seed,id,8)*5,turnX=425+hash(seed,id,9)*12;
    let points=[{x:-90,y:mainY},{x:330,y:mainY},{x:400,y:255},{x:turnX,y:180},{x:turnX,y:-90}];if(mirrored)points=points.map(p=>({x:720-p.x,y:720-p.y}));
    const motion=speedProfile(age,level===1?118:135,level,seed,id,2.4+hash(seed,id,3)*.7),p=polyline(points,motion.travel);
    if(p){const change=laneProfile(age,0,20,level,seed,id,1.5+hash(seed,id,4)*.8),sign=mirrored?-1:1,axis=Math.abs(Math.cos(p.angle))>.7?'x':'y',vx=Math.cos(p.angle)*motion.speed,vy=Math.sin(p.angle)*motion.speed+sign*change.laneVelocity;vehicles.push(global({...p,y:p.y+sign*change.lane,angle:Math.atan2(vy,vx),id,type:'turn',color:'orange',radius:15,laneAxis:axis,...motion,...change,laneTarget:axis==='x'?p.y+sign*20:p.x,turnPath:points.map(q=>({x:q.x+ox,y:q.y+oy}))}));}
    const lostPeriod=14,clock2=time-4,cycle2=Math.floor(clock2/lostPeriod),age2=mod(clock2,lostPeriod),id2=`${prefix}:lost:${cycle2}`,stopStart=2.35+hash(seed,id2,1)*.5,stopDuration=level===1?1.2+hash(seed,id2,2)*.6:.75+hash(seed,id2,2)*.5,stopEnd=stopStart+stopDuration;
    const motion2=speedProfile(age2,110,level,seed,id2,stopEnd+.65),travel=motion2.travel-110*clamp(age2-stopStart,0,stopDuration),change2=laneProfile(age2,415,451,level,seed,id2,1.6+hash(seed,id2,4)*.6),x=810-travel;
    if(x>=-90)vehicles.push(global({id:id2,x,y:change2.lane,angle:Math.PI,type:'lost',color:'yellow',radius:15,laneAxis:'x',...motion2,...change2,speed:age2>=stopStart&&age2<=stopEnd?0:motion2.speed,stopped:age2>=stopStart&&age2<=stopEnd,starting:age2>stopEnd-.8&&age2<=stopEnd}));
    const carLanes=level===1?[{axis:'x',lane:251,dir:1},{axis:'y',lane:469,dir:1}]:[{axis:'x',lane:251,dir:1},{axis:'x',lane:469,dir:-1},{axis:'y',lane:251,dir:-1},{axis:'y',lane:469,dir:1}];
    carLanes.forEach((lane,i)=>{const carPeriod=level===1?13.3:10.8,clock=time-4.8-i*2.1-hash(seed,`${prefix}:carphase:${i}`)*2.2,cycle=Math.floor(clock/carPeriod),age=mod(clock,carPeriod),id=`${prefix}:car:${i}:${cycle}`,speed=level===1?111:138,travel=age*speed;if(travel>940)return;const position=lane.dir>0?-110+travel:830-travel;vehicles.push(global({id,x:lane.axis==='x'?position:lane.lane,y:lane.axis==='y'?position:lane.lane,angle:lane.axis==='x'?(lane.dir>0?0:Math.PI):(lane.dir>0?Math.PI/2:-Math.PI/2),type:'car',color:i%2?'blue':'cream',length:58,width:30,radius:30,speed,baseSpeed:speed,laneAxis:lane.axis}));});
  }
  let event=null;
  if(level===2&&options.includeEvent!==false){const cycle=Math.floor(time/12),phase=mod(time,12),type=side==='W'?'stack':side==='N'?'portal':cycle%2?'portal':'stack';if(phase>=2&&phase<9){
    const age=phase-2,start=side==='N'?{x:285,y:42,angle:Math.PI/2}:side==='E'?{x:678,y:285,angle:Math.PI}:side==='S'?{x:435,y:678,angle:-Math.PI/2}:{x:42,y:285,angle:0},position=travel=>({x:start.x+Math.cos(start.angle)*travel,y:start.y+Math.sin(start.angle)*travel,angle:start.angle});
    event={type,t:age,...start,x:start.x+ox,y:start.y+oy,ox,oy,junction,warning:age<1.2};
    if(type==='stack'){const travel=(age-1.2)*150;if(age>=1.2&&travel<750)vehicles.push(global({...position(travel),id:`${prefix}:stack:${cycle}`,type:'stack',color:'yellow',radius:15,speed:150,baseSpeed:150}));}
    else for(let i=0;i<4;i++){const a=age-1.2-i*.45;if(a>=0&&a<4.2)vehicles.push(global({...position(a*160),id:`${prefix}:portal:${cycle}:${i}`,type:'portal',color:i%2?'orange':'yellow',radius:15,speed:160,baseSpeed:160}));}
  }}return{vehicles,event};
}
export function vehicleHits(vehicle,point,playerRadius=10){if(vehicle.type==='car'){const dx=point.x-vehicle.x,dy=point.y-vehicle.y,c=Math.cos(vehicle.angle||0),s=Math.sin(vehicle.angle||0),x=dx*c+dy*s,y=-dx*s+dy*c,qx=Math.max(Math.abs(x)-(vehicle.length||58)/2,0),qy=Math.max(Math.abs(y)-(vehicle.width||30)/2,0);return qx*qx+qy*qy<playerRadius*playerRadius;}return distance(vehicle,point)<(vehicle.radius||15)+playerRadius;}
function freshSeed(){return(Math.floor(Math.random()*4294967296)^Date.now())>>>0;}
export class Game{
  constructor(level=0,seed){this.reset(level,seed);this.s.mode='ready';}
  reset(level=0,seed){level=clamp(level,0,2);const data=LEVELS[level];this.s={mode:'playing',level,seed:seed===undefined?freshSeed():seed>>>0,progress:0,time:0,worldTime:0,elapsed:0,deadline:data.deadline,remaining:data.deadline,width:data.width,height:data.height,junctions:data.junctions,camera:{x:0,y:0},activeJunction:data.junctions[0],maxHp:level===2?1:3,hp:level===2?1:3,collisions:0,errors:0,ruleErrors:{route:0,signal:0,boundary:0},lookTime:0,looking:false,reducedMotion:false,player:{...NODES[data.route[0]],angle:-Math.PI/2,invulnerable:0,moving:false},effect:null,event:null,vehicles:[],segment:null,entered:false,dashCooldown:0,dashRemaining:0,dashVector:{x:0,y:-1},seenEffects:new Set(),notice:data.brief,noticeTime:5,stars:0,failReason:null,bossQuote:'',visitedJunctions:1};this.beforePause=null;this.route=data.route;this.sync();return this.s;}
  get state(){return this.s;}
  sync(){
    const s=this.s,data=LEVELS[s.level],index=Math.min(s.progress,data.segments.length-1),segment=data.segments[index],j=segment.junction,phase=s.level===2?data.junctions.indexOf(j)*1.1:0;
    s.segment={...segment,...signalAt(s.worldTime,segment.side,{level:s.level,phase})};s.activeJunction=j;s.camera={x:clamp(s.player.x-360,0,data.width-720),y:clamp(s.player.y-360,0,data.height-720)};s.vehicles=[];s.event=null;
    for(const junction of data.junctions){const current=junction.id===j.id,flow=trafficAt(s.worldTime+data.junctions.indexOf(junction)*.63,s.level,current&&segment.kind==='cross'?segment.side:'W',{seed:s.seed,junction,includeEvent:current&&segment.kind==='cross'});s.vehicles.push(...flow.vehicles);if(flow.event)s.event=flow.event;}
    s.visitedJunctions=new Set(data.segments.slice(0,Math.min(s.progress+1,data.segments.length)).map(segment=>segment.junction.id)).size;
  }
  pause(){if(this.s.mode==='paused')this.s.mode=this.beforePause||'playing';else if(['playing','effect'].includes(this.s.mode)){this.beforePause=this.s.mode;this.s.mode='paused';this.s.looking=false;this.s.player.moving=false;}}
  setLooking(value){this.s.looking=!!value&&this.s.mode==='playing';if(this.s.looking){this.s.dashRemaining=0;this.s.player.moving=false;}}
  consumeTime(dt){const s=this.s;s.elapsed=Math.min(s.deadline,s.elapsed+dt);s.remaining=Math.max(0,s.deadline-s.elapsed);if(s.remaining<=1e-8){this.late();return true;}return false;}
  late(){const s=this.s;s.mode='late';s.failReason='timeout';s.remaining=0;s.elapsed=s.deadline;s.effect=null;s.looking=false;s.dashRemaining=0;s.player.moving=false;const quotes=['公司就在对面，你是在绕地球上班吗？','奶茶都到公司了，你人呢？','导航让你重新规划，没让你重新投胎上班！'];s.bossQuote=quotes[s.level];this.say('迟到！老板已开启全屏输出。',99);}
  skipEffect(){const s=this.s;if(s.mode==='effect'&&s.effect.t>=.35&&s.effect.skippable){const debt=Math.max(0,s.effect.duration-s.effect.t);if(!this.consumeTime(debt))this.finishEffect();}}
  say(message,duration=3){this.s.notice=message;this.s.noticeTime=duration;}
  rule(type,message){const s=this.s;s.errors++;s.ruleErrors[type]++;s.looking=false;s.mode='effect';s.entered=false;s.dashRemaining=0;s.player.moving=false;s.effect={kind:'rule',t:0,duration:.55,x:s.player.x,y:s.player.y,message,skippable:false};this.say(message,3);}
  hit(vehicle){const s=this.s;if(s.player.invulnerable>0||s.mode!=='playing')return;s.hp--;s.collisions++;s.mode='effect';s.looking=false;s.dashRemaining=0;s.player.moving=false;const kind=s.hp===0?'hit3':['turn','stack','portal','car'].includes(vehicle.type)?'hit2':'hit1';s.effect={kind,t:0,duration:kind==='hit3'?2.4:kind==='hit2'?1.3:.9,x:s.player.x,y:s.player.y,message:kind==='hit3'?'您已偏离地球。':'正在重新规划人生……',skippable:s.seenEffects.has(kind)};s.seenEffects.add(kind);this.say(s.effect.message,3);}
  finishEffect(){const s=this.s;if(!s.effect)return;const ruleMessage=s.effect.kind==='rule'?s.effect.message:null;if(s.hp<=0){s.mode='lost';s.failReason='collision';s.effect=null;return;}s.player={...NODES[this.route[s.progress]],angle:s.player.angle,invulnerable:1.5,moving:false};s.mode='playing';s.effect=null;s.entered=false;s.looking=false;s.dashRemaining=0;this.say(ruleMessage?ruleMessage+' 已回安全点。':'已回到安全点 · 奶茶还剩 '+s.hp+' 格',ruleMessage?4:2.5);this.sync();}
  update(dt,input={}){
    const s=this.s;dt=clamp(dt,0,.05);if(s.mode==='paused')return;s.time+=dt;if(!['playing','effect'].includes(s.mode))return;if(this.consumeTime(dt))return;
    if(s.mode==='effect'){s.effect.t+=dt;if(s.effect.t>=s.effect.duration)this.finishEffect();return;}
    s.worldTime+=dt;s.noticeTime=Math.max(0,s.noticeTime-dt);s.player.invulnerable=Math.max(0,s.player.invulnerable-dt);s.dashCooldown=Math.max(0,s.dashCooldown-dt);this.sync();
    if(s.looking){s.lookTime+=dt;s.player.moving=false;this.checkHit();return;}
    let dx=input.x||0,dy=input.y||0,len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len;len=1;}if(len>.1)s.player.angle=Math.atan2(dy,dx);
    if(input.dash&&s.dashCooldown<=0){s.dashRemaining=.18;s.dashCooldown=2.5;s.dashVector={x:len>.1?dx/len:Math.cos(s.player.angle),y:len>.1?dy/len:Math.sin(s.player.angle)};}
    let speed=112;if(s.dashRemaining>0){dx=s.dashVector.x;dy=s.dashVector.y;speed=260;s.dashRemaining=Math.max(0,s.dashRemaining-dt);}s.player.moving=Math.hypot(dx,dy)>.1;
    const steps=Math.max(1,Math.ceil(speed*dt/4));for(let i=0;i<steps;i++){
      const p={x:clamp(s.player.x+dx*speed*dt/steps,24,s.width-24),y:clamp(s.player.y+dy*speed*dt/steps,24,s.height-24)},seg=s.segment;
      if(seg.kind==='walk'){
        const axis=seg.axis,other=axis==='x'?'y':'x',along=p[axis],off=Math.abs(p[other]-seg.from[other]);if(!isSafe(p)||off>56||along<Math.min(seg.from[axis],seg.to[axis])-38||along>Math.max(seg.from[axis],seg.to[axis])+38){this.rule('route','沿导航的人行道走，别拐进隔壁街。');return;}
      }else if(!isSafe(p)){
        const sameTile=Math.floor(p.x/720)===Math.floor(seg.junction.ox/720)&&Math.floor(p.y/720)===Math.floor(seg.junction.oy/720),corridor=corridorAt(p);if(!sameTile||corridor!==seg.side){this.rule(corridor?'route':'boundary',corridor?'走错斑马线啦，请跟着导航走。':'请走斑马线，奶茶不接受抄近路。');return;}
        const axis=seg.axis,coord=p[axis];if(coord<Math.min(seg.from[axis],seg.to[axis])-29||coord>Math.max(seg.from[axis],seg.to[axis])+29){this.rule('route','先到导航标记的安全点，再过下一段。');return;}if(!s.entered){if(!seg.green){this.rule('signal','红灯起步！被巨型夹子夹回来了。');return;}s.entered=true;}
      }
      s.player.x=p.x;s.player.y=p.y;if(this.checkHit())return;
      if(distance(p,seg.to)<=24&&(seg.kind==='walk'||s.entered)){
        s.progress++;s.entered=false;if(s.progress>=LEVELS[s.level].segments.length){s.mode='won';s.stars=s.collisions===0&&s.errors===0?3:s.collisions<=1&&s.errors<=1?2:1;s.looking=false;s.player.moving=false;this.say(LEVELS[s.level].end,8);this.sync();return;}
        this.sync();const island=['W','N','E','S'].includes(seg.toKey.split('_').at(-1));this.say(island?'安全岛已保存 · 倒计时还在走':seg.kind==='walk'?`已到${s.segment.junction.name} · 确认导航方向`:'已到街角 · 看看下一步方向',2.8);
      }else if(distance(p,seg.from)<=29)s.entered=false;
    }s.camera={x:clamp(s.player.x-360,0,s.width-720),y:clamp(s.player.y-360,0,s.height-720)};
  }
  checkHit(){const s=this.s;if(s.player.invulnerable>0||isSafe(s.player))return false;for(const v of s.vehicles)if(vehicleHits(v,s.player)){this.hit(v);return true;}return false;}
}
