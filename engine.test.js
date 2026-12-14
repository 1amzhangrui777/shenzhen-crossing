import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, LEVELS, NODES, signalAt, isSafe, trafficAt, distance} from './engine.js';
import {createHash} from 'node:crypto';
import {AudioDirector,EducationDirector,cuePlan} from './experience.js';

const DT=1/60, EPS=1e-7;
function isolated(level=0,seed=2718){
  const game=new Game(level);game.reset(level,seed);
  const sync=game.sync.bind(game);
  game.sync=()=>{sync();game.s.vehicles=[];};game.sync();return game;
}
function run(game,seconds,input={}){for(let t=0;t<seconds-EPS;t+=DT)game.update(Math.min(DT,seconds-t),input);}
function place(game,x,y,time=0){Object.assign(game.s.player,{x,y,invulnerable:0});game.s.worldTime=time;game.sync();}
function remaining(game,value){game.s.elapsed=game.s.deadline-value;game.s.remaining=value;}
// Timed gameplay and failure scenes.
test('first level gives exactly 30 seconds and every level expires into the boss scene',()=>{
  assert.equal(LEVELS[0].deadline,30);
  for(let level=0;level<3;level++){
    const g=isolated(level);assert.equal(g.s.remaining,g.s.deadline);
    run(g,g.s.deadline-.05);assert.equal(g.s.mode,'playing');assert.ok(g.s.remaining>0);
    run(g,.1);assert.equal(g.s.mode,'late');assert.equal(g.s.remaining,0);
    assert.equal(g.s.looking,false);assert.ok(g.s.bossQuote.length>3);
    assert.equal(g.s.progress,0);
  }
});
test('checking navigation stops the character but consumes the deadline',()=>{
  const g=isolated(1),before={...g.s.player};g.setLooking(true);run(g,.6,{x:1,y:-1,dash:true});
  assert.equal(g.s.player.x,before.x);assert.equal(g.s.player.y,before.y);
  assert.ok(Math.abs(g.s.elapsed-.6)<EPS);assert.ok(Math.abs(g.s.remaining-(g.s.deadline-.6))<EPS);
  assert.ok(g.s.worldTime>.59);assert.ok(g.s.lookTime>.59);assert.equal(g.s.dashCooldown,0);
});
test('impact animations consume time while physics stays frozen',()=>{
  const g=isolated(1);g.hit({type:'car'});const before={world:g.s.worldTime,remaining:g.s.remaining};
  run(g,.4);assert.equal(g.s.mode,'effect');assert.equal(g.s.worldTime,before.world);
  assert.ok(Math.abs(g.s.remaining-(before.remaining-.4))<EPS);
});
test('pausing freezes playing and impact countdowns, then resumes the same state',()=>{
  for(const impact of [false,true]){
    const g=isolated();if(impact)g.hit({type:'straight'});run(g,.1);g.pause();
    const before=structuredClone(g.s);run(g,3);
    for(const key of ['time','elapsed','remaining','worldTime'])assert.equal(g.s[key],before[key]);
    assert.deepEqual(g.s.effect,before.effect);g.pause();assert.equal(g.s.mode,impact?'effect':'playing');
    run(g,.1);assert.ok(g.s.remaining<before.remaining);
  }
});
test('timeout during impact interrupts recovery and cannot become a win',()=>{
  const g=isolated(1);remaining(g,.2);g.hit({type:'turn'});run(g,.25);
  assert.equal(g.s.mode,'late');assert.equal(g.s.remaining,0);assert.equal(g.s.effect,null);assert.equal(g.s.progress,0);
});
test('skipping a repeated animation charges the same time as watching it',()=>{
  function impacted(){const g=isolated();g.s.seenEffects.add('hit1');g.hit({type:'straight'});return g;}
  const full=impacted(),skip=impacted();run(full,.9);run(skip,.36);skip.skipEffect();
  for(const key of ['hp','collisions','errors','progress','entered','mode'])assert.equal(skip.s[key],full.s[key],key);
  for(const key of ['worldTime','elapsed','remaining'])assert.ok(Math.abs(skip.s[key]-full.s[key])<DT+.001,key);
  assert.deepEqual(skip.s.player,full.s.player);
});
test('the last legal segment wins before the deadline and remains terminal',()=>{
  const g=isolated();g.s.progress=LEVELS[0].segments.length-1;g.sync();
  place(g,g.s.segment.to.x,g.s.segment.to.y+26,2);g.s.entered=true;remaining(g,.2);
  g.update(.05,{y:-1});assert.equal(g.s.mode,'won');assert.ok(g.s.remaining>0);const r=g.s.remaining;
  run(g,1);assert.equal(g.s.mode,'won');assert.equal(g.s.remaining,r);
});
test('a deadline reached on the final movement frame gives lateness, not victory',()=>{
  const g=isolated();g.s.progress=LEVELS[0].segments.length-1;g.sync();
  place(g,g.s.segment.to.x,g.s.segment.to.y+26,2);g.s.entered=true;remaining(g,.01);
  g.update(.02,{y:-1});assert.equal(g.s.mode,'late');assert.equal(g.s.progress,LEVELS[0].segments.length-1);
});

