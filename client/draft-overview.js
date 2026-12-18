// Stage 25AR — compact, presentation-only draft profiles.
// Every playable ability contributes once to its primary tactical role.
import { ABILITY_EFFECTS } from './ability-cards.js';
import { language, translate } from './i18n.js';

// Order is fixed for every champion. A colour forms ONE contiguous sector,
// irrespective of ability list order or secondary/proc effects.
const CATEGORIES=Object.freeze({
  attack:{en:'Attacks',fr:'Attaques',color:'#d46564'},
  spell:{en:'Damage spells',fr:'Sorts offensifs',color:'#eea24f'},
  support:{en:'Buffs & heals',fr:'Bonus et soins',color:'#53b68b'},
  control:{en:'Control',fr:'Contrôle',color:'#a98ce5'},
  debuff:{en:'Debuffs',fr:'Malus',color:'#e0c85c'},
  utility:{en:'Utility',fr:'Utilitaire',color:'#58a9df'}
});
const PLAYSTYLES=Object.freeze({
  Warrior:{en:'Melee Guardian',fr:'Gardien martial'},
  Barbarian:{en:'Melee Bruiser',fr:'Combattant brutal'},
  Rogue:{en:'Precision Assassin',fr:'Assassin précis'},
  Cleric:{en:'Support Healer',fr:'Soigneur protecteur'},
  Mage:{en:'Damage Mage',fr:'Mage offensif'},
  Paladin:{en:'Melee Support',fr:'Soutien martial'},
  Archer:{en:'Ranged Attacker',fr:'Tireur offensif'},
  Monk:{en:'Melee Fighter',fr:'Combattant rapide'},
  Necromancer:{en:'Poison Mage',fr:'Mage venimeux'},
  Mystic:{en:'Control Mage',fr:'Mage contrôleur'},
  Shinobi:{en:'Stealth Assassin',fr:'Assassin furtif'},
  Electromancer:{en:'Hybrid Mage',fr:'Mage hybride'}
});
export const DRAFT_DEFAULT_VIEW='simple';

const words=(lang,en,fr)=>lang==='fr'?fr:en;
export function draftCategory(ability){
  const primary=ABILITY_EFFECTS[ability.id]?.[0];
  if(!primary)throw new Error('Missing draft role for '+ability.id);
  // Weapon/standard attacks and direct offensive non-spell abilities (e.g.
  // Volley) share red. Offensive spells get a separate orange category.
  if(ability.actionKind==='BASIC_ATTACK'||primary==='attack')return 'attack';
  if(primary==='damage')return ability.actionKind==='SPELL'?'spell':'attack';
  if(['buff','heal','cleanse'].includes(primary))return 'support';
  if(['control','hardControl'].includes(primary))return 'control';
  if(primary==='debuff'||primary==='utility')return primary;
  throw new Error('Unrecognized draft role: '+primary+' ('+ability.id+')');
}

export function draftChampionModel(archetype,lang=language()){
  const loc=lang==='fr'?'fr':'en';
  const label=translate(archetype.id,lang);
  const playstyle=PLAYSTYLES[archetype.id]?.[loc];
  if(!playstyle)throw new Error('Missing draft playstyle for '+archetype.id);
  const stats=[
    {key:'hp',label:words(lang,'HP','PV'),full:words(lang,'Maximum health','Points de vie maximum'),value:archetype.stats.maxHP},
    {key:'qkn',label:words(lang,'QKN','RAP'),full:words(lang,'Quickness — initiative priority','Rapidité — priorité d’initiative'),value:archetype.stats.QKN},
    {key:'sw',label:words(lang,'SW','FR'),full:words(lang,'Starting basic attack / counter swings per round','Frappes et ripostes disponibles au début de chaque manche'),value:archetype.combat.attacksMax}
  ];
  const entries=archetype.abilities.filter(a=>a.playable!==false).map(a=>({id:a.id,category:draftCategory(a)}));
  const categories=Object.entries(CATEGORIES).map(([key,c])=>({key,label:c[loc],color:c.color,count:entries.filter(e=>e.category===key).length}));
  const sectors=categories.filter(c=>c.count>0);
  const chartSummary=words(lang,'Ability mix: ','Répartition des capacités : ')+sectors.map(c=>c.label+' '+c.count+'/'+entries.length).join(' · ');
  const summary=[label,playstyle,...stats.map(s=>s.full+': '+s.value),chartSummary].join('; ');
  return {label,playstyle,stats,entries,categories,sectors,chartSummary,summary};
}

export function draftPieGradient(sectors){
  // No per-ability separators, tint variations, or duplicated wedges.
  // The boundaries use the exact cumulative number of abilities.
  const total=sectors.reduce((sum,s)=>sum+s.count,0);
  if(!total)return '#162130';
  let offset=0;
  const stops=[];
  for(const sector of sectors){
    if(!sector.count)continue;
    const start=offset/total*360;
    offset+=sector.count;
    const end=offset/total*360;
    stops.push(sector.color+' '+start+'deg '+end+'deg');
  }
  return 'conic-gradient('+stops.join(', ')+')';
}
const span=(doc,cls,txt)=>{const e=doc.createElement('span');e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const swatch=(doc,color)=>{const e=span(doc,'draft-chart-swatch');e.style.backgroundColor=color;e.setAttribute('aria-hidden','true');return e;};
export function renderDraftLegend(container,lang=language()){
  const doc=container.ownerDocument;
  container.setAttribute('data-i18n-ignore','');
  const children=Object.values(CATEGORIES).map(c=>{
    const item=span(doc,'draft-legend-item');item.append(swatch(doc,c.color),span(doc,'',c[lang==='fr'?'fr':'en']));return item;
  });
  container.setAttribute('aria-label',words(lang,'Ability mix — one category per playable ability','Répartition des capacités — une catégorie par capacité jouable'));
  container.replaceChildren(...children);
}

export function renderSimpleDraftCard(button,archetype,portrait,lang=language()){
  const doc=button.ownerDocument,model=draftChampionModel(archetype,lang);
  button.classList.add('draft-option-simple');
  button.setAttribute('data-i18n-ignore','');
  button.setAttribute('aria-label',model.summary);
  const ident=span(doc,'draft-simple-ident');
  const name=doc.createElement('strong');name.textContent=model.label;
  const playstyle=span(doc,'draft-simple-style',model.playstyle);
  const stats=span(doc,'draft-simple-stats');
  for(const s of model.stats){
    const stat=span(doc,'draft-simple-stat');stat.title=s.full;
    stat.append(span(doc,'draft-stat-label',s.label),span(doc,'draft-stat-value',String(s.value)));
    stats.append(stat);
  }
  ident.append(name,playstyle,stats);
  const pie=span(doc,'draft-simple-pie');pie.style.background=draftPieGradient(model.sectors);
  pie.setAttribute('role','img');
  pie.setAttribute('aria-label',model.chartSummary);
  // A short category-count tooltip gives a colour-independent reading
  // without adding per-ability text to the card.
  pie.title=model.chartSummary;
  button.append(portrait,ident,pie);
  return model;
}
