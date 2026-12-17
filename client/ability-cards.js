// Stage 25AN — presentation-only tactical ability taxonomy and hybrid palettes.
// IDs, costs, targeting and effects continue to come from the authoritative roster.
import { abilityIntent } from '../src/playtest-harness.js';
import { abilityUsesRemaining } from '../src/client-foundation.js';
import { language, translate } from './i18n.js';

// The first entry is the primary tactical purpose, the rest are secondary effects.
// Explicit review by ability ID prevents a mixed-effect ability from being
// misclassified because of the order in which its engine effects execute.
export const ABILITY_EFFECTS = Object.freeze(Object.fromEntries(Object.entries({
  WARRIOR_ATTACK:['attack'], WARHORN:['buff'], POWER_STRIKE:['damage','mobilityDown'], INSULT:['hardControl'], SHIELDWALL:['buff','guard'], DIG_IN:['buff','heal','guard'],
  BARBARIAN_ATTACK:['attack'], BLOODLUST:['damage','risk'], WAR_CRY:['damage','debuff','heal'], SMASH:['damage','stunChance'], REND:['damage','debuff'], RAMPAGE:['buff','risk'],
  ROGUE_ATTACK:['attack'], BACKSTAB:['damage','pierce'], POISON_DAGGER:['buff','poison'], EXPOSE:['debuff','strip','mark'], SHADOWSTEP:['utility','stealth','buff'], SMOKE_BOMB:['debuff','blind','heal'],
  CLERIC_ATTACK:['attack','healChance'], DEFENSIVE_AURA:['heal','buff'], PIERCING_LIGHT:['damage','reveal'], GUARDIAN_ANGEL:['heal','guard'], ENIDS_BLESSING:['heal','cleanse'], RESURRECTION:['heal','revive','cleanse'],
  MAGE_ATTACK:['attack','stunChance'], ARCANE_SURGE:['buff','shift'], ARCANE_ECHO:['utility','echo'], METEOR:['damage','stunChance'], ARCANE_WARD:['buff','guard'], FIREBALL:['damage'],
  PALADIN_ATTACK:['attack','buffChance'], SHIELD_BASH:['damage','stunChance','guard'], DIVINE_SHIELD:['buff','guard'], CLEANSE:['cleanse','heal'], SANCTIFY:['buff','ward'], JUDGMENT:['damage','afflicted'],
  ARCHER_ATTACK:['attack'], RANGERS_FOCUS:['buff','heal','regen'], COVER_FIRE:['damage','blind'], VOLLEY:['damage'], SNIPE:['damage','retreat'], HUNTERS_MARK:['debuff','mark'],
  MONK_ATTACK:['attack','buffChance'], FLURRY:['buff'], PALM_HIT:['damage','stunChance'], CHI_WAVE:['cleanse'], COUNTERSTANCE:['buff','counter','mobility'], SECOND_WIND:['heal','cleanse','buff'],
  NECRO_ATTACK:['attack','drainChance'], LIFE_DRAIN:['damage','heal'], DEATH_TOUCH:['damage'], POISON_BOLT:['damage','poison','strip'], PLAGUE:['damage','poison'], PLAGUE_DETONATION:['utility','damage','poison'],
  MYSTIC_ATTACK:['attack','debuffChance'], MYSTIC_STUN:['hardControl'], BERSERK:['hardControl'], MENTAL_BREAKDOWN:['control','spellbreak'], MIND_SHATTER:['damage','blindChance'], PREMONITION:['buff','haste','dodge'],
  SHINOBI_ATTACK:['attack'], THIEFS_HASTE:['utility','mobility'], INVISIBILITY:['utility','stealth'], BLEED_STRIKE:['buff','bleedChance'], REGEN_POTION:['heal','cleanse'], DISPEL:['debuff','strip','cleanse'],
  ELECTRO_ATTACK:['attack','damageChance'], ELECTRICAL_STORM:['damage','heal','stunChance'], CHAIN_LIGHTNING:['damage'], GOD_TEMPEST:['heal','cleanse','buff'], SHIFT:['utility','shift'], POWER_SURGE:['buff']
}).map(([id,effects])=>[id,Object.freeze(effects)])));

