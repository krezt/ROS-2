// Stage 25AS — strictly client-side audio. No simulation/RNG dependencies.
import { ABILITY_EFFECTS } from './ability-cards.js';

export const AUDIO_DEFAULTS=Object.freeze({muted:false,master:.65,combat:.85,ui:.45,music:.25});
const STORAGE_KEY='ros2-audio-v1'; // migrate old preferences via normalizeAudioSettings
export const MUSIC_TRACKS=Object.freeze({
  draft:Object.freeze([{file:'01_Lanterns_of_the_Vale',seconds:240/7},{file:'03_Moonlit_Sanctuary',seconds:40}]),
  battle:Object.freeze([{file:'02_Ashen_Citadel',seconds:38.4},{file:'04_Embers_of_Resolve',seconds:320/9}])
});
const allMusic=Object.values(MUSIC_TRACKS).flat();
const family=(files,priority,gain=1,variation=.02,limit=2)=>({files,priority,gain,variation,limit});
export const SOUND_BANK=Object.freeze({
  sword:family(['C1_Cloth_and_blade','C2_Weighted_slash','C3_Blade_and_leather'],3,.85,.045),
  blunt:family(['C2_Weighted_slash','C3_Blade_and_leather'],3,.83,.045),
  block:family(['C5_Shield_catch'],4,.88),
  critical:family(['C7_Critical_shock'],8,1,.01,2),
  magic_hit:family(['C9_Preferred_magic_impact'],3,.82),
  fireball:family(['C9_Preferred_magic_impact'],8,.98,.01,1),
  poison_tick:family(['C9_Preferred_magic_impact'],2,.52,.055,1),
  cast:family(['D1_Arcane_touch','D2_Arcane_gesture'],3,.80,.02,1),
  buff:family(['D3_Minor_blessing'],5,.87,.02,1),
  team_buff:family(['D4_Team_protection'],6,.96,.01,1),
  heal:family(['D5_Restorative_touch'],5,.87,.02,1),
  team_heal:family(['D6_Restorative_aura'],6,.96,.01,1),
  debuff:family(['D7_Hex'],6,.85,.02,1),
  control:family(['D8_Binding'],5,.82,.02,1),
  utility:family(['D9_Tactical_touch'],4,.80,.02,1),
  interrupt:family(['D10_Dispel'],6,.82,.02,1),
  revive:family(['D11_Major_resolution'],8,.96,.01,1),
  ui_select:family(['ui_select'],0,.65,.04,1)
});
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function safeStorage(){try{return globalThis.localStorage;}catch{return null;}}
export function normalizeAudioSettings(input={}){
  return {muted:input?.muted===true,...Object.fromEntries(['master','combat','ui','music'].map(k=>[k,typeof input?.[k]==='number'&&Number.isFinite(input[k])?clamp(input[k],0,1):AUDIO_DEFAULTS[k]]))};
}
function readSettings(storage){try{return normalizeAudioSettings(JSON.parse(storage?.getItem(STORAGE_KEY)||'{}'));}catch{return {...AUDIO_DEFAULTS};}}
function defaultContext(){const C=globalThis.AudioContext??globalThis.webkitAudioContext;return C?new C():null;}
const assetURL=name=>new URL('assets/sfx/'+name+'.mp3',import.meta.url);

