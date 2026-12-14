import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, LEVELS, NODES, signalAt, isSafe, trafficAt, distance} from './engine.js';

const DT=1/60;
function isolated(level=0){
  const game=new Game(level);game.reset(level);
  const sync=game.sync.bind(game);
  game.sync=()=>{sync();game.s.vehicles=[];};
  game.sync();return game;
}
function run(game,seconds,input={}){
  for(let t=0;t<seconds-1e-8;t+=DT)game.update(Math.min(DT,seconds-t),input);
}
function place(game,x,y,time=0){Object.assign(game.s.player,{x,y,invulnerable:0});game.s.worldTime=time;game.sync();}

test('all route endpoints are safe and each side has real red and green phases',()=>{
  for(const node of Object.values(NODES))assert.ok(isSafe(node));
  for(const side of ['W','N','E','S']){
    const phases=Array.from({length:14},(_,t)=>signalAt(t,side));
    assert.equal(phases.filter(p=>p.green).length,8);
    assert.ok(phases.every(p=>p.countdown>=1));
  }
});

test('being at a final destination cannot bypass uncompleted route steps',()=>{
  const game=isolated(2);place(game,NODES.SE.x,NODES.SE.y);
  run(game,.2);
  assert.equal(game.s.mode,'playing');assert.equal(game.s.progress,0);
});

test('wrong crosswalk is rejected without damaging milk tea',()=>{
  const game=isolated();place(game,590,506);
  game.update(.05,{y:-1});
  assert.equal(game.s.mode,'effect');assert.equal(game.s.ruleErrors.route,1);
  assert.equal(game.s.hp,3);assert.equal(game.s.progress,0);
});

test('bypassing the current safety island at the stripe edge is rejected',()=>{
  const game=isolated();place(game,170,331);game.s.entered=true;
  game.update(.05,{y:-1});
  assert.equal(game.s.mode,'effect');assert.equal(game.s.ruleErrors.route,1);
  assert.equal(game.s.progress,0);
});

test('red-light entry is rejected, including a dash across the entrance',()=>{
  for(const dash of [false,true]){
    const game=isolated();place(game,130,506,9);
    game.update(.05,{y:-1,dash});
    assert.equal(game.s.ruleErrors.signal,1);assert.equal(game.s.mode,'effect');
    assert.equal(game.s.hp,3);assert.equal(game.s.entered,false);
  }
});

test('green-light permission survives the light turning red mid-crossing',()=>{
  const game=isolated();place(game,130,506,7.9);
  game.update(.05,{y:-1});assert.equal(game.s.entered,true);
  run(game,1.3,{y:-1});
  assert.equal(game.s.progress,1);assert.equal(game.s.mode,'playing');
  assert.equal(game.s.errors,0);assert.equal(game.s.segment.green,false);
});

test('dash cannot tunnel through the crosswalk boundary',()=>{
  const game=isolated();place(game,173,451);game.s.entered=true;
  game.update(.05,{x:1,dash:true});
  assert.equal(game.s.mode,'effect');assert.equal(game.s.ruleErrors.boundary,1);
  assert.ok(game.s.player.x<=174);
});

test('checkpoint recovery keeps completed route steps and revokes current permission',()=>{
  const game=isolated(1);game.s.progress=2;game.sync();
  place(game,280,130,3);game.s.entered=true;
  game.hit({type:'turn'});assert.equal(game.s.effect.kind,'hit2');
  const frozenTime=game.s.worldTime;
  run(game,1.35);
  assert.equal(game.s.mode,'playing');assert.equal(game.s.progress,2);
  assert.equal(game.s.player.x,NODES.NW.x);assert.equal(game.s.player.y,NODES.NW.y);
  assert.equal(game.s.hp,2);assert.equal(game.s.entered,false);
  assert.ok(game.s.player.invulnerable>1.4);assert.ok(game.s.worldTime-frozenTime<.05);
});

test('multiple overlapping vehicles cause exactly one hit',()=>{
  const game=isolated();place(game,130,450);game.s.entered=true;
  const sync=game.sync.bind(game);
  game.sync=()=>{sync();game.s.vehicles=[{x:130,y:450,type:'stack'},{x:130,y:450,type:'straight'}];};
  game.update(.016);
  assert.equal(game.s.hp,2);assert.equal(game.s.collisions,1);
  assert.equal(game.s.effect.kind,'hit2');
});

test('last milk-tea hit plays the cosmic effect and then loses',()=>{
  const game=isolated();game.s.hp=1;game.hit({type:'straight'});
  assert.equal(game.s.effect.kind,'hit3');assert.equal(game.s.hp,0);
  const frozenTime=game.s.worldTime;run(game,2.5);
  assert.equal(game.s.mode,'lost');assert.equal(game.s.progress,0);
  assert.equal(game.s.worldTime,frozenTime);
});

test('a collision on the same tick as checkpoint arrival takes priority',()=>{
  const game=isolated();place(game,130,386);game.s.entered=true;
  // Use the hook because physical safety zones normally make this overlap impossible.
  const checkHit=game.checkHit.bind(game);
  game.checkHit=()=>{game.hit({type:'straight'});return true;};
  game.update(.05,{y:-1});
  assert.equal(game.s.progress,0);assert.equal(game.s.mode,'effect');
  game.checkHit=checkHit;
});