// Navigation correctness in the expanded city.
test('third level contains six connected intersections and five safe street connectors',()=>{
  const l=LEVELS[2];assert.equal(l.junctions.length,6);assert.equal(new Set(l.junctions.map(j=>j.id)).size,6);
  assert.equal(l.width,2160);assert.equal(l.height,1440);assert.equal(l.segments.length,25);
  assert.equal(l.segments.filter(s=>s.kind==='walk').length,5);
  assert.equal(l.segments.filter(s=>s.kind==='cross').length,20);
  let length=0;
  l.segments.forEach((s,i)=>{assert.ok(isSafe(s.from));assert.ok(isSafe(s.to));length+=distance(s.from,s.to);
    if(i)assert.deepEqual(s.from,l.segments[i-1].to);
    if(s.kind==='walk')for(let a=0;a<=1;a+=.05)assert.ok(isSafe({x:s.from.x+(s.to.x-s.from.x)*a,y:s.from.y+(s.to.y-s.from.y)*a}));
  });
  assert.equal(length,5900);assert.ok(l.segments.at(-1).to.x>720);assert.ok(l.segments.at(-1).to.y>720);
});
test('teleporting to the company cannot bypass uncompleted navigation nodes',()=>{
  const g=isolated(2),end=LEVELS[2].segments.at(-1).to;place(g,end.x,end.y);run(g,.2);
  assert.equal(g.s.progress,0);assert.notEqual(g.s.mode,'won');
});
test('a sidewalk connector completes without requiring a green-light permit',()=>{
  const g=isolated(2),index=LEVELS[2].segments.findIndex(s=>s.kind==='walk');g.s.progress=index;g.sync();
  const s=g.s.segment,dx=Math.sign(s.to.x-s.from.x),dy=Math.sign(s.to.y-s.from.y);
  place(g,s.to.x-dx*26,s.to.y-dy*26,10);g.s.entered=false;
  g.update(.05,{x:dx,y:dy});assert.equal(g.s.progress,index+1);assert.equal(g.s.errors,0);assert.equal(g.s.mode,'playing');
});
test('taking the wrong crosswalk is rejected without damaging milk tea',()=>{
  const g=isolated();place(g,590,506);g.update(.05,{y:-1});
  assert.equal(g.s.mode,'effect');assert.equal(g.s.ruleErrors.route,1);assert.equal(g.s.hp,3);assert.equal(g.s.progress,0);
});
test('bypassing a safety island at the stripe edge cannot skip the checkpoint',()=>{
  const g=isolated();place(g,170,331);g.s.entered=true;g.update(.05,{y:-1});
  assert.equal(g.s.mode,'effect');assert.equal(g.s.ruleErrors.route,1);assert.equal(g.s.progress,0);
});
test('red-light start and a dash through the entry are both rejected',()=>{
  for(const dash of [false,true]){
    const g=isolated();place(g,130,506,9);g.update(.05,{y:-1,dash});
    assert.equal(g.s.ruleErrors.signal,1);assert.equal(g.s.mode,'effect');assert.equal(g.s.hp,3);assert.equal(g.s.entered,false);
  }
});
test('a legal green-light start remains valid after the lamp turns red mid-crossing',()=>{
  const g=isolated();place(g,130,506,7.9);g.update(.05,{y:-1});assert.equal(g.s.entered,true);run(g,1.3,{y:-1});
  assert.equal(g.s.progress,1);assert.equal(g.s.mode,'playing');assert.equal(g.s.errors,0);assert.equal(g.s.segment.green,false);
});
test('dash substeps cannot tunnel through a stripe boundary',()=>{
  const g=isolated();place(g,173,451);g.s.entered=true;g.update(.05,{x:1,dash:true});
  assert.equal(g.s.mode,'effect');assert.equal(g.s.ruleErrors.boundary,1);assert.ok(g.s.player.x<=174);
});
test('impact recovery in level two preserves its checkpoint',()=>{
  const g=isolated(1);g.s.progress=2;g.sync();const checkpoint={...g.s.segment.from};
  place(g,g.s.segment.to.x-50,g.s.segment.to.y,3);g.s.entered=true;g.hit({type:'car'});run(g,1.35);
  assert.equal(g.s.mode,'playing');assert.equal(g.s.progress,2);assert.equal(g.s.player.x,checkpoint.x);assert.equal(g.s.player.y,checkpoint.y);
  assert.equal(g.s.hp,2);assert.equal(g.s.entered,false);assert.ok(g.s.player.invulnerable>1.4);
});
test('camera follows the expanded city and stays inside its world bounds',()=>{
  const g=isolated(2);place(g,2000,1300);g.sync();
  assert.ok(g.s.camera.x>0);assert.ok(g.s.camera.y>0);assert.ok(g.s.camera.x<=g.s.width-720);assert.ok(g.s.camera.y<=g.s.height-720);
});