const words=(en,fr,detailEn=en,detailFr=fr)=>({en,fr,detailEn,detailFr});
const EFFECTS={
  attack:['attack','sword',words('Attack','Attaque','Standard weapon attack','Attaque normale avec l’arme')],
  damage:['damage','sword',words('Damage','Dégâts')],
  control:['control','bolt',words('Control','Contrôle','Action-disrupting control','Entrave aux actions')],
  hardControl:['control','bolt',words('Hard CC','Entrave forte','Hard crowd control: disrupts or forces actions','Entrave forte : empêche ou force des actions')],
  buff:['buff','up',words('Buff','Bonus','Beneficial effect','Effet bénéfique')],
  heal:['heal','heart',words('Heal','Soin','Health recovery','Récupération de PV')],
  debuff:['debuff','down',words('Debuff','Malus','Negative status or weakening effect','Effet négatif ou affaiblissement')],
  utility:['utility','wind',words('Utility','Utilitaire','Tactical utility','Soutien tactique')],
  guard:['buff','shield',words('Shield','Bouclier','Damage protection or interception','Protection contre les dégâts ou interception')],
  ward:['buff','shield',words('Ward','Garde','Protection from negative effects','Protection contre les effets négatifs')],
  cleanse:['buff','sparkle',words('Cleanse','Purification','Removes applicable negative statuses','Dissipe les effets négatifs concernés')],
  strip:['debuff','strip',words('Strip buff','Dissipation','Removes beneficial effects','Dissipe les effets bénéfiques')],
  poison:['debuff','drop',words('Poison','Poison')],
  bleedChance:['debuff','drop',words('Bleed %','Saign. %','Chance to inflict Bleed on a hit','Chance d’infliger un saignement à l’impact')],
  stunChance:['control','bolt',words('Stun %','Étour. %','Chance to Stun','Chance d’étourdir')],
  blind:['debuff','eye',words('Blind','Aveugler','Applies Blind','Applique l’aveuglement')],
  blindChance:['debuff','eye',words('Blind %','Aveug. %','Chance to Blind','Chance d’aveugler')],
  mark:['debuff','target',words('Mark','Marque','Applies Marked','Applique une marque')],
  reveal:['utility','eye',words('Reveal','Révélation','Reveals invisible enemies','Révèle les ennemis invisibles')],
  revive:['heal','heart',words('Revive','Réanimation','Revives a KO’d ally','Ranime un allié K.-O.')],
  regen:['heal','heart',words('Regen','Régénération','Health recovery over time','Récupération de PV au fil des manches')],
  stealth:['utility','eye',words('Stealth','Furtivité','Grants Invisibility','Confère l’invisibilité')],
  shift:['utility','wind',words('Shift','Transfert','Reactive teleportation','Téléportation réactive')],
  echo:['utility','copy',words('Copy spell','Copie du sort','Spell duplication','Duplication de sort')],
  spellbreak:['control','bolt',words('Spellbreak','Brise-sort','Chance to cancel the next spell','Chance d’annuler le prochain sort')],
  counter:['buff','sword',words('Counter','Riposte','Enhances counterattacks','Améliore les ripostes')],
  mobility:['utility','wind',words('Movement','Déplacement','Increases movement','Augmente le déplacement')],
  mobilityDown:['debuff','wind',words('Move ↓','Dépl. ↓','Reduces own movement','Réduit son propre déplacement')],
  retreat:['utility','wind',words('Retreat','Repli','Attempts to retreat before attacking','Tente de reculer avant l’attaque')],
  risk:['debuff','warning',words('Trade-off','Risque','Self-imposed defensive drawback','Contrepartie défensive pour le lanceur')],
  pierce:['damage','sword',words('Pierce','Percée','Armour penetration','Pénétration d’armure')],
  afflicted:['damage','target',words('Afflicted ↑','Affligé ↑','Extra damage to afflicted targets','Dégâts accrus contre les cibles affligées')],
  haste:['buff','wind',words('Faster casts','Sorts rapides','Reduces ability completion time','Réduit le délai des capacités')],
  dodge:['buff','wind',words('Dodge ↑','Esquive ↑','Increases physical dodge','Augmente l’esquive physique')],
  healChance:['heal','heart',words('Heal %','Soin %','Chance for passive self-healing','Chance de soin passif')],
  buffChance:['buff','up',words('Buff %','Bonus %','Chance for passive stat buff','Chance de bonus passif')],
  debuffChance:['debuff','down',words('Debuff %','Malus %','Chance for passive stat reduction','Chance de malus passif')],
  damageChance:['damage','bolt',words('Damage %','Dégâts %','Chance for passive magical damage','Chance de dégâts magiques passifs')],
  drainChance:['heal','heart',words('Drain %','Drain %','Chance for passive damage and self-healing','Chance de dégâts passifs et de soin personnel')]
};