export class CombatAudio {
  constructor({storage=safeStorage(),contextFactory=defaultContext,fetcher=globalThis.fetch?.bind(globalThis),random=Math.random,maxVoices=8}={}){
    this.storage=storage;this.contextFactory=contextFactory;this.fetcher=fetcher;this.random=random;this.maxVoices=maxVoices;
    this.settings=readSettings(storage);this.bytes=new Map();this.buffers=new Map();this.voices=new Set();this.lastPlayed=new Map();
    this.lastFile=new Map();this.generation=0;this.ctx=null;this.musicSource=null;this.musicMode='draft';this.musicIndex=0;this.decoding=false;this.ready=Promise.resolve();
  }
  preload(){
    if(!this.fetcher)return;
    for(const name of new Set([...Object.values(SOUND_BANK).flatMap(s=>s.files),...allMusic.map(t=>t.file)])){
      if(this.bytes.has(name))continue;
      // Fetch early, decode only after a user gesture creates the audio context.
      this.bytes.set(name,Promise.resolve().then(()=>this.fetcher(assetURL(name))).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
    }
  }
  unlock(){
    try{
      if(!this.ctx){
        this.ctx=this.contextFactory();if(!this.ctx)return;
        const c=this.ctx;
        this.masterGain=c.createGain();this.combatGain=c.createGain();this.uiGain=c.createGain();this.musicGain=c.createGain();
        const compressor=c.createDynamicsCompressor();
        compressor.threshold.value=-18;compressor.knee.value=14;compressor.ratio.value=6;compressor.attack.value=.005;compressor.release.value=.16;
        this.combatGain.connect(this.masterGain);this.uiGain.connect(this.masterGain);this.musicGain.connect(this.masterGain);this.masterGain.connect(compressor);compressor.connect(c.destination);
        this.applyGains(true);
      }
      // Call resume directly during the gesture, not after asynchronous fetch/decode.
      if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')Promise.resolve(this.ctx.resume()).then(()=>this.startMusic()).catch(()=>{});
      if(!this.decoding){
        this.decoding=true;this.preload();
        this.ready=Promise.all([...this.bytes].map(([name,promise])=>
          promise.then(bytes=>bytes?this.ctx.decodeAudioData(bytes.slice(0)):null).then(buffer=>{if(buffer){this.buffers.set(name,buffer);if(allMusic.some(t=>t.file===name))this.startMusic();}}).catch(()=>{})
        )).then(()=>{this.musicDecoded=true;this.startMusic();});
      }
      this.startMusic();
    }catch{this.ctx=null;this.musicSource=null;} // Unsupported or blocked audio must never stop a replay.
  }
  applyGains(immediate=false){
    if(!this.ctx||!this.masterGain)return;
    const now=this.ctx.currentTime;
    for(const [node,val] of [[this.masterGain,this.settings.muted?0:this.settings.master],[this.combatGain,this.settings.combat],[this.uiGain,this.settings.ui],[this.musicGain,this.settings.music]]){
      if(immediate)node.gain.value=val;else{node.gain.cancelScheduledValues(now);node.gain.setTargetAtTime(val,now,.015);}
    }
  }
  setSettings(patch){
    this.settings=normalizeAudioSettings({...this.settings,...patch});
    try{this.storage?.setItem(STORAGE_KEY,JSON.stringify(this.settings));}catch{}
    try{this.applyGains();this.startMusic();}catch{}
    return {...this.settings};
  }
  setMusicMode(mode){
    if(!MUSIC_TRACKS[mode]||mode===this.musicMode)return;
    this.musicMode=mode;this.musicIndex=0;
    const old=this.musicSource;this.musicSource=null;
    if(old){try{old.stop();}catch{}}
    this.startMusic();
  }
  startMusic(){
    // Rotate through the two approved compositions for this scene, one source
    // at a time. Music never uses the combat voice budget or replay timing.
    try{
      const ctx=this.ctx,tracks=MUSIC_TRACKS[this.musicMode];
      if(this.musicSource||!ctx||ctx.state!=='running'||this.settings.muted||!this.settings.master||!this.settings.music)return false;
      // Wait for the selected track instead of skipping it when decoding is
      // still in flight. On failed loads, fall back to any available track.
      let index=this.musicIndex,track=tracks[index],buffer=this.buffers.get(track.file);
      if(!buffer&&this.musicDecoded){index=tracks.findIndex(t=>this.buffers.has(t.file));if(index<0)return false;track=tracks[index];buffer=this.buffers.get(track.file);}
      if(!buffer)return false;
      const source=ctx.createBufferSource();
      source.buffer=buffer;source.loop=false;source.connect(this.musicGain);
      source.onended=()=>{
        try{source.disconnect();}catch{}
        if(this.musicSource!==source)return;
        this.musicSource=null;this.musicIndex=(index+1)%tracks.length;this.startMusic();
      };
      this.musicSource=source;
      try{source.start(0,0,Math.min(buffer.duration,track.seconds));}
      catch{this.musicSource=null;source.disconnect();return false;}
      return true;
    }catch{return false;}
  }
  stopVoice(voice,fade=true){
    if(!this.voices.delete(voice))return;
    try{
      const now=this.ctx.currentTime;
      if(fade){voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,.005);voice.source.stop(now+.025);}
      else voice.source.stop();
    }catch{}
  }
  stopAll(){
    this.generation++;for(const voice of [...this.voices])this.stopVoice(voice,false);
    this.lastPlayed.clear();this.lastFile.clear();
  }
  play(key,{pan=0,gain=1,channel='combat'}={}){
    try{
      const s=SOUND_BANK[key],ctx=this.ctx;
      if(!s||!ctx||ctx.state!=='running'||this.settings.muted||!this.settings.master||!(channel==='ui'?this.settings.ui:this.settings.combat))return false;
      const now=ctx.currentTime;
      if(now-(this.lastPlayed.get(key)??-99)<.055)return false;
      let available=s.files.filter(f=>this.buffers.has(f));if(!available.length)return false;
      if(available.length>1)available=available.filter(f=>f!==this.lastFile.get(key));
      const file=available[Math.min(available.length-1,Math.floor(this.random()*available.length))];
      const same=[...this.voices].filter(v=>v.key===key);
      if(same.length>=s.limit){
        if(s.priority<4)return false;
        this.stopVoice(same[0]);
      }
      if(this.voices.size>=this.maxVoices){
        const candidate=[...this.voices].sort((a,b)=>a.priority-b.priority||a.started-b.started)[0];
        if(!candidate||candidate.priority>=s.priority)return false;
        this.stopVoice(candidate);
      }
      const source=ctx.createBufferSource(),level=ctx.createGain(),bus=channel==='ui'?this.uiGain:this.combatGain;
      source.buffer=this.buffers.get(file);
      source.playbackRate.value=1+(this.random()*2-1)*s.variation;
      level.gain.value=clamp(gain,0,1)*s.gain*(.93+.07*this.random());
      source.connect(level);
      let panner=null;
      if(channel!=='ui'&&typeof ctx.createStereoPanner==='function'){
        panner=ctx.createStereoPanner();panner.pan.value=clamp(pan,-.7,.7);level.connect(panner);panner.connect(bus);
      }else level.connect(bus);
      const voice={key,priority:s.priority,source,gain:level,started:now};
      source.onended=()=>{this.voices.delete(voice);try{source.disconnect();level.disconnect();panner?.disconnect();}catch{}};
      this.voices.add(voice);
      try{source.start();}catch{this.voices.delete(voice);source.onended();return false;}
      this.lastPlayed.set(key,now);this.lastFile.set(key,file);return true;
    }catch{return false;}
  }
}

