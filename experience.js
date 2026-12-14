// Synthesized audio: no downloads, copyrighted recordings, or runtime dependencies.
export const midi=n=>440*2**((n-69)/12);
export function cuePlan(kind){
  const tone=(freq,to,duration,volume,delay=0,type='triangle')=>({freq,to,duration,volume,delay,type});
  if(kind==='red')return[tone(440,440,.09,.18),tone(330,330,.11,.16,.13)];
  if(kind==='countdown')return[tone(1050,900,.09,.21)];
  if(kind==='urgent')return[tone(1450,1200,.09,.26),tone(1450,1200,.09,.23,.14)];
  if(kind==='dash')return[tone(330,1300,.13,.10)];
  if(kind==='checkpoint')return[tone(659,659,.12,.11),tone(880,880,.18,.10,.1)];
  if(kind==='win')return[72,76,79,84].map((n,i)=>tone(midi(n),midi(n),.26,.15,i*.12));
  if(kind==='rule')return[tone(280,140,.19,.22,0,'square'),tone(190,130,.16,.13,.19)];
  if(kind==='late')return[392,311,247,196,147].map((f,i)=>tone(f,f*.88,.25,.17,i*.14,'sawtooth'));
  if(['hit1','hit2','hit3'].includes(kind)){
    const plan=[tone(190,35,.28,.38,0,'sine'),{type:'noise',duration:.16,volume:.25,delay:0},
      ...[196,246.94,293.66].map(f=>tone(f,f*.8,.23,.11,.035,'sawtooth')),
      tone(1600,95,.19,.20,.14,'square'),tone(350,1750,.43,.20,.25,'sine')];
    if(kind==='hit2')plan.push(tone(1150,120,.48,.20,.65,'triangle'));
    else if(kind==='hit3')plan.push(...[880,1175,1568,2093].map((f,i)=>tone(f,f*1.08,.15,.13,.65+i*.13)),tone(135,32,.40,.28,1.55,'sine'));
    else plan.push(tone(860,180,.24,.16,.62));
    return plan;
  }
  return[];
}

export class AudioDirector{
  constructor({contextFactory,enabled=true,music=true}={}){
    this.factory=contextFactory||(()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)());
    this.enabled=enabled;this.musicEnabled=music;this.lastError=null;this.ctx=null;this.voices=new Set();this.events=[];this.reset();
  }
  reset(){this.nextNoteAt=null;this.beat=0;this.musicWasActive=false;this.lastRed=null;this.counted=new Set();this.duckUntil=0;}
  unlock(){
    if(!this.enabled)return;
    try{
      if(!this.ctx||this.ctx.state==='closed'){
        const c=this.ctx=this.factory();this.master=c.createGain();this.master.gain.value=.72;
        this.bgm=c.createGain();this.fx=c.createGain();this.bgm.gain.value=.65;this.fx.gain.value=.85;
        this.bgm.connect(this.master);this.fx.connect(this.master);
        if(c.createDynamicsCompressor){const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=6;comp.attack.value=.006;comp.release.value=.18;this.master.connect(comp);comp.connect(c.destination);}
        else this.master.connect(c.destination);
      }
      this.lastError=null;
      if(['suspended','interrupted'].includes(this.ctx.state))this.ctx.resume()?.catch?.(error=>{this.lastError=error?.message||'需要再次点击开启音乐';});
    }catch(error){this.lastError=error?.message||'无法启动声音';this.ctx=null;}
  }
  setEnabled(value){this.enabled=!!value;if(this.master)this.master.gain.value=this.enabled?.72:0;if(!this.enabled){this.stopVoices();this.nextNoteAt=null;}else this.unlock();}
  setMusic(value){this.musicEnabled=!!value;this.nextNoteAt=null;if(this.bgm)this.bgm.gain.value=value?.65:0;}
  stopVoices(){for(const voice of this.voices){try{voice.stop();}catch{}}this.voices.clear();}
  schedule(spec,channel='fx',absoluteTime=null){
    const c=this.ctx;if(!this.enabled||!c||c.state!=='running')return;
    const when=absoluteTime??c.currentTime+(spec.delay||0),end=when+spec.duration;
    const gain=c.createGain();gain.gain.setValueAtTime(.0001,when);gain.gain.linearRampToValueAtTime(spec.volume,when+.006);gain.gain.exponentialRampToValueAtTime(.0001,end);
    gain.connect(channel==='bgm'?this.bgm:this.fx);let voice;
    if(spec.type==='noise'){
      if(!this.noiseBuffer){this.noiseBuffer=c.createBuffer(1,c.sampleRate,c.sampleRate);const samples=this.noiseBuffer.getChannelData(0);let seed=83;for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=seed/2147483648-1;}}
      voice=c.createBufferSource();voice.buffer=this.noiseBuffer;
    }else{
      voice=c.createOscillator();voice.type=spec.type||'triangle';voice.frequency.setValueAtTime(Math.max(25,spec.freq),when);
      if(spec.to&&spec.to!==spec.freq)voice.frequency.exponentialRampToValueAtTime(Math.max(25,spec.to),end);
    }
    voice.connect(gain);voice.onended=()=>{this.voices.delete(voice);try{voice.disconnect();gain.disconnect();}catch{}};
    this.voices.add(voice);voice.start(when);voice.stop(end+.01);
  }
  cue(kind){
    if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
    this.events.push(kind);if(this.events.length>60)this.events.shift();
    if(kind.startsWith('hit'))this.duckUntil=this.ctx.currentTime+1.2;
    for(const spec of cuePlan(kind))this.schedule(spec);
  }
  update(s,learning=false){
    const c=this.ctx;if(!c||c.state!=='running'||!this.enabled)return;
    const active=s.mode==='playing'&&!learning,musicActive=['ready','playing'].includes(s.mode);
    const urgent=s.remaining>0&&s.remaining<=10;
    const duck=s.mode==='effect'||c.currentTime<this.duckUntil||urgent||learning;
    this.bgm.gain.setTargetAtTime(this.musicEnabled?(musicActive?(learning?.35:duck?.22:.65):0):0,c.currentTime,.05);
    if(musicActive&&this.musicEnabled){
      if(!this.musicWasActive||this.nextNoteAt===null||this.nextNoteAt<c.currentTime-.2)this.nextNoteAt=c.currentTime+.035;
      const pulse=60/112/2;
      while(this.nextNoteAt<c.currentTime+.18){this.musicStep(this.beat++,this.nextNoteAt);this.nextNoteAt+=pulse;}
    }else this.nextNoteAt=null;
    this.musicWasActive=musicActive;
    if(!learning&&['playing','effect'].includes(s.mode)&&urgent){const second=Math.ceil(s.remaining);if(!this.counted.has(second)){this.counted.add(second);this.cue(second<=3?'urgent':'countdown');}}
    if(active&&s.segment?.kind==='cross'&&!s.segment.green&&!s.entered){
      const key=`${s.level}:${s.progress}:${Math.floor(s.worldTime/14)}`;
      if(key!==this.lastRed){this.lastRed=key;this.cue('red');}
    }
  }
  musicStep(beat,when){
    const notes=[72,76,79,76,74,0,72,0,69,72,76,72,71,0,69,0,65,69,72,69,67,0,65,0,67,71,74,76,74,71,67,0];
    const roots=[48,45,41,43],root=roots[Math.floor((beat%32)/8)],melody=notes[beat%32];
    if(melody)this.schedule({freq:midi(melody),duration:.19,volume:.12,type:'triangle'},'bgm',when);
    if(beat%2===0)this.schedule({freq:midi(root+(beat%4?7:0)),duration:.21,volume:.13,type:'triangle'},'bgm',when);
    if(beat%4===0)this.schedule({freq:105,to:42,duration:.12,volume:.11,type:'sine'},'bgm',when);
    if(beat%4===2)this.schedule({type:'noise',duration:.045,volume:.027},'bgm',when);
  }
}

