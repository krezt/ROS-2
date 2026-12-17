import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {abilityCardModel,abilityPalette} from '../client/ability-cards.js';
import {majorVfxProfile,buildMajorVfxPlan,majorVfxText,withMajorVfx} from '../client/major-vfx.js';
import {setLanguage} from '../client/i18n.js';
import {createBattleState,createRosterUnit,createRosterAbilityDeclaration,createHoldDeclaration,createRoundSimulation,createRosterCombatScheduler,ROSTER_IDS,getArchetype,getAbility} from '../src/index.js';
import {buildPresentationTimeline,ReplayController,RecordingPresentationAdapter} from '../src/presentation.js';

test('Stage25AN Plague red, Detonation utility-red, hybrids display distinct tactical hues',()=>{
  assert.equal(abilityCardModel(null,getAbility('Necromancer','PLAGUE')).primary,'damage');
  assert.equal(abilityCardModel(null,getAbility('Necromancer','PLAGUE_DETONATION')).primary,'utility');
  for(const [id,hues] of Object.entries({
    PLAGUE:['damage'],PLAGUE_DETONATION:['utility','damage'],POISON_BOLT:['damage','debuff'],
    LIFE_DRAIN:['damage','buff'],METEOR:['damage','control'],WAR_CRY:['damage','debuff','buff'],
    ELECTRICAL_STORM:['damage','buff','control'],SMOKE_BOMB:['debuff','buff'],DIG_IN:['buff'],
    MAGE_ATTACK:['attack'],CLERIC_ATTACK:['attack'],RAMPAGE:['buff','debuff']
  }))assert.deepEqual(abilityPalette(id),hues,id);
  for(const archetype of ROSTER_IDS)for(const a of getArchetype(archetype).abilities.filter(a=>a.playable!==false)){
    const palette=abilityPalette(a.id);
    assert.ok(palette.length>=1&&palette.length<=3,a.id);
    assert.equal(palette.length,new Set(palette).size,a.id);
  }
  const css=readFileSync(new URL('../client/styles.css',import.meta.url),'utf8');
  assert.match(css,/hybrid-card[\s\S]*linear-gradient/);
  assert.match(css,/hybrid-card\.chosen/);
});

test('Stage25AN team effects and long casts get extra VFX time without changing ordinary actions',()=>{
  for(const [archetype,id] of [['Warrior','WARHORN'],['Warrior','SHIELDWALL'],['Mystic','PREMONITION'],['Mage','ARCANE_WARD'],['Paladin','SANCTIFY'],['Monk','CHI_WAVE'],['Rogue','SMOKE_BOMB'],['Necromancer','PLAGUE'],['Electromancer','POWER_SURGE']]){
    assert.equal(majorVfxProfile(getAbility(archetype,id)).team,true,id);
  }
  for(const [archetype,id] of [['Mage','FIREBALL'],['Archer','VOLLEY'],['Barbarian','RAMPAGE'],['Necromancer','DEATH_TOUCH'],['Cleric','RESURRECTION'],['Shinobi','INVISIBILITY']]){
    assert.equal(majorVfxProfile(getAbility(archetype,id)).longCast,true,id);
  }
  for(const [archetype,id] of [['Warrior','WARRIOR_ATTACK'],['Paladin','SHIELD_BASH'],['Mage','METEOR'],['Necromancer','POISON_BOLT']]){
    assert.equal(majorVfxProfile(getAbility(archetype,id)),null,id);
  }
  assert.ok(majorVfxProfile(getAbility('Mage','ARCANE_WARD')).holdMs>majorVfxProfile(getAbility('Mystic','PREMONITION')).holdMs);
});

function run(specs,{seed=4,setup=()=>{}}={}){
  const units=specs.map(([ar,,side],i)=>createRosterUnit({archetypeId:ar,unitId:'U'+i,side,draftSlot:i%5,position:{row:2+i,col:side==='A'?2:9}}));
  const state=createBattleState({matchId:'AN-VFX',units});setup(state);
  const declarations=specs.map(([ar,ab,,target],i)=>ab?createRosterAbilityDeclaration({roundNumber:1,actorId:'U'+i,archetypeId:ar,abilityId:ab,target}):createHoldDeclaration({roundNumber:1,actorId:'U'+i,declarationId:'HOL'+i}));
  const sim=createRoundSimulation({state,declarations,seed});createRosterCombatScheduler(sim,{countersEnabled:false}).runUntilCombatSettled({maxCycles:500});
  return {state,events:sim.events.snapshot(),sim};
}