const idOf=(command,context)=>String(command.payload?.abilityId??command.payload?.actionId??context.abilityId??'').toUpperCase();
const positive=p=>Number(p.amount??0)>0;
const b=(x)=>Number.isFinite(x)?clamp((x-425)/425*.65,-.65,.65):0;
const cue=(key,x,gain=1,feedback=false)=>({key,pan:b(x),gain,feedback});
const HARD_STATUS=new Set(['stun','silence','taunt','berserk','root','suppression','spellbreak','blind']);
function castCue(ability,context){
  const x=context.wide?425:context.actorX;
  const effects=ABILITY_EFFECTS[ability]??[];
  const type=effects[0];
  const key=ability==='RESURRECTION'?'revive':
    type==='cleanse'||ability==='DISPEL'?'interrupt':
    type==='buff'?(context.wide?'team_buff':'buff'):
    type==='heal'?(context.wide?'team_heal':'heal'):
    type==='debuff'?'debuff':
    type==='control'||type==='hardControl'?'control':
    type==='utility'?'utility':'cast';
  return cue(key,x);
}

/** Pure audio mapping from one presentation command. Never consumes gameplay RNG. */
export function combatAudioCues(command,context={}){
  const p=command.payload??{},ability=idOf(command,context),target=context.targetX??context.actorX,actor=context.actorX;
  const type=command.type;
  if(type==='SIMULTANEOUS_FEEDBACK'){
    // Exactly one representative cue for one simultaneous impact/status group.
    // Prioritize a critical, KO or impact above incidental healing/proc feedback.
    const mapping={DAMAGE:'DAMAGE_FEEDBACK',HEAL:'HEAL_FEEDBACK',BLOCK:'BLOCK_FEEDBACK',STATUS_APPLY:'STATUS_FEEDBACK'};
    return (p.events??[]).flatMap(e=>mapping[e.type]?combatAudioCues({type:mapping[e.type],payload:{eventType:e.type,...e.payload}},context):[])
      .sort((a,b)=>SOUND_BANK[b.key].priority-SOUND_BANK[a.key].priority).slice(0,1);
  }
  switch(type){
    case 'ATTACK_CUE':return []; // Approved contact only; no old pre-hit whooshes.
    case 'DAMAGE_FEEDBACK':{
      if(!positive(p))return [];
      if(p.critical===true)return [cue('critical',target,1,true)];
      if(ability==='FIREBALL')return []; // explosion plays on the actual VFX impact, including empty areas
      const damage=String(p.damageType??'PHYSICAL').toUpperCase();
      const key=damage==='POISON'||damage==='BLEED'?'poison_tick':damage==='MAGICAL'?'magic_hit':
        ['Monk','Cleric','Barbarian'].includes(context.actorClass)?'blunt':'sword';
      return [cue(key,target,p.proc===true?.78:1,true)];
    }
    case 'HEAL_FEEDBACK':return positive(p)&&!(context.rootId&&ABILITY_EFFECTS[ability]?.[0]==='heal')?[cue(context.wide?'team_heal':'heal',context.wide?425:target,.9,true)]:[];
    case 'BLOCK_FEEDBACK':return [cue(String(p.reason??'').toUpperCase()==='STATUS_RESIST'?'interrupt':'block',target,.85,true)];
    case 'DODGE_FEEDBACK':return [];
    case 'MISS_FEEDBACK':return [];
    case 'CAST_COMPLETE':return p.resolutionCount===2||p.spellbroken?[]:[castCue(ability,context)];
    case 'SPELL_RESOLUTION':return p.spellbroken?[cue('interrupt',actor,.85)]:[castCue(ability,context)];
    case 'CAST_INTERRUPT':case 'CAST_FIZZLE':return [cue('interrupt',actor,.9)];
    case 'ACTION_END':return p.eventType==='ACTION_COMPLETE'&&p.actionKind==='ABILITY'?[castCue(ability,context)]:[];
    case 'ITEM_CUE':return p.eventType==='ITEM_COMPLETE'?[cue('cast',actor,.85)]:[];
    case 'STATUS_FEEDBACK':
      // Status expiry/ticks and every recipient of a team buff stay silent.
      // Only an actual hard control application gets a short extra cue.
      if(p.eventType==='STATUS_APPLY'&&HARD_STATUS.has(String(p.key??'').toLowerCase())&&!['control','hardControl'].includes(ABILITY_EFFECTS[ability]?.[0]))return [cue('control',target,.63,true)];
      return [];
    case 'KO_FEEDBACK':return []; // No additional grunt on a noncritical KO.
    case 'RESURRECT_FEEDBACK':return ability==='RESURRECTION'&&context.rootId?[]:[cue('revive',target)];
    default:return [];
  }
}

