// Stage 25AN: presentation-only major resolution beats.
// Derive from authoritative event ancestry, never from guessed target lists.
import { buildPresentationTimeline } from '../src/presentation.js';
import { getArchetype, ROSTER_IDS } from '../src/roster.js';
import { ABILITY_EFFECTS } from './ability-cards.js';
import { language, translate } from './i18n.js';

export function majorVfxProfile(ability){
  if(!ability||ability.playable===false||!ABILITY_EFFECTS[ability.id]||ability.actionKind==='BASIC_ATTACK')return null;
  const team=['ALL_ALLIES','ALL_ENEMIES'].includes(ability.targetType);
  const longCast=ability.completionDelayCycles>=4;
  if(!team&&!longCast)return null;
  // Milliseconds at full replay speed. Use the existing capped VFX clock.
  // A long cast gets a readable focus beat; team effects get more time.
  return {team,longCast,holdMs:team?(longCast?460:370):270,minTotalMs:team?(longCast?920:820):660};
}

const STATUS_NAMES={
  atk_up:['ATK ↑','ATQ ↑'],sdm_up:['MAG ↑','MAG ↑'],def_up:['DEF ↑','DÉF ↑'],res_up:['RES ↑','RÉS ↑'],
  atk_down:['ATK ↓','ATQ ↓'],sdm_down:['MAG ↓','MAG ↓'],def_down:['DEF ↓','DÉF ↓'],res_down:['RES ↓','RÉS ↓'],
  warhorn_attacks_up:['SW +1','FRAPPES +1'],warhorn_movement_up:['MOV +2','DÉPL. +2'],
  physical_shield:['Physical shield','Bouclier physique'],magic_shield:['Magic shield','Bouclier magique'],
  divine_shield:['Divine shield','Bouclier divin'],shield_redirect:['Intercept','Interception'],
  premonition:['Faster casts','Sorts accélérés'],dodge_up:['Dodge ↑','Esquive ↑'],ward:['Ward','Garde'],
  poison:['Poison','Poison'],blind:['Blind','Aveuglement'],stun:['Stun','Étourdissement'],
  invisible:['Invisible','Invisible'],flurry_style:['Flurry','Rafale'],attacks_max_up:['SW ↑','Frappes ↑'],
  movement_max_up:['MOV ↑','Dépl. ↑'],regen:['Regen','Régénération'],
  damage:['Damage','Dégâts'],heal:['Healing','Soin'],cleanse:['Cleanse','Purification'],
  remove:['Status removed','Effet dissipé'],revive:['Revive','Réanimation'],status:['Status changed','Effet modifié']
};
function changeFor(event){
  const p=event.payload??{};
  switch(event.type){
    case 'STATUS_APPLY':return Object.hasOwn(STATUS_NAMES,p.key)?p.key:'status';
    case 'STATUS_REMOVE':case 'STATUS_EXPIRE':
      // Arcane Echo's consumed charge belongs to the enclosing cast, not either resolution.
      if(p.reason==='CONSUMED_BY_NEXT_SPELL')return null;
      return String(p.reason??'').toUpperCase()==='CLEANSE'?'cleanse':'remove';
    case 'DAMAGE':return Number(p.amount)>0?'damage':null;
    case 'HEAL':return Number(p.amount)>0?'heal':null;
    case 'RESURRECT':return 'revive';
    default:return null;
  }
}

export function majorVfxText(beat,lang=language()){
  const label=translate(beat.label,lang);
  const title=translate(beat.archetypeId,lang)+'  ·  '+label;
  const index=lang==='fr'?1:0;
  const summary=beat.changes.map(key=>(STATUS_NAMES[key]??STATUS_NAMES.status)[index]).join('  ·  ')||(index?'Aucun changement de PV ou d’état':'No HP or status change');
  return {title,summary};
}

// Identify a successful spell resolution (or an ability's ACTION_COMPLETE).
// Echo resolves twice: the outer CAST_COMPLETE is not an additional beat.
// The last presentation command of each root includes all feedback children,
// including simultaneous groups, rather than pausing once per status or target.
export function buildMajorVfxPlan(events,state){
  const activeAction=new Map(),roots=new Map(),owner=new Map();
  for(const event of events){
    const p=event.payload??{},actorId=event.actorId;
    if(event.type==='ACTION_START')activeAction.set(actorId,p.actionId);
    const archetypeId=state?.units?.[actorId]?.archetypeId;
    const abilityId=p.abilityId??p.actionId??activeAction.get(actorId);
    const isRoot=(event.type==='CAST_COMPLETE'&&p.resolutionCount!==2)||
      (event.type==='SPELL_RESOLUTION'&&!p.spellbroken)||
      (event.type==='ACTION_COMPLETE'&&p.actionKind==='ABILITY'&&p.result!=='FIZZLE')||
      (event.type==='ITEM_COMPLETE'&&p.actionKind==='ITEM');
    let root=owner.get(event.parentEventId);
    if(isRoot&&ROSTER_IDS.includes(archetypeId)){
      const ability=getArchetype(archetypeId).abilities.find(a=>a.id===abilityId);
      const profile=majorVfxProfile(ability);
      if(profile){
        root={id:event.eventId,cycle:event.initiativeCycle,actorId,archetypeId,abilityId,label:ability.label,...profile,
          targets:new Map(),changes:new Set(),first:null,last:null};
        roots.set(root.id,root);
      }
    }
    if(!root||root.cycle!==event.initiativeCycle)continue;
    owner.set(event.eventId,root);
    const change=changeFor(event);
    if(change&&event.targetId){
      root.changes.add(change);
      if(!root.targets.has(event.targetId))root.targets.set(event.targetId,new Set());
      root.targets.get(event.targetId).add(change);
    }
  }
  for(const command of buildPresentationTimeline(events)){
    for(const id of new Set((command.sourceEventIds??[command.sourceEventId]).map(id=>owner.get(id)?.id).filter(Boolean))){
      const root=roots.get(id);root.first??=command.commandId;root.last=command.commandId;
    }
  }
  const starts=new Map(),ends=new Map();
  for(const root of roots.values()){
    if(!root.first||!root.last)continue;
    const beat={...root,changes:[...root.changes],targets:[...root.targets].map(([unitId,changes])=>({unitId,changes:[...changes]}))};
    starts.set(root.first,beat);ends.set(root.last,beat);
  }
  return {starts,ends};
}

export function withMajorVfx(adapter,plan,{now,finish}){
  const startTimes=new Map();
  return {async execute(command){
    const start=plan.starts.get(command.commandId);
    if(start)startTimes.set(start.id,now());
    await adapter.execute(command);
    const end=plan.ends.get(command.commandId);
    if(end){
      const elapsed=Math.max(0,now()-(startTimes.get(end.id)??now()));
      startTimes.delete(end.id);
      await finish(end,elapsed);
    }
  }};
}
