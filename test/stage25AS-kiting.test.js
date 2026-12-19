import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattleState,createRosterUnit,createRosterAbilityDeclaration,createHoldDeclaration,createRoundSimulation,createRosterCombatScheduler,planThreatRetreatStep,advanceThreatRetreatOneStep,hasLegalThreatRetreatStep,KITE_RESULT} from '../src/index.js';

const setup=(ar,position,enemyPosition,{enemy='Warrior',enemyAttacks=false,ability=ar.toUpperCase()+'_ATTACK',seed=15}={})=>{
  const units=[createRosterUnit({archetypeId:ar,unitId:'R',side:'A',draftSlot:0,position}),createRosterUnit({archetypeId:enemy,unitId:'W',side:'B',draftSlot:0,position:enemyPosition})];
  const state=createBattleState({matchId:'AS-kite',units});
  const action=(actorId,archetypeId,abilityId,targetId)=>createRosterAbilityDeclaration({roundNumber:1,actorId,archetypeId,abilityId,target:{type:'UNIT',unitId:targetId}});
  return createRoundSimulation({state,declarations:[action('R',ar,ability,'W'),enemyAttacks?action('W',enemy,enemy.toUpperCase()+'_ATTACK','R'):createHoldDeclaration({roundNumber:1,actorId:'W',declarationId:'hold'})],seed});
};
function run(sim,countersEnabled=false){
  createRosterCombatScheduler(sim,{countersEnabled}).runUntilCombatSettled({maxCycles:500});
  return sim.events.snapshot();
}
const moves=events=>events.filter(e=>e.actorId==='R'&&['MOVE','COUNTER_MOVE'].includes(e.type));

test('Stage25AS Archer uses ordinary movement budget to establish range 6 before basic shots',()=>{
  const sim=setup('Archer',{row:4,col:4},{row:4,col:5}),e=run(sim),m=moves(e);
  assert.ok(m.length>0);assert.equal(m[0].payload.movementReason,'ARCHER_KITE');
  assert.ok(m.every(x=>x.payload.targetDistanceAfter<=6&&x.payload.targetDistanceAfter>x.payload.targetDistanceBefore));
  assert.equal(m.at(-1).payload.targetDistanceAfter,6);
  assert.ok(m.every(x=>x.payload.movementBefore-x.payload.movementAfter===1));
  assert.equal(sim.state.units.R.resources.attacksRemaining,0);
});
test('Stage25AS Archer range cap and alternative attack styles are unchanged',()=>{
  assert.equal(moves(run(setup('Archer',{row:4,col:4},{row:4,col:10}))).length,0);
  assert.equal(moves(run(setup('Archer',{row:4,col:4},{row:4,col:5},{ability:'COVER_FIRE'}))).length,0);
  const snipe=moves(run(setup('Archer',{row:4,col:4},{row:4,col:5},{ability:'SNIPE'})));
  assert.equal(snipe.length,3);assert.ok(snipe.every(x=>x.payload.movementReason==='STYLE_PRE_ATTACK_RETREAT'));
});
test('Stage25AS cornered Mystic takes a closer setup square then commits to actual separation',()=>{
  const sim=setup('Mystic',{row:0,col:0},{row:1,col:1});
  assert.equal(hasLegalThreatRetreatStep(sim.state,'R','W'),true);
  const e=run(sim),m=moves(e);
  assert.equal(m[0].payload.escapeMode,'ESCAPE_SETUP');assert.equal(m[0].payload.targetDistanceAfter,1);
  assert.equal(m[1].payload.escapeMode,'ESCAPE_ROUTE');assert.notDeepEqual(m[1].payload.to,{row:0,col:0});
  assert.ok(m.some(x=>x.payload.targetDistanceAfter>2));
  assert.ok(m.every(x=>x.payload.movementBefore-x.payload.movementAfter===1));
  assert.deepEqual(e,run(setup('Mystic',{row:0,col:0},{row:1,col:1})));
});
test('Stage25AS Mystic with actively pursuing melee and counters never teleports; same seed gives same events',()=>{
  const make=()=>setup('Mystic',{row:0,col:0},{row:1,col:1},{enemyAttacks:true});
  const e=run(make(),true),m=moves(e);assert.ok(m.length>0);assert.ok(m.some(x=>x.payload.escapeMode==='ESCAPE_SETUP'));
  assert.ok(m.every(x=>Math.abs(x.payload.from.row-x.payload.to.row)+Math.abs(x.payload.from.col-x.payload.to.col)===1));
  assert.deepEqual(e,run(make(),true));
});
test('Stage25AS escape planning respects movement resources and never moves into enemy square',()=>{
  const sim=setup('Mystic',{row:0,col:0},{row:1,col:1}),st=sim.state,escapeState={};
  let move=advanceThreatRetreatOneStep(st,'R','W',{rng:sim.rng,escapeState});
  assert.equal(move.result,KITE_RESULT.MOVE);assert.ok(escapeState.kiteEscapeGoal);
  assert.notDeepEqual(move.to,st.units.W.position);
  st.units.R.resources.movementRemaining=0;
  assert.equal(planThreatRetreatStep(st,'R','W',{rng:sim.rng,escapeGoal:escapeState.kiteEscapeGoal}).result,KITE_RESULT.NO_MOVEMENT);
  assert.equal(hasLegalThreatRetreatStep(st,'R','W',{escapeGoal:escapeState.kiteEscapeGoal}),false);
});