// Vehicle physics, randomness, and safety readability.
test('level one has no cars; both later levels include them',()=>{
  for(let level=0;level<3;level++){
    let count=0;for(let t=0;t<30;t+=.1)count+=trafficAt(t,level,'W',{seed:23}).vehicles.filter(v=>v.type==='car').length;
    assert.equal(count>0,level>0);
  }
});
test('the same seed reproduces a run while different seeds change later traffic',()=>{
  const sample=seed=>Array.from({length:20},(_,i)=>trafficAt(i*.71,2,'N',{seed}));
  assert.deepEqual(sample(1234),sample(1234));assert.notDeepEqual(sample(1234),sample(4321));
  const g=isolated(2,1234),h=isolated(2,1234);assert.equal(g.s.seed,h.s.seed);assert.deepEqual(g.s.vehicles,h.s.vehicles);
});
test('both later levels show lane changes and sudden acceleration with prior warning',()=>{
  for(const level of [1,2]){
    let changes=0,boosts=0,changeWarnings=0,boostWarnings=0;
    for(let seed=1;seed<=5;seed++)for(let t=0;t<24;t+=.05){
      for(const v of trafficAt(t,level,'W',{seed}).vehicles.filter(v=>v.type!=='car')){
        changes+=!!v.changing;boosts+=!!v.boosting;changeWarnings+=!!v.changeWarning;boostWarnings+=!!v.boostWarning;
      }
    }
    assert.ok(changes>0,`level ${level+1} lane changes`);assert.ok(boosts>0,`level ${level+1} boosts`);
    assert.ok(changeWarnings>0);assert.ok(boostWarnings>0);
  }
});
test('continuous vehicle motion never jumps sideways or teleports on boost activation',()=>{
  for(const level of [1,2]){
    let previous=new Map(),samples=0;
    for(let t=0;t<24;t+=.01){
      const vehicles=trafficAt(t,level,'W',{seed:771}).vehicles;
      const current=new Map(vehicles.map(v=>[v.id,v]));
      for(const [id,v] of current){const p=previous.get(id);if(!p)continue;
        assert.ok(distance(v,p)<8,`${id} jumped ${distance(v,p).toFixed(2)} px in10ms`);samples++;
      }
      previous=current;
    }
    assert.ok(samples>1000);
  }
});
test('oriented car collision uses its length and width rather than a small bike circle',()=>{
  for(const angle of [0,Math.PI/2]){
    const g=isolated(1);place(g,130,451);g.s.entered=true;
    g.s.vehicles=[{x:130+Math.cos(angle)*35,y:451+Math.sin(angle)*35,angle,type:'car',length:58,width:30}];
    assert.equal(g.checkHit(),true);assert.equal(g.s.hp,2);assert.equal(g.s.effect.kind,'hit2');
    const h=isolated(1);place(h,130,451);h.s.entered=true;
    h.s.vehicles=[{x:130-Math.sin(angle)*35,y:451+Math.cos(angle)*35,angle,type:'car',length:58,width:30}];
    assert.equal(h.checkHit(),false);assert.equal(h.s.hp,3);
  }
});
test('overlapping vehicles can only remove one milk-tea unit per collision frame',()=>{
  const g=isolated();place(g,130,450);g.s.entered=true;
  const sync=g.sync.bind(g);g.sync=()=>{sync();g.s.vehicles=[{x:130,y:450,type:'stack'},{x:130,y:450,type:'car',angle:0,length:58,width:30}];};
  g.update(.016);assert.equal(g.s.hp,2);assert.equal(g.s.collisions,1);assert.equal(g.s.effect.kind,'hit2');
});
test('last milk-tea hit ends in the cosmic loss scene when the deadline has not expired',()=>{
  const g=isolated();g.s.hp=1;g.hit({type:'straight'});assert.equal(g.s.effect.kind,'hit3');run(g,2.5);
  assert.equal(g.s.mode,'lost');assert.equal(g.s.hp,0);assert.ok(g.s.remaining>27);
});
test('looking at a map on the road still permits vehicle collisions',()=>{
  const g=isolated();place(g,130,450);g.s.entered=true;
  const sync=g.sync.bind(g);g.sync=()=>{sync();g.s.vehicles=[{x:130,y:450,type:'straight'}];};
  g.setLooking(true);g.update(.016,{x:1});assert.equal(g.s.hp,2);assert.equal(g.s.mode,'effect');assert.equal(g.s.looking,false);
});
test('normal, changing and event traffic never physically intrudes into safe islands',()=>{
  const localIslands=['W','N','E','S'].map(key=>NODES[key]);
  for(let level=0;level<3;level++)for(const side of ['W','N','E','S'])for(let t=0;t<28;t+=.08){
    for(const v of trafficAt(t,level,side,{seed:73}).vehicles)for(const p of localIslands){
      if(v.type==='car'){
        const dx=p.x-v.x,dy=p.y-v.y,a=v.angle||0,x=dx*Math.cos(a)+dy*Math.sin(a),y=-dx*Math.sin(a)+dy*Math.cos(a);
        const clearance=Math.hypot(Math.max(0,Math.abs(x)-(v.length||58)/2),Math.max(0,Math.abs(y)-(v.width||30)/2));
        assert.ok(clearance>=29,`car footprint enters island at ${t.toFixed(2)}`);
      }else assert.ok(distance(v,p)>=47,`${v.type} enters island at${t.toFixed(2)}`);
    }
  }
});