// A palette represents distinct tactical jobs, not every stat modifier. Same-hue
// effects (heal/benefit/cleanse) share green; passive attack procs and drawbacks
// remain icon-only. Poison is damage over time, not a separate debuff colour.
const PALETTE_OVERRIDES=Object.freeze({
  PLAGUE:['damage'], PLAGUE_DETONATION:['utility','damage'],
  POISON_DAGGER:['buff','damage'], BLEED_STRIKE:['buff','damage'],
  RAMPAGE:['buff','debuff']
});
export function abilityPalette(id){
  const effects=ABILITY_EFFECTS[id];
  if(!effects)throw new Error('Missing tactical card metadata: '+id);
  const hue=category=>category==='heal'?'buff':category;
  if(PALETTE_OVERRIDES[id])return [...PALETTE_OVERRIDES[id]];
  const primary=hue(EFFECTS[effects[0]][0]);
  if(primary==='attack')return ['attack'];
  return [...new Set([primary,...effects.slice(1)
    .filter(e=>!['risk','mobilityDown'].includes(e))
    .map(e=>e==='poison'?'damage':hue(EFFECTS[e][0]))])];
}

const SCOPES={
  self:['user',words('SELF','SOI','Caster only','Lanceur seulement')],
  enemy:['target',words('1 ENEMY','1 ENNEMI','One selected enemy','Un ennemi sélectionné')],
  ally:['user',words('1 ALLY','1 ALLIÉ','One selected ally','Un allié sélectionné')],
  deadAlly:['heart',words('KO ALLY','ALLIÉ K.-O.','One KO’d ally only','Un allié K.-O. seulement')],
  any:['target',words('1 UNIT','1 UNITÉ','One ally or enemy','Un allié ou un ennemi')],
  allies:['users',words('ALLIES','ALLIÉS','All living allies','Tous les alliés vivants')],
  enemies:['users',words('ENEMIES','ENNEMIS','All living enemies','Tous les ennemis vivants')],
  both:['users',words('BOTH TEAMS','2 ÉQUIPES','Damages enemies and heals allies','Inflige des dégâts aux ennemis et soigne les alliés')],
  area:['grid',words('AREA','ZONE','Ground-targeted area','Zone ciblée au sol')],
  enemyArea:['grid',words('AREA','ZONE','Only enemies in the selected area','Seuls les ennemis dans la zone ciblée')],
  chain:['chain',words('CHAIN','CHAÎNE','Starts on an enemy and may bounce between either team','Débute sur un ennemi et peut rebondir sur les deux équipes')],
  spread:['users',words('MULTI','MULTI','Choose an enemy; shots spread across living enemies','Choisis un ennemi; tirs répartis entre les ennemis vivants')]
};
function targetScope(a){
  if(a.effects?.some(e=>e.type==='CHAIN_LIGHTNING'))return 'chain';
  if(a.effects?.some(e=>e.type==='HYBRID_STORM'))return 'both';
  if(a.basicStyle?.targetDistribution==='BALANCED_LIVING_ENEMIES')return 'spread';
  if(a.targetType==='GROUND')return a.effects?.some(e=>e.type==='AOE_DAMAGE'&&e.hostileOnly===true)?'enemyArea':'area';
  if(a.targetType==='SELF')return 'self';
  if(a.targetType==='ALL_ALLIES')return 'allies';
  if(a.targetType==='ALL_ENEMIES')return 'enemies';
  if(a.deadTargetOnly)return 'deadAlly';
  const intent=abilityIntent(a);
  return intent==='ANY'?'any':intent==='ALLY'?'ally':'enemy';
}

