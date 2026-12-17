// Stage 25AO — client-only competitive draft comparison.
// All stats, playable abilities and proc conditions come from the roster.
import { abilityCardModel, localizedAbilityCard } from './ability-cards.js';
import { language, translate } from './i18n.js';

const CATEGORIES=Object.freeze({
  damage:{en:'Damage / attack',fr:'Dégâts / attaque',color:'#b65358',proc:'#fb9b9d'},
  control:{en:'Hard CC / control',fr:'Entrave forte / contrôle',color:'#8262b7',proc:'#cdb0ff'},
  buff:{en:'Buff / protection',fr:'Bonus / protection',color:'#2c987e',proc:'#7ce9c3'},
  heal:{en:'Healing',fr:'Soins',color:'#6b9f45',proc:'#bce98f'},
  debuff:{en:'Debuff',fr:'Malus',color:'#bb853d',proc:'#f5d187'},
  utility:{en:'Utility',fr:'Utilitaire',color:'#438ab8',proc:'#9ed8ff'}
});
export const DRAFT_DEFAULT_VIEW='simple';

const words=(lang,en,fr)=>lang==='fr'?fr:en;
const chance=n=>Number.isFinite(n)&&n>0&&n<1;
const hasOnHit=(style)=>Boolean(style?.onHit&&(style.onHit.statusKey||style.onHit.defenseShredPct||style.onHit.chance));
const categoryFor=primary=>primary==='attack'?'damage':primary;

// A proc means a secondary on-hit effect or a specific roll to activate an
// effect, not the universal accuracy/crit roll, random damage/heal amount,
// self-cost or conditional base damage multiplier. 100% on-hit effects count.
export function draftProcDetails(a){
  const entries=[];
  const push=(kind,chance)=>entries.push({kind,chance:Number.isFinite(chance)?chance:null});
  if(a.basicProc)push('attack',a.basicProc.chance);
  if(hasOnHit(a.basicStyle))push('hit',a.basicStyle.onHit.chance??1);
  for(const effect of a.effects??[]){
    if(chance(effect.chance))push('effect',effect.chance);
    if(chance(effect.stunChance))push('effect',effect.stunChance);
    if(chance(effect.bounceChance))push('bounce',effect.bounceChance);
    if(effect.type==='APPLY_STATUS'&&effect.key==='bleed_imbue')push('hit',effect.data?.chance);
    if(effect.type==='APPLY_STATUS'&&effect.key==='poison_imbue')push('hit',1);
  }
  return entries;
}

export function draftChampionModel(archetype,lang=language()){
  const stats=[
    {key:'hp',label:words(lang,'HP','PV'),full:words(lang,'Maximum health','Points de vie maximum'),value:archetype.stats.maxHP},
    {key:'qkn',label:words(lang,'QKN','RAP'),full:words(lang,'Quickness — initiative priority','Rapidité — priorité d’initiative'),value:archetype.stats.QKN},
    {key:'sw',label:words(lang,'SW','FR'),full:words(lang,'Starting basic attack / counter swings per round','Frappes et ripostes disponibles au début de chaque manche'),value:archetype.combat.attacksMax}
  ];
  const entries=archetype.abilities.filter(a=>a.playable!==false).map(a=>{
    const model=abilityCardModel(null,a),view=localizedAbilityCard(model,lang);
    const category=categoryFor(model.primary),procs=draftProcDetails(a),hasProc=procs.length>0;
    const palette=CATEGORIES[category];
    const procLabels=procs.map(p=>{
      const label=({attack:words(lang,'Attack proc','Effet d’attaque'),hit:words(lang,'On-hit effect','Effet à l’impact'),effect:words(lang,'Effect chance','Chance d’effet'),bounce:words(lang,'Bounce chance','Chance de rebond')})[p.kind];
      return label+(p.chance===null?'':': '+Math.round(p.chance*100)+'%')+(['attack','hit'].includes(p.kind)?words(lang,' per successful hit',' par impact réussi'):'');
    });
    // Small companion dots expose secondary tactical jobs, including proc
    // outcomes on ordinary attacks; they never increase a slice's weight.
    const secondary=[...new Set(view.secondary
      .filter(e=>!['risk','mobilityDown'].includes(e.id)||a.id==='RAMPAGE')
      .map(e=>['poison','bleedChance'].includes(e.id)?'damage':categoryFor(e.category))
      .filter(c=>c!==category))];
    const procBadge=procs.length===1&&procs[0].chance!==null?'PROC '+Math.round(procs[0].chance*100)+'%':'PROC';
    return {id:a.id,name:view.label,category,categoryLabel:palette[lang==='fr'?'fr':'en'],color:hasProc?palette.proc:palette.color,hasProc,procLabels,procBadge,secondary,
      detail:[view.accessibleLabel,...procLabels].join(' · ')};
  });
  const categories=Object.entries(CATEGORIES).map(([key,c])=>({key,label:c[lang==='fr'?'fr':'en'],color:c.color,proc:c.proc}));
  const label=translate(archetype.id,lang);
  const summary=[label,...stats.map(s=>s.full+': '+s.value),...entries.map(e=>e.name+' — '+e.categoryLabel+(e.hasProc?' ('+e.procLabels.join(', ')+')':''))].join('; ');
  return {label,stats,entries,categories,summary};
}

