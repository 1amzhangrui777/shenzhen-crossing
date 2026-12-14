import {Game, LEVELS, NODES, isSafe} from './engine.js?v=3.2';
import {render} from './renderer.js?v=3.2';
import {AudioDirector, EducationDirector} from './experience.js?v=3.2';

const $=id=>document.getElementById(id);
const game=new Game(0),ctx=$('game').getContext('2d'),navCtx=$('nav-map').getContext('2d');
let keys=new Set(),joystick={x:0,y:0},dashPending=false,lookPointer=false,lastMode='',lastLooking=false;
let sound=true,musicEnabled=true,reducedMotion=false,store={records:{},sound:true,music:true,reducedMotion:false,educationSeen:[]},lastEffect=null,lastStep=0;
try{
  const saved=localStorage.getItem('sz-crossing-v3');
  if(saved)store={...store,...JSON.parse(saved)};
  else {const previous=JSON.parse(localStorage.getItem('sz-crossing-v2')||'{}');store={...store,...previous,records:{...(previous.records||{})},educationSeen:[]};delete store.records[2];}
  reducedMotion=store.reducedMotion;
}catch{}
// Every page visit starts with audio enabled; mute controls apply to this visit.
store.sound=sound=true;store.music=musicEnabled=true;
function save(){try{localStorage.setItem('sz-crossing-v3',JSON.stringify(store));}catch{}}
function clearInputs(){keys.clear();joystick={x:0,y:0};dashPending=false;lookPointer=false;$('stick').style.transform='translate(0px,0px)';game.setLooking(false);}

const soundtrack=new AudioDirector({enabled:sound,music:musicEnabled});
const lessons=new EducationDirector(Array.isArray(store.educationSeen)?store.educationSeen:[]);
function prepareAudio(){soundtrack.unlock();}
// Try immediately, then recover automatically from autoplay restrictions.
for(const event of ['pointerdown','pointerup','click','keydown'])
  document.addEventListener(event,prepareAudio,{capture:true});
function playCue(kind){soundtrack.cue(kind);}
function syncGuide(s){
  const visible=!!lessons.active&&s.mode==='playing',box=$('guide-bubble');box.hidden=!visible;
  document.body.classList.toggle('learning',visible);
  if(visible&&box.dataset.lesson!==lessons.active.id){
    clearInputs();box.dataset.lesson=lessons.active.id;
    $('guide-title').textContent=lessons.active.title;$('guide-copy').textContent=lessons.active.copy;
    $('guide-done').textContent=['move','dash'].includes(lessons.active.id)?'知道了，下一条':'知道了，继续';
    document.querySelectorAll('.guide-target').forEach(el=>el.classList.remove('guide-target'));
    for(const id of lessons.active.targets)$(id)?.classList.add('guide-target');
  }
  if(!visible){box.dataset.lesson='';document.querySelectorAll('.guide-target').forEach(el=>el.classList.remove('guide-target'));}
}
function dismissGuide(){prepareAudio();lessons.dismiss(game.state.elapsed);store.educationSeen=[...lessons.seen];save();clearInputs();lessons.update(game.state,{safe:isSafe(game.state.player)});syncGuide(game.state);$('game').focus({preventScroll:true});}
$('guide-done').addEventListener('click',dismissGuide);
$('reset-guide-btn').addEventListener('click',()=>{lessons.reset();store.educationSeen=[];save();start(Math.min(game.state.level,1));});