export function abilityCardModel(actor,ability){
  const effects=ABILITY_EFFECTS[ability.id];
  if(!effects)throw new Error('Missing tactical card metadata: '+ability.id);
  const scope=targetScope(ability);
  const areaSize=ability.area?.shape?.match(/^SQUARE_(\d+)X(\d+)$/);
  const friendlyFire=ability.effects?.some(e=>e.type==='CHAIN_LIGHTNING'||(e.type==='AOE_DAMAGE'&&e.hostileOnly!==true&&e.friendlyOnly!==true))??false;
  return {id:ability.id,label:ability.label,effects,primary:EFFECTS[effects[0]][0],palette:abilityPalette(ability.id),scope,areaSize:areaSize?areaSize[1]+'×'+areaSize[2]:null,friendlyFire,remaining:abilityUsesRemaining(actor,ability),maxUses:ability.usesMax??null};
}

export function localizedAbilityCard(model,lang=language()){
  const fr=lang==='fr', short=w=>fr?w.fr:w.en, detail=w=>fr?w.detailFr:w.detailEn;
  const effectItems=model.effects.map(id=>{const [category,icon,w]=EFFECTS[id];return {id,category,icon,label:short(w),description:detail(w)};});
  const [scopeIcon,scopeWords]=SCOPES[model.scope];
  const scopeLabel=model.areaSize?model.areaSize+(model.scope==='enemyArea'?(fr?' ENNEMIS':' ENEMIES'):(fr?' ZONE':' AREA')):short(scopeWords);
  const scopeDescription=(model.areaSize?model.areaSize+' — ':'')+detail(scopeWords);
  const warning=model.friendlyFire?(fr?'Tir ami : peut blesser les alliés, y compris le lanceur':'Friendly fire: can damage allies, including the caster'):null;
  const uses=model.remaining===null?null:{label:model.remaining+'/'+model.maxUses,description:fr?model.remaining+'/'+model.maxUses+' utilisations restantes pour ce combat':model.remaining+'/'+model.maxUses+' uses remaining this match',exhausted:model.remaining===0};
  const label=translate(model.label,lang);
  return {label,primary:effectItems[0],secondary:effectItems.slice(1),scope:{label:scopeLabel,description:scopeDescription,icon:scopeIcon},warning,uses,
    accessibleLabel:[label,scopeDescription,...effectItems.map(e=>e.description),warning,uses?.description,uses?.exhausted?(fr?'Épuisé':'Exhausted'):null].filter(Boolean).join(' · ')};
}