test('ordinary traffic does not jump when navigation switches to another junction',()=>{
  const g=new Game(2,771);g.reset(2,771);g.s.progress=1;g.s.worldTime=6.25;g.sync();
  const before=new Map(g.s.vehicles.filter(v=>!['stack','portal'].includes(v.type)).map(v=>[v.id,{x:v.x,y:v.y}]));
  g.s.progress=2;g.sync();let shared=0;
  for(const v of g.s.vehicles){if(!before.has(v.id))continue;assert.ok(distance(v,before.get(v.id))<EPS,`${v.id} changedpositionwithoutsimulationtime`);shared++;}
  assert.ok(shared>20);
});
test('lane-change and boost warnings precede the actual maneuver by a readable interval',()=>{
  for(const level of [1,2]){
    const observed=new Map();let checkedChange=0,checkedBoost=0;
    for(let t=0;t<32;t+=.02)for(const v of trafficAt(t,level,'N',{seed:143}).vehicles){
      if(v.type==='car')continue;assert.equal(typeof v.id,'string');
      let row=observed.get(v.id);if(!row){row={};observed.set(v.id,row);}
      if(v.changeWarning&&row.changeWarning===undefined)row.changeWarning=t;
      if(v.boostWarning&&row.boostWarning===undefined)row.boostWarning=t;
      if(v.changing&&row.change===undefined){row.change=t;if(row.changeWarning!==undefined){assert.ok(t-row.changeWarning>=(level===1?.58:.43));checkedChange++;}}
      if(v.boosting&&row.boost===undefined){row.boost=t;if(row.boostWarning!==undefined){assert.ok(t-row.boostWarning>=(level===1?.58:.43));checkedBoost++;}}
    }
    assert.ok(checkedChange>=2);assert.ok(checkedBoost>=2);
  }
});