function start(level=game.state.level){
  prepareAudio();game.reset(level);game.state.reducedMotion=reducedMotion;clearInputs();lastMode='';lastEffect=null;lastStep=0;soundtrack.reset();lessons.begin();playCue('checkpoint');
  $('help-panel').hidden=true;updateUI();$('game').focus({preventScroll:true});
}
function togglePause(){
  prepareAudio();
  if(game.state.mode==='ready')return;
  game.pause();clearInputs();lastMode='';updateUI();
}
function primary(){
  const s=game.state;
  if(s.mode==='paused'){prepareAudio();togglePause();return;}
  if(s.mode==='won'&&s.level<2){start(s.level+1);return;}
  start(s.level);
}
function secondary(){
  const s=game.state;
  if(s.mode==='ready'){$('help-panel').hidden=!$('help-panel').hidden;return;}
  if(s.mode==='paused'||s.mode==='won'){start(s.level);return;}
  if(s.mode==='lost'||s.mode==='late'){s.mode='ready';lastMode='';updateUI();}
}
$('primary-btn').addEventListener('click',primary);$('secondary-btn').addEventListener('click',secondary);
$('pause-btn').addEventListener('click',togglePause);
document.querySelectorAll('.level-btn').forEach(button=>button.addEventListener('click',()=>start(Number(button.dataset.level))));
$('sound-btn').addEventListener('click',()=>{sound=!sound;store.sound=sound;soundtrack.setEnabled(sound);save();prepareAudio();updateUI();});
$('music-btn').addEventListener('click',()=>{musicEnabled=!musicEnabled;store.music=musicEnabled;soundtrack.setMusic(musicEnabled);save();prepareAudio();updateUI();});
$('motion-btn').addEventListener('click',()=>{reducedMotion=!reducedMotion;game.state.reducedMotion=reducedMotion;store.reducedMotion=reducedMotion;save();updateUI();});
document.addEventListener('keydown',e=>{
  if(['Enter','Space'].includes(e.code)&&e.target.closest?.('button,a,input,select,textarea'))return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(lessons.active&&game.state.mode==='playing'){if(['Enter','Space','Escape'].includes(e.code)){e.preventDefault();dismissGuide();}return;}
  if(e.code==='Escape'||e.code==='KeyP'){togglePause();return;}
  const s=game.state;
  if(s.mode==='effect'){game.skipEffect();return;}
  if(e.code==='Enter'&&(s.mode!=='playing')){primary();return;}
  if(e.code==='Space'&&s.mode==='ready'){primary();return;}
  if(e.code==='KeyR'&&['playing','lost','won','late'].includes(s.mode)){start();return;}
  if(s.mode!=='playing')return;
  prepareAudio();
  keys.add(e.code);if(e.code==='Space')dashPending=true;
});
document.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyE')releaseLook();});
function releaseLook(){
  lookPointer=false;game.setLooking(false);
  for(const key of ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'])keys.delete(key);
  joystick={x:0,y:0};$('stick').style.transform='translate(0px,0px)';
}
$('look-btn').addEventListener('pointerdown',e=>{e.preventDefault();if(game.state.mode!=='playing')return;lookPointer=true;e.currentTarget.setPointerCapture(e.pointerId);prepareAudio();});
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('look-btn').addEventListener(name,releaseLook);
$('dash-btn').addEventListener('pointerdown',e=>{e.preventDefault();prepareAudio();dashPending=true;});
$('dash-btn').addEventListener('click',e=>{if(e.detail===0){prepareAudio();dashPending=true;}});
$('look-btn').addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();lookPointer=true;}});
$('look-btn').addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();releaseLook();}});
$('game').addEventListener('pointerdown',()=>{if(game.state.mode==='effect')game.skipEffect();});
let joystickPointer=null;
function moveJoystick(e){
  if(e.pointerId!==joystickPointer)return;
  const r=$('joystick').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
  const radius=r.width*.33,len=Math.hypot(dx,dy),k=len>radius?radius/len:1;
  joystick={x:dx*k/radius,y:dy*k/radius};if(len<radius*.12)joystick={x:0,y:0};
  $('stick').style.transform=`translate(${dx*k}px,${dy*k}px)`;
}
$('joystick').addEventListener('pointerdown',e=>{e.preventDefault();if(game.state.mode!=='playing')return;joystickPointer=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);moveJoystick(e);prepareAudio();});
$('joystick').addEventListener('pointermove',moveJoystick);
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(name,()=>{joystickPointer=null;joystick={x:0,y:0};$('stick').style.transform='translate(0px,0px)';});
window.addEventListener('blur',()=>{if(['playing','effect'].includes(game.state.mode)){game.pause();clearInputs();lastMode='';updateUI();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['playing','effect'].includes(game.state.mode)){game.pause();clearInputs();lastMode='';updateUI();}});