/** Walk only immediate authoritative ancestry to scope mass feedback to its resolution. */
export function audioResolutionRoot(command,eventsById){
  let id=command.sourceEventId;
  const seen=new Set();
  while(id&&!seen.has(id)){
    seen.add(id);const e=eventsById?.get(id);if(!e)return null;
    if(['CAST_COMPLETE','SPELL_RESOLUTION','ITEM_COMPLETE'].includes(e.type)||(e.type==='ACTION_COMPLETE'&&e.payload?.actionKind==='ABILITY'))return e;
    id=e.parentEventId;
  }
  return null;
}

export function withCombatAudio(adapter,{mixer,contextFor=()=>({})}={}){
  if(!mixer)return adapter;
  const generation=mixer.generation,playedGroups=new Set();
  return {async execute(command){
    // Audio is deliberately fire-and-forget: no loading/playing promise is awaited.
    try{
      if(mixer.generation===generation){
        const ctx=contextFor(command);
        for(const sound of combatAudioCues(command,ctx)){
          const group=ctx.rootId&&ctx.wide&&sound.feedback?ctx.rootId+':'+sound.key:null;
          if(group&&playedGroups.has(group))continue;
          if(group)playedGroups.add(group);
          mixer.play(sound.key,sound);
        }
      }
    }catch{} // Audio is optional, including on browsers without WebAudio.
    return adapter.execute(command);
  }};
}