test('an expert can legally finish all six intersections before the 85-second single-life deadline',t=>{
  // A real input replay found by searching departures and stripe positions.
  // It keeps collision physics, all traffic, signals and the clock enabled.
  const plan=[
    [0,true,0],[0,true,20],[0,true,0],[.75,true,0],[.25,true,0],
    [.75,true,0],[0,true,0],[0,true,0],[0,true,0],[.25,true,0],
    [0,true,0],[0,true,0],[0,true,0],[.5,true,0],[.5,true,20],
    [0,true,0],[7.25,true,0],[.25,true,0],[.5,true,0],[0,true,0],
    [0,true,0],[0,true,0],[.25,false,-20],[0,true,0],[0,true,0]
  ];
  const step=1/45,g=new Game(2);g.reset(2,1234);
  for(let segment=0;segment<plan.length;segment++){
    const [delay,dash,offset]=plan[segment];
    for(let elapsed=0;elapsed<delay-EPS;elapsed+=step)g.update(Math.min(step,delay-elapsed));
    for(let frame=0;frame<700&&g.s.mode==='playing'&&g.s.progress===segment;frame++){
      const s=g.s,target={...s.segment.to};
      if(s.segment.kind==='cross')target[s.segment.axis==='x'?'y':'x']+=offset;
      let dx=target.x-s.player.x,dy=target.y-s.player.y,len=Math.hypot(dx,dy);
      if(len<1){dx=s.segment.to.x-s.player.x;dy=s.segment.to.y-s.player.y;len=Math.hypot(dx,dy)||1;}
      const x=dx/len,y=dy/len,next={x:s.player.x+x*112*step,y:s.player.y+y*112*step};
      // The expert approaches the curb during red, and avoids last-second entry.
      const usableGreen=s.segment.green&&s.segment.countdown>1;
      if(s.segment.kind==='cross'&&!s.entered&&!usableGreen&&!isSafe(next)){g.update(step);continue;}
      g.update(step,{x,y,dash:dash&&s.dashCooldown<=0&&!(s.segment.kind==='cross'&&!s.entered&&!usableGreen)});
    }
    assert.equal(g.s.progress,segment+1,`blocked at route segment ${segment+1}`);
  }
  assert.equal(g.s.mode,'won');assert.equal(g.s.hp,1);assert.equal(g.s.errors,0);
  assert.equal(g.s.collisions,0);assert.ok(g.s.elapsed<85);assert.ok(g.s.remaining>0);
  t.diagnostic(`Six-intersection expert replay: ${g.s.elapsed.toFixed(2)}s, ${g.s.remaining.toFixed(2)}s remaining, zero collisions or route errors.`);
});

