import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {ROSTER_IDS,getArchetype} from '../src/roster.js';
import {AUDIO_DEFAULTS,SOUND_BANK,MUSIC_TRACKS,CombatAudio,combatAudioCues} from '../client/combat-audio.js';

test('Stage25AS approved cast families, no rejected strikes or old vocal casts',()=>{
  const used=new Set(Object.values(SOUND_BANK).flatMap(f=>f.files));
  assert.equal(used.size,18);
  assert.deepEqual(SOUND_BANK.critical.files,['C7_Critical_shock']);
  assert.deepEqual(SOUND_BANK.sword.files,['C1_Cloth_and_blade','C2_Weighted_slash','C3_Blade_and_leather']);
  assert.deepEqual(SOUND_BANK.block.files,['C5_Shield_catch']);
  assert.ok([...used].every(f=>/^(C[123579]_|D(?:10|11|[1-9])_|ui_select$)/.test(f)));
  for(const actorClass of ROSTER_IDS)for(const ability of getArchetype(actorClass).abilities.filter(a=>a.playable!==false&&a.actionKind!=='BASIC_ATTACK')){
    for(const type of ['CAST_COMPLETE','SPELL_RESOLUTION','ACTION_END']){
      const cmd={type,payload:{abilityId:ability.id,eventType:'ACTION_COMPLETE',actionKind:'ABILITY'}};
      const cues=combatAudioCues(cmd,{actorClass,wide:true});
      assert.equal(cues.length,1,ability.id);assert.equal(cues[0].pan,0);assert.ok(SOUND_BANK[cues[0].key]);
    }
  }
  const cast=(abilityId,wide=false)=>combatAudioCues({type:'CAST_COMPLETE',payload:{abilityId}},{wide})[0].key;
  assert.equal(cast('WARHORN',true),'team_buff');assert.equal(cast('ARCANE_WARD',true),'team_buff');
  assert.equal(cast('ENIDS_BLESSING'),'heal');assert.equal(cast('DEFENSIVE_AURA',true),'team_heal');
  assert.equal(cast('PLAGUE',true),'cast');assert.equal(cast('PLAGUE_DETONATION',true),'utility');
  assert.equal(cast('MYSTIC_STUN'),'control');assert.equal(cast('DISPEL'),'interrupt');
  assert.equal(cast('RESURRECTION'),'revive');
  for(const track of Object.values(MUSIC_TRACKS).flat())assert.ok(statSync(new URL('../client/assets/sfx/'+track.file+'.mp3',import.meta.url)).size>200000);
});
function fakeAudio({saved={},state='suspended',resumeFails=false}={}){
  const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v;}});
  const node=()=>({connect(){},disconnect(){}});
  const sources=[];
  const ctx={state,currentTime:0,destination:node(),createGain:()=>({...node(),gain:param()}),
    createDynamicsCompressor:()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}),
    createBufferSource:()=>{const s={...node(),playbackRate:param(),start(){this.started=true;},stop(){this.stopped=true;this.onended?.();}};sources.push(s);return s;},
    decodeAudioData:async()=>({duration:48.03}),resume(){if(resumeFails)return Promise.reject(new Error('blocked'));this.state='running';return Promise.resolve();}};
  const storage={getItem:()=>JSON.stringify(saved),setItem:(k,v)=>Object.assign(saved,JSON.parse(v))};
  const mixer=new CombatAudio({storage,contextFactory:()=>ctx,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(10)}),random:()=>.2,maxVoices:1});
  return {mixer,ctx,sources,saved};
}
test('Stage25AQ migration, gesture gate, soundtrack rotates independently and survives combat resets',async()=>{
  const {mixer,ctx,sources,saved}=fakeAudio({saved:{master:.4,combat:.8,ui:.3,muted:false}});
  assert.deepEqual(mixer.settings,{master:.4,combat:.8,ui:.3,muted:false,music:AUDIO_DEFAULTS.music});
  mixer.preload();assert.equal(mixer.musicSource,null);assert.equal(mixer.startMusic(),false);assert.equal(ctx.state,'suspended');
  mixer.unlock();await mixer.ready;
  const track=mixer.musicSource;assert.ok(track?.started);assert.equal(track.loop,false);
  assert.equal(mixer.voices.size,0);
  mixer.unlock();mixer.startMusic();assert.equal(sources.filter(s=>s===mixer.musicSource).length,1);
  assert.equal(mixer.play('critical'),true);assert.equal(mixer.voices.size,1);
  mixer.setSettings({music:0});assert.equal(mixer.musicGain.gain.value,0);assert.equal(mixer.combatGain.gain.value,.8);
  mixer.setSettings({music:.35});assert.equal(mixer.musicGain.gain.value,.35);assert.equal(saved.music,.35);
  assert.equal(mixer.musicSource,track);mixer.stopAll();assert.equal(mixer.voices.size,0);assert.equal(track.stopped,undefined);
  mixer.setSettings({muted:true});assert.equal(mixer.masterGain.gain.value,0);
  mixer.setSettings({muted:false});assert.equal(mixer.masterGain.gain.value,.4);assert.equal(sources.filter(s=>s===mixer.musicSource).length,1);
});
test('Stage25AQ music initially disabled/muted or blocked remains silent and can be enabled independently',async()=>{
  const {mixer,sources}=fakeAudio({saved:{music:0}});mixer.unlock();await mixer.ready;assert.equal(mixer.musicSource,null);
  mixer.setSettings({music:.25});assert.ok(mixer.musicSource?.started);assert.equal(sources.filter(s=>s===mixer.musicSource).length,1);
  const other=fakeAudio({saved:{muted:true}});other.mixer.unlock();await other.mixer.ready;assert.equal(other.mixer.musicSource,null);
  other.mixer.setSettings({muted:false});assert.ok(other.mixer.musicSource?.started);
  const blocked=fakeAudio({resumeFails:true});blocked.mixer.unlock();await blocked.mixer.ready;assert.equal(blocked.mixer.musicSource,null);
  assert.equal(blocked.mixer.play('critical'),false);
});

test('Stage25AS music rotates both pairs, ignores stale completion and switches on match start/end',async()=>{
  const {mixer}=fakeAudio();mixer.unlock();await mixer.ready;
  assert.equal(mixer.musicSource.buffer,mixer.buffers.get(MUSIC_TRACKS.draft[0].file));
  const first=mixer.musicSource;first.onended();
  assert.equal(mixer.musicSource.buffer,mixer.buffers.get(MUSIC_TRACKS.draft[1].file));
  const second=mixer.musicSource;mixer.setMusicMode('battle');assert.equal(second.stopped,true);
  const battle=mixer.musicSource;assert.equal(battle.buffer,mixer.buffers.get(MUSIC_TRACKS.battle[0].file));
  second.onended();assert.equal(mixer.musicSource,battle);
  battle.onended();assert.equal(mixer.musicSource.buffer,mixer.buffers.get(MUSIC_TRACKS.battle[1].file));
  mixer.musicSource.onended();assert.equal(mixer.musicSource.buffer,mixer.buffers.get(MUSIC_TRACKS.battle[0].file));
  mixer.setMusicMode('draft');assert.equal(mixer.musicSource.buffer,mixer.buffers.get(MUSIC_TRACKS.draft[0].file));
});