const formatTime=t=>`${Math.floor(t/60).toString().padStart(2,'0')}:${Math.floor(t%60).toString().padStart(2,'0')}`;
function updateUI(){
  const s=game.state,data=LEVELS[s.level],seg=s.segment;
  $('level-title').textContent=data.title;
  $('progress-label').textContent=`路线 ${Math.min(s.progress,data.side.length)}/${data.side.length}`;
  $('timer').textContent=formatTime(Math.ceil(s.remaining??data.deadline??30));
  $('timer').classList.toggle('urgent',(s.remaining??30)<=10);
  $('timer').classList.toggle('last-three',s.remaining>0&&s.remaining<=3);
  $('timer').setAttribute('aria-label',`距离迟到还有 ${Math.ceil(s.remaining??30)} 秒`);
  $('milk').innerHTML=Array.from({length:s.maxHp||3},(_,i)=>`<span class="milk-cup ${i<s.hp?'full':'empty'}" aria-hidden="true">${i<s.hp?'🧋':'·'}</span>`).join('');
  $('milk').setAttribute('aria-label',`奶茶完整度 ${s.hp} 格，共${s.maxHp||3}格`);
  document.querySelector('.hud-milk .hud-caption').textContent=s.level===2?'一撞就下班':'奶茶完整度';
  $('signal-label').textContent=seg.kind==='walk'?'沿人行道前往下个路口':`${seg.green?'绿灯可起步':'红灯请稍等'} · ${seg.countdown}s`;
  $('signal-label').classList.toggle('is-red',seg.kind!=='walk'&&!seg.green);
  const direction=seg.to.x>seg.from.x?'向东':seg.to.x<seg.from.x?'向西':seg.to.y>seg.from.y?'向南':'向北';
  $('nav-step').textContent=s.mode==='won'?'已到达正确目的地':seg.instruction||`${direction}过街 · ${s.progress%2===0?'先到安全岛':'再到对面街角'}`;
  $('nav-destination').textContent=`终点：${data.destination}`;
  $('nav-context').textContent=s.activeJunction?`${s.activeJunction.id} · ${s.activeJunction.name}`:'下一步';
  $('scene-label').textContent=s.level===2?`深圳 · ${s.activeJunction?.name||'六路口通勤地狱'}`:'深圳 · 上班高峰';
  const message=s.noticeTime>0?s.notice:s.event?.warning?(s.event.type==='portal'?'前方传送门开启，注意路面箭头。':'检测到立体配送，请给叠罗汉让个位。'):s.level>0?'变道看闪灯，加速看感叹号；小汽车也会穿过斑马线。':'30 秒内按导航到公司，迟到就要听老板训话。';
  $('toast').textContent=message===data.brief&&s.level===2?'6 个路口 · 25 段路线 · 85 秒 · 单命挑战，撞一次就下班。':message;
  $('toast').title=message;
  $('toast').classList.toggle('impact',s.mode==='effect');
  $('dash-fill').style.transform=`scaleX(${1-s.dashCooldown/2.5})`;
  $('dash-btn').classList.toggle('cooling',s.dashCooldown>0);
  $('dash-btn').setAttribute('aria-label',s.dashCooldown>0?'冲刺冷却中':'冲刺');
  $('sound-btn').textContent=sound?'声音 开':'声音 关';$('sound-btn').setAttribute('aria-pressed',String(sound));
  const musicWaiting=sound&&musicEnabled&&soundtrack.ctx?.state!=='running';
  $('music-btn').textContent=!sound||!musicEnabled?'音乐 关':musicWaiting?'音乐 待播放':'音乐 开';
  $('music-btn').title=musicWaiting?'音乐已默认开启，轻点页面任意位置即可播放':'单独切换背景音乐';$('music-btn').disabled=!sound;$('music-btn').setAttribute('aria-pressed',String(musicEnabled&&sound));
  $('motion-btn').textContent=reducedMotion?'低动态 开':'低动态 关';$('motion-btn').setAttribute('aria-pressed',String(reducedMotion));
  document.body.classList.toggle('looking',s.looking);
  document.body.classList.toggle('in-game',s.mode==='playing'||s.mode==='effect');
  document.body.classList.toggle('low-motion',reducedMotion);
  document.querySelectorAll('.level-btn').forEach((button,i)=>{button.disabled=false;button.classList.toggle('active',i===s.level);button.setAttribute('aria-pressed',String(i===s.level));const record=store.records?.[i];button.title=record?`最佳 ${record.stars} 星 · ${formatTime(record.time)}`:'试玩关卡，可直接选择';});
  $('pause-btn').disabled=['ready','won','lost','late'].includes(s.mode);
  $('overlay').classList.toggle('late',s.mode==='late');
  document.querySelector('.board-badge').hidden=s.mode==='late';
  if(s.mode!==lastMode){
    const previous=lastMode;lastMode=s.mode;
    if(s.mode==='effect'){clearInputs();playCue(s.effect.kind);lastEffect=s.effect;}
    if(s.mode==='playing'&&previous==='effect')clearInputs();
    const visible=['ready','won','lost','late','paused'].includes(s.mode);$('overlay').hidden=!visible;
    if(visible){
      clearInputs();$('help-panel').hidden=true;$('overlay-stats').textContent='';
      document.querySelector('.cover-art').hidden=s.mode!=='ready';
      $('secondary-btn').hidden=false;
      if(s.mode==='ready'){
        $('overlay-kicker').textContent='路口生存课 v3 · 声音已就位';$('overlay-title').textContent='迟到就别解释。';
        $('overlay-copy').textContent=`第 ${s.level+1} 关限时 ${data.deadline??30} 秒。${s.level===2?'六个路口，只有一格奶茶。撞一次就下班，85 秒内必须到公司。':'一边看导航，一边躲车，按正确路线到公司。'}`;
        $('primary-btn').textContent='开始赶打卡';$('secondary-btn').textContent='怎么玩';
      }else if(s.mode==='paused'){
        $('overlay-kicker').textContent='先喘口气';$('overlay-title').textContent='路口已暂停';$('overlay-copy').textContent='奶茶、红绿灯和骑手都在等你。按 Esc 或点下面继续。';
        $('primary-btn').textContent='继续过马路';$('secondary-btn').textContent='重玩本关';
      }else if(s.mode==='won'){
        playCue('win');$('overlay-kicker').textContent='成功抵达 · '+['','一星通关','二星通关','奶茶守恒定律'][s.stars];
        $('overlay-title').textContent=s.level===2?'今天居家办公。':'居然走到了。';$('overlay-copy').textContent=data.end;
        $('overlay-stats').textContent=`${'★'.repeat(s.stars)}${'☆'.repeat(3-s.stars)}　剩 ${Math.ceil(s.remaining)} 秒　碰撞 ${s.collisions}　走错 ${s.errors}`;
        $('primary-btn').textContent=s.level<2?'挑战下一关':'再来一场人生';$('secondary-btn').textContent='重玩本关';
        const old=store.records?.[s.level];store.records??={};
        store.records[s.level]={stars:Math.max(old?.stars||0,s.stars),time:Math.min(old?.time??Infinity,s.elapsed)};save();
      }else if(s.mode==='late'){
        playCue('late');$('overlay-kicker').textContent=`${data.deadline} 秒已耗尽 · 老板已上线`;
        $('overlay-title').textContent='迟到了，解释一下？';$('overlay-copy').textContent='导航没迟到，奶茶没迟到，只有你迟到了。';
        $('overlay-stats').textContent=`路线 ${s.progress}/${data.side.length}　撞飞 ${s.collisions} 次　老板耐心 0`;
        $('primary-btn').textContent='重新赶打卡';$('secondary-btn').textContent='回到开始';
      }else{
        $('overlay-kicker').textContent='奶茶完整度归零';$('overlay-title').textContent='您已偏离地球。';$('overlay-copy').textContent='人还在路上，奶茶已先行到达。下一次，先看导航再看命。';
        $('overlay-stats').textContent=`${formatTime(s.elapsed)}　已完成 ${s.progress}/${data.side.length} 段　撞飞 ${s.collisions} 次`;
        $('primary-btn').textContent='再过一次';$('secondary-btn').textContent='回到开始';
      }
    }
  }
}
function drawNavigation(){
  const s=game.state,c=navCtx,w=220,data=LEVELS[s.level];
  const width=data.width||720,height=data.height||720,scale=Math.min(180/width,174/height);
  const offsetX=(w-width*scale)/2,offsetY=(w-height*scale)/2;
  const pos=p=>({x:offsetX+p.x*scale,y:offsetY+p.y*scale});
  c.clearRect(0,0,w,w);c.fillStyle='#e9efdf';c.fillRect(0,0,w,w);
  const junctions=data.junctions||[{id:'A',ox:0,oy:0,name:'深圳路口'}];
  c.fillStyle='#c9d4c2';
  for(const j of junctions){
    const a=pos({x:j.ox+215,y:j.oy}),b=pos({x:j.ox,y:j.oy+215});
    c.fillRect(a.x,a.y,290*scale,720*scale);c.fillRect(b.x,b.y,720*scale,290*scale);
  }
  c.lineCap='round';c.lineJoin='round';
  data.route.slice(1).forEach((node,i)=>{
    const a=pos(NODES[data.route[i]]),b=pos(NODES[node]);
    c.strokeStyle=i<s.progress?'#6d9f85':i===s.progress?'#ed7c43':'#173e31';c.lineWidth=s.level===2?3:5;
    c.setLineDash(i<s.progress?[]:s.level===2?[3,3]:[6,6]);
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  });c.setLineDash([]);
  for(const j of junctions){
    const p=pos({x:j.ox+360,y:j.oy+360});c.fillStyle='#5e7967';c.font='bold 10px sans-serif';c.textAlign='center';c.fillText(j.id,p.x,p.y+3);
  }
  const next=pos(s.segment.to);c.strokeStyle='#ed7c43';c.lineWidth=2;c.beginPath();c.arc(next.x,next.y,5,0,Math.PI*2);c.stroke();
  const end=pos(NODES[data.route.at(-1)]);c.fillStyle='#173e31';c.fillRect(end.x-4,end.y-4,8,8);
  c.font='bold 11px sans-serif';c.textAlign='center';c.fillText('公司',end.x,Math.max(16,end.y-9));
  if(s.level===2&&s.camera){
    const a=pos(s.camera);c.save();c.setLineDash([3,4]);c.strokeStyle='#8b9c83';c.lineWidth=1;c.strokeRect(a.x,a.y,720*scale,720*scale);c.restore();
  }
  const p=pos(s.player);c.fillStyle='#f47743';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,5,0,Math.PI*2);c.fill();c.stroke();
  c.save();c.translate(p.x,p.y);c.rotate(s.player.angle);c.fillStyle='#173e31';c.beginPath();c.moveTo(10,0);c.lineTo(5,-3);c.lineTo(5,3);c.closePath();c.fill();c.restore();
  c.textAlign='left';c.fillStyle='#537361';c.font='bold 11px sans-serif';c.fillText('N 北',10,16);
  c.font='10px sans-serif';c.textAlign='center';c.fillText(s.level===2?'六路口全图 · 橙色为下一段':'按导航顺序，绿灯起步',110,210);
}
let last=performance.now(),hud=0;
function frame(now){
  const dt=Math.min((now-last)/1000,.05);last=now;
  const s=game.state;
  const looking=lookPointer||keys.has('KeyE');
  if(lastLooking&&!looking)releaseLook();lastLooking=looking;game.setLooking(looking);
  const x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joystick.x;
  const y=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joystick.y;
  const dash=dashPending;dashPending=false;
  if(dash&&s.mode==='playing'&&s.dashCooldown<=0&&!s.looking)playCue('dash');
  lessons.update(s,{safe:isSafe(s.player)});
  if(!lessons.active)game.update(dt,{x,y,dash});
  else if(s.mode==='paused')game.update(dt);
  lessons.update(s,{safe:isSafe(s.player)});syncGuide(s);s.reducedMotion=reducedMotion;
  if(s.progress!==lastStep){if(s.progress>lastStep&&s.mode!=='won')playCue('checkpoint');lastStep=s.progress;}
  if(s.mode!==lastMode)updateUI();
  hud+=dt;if(hud>.08){hud=0;updateUI();drawNavigation();}
  render(ctx,s);soundtrack.update(s,!!lessons.active&&s.mode==='playing');requestAnimationFrame(frame);
}
prepareAudio();updateUI();drawNavigation();requestAnimationFrame(frame);