test('the first two levels retain their V2 traffic, timing and three-hit allowance',()=>{
  const expected=['f45447fac78355bedb43613b02a857ac53e3b2e2979e2c79d2ba31b4a4633d42','6be480fa79254be31929f5f3a13c6b5d73c140057c0a48ba0c2b22b2c98f161a'];
  for(const level of[0,1]){
    const frames=[];for(const seed of[1,42,1234])for(let t=0;t<28;t+=.25)for(const side of['W','N'])frames.push(trafficAt(t,level,side,{seed}));
    assert.equal(createHash('sha256').update(JSON.stringify(frames)).digest('hex'),expected[level]);
    const g=isolated(level);assert.equal(g.s.maxHp,3);assert.equal(g.s.hp,3);assert.equal(g.s.deadline,[30,45][level]);
    g.hit({type:'straight'});run(g,1);assert.equal(g.s.mode,'playing');assert.equal(g.s.hp,2);
  }
});
test('third level is single-life and any hit is terminal while route corrections keep its checkpoint',()=>{
  const g=isolated(2);assert.equal(g.s.deadline,85);assert.equal(g.s.hp,1);assert.equal(g.s.maxHp,1);
  g.s.progress=8;g.sync();g.rule('route','走错路');run(g,.6);assert.equal(g.s.mode,'playing');assert.equal(g.s.progress,8);assert.equal(g.s.hp,1);
  g.s.player.invulnerable=0;g.hit({type:'car'});assert.equal(g.s.effect.kind,'hit3');run(g,2.5);assert.equal(g.s.mode,'lost');assert.equal(g.s.hp,0);
});

test('intro lessons explain controls once and are not shown in the hard level',()=>{
  const lessons=new EducationDirector(),g=isolated();
  for(const id of['move','dash','navigation']){assert.equal(lessons.update(g.s).id,id);lessons.dismiss(0);}
  assert.equal(lessons.update(g.s),null);lessons.begin();assert.equal(lessons.update(g.s),null);
  const returning=new EducationDirector([...lessons.seen]);assert.equal(returning.update(g.s),null);
  g.s.level=2;g.s.progress=1;g.s.elapsed=2;assert.equal(new EducationDirector().update(g.s),null);
});
test('new vehicle lessons are contextual, safe to read and not repeated on retry',()=>{
  const lessons=new EducationDirector(['move','dash','navigation','island','red']),g=isolated(1);g.s.elapsed=2;
  g.s.vehicles=[{type:'car',x:300,y:300}];assert.equal(lessons.update(g.s,{safe:false}),null);
  assert.equal(lessons.update(g.s,{safe:true}).id,'car');lessons.dismiss(2);
  g.s.elapsed=3.2;g.s.vehicles=[{type:'straight',x:300,y:300,changeWarning:true}];assert.equal(lessons.update(g.s).id,'lane');lessons.dismiss(3.2);
  g.s.elapsed=4.4;g.s.vehicles=[{type:'straight',x:300,y:300,boostWarning:true}];assert.equal(lessons.update(g.s).id,'boost');lessons.dismiss(4.4);
  lessons.begin();g.s.elapsed=6;assert.equal(lessons.update(g.s),null);
});