export const GUIDE_CONTENT={
  move:{title:'先等绿灯，再顺着箭头走',copy:'用 WASD／方向键或左侧摇杆移动。按箭头沿斑马线走；红灯等结束，变绿后再进入马路。',targets:['signal-label','board-wrap']},
  dash:{title:'空隙来了，可以冲刺！',copy:'按空格或右侧「冲刺」短距离加速，冷却 2.5 秒。冲刺不无敌，别直接冲向外卖箱。',targets:['dash-btn']},
  navigation:{title:'公司在哪，问问导航',copy:'按住 E 或「看导航」放大路线。看地图时你会停下，车辆和时间不会；最好站在安全区看。',targets:['look-btn','nav']},
  island:{title:'安全岛是你的存档点',copy:'到这里会保存已经走对的路线。下一段仍需绿灯起步；被撞飞也会回到最近的安全点。',targets:['board-wrap']},
  red:{title:'红灯先等等，奶茶不着急',copy:'等红灯倒计时结束、变成绿灯，再迈进斑马线。已经在绿灯时起步的这一段，可以继续走完。',targets:['signal-label']},
  car:{title:'第二关，小汽车也来了',copy:'车身比电动车长，车头过去不代表车尾过去。看清整辆车，等空隙再过街。',targets:['board-wrap']},
  lane:{title:'闪灯、虚线箭头：准备变道',copy:'看到骑手旁的虚线箭头，就给它即将进入的车道留出空间。第二关开始不能只背车流。',targets:['board-wrap']},
  boost:{title:'感叹号：它要突然加速了！',copy:'头顶出现「!」的电动车可能马上提速。别贴着车头抢空隙，停在安全点再观察。',targets:['board-wrap']}
};
export class EducationDirector{
  constructor(seen=[]){this.seen=new Set(seen);this.active=null;this.lastDismissed=-10;}
  begin(){this.active=null;this.lastDismissed=-10;}
  dismiss(elapsed=0){if(!this.active)return;this.seen.add(this.active.id);this.active=null;this.lastDismissed=elapsed;}
  reset(){this.seen.clear();this.begin();}
  show(id){this.active={id,...GUIDE_CONTENT[id]};return this.active;}
  update(s,{safe=true}={}){
    if(s.level>1||['ready','won','lost','late'].includes(s.mode)){this.active=null;return null;}
    if(this.active)return this.active;
    if(s.mode!=='playing')return null;
    // Intro cards explain existing controls before the clock starts moving.
    if(s.elapsed<.01){for(const id of['move','dash','navigation'])if(!this.seen.has(id))return this.show(id);}
    if(!safe||s.elapsed-this.lastDismissed<1.1)return null;
    if(!this.seen.has('island')&&s.progress===1)return this.show('island');
    if(!this.seen.has('red')&&s.segment?.kind==='cross'&&!s.segment.green&&!s.entered)return this.show('red');
    if(s.level===1){
      const visible=(s.vehicles||[]).filter(v=>v.x>=0&&v.x<=720&&v.y>=0&&v.y<=720);
      if(!this.seen.has('car')&&visible.some(v=>v.type==='car'))return this.show('car');
      if(!this.seen.has('lane')&&visible.some(v=>v.changeWarning||v.changing))return this.show('lane');
      if(!this.seen.has('boost')&&visible.some(v=>v.boostWarning||v.boosting))return this.show('boost');
    }
    return null;
  }
}