// Small monochrome line icons, using one visual vocabulary for effect and scope.
// No font, CDN, or image assets are required, and every icon has a text equivalent.
const PATHS={
  sword:'M15 3l-3 9-9 3 3-3 9-9z M4 11l5 5 M3 16l-1 1', bolt:'M10 1L3 10h6l-1 7 7-10H9l1-6z',
  up:'M9 15V3 M4 8l5-5 5 5', down:'M9 3v12 M4 10l5 5 5-5',
  heart:'M9 15S1 10 1 5a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5-8 10-8 10z M6 8h6 M9 5v6',
  wind:'M1 6h11c4 0 4-5 1-5 M1 10h15 M1 14h10c4 0 4 5 1 4',
  shield:'M9 1l7 3v5c0 4-4 7-7 8-3-1-7-4-7-8V4z M6 9l2 2 5-5',
  strip:'M9 1l7 3v5c0 4-4 7-7 8-3-1-7-4-7-8V4z M3 15L15 3',
  sparkle:'M9 1l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  drop:'M9 1C7 5 3 8 3 12a6 6 0 0 0 12 0c0-4-4-7-6-11z',
  eye:'M1 9s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5z M9 6a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
  target:'M9 2a7 7 0 1 0 0 14 7 7 0 1 0 0-14z M9 0v5 M9 13v5 M0 9h5 M13 9h5',
  user:'M9 1a4 4 0 1 0 0 8 4 4 0 1 0 0-8z M2 17v-2c0-3 3-5 7-5s7 2 7 5v2z',
  users:'M6 2a3 3 0 1 0 0 6 3 3 0 1 0 0-6z M1 16v-2c0-3 2-5 5-5s5 2 5 5v2z M12 2a3 3 0 0 1 0 6 M13 10c3 0 4 2 4 4v2h-3',
  grid:'M2 2h14v14H2z M2 7h14 M2 11h14 M7 2v14 M11 2v14',
  chain:'M7 2h4a4 4 0 0 1 0 8h-1 M8 8H7a4 4 0 0 0 0 8h4 M6 9h6',
  copy:'M6 1h11v11h-4 M1 6h11v11H1z',
  warning:'M9 1l8 15H1z M9 6v4 M9 13v.5',
  lock:'M4 8h10v9H4z M6 8V5a3 3 0 0 1 6 0v3'
};
function icon(doc,name){
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 18 18');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('am-icon');
  const p=doc.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',PATHS[name]);svg.append(p);return svg;
}
function span(doc,cls,text){const el=doc.createElement('span');el.className=cls;if(text!=null)el.textContent=text;return el;}
function tag(doc,cls,ico,label,description){
  const s=span(doc,cls);s.append(icon(doc,ico),span(doc,'am-label',label));s.title=description;return s;
}
const cards=new WeakMap();
function updateCard(button,model){
  const doc=button.ownerDocument, view=localizedAbilityCard(model);
  const top=span(doc,'am-top');
  top.append(tag(doc,'am-primary am-'+view.primary.category,view.primary.icon,view.primary.label,view.primary.description),
    tag(doc,'am-scope',view.scope.icon,view.scope.label,view.scope.description));
  const nameRow=span(doc,'am-name-row');nameRow.append(span(doc,'ability-name',view.label));
  if(view.uses){const uses=span(doc,'am-uses'+(view.uses.exhausted?' am-empty':''),view.uses.label);uses.title=view.uses.description;
    if(view.uses.exhausted)uses.prepend(icon(doc,'lock'));nameRow.append(uses);}
  const bottom=span(doc,'am-secondary');
  for(const e of view.secondary)bottom.append(tag(doc,'am-effect am-'+e.category,e.icon,e.label,e.description));
  if(view.warning)bottom.append(tag(doc,'am-effect am-warning','warning',language()==='fr'?'Tir ami':'Friendly fire',view.warning));
  button.replaceChildren(top,nameRow,bottom);
  button.setAttribute('aria-label',view.accessibleLabel);button.title=view.accessibleLabel;
}
export function renderAbilityCard(button,actor,ability){
  const model=abilityCardModel(actor,ability);
  button.classList.add('ability-card','effect-'+model.primary);
  button.setAttribute('data-i18n-ignore',''); // Exactly localized here, not by phrase substitutions.
  button.dataset.abilityId=model.id;
  button.dataset.palette=model.palette.join(' ');
  if(model.palette.length>1)button.classList.add('hybrid-card',...model.palette.slice(1).map((h,i)=>'mix-'+(i+2)+'-'+h));
  cards.set(button,model);updateCard(button,model);
  return model;
}
export function refreshAbilityCards(root=document){
  for(const button of root.querySelectorAll('.ability-card')){const model=cards.get(button);if(model)updateCard(button,model);}
}