function mockContext(){
  const params=()=>({value:0,setValueAtTime(v){assert.ok(Number.isFinite(v));},linearRampToValueAtTime(v){assert.ok(Number.isFinite(v));},exponentialRampToValueAtTime(v){assert.ok(Number.isFinite(v)&&v>0);},setTargetAtTime(v){assert.ok(Number.isFinite(v));}});
  const c={state:'running',currentTime:0,sampleRate:1000,destination:{},scheduled:[],resume(){this.state='running';return Promise.resolve();}};
  c.createGain=()=>({gain:params(),connect(){},disconnect(){}});
  const voice=()=>{const v={frequency:params(),connect(){},disconnect(){},start(t){assert.ok(Number.isFinite(t));c.scheduled.push({v,t});},stop(){}};return v;};
  c.createOscillator=voice;c.createBufferSource=voice;c.createBuffer=()=>({getChannelData:()=>new Float32Array(1000)});
  return c;
}
function soundState(){return{mode:'playing',level:0,progress:0,worldTime:0,remaining:25,entered:false,segment:{kind:'cross',green:true}};}
test('BGM loops after a user unlock and can be muted independently of effects',()=>{
  const c=mockContext();let created=0;const audio=new AudioDirector({contextFactory:()=>{created++;return c;}}),s=soundState();
  assert.equal(created,0);audio.unlock();assert.equal(created,1);
  for(let i=0;i<180;i++){c.currentTime=i/30;audio.update(s);}
  assert.ok(c.scheduled.length>35);audio.setMusic(false);const before=c.scheduled.length;c.currentTime+=1;audio.update(s);assert.equal(c.scheduled.length,before);
  audio.cue('red');assert.equal(c.scheduled.length,before+2);
  audio.setEnabled(false);audio.cue('hit3');c.currentTime+=1;audio.update(s);assert.equal(c.scheduled.length,before+2);
});
test('red signal sounds once per phase and the final ten seconds tick once each',()=>{
  const c=mockContext(),audio=new AudioDirector({contextFactory:()=>c,music:false}),s=soundState();audio.unlock();
  s.segment.green=false;s.worldTime=9;for(let i=0;i<30;i++)audio.update(s);assert.equal(audio.events.filter(e=>e==='red').length,1);
  s.mode='paused';audio.update(s);s.mode='playing';audio.update(s);assert.equal(audio.events.filter(e=>e==='red').length,1);
  s.segment.green=true;
  for(let second=10;second>=1;second--){s.remaining=second-.02;for(let frame=0;frame<20;frame++)audio.update(s);}
  assert.equal(audio.events.filter(e=>e==='countdown').length,7);assert.equal(audio.events.filter(e=>e==='urgent').length,3);
});
test('lessons suppress countdown alarms and impact audio has a valid dramatic layered score',()=>{
  const c=mockContext(),audio=new AudioDirector({contextFactory:()=>c}),s=soundState();audio.unlock();s.remaining=5;audio.update(s,true);assert.deepEqual(audio.events,[]);
  for(const kind of['hit1','hit2','hit3']){
    const plan=cuePlan(kind);assert.ok(plan.length>=7);assert.ok(plan.some(n=>n.type==='noise'));assert.ok(plan.some(n=>n.to>n.freq));assert.ok(plan.some(n=>n.to<n.freq));
    const count=c.scheduled.length;audio.cue(kind);assert.equal(c.scheduled.length-count,plan.length);
  }
});

test('the start screen plays BGM after an explicit unlock, without starting the game',()=>{
  const c=mockContext(),audio=new AudioDirector({contextFactory:()=>c}),s={...soundState(),mode:'ready'};
  audio.update(s);assert.equal(c.scheduled.length,0);
  audio.unlock();audio.update(s);assert.ok(c.scheduled.length>=3);
  assert.equal(s.mode,'ready');assert.deepEqual(audio.events,[]);
});
test('an interrupted audio context can resume, and a closed context is recreated',()=>{
  let created=0;const audio=new AudioDirector({contextFactory:()=>{created++;return mockContext();}});
  audio.unlock();audio.ctx.state='interrupted';audio.unlock();assert.equal(audio.ctx.state,'running');assert.equal(created,1);
  audio.ctx.state='closed';audio.unlock();assert.equal(audio.ctx.state,'running');assert.equal(created,2);
});


test('blocked page-load audio retries on interaction, and manual mute stays muted',async()=>{
  const c=mockContext();c.state='suspended';let allowed=false,attempts=0;
  c.resume=function(){attempts++;if(!allowed)return Promise.reject(new Error('Autoplay blocked'));this.state='running';return Promise.resolve();};
  const audio=new AudioDirector({contextFactory:()=>c}),s={...soundState(),mode:'ready'};
  assert.equal(audio.enabled,true);assert.equal(audio.musicEnabled,true);
  audio.unlock();await Promise.resolve();audio.update(s);
  assert.equal(c.scheduled.length,0);assert.equal(audio.lastError,'Autoplay blocked');
  allowed=true;audio.unlock();audio.update(s);
  assert.equal(c.state,'running');assert.equal(audio.lastError,null);assert.ok(c.scheduled.length>=3);
  audio.setEnabled(false);c.state='suspended';const before=attempts;audio.unlock();
  assert.equal(attempts,before);assert.equal(audio.enabled,false);
});