export function draftPieGradient(entries){
  if(!entries.length)return '#162130';
  const step=360/entries.length,gap=Math.min(1.5,step*.08),stops=[];
  for(let i=0;i<entries.length;i++){
    const start=i*step,end=(i+1)*step;
    stops.push(entries[i].color+' '+start+'deg '+(end-gap)+'deg','#101824 '+(end-gap)+'deg '+end+'deg');
  }
  return 'conic-gradient('+stops.join(', ')+')';
}

const span=(doc,cls,txt)=>{const e=doc.createElement('span');e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const swatch=(doc,color,cls='draft-chart-swatch')=>{const e=span(doc,cls);e.style.backgroundColor=color;e.setAttribute('aria-hidden','true');return e;};
export function renderDraftLegend(container,lang=language()){
  const doc=container.ownerDocument;
  container.setAttribute('data-i18n-ignore','');
  const children=Object.values(CATEGORIES).map(c=>{
    const item=span(doc,'draft-legend-item');item.append(swatch(doc,c.color),span(doc,'',c[lang==='fr'?'fr':'en']));return item;
  });
  const proc=span(doc,'draft-legend-item draft-legend-proc');
  const chips=span(doc,'draft-proc-swatches');
  chips.append(swatch(doc,CATEGORIES.damage.color),swatch(doc,CATEGORIES.damage.proc));
  proc.append(chips,span(doc,'',words(lang,'Lighter + PROC = chance / on-hit','Clair + PROC = chance / impact')));
  const info=span(doc,'draft-legend-note',words(lang,'1 slice = 1 ability (primary) · small dots = secondary effects','1 part = 1 capacité (effet principal) · petits points = effets secondaires'));
  container.replaceChildren(...children,proc,info);
}

export function renderSimpleDraftCard(button,archetype,portrait,lang=language()){
  const doc=button.ownerDocument,model=draftChampionModel(archetype,lang);
  button.classList.add('draft-option-simple');
  button.setAttribute('data-i18n-ignore','');
  button.setAttribute('aria-label',model.summary);
  const top=span(doc,'draft-simple-header');
  const ident=span(doc,'draft-simple-ident');
  const name=doc.createElement('strong');name.textContent=model.label;
  const stats=span(doc,'draft-simple-stats');
  for(const s of model.stats){
    const stat=span(doc,'draft-simple-stat');stat.title=s.full;
    stat.append(span(doc,'draft-stat-label',s.label),span(doc,'draft-stat-value',String(s.value)));
    stats.append(stat);
  }
  ident.append(name,stats);top.append(portrait,ident);
  const overview=span(doc,'draft-simple-overview');
  const pie=span(doc,'draft-simple-pie');pie.style.background=draftPieGradient(model.entries);
  pie.setAttribute('role','img');
  pie.setAttribute('aria-label',words(lang,'Ability chart: ','Graphique des capacités : ')+model.entries.map(e=>e.name+' — '+e.categoryLabel+(e.hasProc?' + PROC':'')).join('; '));
  const list=span(doc,'draft-simple-abilities');
  for(const e of model.entries){
    const row=span(doc,'draft-simple-ability');row.title=e.detail;
    row.append(swatch(doc,e.color),span(doc,'draft-ability-label',e.name));
    const modifiers=span(doc,'draft-ability-modifiers');
    for(const category of e.secondary)modifiers.append(swatch(doc,CATEGORIES[category].color,'draft-secondary-swatch'));
    if(e.hasProc){const mark=span(doc,'draft-proc-label',e.procBadge);mark.title=e.procLabels.join(' · ');modifiers.append(mark);}
    row.append(modifiers);list.append(row);
  }
  overview.append(pie,list);button.append(top,overview);
  return model;
}