test('Stage25AN real opening team spells produce one focus beat each, in actual resolution order, with real targets and changes',async()=>{
  const {events,state}=run([['Warrior','SHIELDWALL','A'],['Mystic','PREMONITION','A'],['Mage','ARCANE_WARD','A'],['Electromancer','POWER_SURGE','A'],['Necromancer','PLAGUE','B'],['Rogue','SMOKE_BOMB','B'],['Monk','CHI_WAVE','B']]);
  const before=JSON.stringify({events,state}),plan=buildMajorVfxPlan(events,state);
  assert.equal(plan.starts.size,7);assert.equal(plan.ends.size,7);
  const beats=[...plan.ends.values()];
  const find=id=>beats.find(b=>b.abilityId===id);
  for(const id of ['PREMONITION','SHIELDWALL','ARCANE_WARD','POWER_SURGE','PLAGUE','SMOKE_BOMB']){
    assert.deepEqual(find(id).targets.map(t=>t.unitId).sort(),['U0','U1','U2','U3'],id);
  }
  assert.deepEqual(find('POWER_SURGE').changes,['atk_up','sdm_up']);
  assert.deepEqual(find('CHI_WAVE').targets,[]); // no status to cleanse: do not falsely highlight recipients
  assert.deepEqual(find('PLAGUE').changes,['poison']);
  assert.equal(majorVfxText(find('POWER_SURGE'),'en').summary,'ATK ↑  ·  MAG ↑');
  assert.equal(majorVfxText(find('POWER_SURGE'),'fr').title,'Électromancien  ·  Surcharge de puissance');
  assert.equal(majorVfxText(find('POWER_SURGE'),'fr').summary,'ATQ ↑  ·  MAG ↑');
  let clock=0;const order=[],recording=new RecordingPresentationAdapter();
  await new ReplayController({events,adapter:withMajorVfx({async execute(c){await recording.execute(c);clock+=10;order.push(c.commandId);}},plan,{now:()=>clock,finish:async(b,elapsed)=>{assert.ok(elapsed>=10);order.push('FOCUS:'+b.abilityId);clock+=100;}})}).playAll();
  assert.deepEqual(recording.executed,buildPresentationTimeline(events));
  const expected=buildPresentationTimeline(events).flatMap(c=>[c.commandId,...(plan.ends.has(c.commandId)?['FOCUS:'+plan.ends.get(c.commandId).abilityId]:[])]);
  assert.deepEqual(order,expected);
  assert.equal(JSON.stringify({events,state}),before);
});

test('Stage25AN echo resolutions get separate beats, broken resolutions do not, and no effects are invented',()=>{
  const {state}=run([['Mage',null,'A'],['Warrior',null,'B']]);
  const event=(n,type,parent,payload,actorId='U0',targetId=null)=>({eventId:'E'+n,sequence:n,parentEventId:parent,initiativeCycle:4,type,actorId,targetId,payload});
  const events=[
    event(1,'ACTION_START',null,{actionId:'ARCANE_WARD'}),
    event(2,'CAST_COMPLETE','E1',{resolutionCount:2}),
    event(3,'SPELL_RESOLUTION','E2',{abilityId:'ARCANE_WARD',resolutionIndex:1,spellbroken:true}),
    event(4,'SPELL_RESOLUTION','E2',{abilityId:'ARCANE_WARD',resolutionIndex:2,spellbroken:false}),
    event(5,'STATUS_APPLY','E4',{key:'magic_shield'},'U0','U0'),
    event(6,'ACTION_COMPLETE','E2',{actionId:'ARCANE_WARD',result:'COMPLETE'})
  ];
  const plan=buildMajorVfxPlan(events,state);assert.equal(plan.ends.size,1);
  const beat=[...plan.ends.values()][0];assert.equal(beat.id,'E4');assert.deepEqual(beat.targets,[{unitId:'U0',changes:['magic_shield']}]);
  const both=structuredClone(events);both[2].payload.spellbroken=false;
  assert.equal(buildMajorVfxPlan(both,state).ends.size,2);
  const fizzle=[event(1,'ACTION_START',null,{actionId:'ARCANE_WARD'}),event(2,'CAST_FIZZLE','E1',{}),event(3,'ACTION_COMPLETE','E2',{actionId:'ARCANE_WARD',result:'FIZZLE'})];
  assert.equal(buildMajorVfxPlan(fizzle,state).ends.size,0);
});

test('Stage25AN actual scene focus tween holds once, localizes live, and cleans up its rings and banner',async()=>{
  const previous=globalThis.Phaser;globalThis.Phaser={Scene:class{}};
  try{
    const {RosBattleScene}=await import('../client/ros2-scene.js');
    const objects=[],tweens=[];
    const make=(...args)=>{const el={args,active:true,setStrokeStyle(){return this;},setDepth(){return this;},setOrigin(){return this;},setText(s){this.text=s;return this;},destroy(){this.active=false;}};objects.push(el);return el;};
    const scene={unitViews:new Map([['U0',{unit:{side:'A'},container:{x:100,y:100}}],['U1',{unit:{side:'A'},container:{x:200,y:100}}]]),vfxDuration:n=>Math.round(n/.33),
      add:{ellipse:make,text:make},tweens:{add:t=>tweens.push(t)}};
    setLanguage('en');
    const promise=RosBattleScene.prototype.animateMajorResolutionFocus.call(scene,{actorId:'U0',archetypeId:'Mage',label:'Arcane Ward',targets:[{unitId:'U0',changes:['magic_shield']},{unitId:'U1',changes:['magic_shield']}],changes:['magic_shield'],holdMs:460,minTotalMs:920},1200);
    assert.equal(objects.length,5);
    assert.match(objects.at(-1).text,/Mage.*Arcane Ward.*Magic shield/);
    setLanguage('fr');scene.majorResolutionLocalize();assert.match(objects.at(-1).text,/Mage.*Protection arcanique.*Bouclier magique/);
    const fade=tweens.at(-1);assert.ok(fade.delay+fade.duration>=scene.vfxDuration(460)-1);
    fade.onComplete();await promise;assert.ok(objects.every(o=>!o.active));assert.equal(scene.majorResolutionLocalize,null);
  }finally{setLanguage('en');globalThis.Phaser=previous;}
});