test('looking at navigation stops the player while world and traffic continue',()=>{
  const game=new Game(1);game.reset(1);game.s.worldTime=2;game.sync();
  const before=structuredClone(game.s.player),vehicleX=game.s.vehicles[0].x;
  game.setLooking(true);run(game,.5,{x:1,y:-1,dash:true});
  assert.equal(game.s.player.x,before.x);assert.equal(game.s.player.y,before.y);
  assert.ok(game.s.worldTime>2.49);assert.ok(game.s.lookTime>.49);
  assert.notEqual(game.s.vehicles[0].x,vehicleX);assert.equal(game.s.dashCooldown,0);
});

test('looking on the road still permits vehicle collisions',()=>{
  const game=isolated();place(game,130,450);game.s.entered=true;
  const sync=game.sync.bind(game);
  game.sync=()=>{sync();game.s.vehicles=[{x:130,y:450,type:'straight'}];};
  game.setLooking(true);game.update(.016,{x:1});
  assert.equal(game.s.hp,2);assert.equal(game.s.mode,'effect');assert.equal(game.s.looking,false);
});

test('pause freezes both world and an active impact effect',()=>{
  const game=isolated();game.hit({type:'straight'});run(game,.1);game.pause();
  const before={time:game.s.time,worldTime:game.s.worldTime,effect:game.s.effect.t};
  run(game,1);
  assert.equal(game.s.time,before.time);assert.equal(game.s.worldTime,before.worldTime);
  assert.equal(game.s.effect.t,before.effect);game.pause();
  assert.equal(game.s.mode,'effect');run(game,1);
  assert.equal(game.s.mode,'playing');
});

test('repeated-effect skip has the same gameplay result as full playback',()=>{
  function impacted(){const g=isolated();g.s.seenEffects.add('hit1');g.hit({type:'straight'});return g;}
  const full=impacted(),skip=impacted();
  run(full,.9);run(skip,.36);skip.skipEffect();
  for(const key of ['hp','collisions','errors','progress','entered','mode','worldTime','elapsed'])assert.equal(skip.s[key],full.s[key],key);
  assert.deepEqual(skip.s.player,full.s.player);
});

function copyGame(game){const copy=new Game(game.s.level);copy.s=structuredClone(game.s);copy.route=game.route;return copy;}
function attemptSegment(game,delay){
  const attempt=copyGame(game),start=attempt.s.progress;
  run(attempt,delay);
  for(let tick=0;tick<600&&attempt.s.mode==='playing'&&attempt.s.progress===start;tick++){
    const dx=attempt.s.segment.to.x-attempt.s.player.x,dy=attempt.s.segment.to.y-attempt.s.player.y,len=Math.hypot(dx,dy);
    attempt.update(DT,{x:dx/len,y:dy/len});
  }
  return attempt.s.progress===start+1&&attempt.s.collisions===0&&attempt.s.errors===0?attempt:null;
}

test('each level has a traffic-aware no-hit witness route using ordinary walking',t=>{
  for(let level=0;level<LEVELS.length;level++){
    let game=new Game(level);game.reset(level);const waits=[];
    for(let segment=0;segment<LEVELS[level].side.length;segment++){
      let success=null;
      for(let delay=0;delay<=28&&!success;delay+=.25){success=attemptSegment(game,delay);if(success)waits.push(delay);}
      assert.ok(success,`level ${level+1}, segment ${segment+1} has no straight-walking route within two signal cycles`);
      game=success;
    }
    assert.equal(game.s.mode,'won');assert.equal(game.s.hp,3);assert.equal(game.s.stars,3);
    t.diagnostic(`Level ${level+1}: ${game.s.elapsed.toFixed(2)} sec, safe-node waits ${waits.join(', ')} sec`);
  }
});

test('absurd-event vehicles actually cross the active west, north, and east crosswalk',()=>{
  const expected={W:{point:{x:130,y:285},angle:0},N:{point:{x:285,y:130},angle:Math.PI/2},E:{point:{x:590,y:285},angle:Math.PI}};
  for(const [side,{point,angle}] of Object.entries(expected)){
    let nearest=Infinity;
    for(let time=2;time<24;time+=.025){
      const {vehicles}=trafficAt(time,2,side);
      for(const vehicle of vehicles.filter(v=>v.type==='portal'||v.type==='stack')){
        assert.ok(Math.abs(vehicle.angle-angle)<1e-8,`${side} event heading`);
        nearest=Math.min(nearest,distance(vehicle,point));
      }
    }
    assert.ok(nearest<5,`${side} event must cross its active stripe; closest ${nearest}`);
    const warning=trafficAt(2.1,2,side);
    assert.equal(warning.event.warning,true);
    assert.equal(warning.vehicles.filter(v=>v.type==='portal'||v.type==='stack').length,0);
  }
});

test('normal and absurd vehicle paths keep their footprints outside safe islands',()=>{
  const islands=['W','N','E','S'].map(key=>NODES[key]);
  for(let level=0;level<3;level++){
    for(const side of ['W','N','E']){
      for(let time=0;time<42;time+=.05){
        for(const vehicle of trafficAt(time,level,side).vehicles){
          for(const island of islands){
            // Island radius 29 plus a conservative 18px vehicle footprint.
            assert.ok(distance(vehicle,island)>=47,`${vehicle.type} enters a safety island at ${time.toFixed(2)}s`);
          }
        }
      }
    }
  }
});
