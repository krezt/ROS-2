import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {AUDIO_DEFAULTS,MUSIC_TRACKS,SOUND_BANK,CombatAudio,combatAudioCues,normalizeAudioSettings,withCombatAudio,audioResolutionRoot} from '../client/combat-audio.js';
import {translate} from '../client/i18n.js';
import {createBattleState,createRosterUnit,createRosterAbilityDeclaration,createHoldDeclaration,createRoundSimulation,createRosterCombatScheduler,getAbility,ROSTER_IDS,getArchetype} from '../src/index.js';
import {buildPresentationTimeline,ReplayController,RecordingPresentationAdapter} from '../src/presentation.js';

const cues=(type,payload={},context={})=>combatAudioCues({type,payload},context).map(c=>c.key);
test('Stage25AP all 18 approved compressed SFX (including interface selection) exist and settings validate',()=>{
  const names=new Set(Object.values(SOUND_BANK).flatMap(s=>s.files));assert.equal(names.size,18);
  for(const n of names)assert.ok(statSync(new URL('../client/assets/sfx/'+n+'.mp3',import.meta.url)).size>500,n);
  assert.deepEqual(normalizeAudioSettings(),AUDIO_DEFAULTS);
  assert.deepEqual(normalizeAudioSettings({master:9,combat:-1,ui:NaN,muted:true}),{master:1,combat:0,ui:.45,music:.25,muted:true});
  assert.equal(normalizeAudioSettings({master:'0.2'}).master,.65);
});
test('Stage25AP authoritative replay cues distinguish attack, crit, shield, miss, dodge, magic and silence',()=>{
  assert.deepEqual(cues('ATTACK_CUE',{}, {actorClass:'Archer'}),[]);
  assert.deepEqual(cues('ATTACK_CUE'),[]);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:80,damageType:'PHYSICAL'}),['sword']);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:80},{actorClass:'Monk'}),['blunt']);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:80,critical:true}),['critical']);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:80,damageType:'MAGICAL',abilityId:'ELECTRO_ATTACK'}),['magic_hit']);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:10,damageType:'POISON'}),['poison_tick']);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:0}),[]);
  assert.deepEqual(cues('BLOCK_FEEDBACK'),['block']);
  assert.deepEqual(cues('DODGE_FEEDBACK'),[]);
  assert.deepEqual(cues('MISS_FEEDBACK'),[]);
  assert.deepEqual(cues('HEAL_FEEDBACK',{amount:0}),[]);
  assert.deepEqual(cues('HEAL_FEEDBACK',{amount:20}),['heal']);
  assert.deepEqual(cues('CRIT_FEEDBACK'),[]);
  assert.deepEqual(cues('MOVE_UNIT'),[]);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:10,abilityId:'FIREBALL'}),[]);
  assert.deepEqual(cues('DAMAGE_FEEDBACK',{amount:10,abilityId:'FIREBALL',critical:true}),['critical']);
  assert.deepEqual(cues('STATUS_FEEDBACK',{eventType:'STATUS_APPLY',key:'atk_up'}),[]);
  assert.deepEqual(cues('STATUS_FEEDBACK',{eventType:'STATUS_EXPIRE',key:'stun'}),[]);
  assert.deepEqual(cues('STATUS_FEEDBACK',{eventType:'STATUS_APPLY',key:'stun'}),['control']);
});
test('Stage25AP cast/echo/ability cues are single resolution events, not declarations or every status',()=>{
  for(const [id,key] of [['WARHORN','buff'],['ARCANE_WARD','buff'],['PLAGUE','cast'],['MENTAL_BREAKDOWN','control'],['POWER_SURGE','buff']]){
    assert.deepEqual(cues('CAST_COMPLETE',{}, {abilityId:id}),[key]);
    assert.deepEqual(cues('CAST_COMPLETE',{resolutionCount:2},{abilityId:id}),[]);
    assert.deepEqual(cues('SPELL_RESOLUTION',{abilityId:id}),[key]);
    assert.deepEqual(cues('SPELL_RESOLUTION',{abilityId:id,spellbroken:true}),['interrupt']);
    assert.deepEqual(cues('CAST_CUE',{abilityId:id}),[]);
  }
  assert.deepEqual(cues('ACTION_END',{eventType:'ACTION_COMPLETE',actionKind:'ABILITY',actionId:'SHIELDWALL'}),['buff']);
  assert.deepEqual(cues('ACTION_END',{eventType:'ACTION_COMPLETE',actionId:'WARHORN'}),[]);
  assert.deepEqual(cues('ACTION_END',{eventType:'ACTION_INTERRUPT',actionKind:'ABILITY'}),[]);
  const group={events:[{type:'DAMAGE',payload:{amount:10}},{type:'DAMAGE',payload:{amount:40,critical:true}},{type:'HEAL',payload:{amount:15}}]};
  assert.deepEqual(cues('SIMULTANEOUS_FEEDBACK',group),['critical']);
  assert.deepEqual(cues('SIMULTANEOUS_FEEDBACK',{events:Array.from({length:5},()=>({type:'STATUS_APPLY',payload:{key:'poison',abilityId:'PLAGUE'}}))}),[]);
  for(const id of ROSTER_IDS)for(const a of getArchetype(id).abilities.filter(a=>a.playable!==false&&a.actionKind!=='BASIC_ATTACK'))assert.equal(cues('CAST_COMPLETE',{abilityId:a.id}).length,1,a.id);
});
test('Stage25AP fake Web Audio context validates unlock, variation, voice cap, volume/mute and reset',async()=>{
  const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v;}});
  const node=()=>({connect(){},disconnect(){}});
  let resumes=0;const sources=[];
  const ctx={state:'suspended',currentTime:0,destination:node(),createGain:()=>({...node(),gain:param()}),
    createDynamicsCompressor:()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}),
    createStereoPanner:()=>({...node(),pan:param()}),decodeAudioData:async()=>({duration:.5}),
    createBufferSource:()=>{const s={...node(),playbackRate:param(),start(){},stop(){this.stopped=true;this.onended?.();}};sources.push(s);return s;},
    resume(){resumes++;this.state='running';return Promise.resolve();}};
  let saved;const storage={getItem:()=>null,setItem:(k,v)=>saved=JSON.parse(v)};
  const mixer=new CombatAudio({storage,contextFactory:()=>ctx,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(10)}),random:()=>.25,maxVoices:2});
  mixer.preload();assert.equal(mixer.play('sword'),false);
  mixer.unlock();await mixer.ready;assert.equal(resumes,1);assert.equal(mixer.buffers.size,22);
  assert.equal(mixer.play('sword'),true);const first=mixer.lastFile.get('sword');
  ctx.currentTime+=.1;assert.equal(mixer.play('sword'),true);assert.notEqual(mixer.lastFile.get('sword'),first);
  assert.equal(mixer.voices.size,2);assert.equal(mixer.play('ui_select',{channel:'ui'}),false);
  assert.equal(mixer.play('critical'),true);assert.equal(mixer.voices.size,2);assert.ok(sources.some(s=>s.stopped));
  mixer.setSettings({master:.25,combat:.4,ui:.2,muted:true});assert.equal(mixer.masterGain.gain.value,0);assert.equal(mixer.combatGain.gain.value,.4);assert.equal(mixer.uiGain.gain.value,.2);assert.equal(saved.muted,true);
  assert.equal(mixer.play('heal'),false);mixer.setSettings({muted:false});assert.equal(mixer.masterGain.gain.value,.25);
  const generation=mixer.generation;mixer.stopAll();assert.equal(mixer.generation,generation+1);assert.equal(mixer.voices.size,0);
});
test('Stage25AP audio adapter deduplicates mass feedback, stops stale playback, and never waits for audio or changes replay order',async()=>{
  const received=[],sounds=[],mixer={generation:0,play(key){sounds.push(key);return new Promise(()=>{});}};
  const wrapped=withCombatAudio({async execute(c){received.push(c.commandId)}},{mixer,contextFor:()=>({rootId:'E1',wide:true})});
  const command=(id,critical=false)=>({type:'DAMAGE_FEEDBACK',commandId:id,payload:{amount:10,critical}});
  await wrapped.execute(command('A'));await wrapped.execute(command('B'));await wrapped.execute(command('C',true));
  assert.deepEqual(sounds,['sword','critical']);mixer.generation++;await wrapped.execute(command('D'));
  assert.deepEqual(received,['A','B','C','D']);assert.deepEqual(sounds,['sword','critical']);
  const broken=withCombatAudio({async execute(c){received.push(c.commandId)}},{mixer:{generation:0,play(){throw Error('blocked audio')}}});
  await broken.execute(command('E'));assert.equal(received.at(-1),'E');
});
test('Stage25AP real 4v4 opening plays one Warhorn, Ward and Plague without changing authoritative events',async()=>{
  const specs=[['Warrior','WARHORN','A'],['Mage','ARCANE_WARD','A'],['Mystic','PREMONITION','A'],['Electromancer','POWER_SURGE','A'],['Necromancer','PLAGUE','B'],['Rogue','SMOKE_BOMB','B'],['Monk','CHI_WAVE','B'],['Paladin','SANCTIFY','B']];
  const units=specs.map(([ar,,side],i)=>createRosterUnit({archetypeId:ar,unitId:'U'+i,side,draftSlot:i%4,position:{row:2+i,col:side==='A'?2:9}}));
  const state=createBattleState({matchId:'AP-AUDIO',units});
  const declarations=specs.map(([ar,ab],i)=>createRosterAbilityDeclaration({roundNumber:1,actorId:'U'+i,archetypeId:ar,abilityId:ab}));
  const sim=createRoundSimulation({state,declarations,seed:4});createRosterCombatScheduler(sim,{countersEnabled:false}).runUntilCombatSettled({maxCycles:500});
  const events=sim.events.snapshot(),before=JSON.stringify(events),byId=new Map(events.map(e=>[e.eventId,e])),actions=new Map();
  const sounds=[],recording=new RecordingPresentationAdapter(),mixer={generation:0,play:(name)=>sounds.push(name)};
  const contextFor=c=>{
    if(c.type==='ACTION_CUE')actions.set(c.actorId,c.payload.actionId);
    const root=audioResolutionRoot(c,byId),id=c.payload?.abilityId??c.payload?.actionId??actions.get(root?.actorId??c.actorId);
    const arch=units.find(u=>u.unitId===(root?.actorId??c.actorId))?.archetypeId;
    const a=arch&&id?getArchetype(arch).abilities.find(x=>x.id===id):null;
    return {abilityId:id,actorClass:arch,rootId:root?.eventId,wide:a&&['ALL_ALLIES','ALL_ENEMIES','GROUND'].includes(a.targetType)};
  };
  await new ReplayController({events,adapter:withCombatAudio(recording,{mixer,contextFor})}).playAll();
  assert.ok(sounds.filter(s=>s==='team_buff').length>=2);assert.ok(sounds.includes('cast'));
  assert.deepEqual(recording.executed,buildPresentationTimeline(events));assert.equal(JSON.stringify(events),before);
});
test('Stage25AP scene hooks, controls and French labels are present, with fireball audio on actual VFX impact',()=>{
  const scene=readFileSync(new URL('../client/ros2-scene.js',import.meta.url),'utf8'),main=readFileSync(new URL('../client/main.js',import.meta.url),'utf8'),html=readFileSync(new URL('../client/index.html',import.meta.url),'utf8');
  assert.match(scene,/withCombatAudio\(adapter/);assert.match(scene,/fireball\.destroy\(\);[\s\S]*?\.play\('fireball'/);assert.match(scene,/combatAudio\?\.stopAll\(\)/);
  assert.match(main,/scene\.combatAudio=combatAudio/);assert.match(main,/await combatAudio\.ready/);
  for(const id of ['audioMaster','audioCombat','audioUi','audioMusic','audioMuteButton','audioTestButton'])assert.match(html,new RegExp('id="'+id+'"'));
  for(const label of ['Audio off','Master volume','Combat SFX','Interface SFX','Music volume','Mute','Unmute','Test combat sound'])assert.notEqual(translate(label,'fr'),label);
});
