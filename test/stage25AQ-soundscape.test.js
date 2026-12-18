import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {ROSTER_IDS,getArchetype} from '../src/roster.js';
import {AUDIO_DEFAULTS,SOUND_BANK,MUSIC_TRACK,CombatAudio,combatAudioCues} from '../client/combat-audio.js';

test('Stage25AQ each champion has a distinct cast voice, with major signature overrides',()=>{
  const signatures={WARHORN:'warhorn',ARCANE_WARD:'ward',MENTAL_BREAKDOWN:'spellbreak',PLAGUE:'plague'};
  const voices=new Set();
  for(const actorClass of ROSTER_IDS){
    const key='voice_'+actorClass.toLowerCase();
    assert.equal(SOUND_BANK[key].files.length,1);
    voices.add(SOUND_BANK[key].files[0]);
    for(const ability of getArchetype(actorClass).abilities.filter(a=>a.playable!==false&&a.actionKind!=='BASIC_ATTACK')){
      for(const type of ['CAST_COMPLETE','SPELL_RESOLUTION','ACTION_END']){
        const cmd={type,payload:{abilityId:ability.id,eventType:'ACTION_COMPLETE',actionKind:'ABILITY'}};
        assert.deepEqual(combatAudioCues(cmd,{actorClass,wide:true}).map(x=>x.key),[signatures[ability.id]??key],ability.id);
        assert.equal(combatAudioCues(cmd,{actorClass,wide:true})[0].pan,0);
      }
    }
  }
  assert.equal(voices.size,12);
  assert.equal(SOUND_BANK.critical.files.length,3);
  assert.equal(SOUND_BANK.sword.files.length,3);
  assert.ok(statSync(new URL('../client/assets/sfx/'+MUSIC_TRACK+'.mp3',import.meta.url)).size>200000);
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
test('Stage25AQ migration, gesture gate, soundtrack loops independently and survives combat resets',async()=>{
  const {mixer,ctx,sources,saved}=fakeAudio({saved:{master:.4,combat:.8,ui:.3,muted:false}});
  assert.deepEqual(mixer.settings,{master:.4,combat:.8,ui:.3,muted:false,music:AUDIO_DEFAULTS.music});
  mixer.preload();assert.equal(mixer.musicSource,null);assert.equal(mixer.startMusic(),false);assert.equal(ctx.state,'suspended');
  mixer.unlock();await mixer.ready;
  const track=mixer.musicSource;assert.ok(track?.started);assert.equal(track.loop,true);assert.equal(track.loopEnd,48);
  assert.equal(mixer.voices.size,0);
  mixer.unlock();mixer.startMusic();assert.equal(sources.filter(s=>s.loop).length,1);
  assert.equal(mixer.play('critical'),true);assert.equal(mixer.voices.size,1);
  mixer.setSettings({music:0});assert.equal(mixer.musicGain.gain.value,0);assert.equal(mixer.combatGain.gain.value,.8);
  mixer.setSettings({music:.35});assert.equal(mixer.musicGain.gain.value,.35);assert.equal(saved.music,.35);
  assert.equal(mixer.musicSource,track);mixer.stopAll();assert.equal(mixer.voices.size,0);assert.equal(track.stopped,undefined);
  mixer.setSettings({muted:true});assert.equal(mixer.masterGain.gain.value,0);
  mixer.setSettings({muted:false});assert.equal(mixer.masterGain.gain.value,.4);assert.equal(sources.filter(s=>s.loop).length,1);
});
test('Stage25AQ music initially disabled/muted or blocked remains silent and can be enabled independently',async()=>{
  const {mixer,sources}=fakeAudio({saved:{music:0}});mixer.unlock();await mixer.ready;assert.equal(mixer.musicSource,null);
  mixer.setSettings({music:.25});assert.ok(mixer.musicSource?.loop);assert.equal(sources.filter(s=>s.loop).length,1);
  const other=fakeAudio({saved:{muted:true}});other.mixer.unlock();await other.mixer.ready;assert.equal(other.mixer.musicSource,null);
  other.mixer.setSettings({muted:false});assert.ok(other.mixer.musicSource?.loop);
  const blocked=fakeAudio({resumeFails:true});blocked.mixer.unlock();await blocked.mixer.ready;assert.equal(blocked.mixer.musicSource,null);
  assert.equal(blocked.mixer.play('critical'),false);
});
