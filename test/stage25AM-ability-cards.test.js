import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setLanguage} from '../client/i18n.js';
import {ROSTER_IDS,getArchetype,getAbility,createRosterUnit} from '../src/roster.js';
import {ABILITY_EFFECTS,abilityCardModel,localizedAbilityCard,renderAbilityCard,refreshAbilityCards} from '../client/ability-cards.js';

const model=(archetype,id)=>abilityCardModel(null,getAbility(archetype,id));

test('Stage25AM every playable ability has curated tactical metadata and an exact bilingual card',()=>{
  const abilities=ROSTER_IDS.flatMap(id=>getArchetype(id).abilities.filter(a=>a.playable!==false));
  assert.equal(abilities.length,72);
  assert.deepEqual(Object.keys(ABILITY_EFFECTS).sort(),abilities.map(a=>a.id).sort());
  for(const a of abilities){
    const m=abilityCardModel(null,a),en=localizedAbilityCard(m,'en'),fr=localizedAbilityCard(m,'fr');
    assert.ok(['attack','damage','control','buff','heal','debuff','utility'].includes(m.primary),a.id);
    for(const v of [en,fr]){assert.ok(v.label&&v.primary.label&&v.scope.label&&v.scope.description&&v.accessibleLabel,a.id);assert.equal(v.secondary.length,m.effects.length-1);for(const e of v.secondary)assert.ok(e.label&&e.description&&e.icon);}
    assert.notEqual(en.accessibleLabel,fr.accessibleLabel,a.id);
    assert.equal(en.label,a.label);
  }
});
test('Stage25AM mixed effects and hard control keep appropriate primary colours',()=>{
  assert.deepEqual(model('Necromancer','POISON_BOLT').effects,['damage','poison','strip']);
  assert.equal(model('Mystic','MYSTIC_STUN').primary,'control');
  assert.equal(model('Mystic','MIND_SHATTER').primary,'damage');
  assert.equal(model('Paladin','SHIELD_BASH').primary,'damage');
  assert.equal(model('Cleric','ENIDS_BLESSING').primary,'heal');
  assert.equal(model('Warrior','WARHORN').primary,'buff');
  assert.equal(model('Shinobi','INVISIBILITY').primary,'utility');
  assert.equal(model('Rogue','EXPOSE').primary,'debuff');
  assert.equal(model('Mage','MAGE_ATTACK').primary,'attack');
  assert.deepEqual(model('Mage','MAGE_ATTACK').effects,['attack','stunChance']);
});
test('Stage25AM scope and friendly fire distinguish all enemy, friendly, area, distributed, and chain effects',()=>{
  for(const [archetype,id,scope,area] of [
    ['Mage','FIREBALL','area','5×5'],['Archer','VOLLEY','area','5×5'],['Cleric','PIERCING_LIGHT','enemyArea','7×7'],
    ['Electromancer','CHAIN_LIGHTNING','chain',null],['Electromancer','ELECTRICAL_STORM','both',null],
    ['Archer','COVER_FIRE','spread',null],['Warrior','WARHORN','allies',null],['Barbarian','WAR_CRY','enemies',null],
    ['Cleric','RESURRECTION','deadAlly',null],['Archer','RANGERS_FOCUS','ally',null],['Shinobi','DISPEL','any',null],
    ['Mage','ARCANE_ECHO','self',null],['Necromancer','POISON_BOLT','enemy',null]
  ]){const m=model(archetype,id);assert.equal(m.scope,scope,id);assert.equal(m.areaSize,area,id);}
  const flagged=ROSTER_IDS.flatMap(id=>getArchetype(id).abilities.filter(a=>a.playable!==false).filter(a=>abilityCardModel(null,a).friendlyFire).map(a=>a.id)).sort();
  assert.deepEqual(flagged,['CHAIN_LIGHTNING','FIREBALL','VOLLEY']);
  assert.equal(localizedAbilityCard(model('Cleric','PIERCING_LIGHT'),'fr').scope.label,'7×7 ENNEMIS');
});
test('Stage25AM limited uses are authoritative, including depletion, and do not mutate state',()=>{
  for(const [archetype,id,max] of [['Cleric','RESURRECTION',2],['Shinobi','REGEN_POTION',3],['Electromancer','GOD_TEMPEST',1]]){
    const ability=getAbility(archetype,id);
    const actor=createRosterUnit({archetypeId:archetype,unitId:'H0',side:'A',draftSlot:0,position:{row:0,col:0}});
    for(let n=max;n>=0;n--){actor.limitedUses[ability.usesKey??ability.id]=n;const before=JSON.stringify(actor);const m=abilityCardModel(actor,ability);assert.equal(m.remaining,n);for(const lang of ['en','fr']){const x=localizedAbilityCard(m,lang);assert.equal(x.uses.label,n+'/'+max);assert.equal(x.uses.exhausted,n===0);}assert.equal(JSON.stringify(actor),before);}
  }
  assert.equal(localizedAbilityCard(model('Mage','FIREBALL'),'en').uses,null);
});
test('Stage25AM reuses actual selection handlers, existing exhausted gate and live language refresh',()=>{
  const scene=readFileSync(new URL('../client/ros2-scene.js',import.meta.url),'utf8'),main=readFileSync(new URL('../client/main.js',import.meta.url),'utf8');
  assert.match(scene,/renderAbilityCard\(b,actor,a\)/);
  assert.match(scene,/b\.disabled=this\.busy\|\|actor\.lifeState!==LIFE_STATE\.ALIVE\|\|exhausted/);
  assert.match(scene,/this\.chooseAbility\(a\.id\)/);
  assert.match(main,/installLocalization\(\(\)=>\{refreshAbilityCards\(\);scene\.refreshLocalizedCanvas\?\.\(\)/);
});

// Minimal DOM contract exercise of the real renderer. Deliberately does not
// claim a browser layout test; no layout engine is involved.
test('Stage25AM card DOM renders icons and labels, then toggles both languages without replacing its button or handlers',()=>{
  class Element{
    constructor(doc,name){this.ownerDocument=doc;this.name=name;this.children=[];this.attrs={};this.dataset={};this.className='';this._text='';this.classList={add:(...cs)=>{this.className=[this.className,...cs].filter(Boolean).join(' ');}};}
    append(...els){this.children.push(...els);}
    prepend(...els){this.children.unshift(...els);}
    replaceChildren(...els){this.children=els;}
    setAttribute(key,val){this.attrs[key]=val;}
    get textContent(){return this._text+this.children.map(el=>el.textContent).join('');}
    set textContent(s){this._text=String(s);this.children=[];}
  }
  const doc={createElement(name){return new Element(doc,name);},createElementNS(ns,name){return new Element(doc,name);}};
  const fire=doc.createElement('button'),poison=doc.createElement('button'),res=doc.createElement('button');
  const buttons=[fire,poison,res],root={querySelectorAll:()=>buttons};
  const click=()=>42;fire.onclick=click;fire.setAttribute('aria-pressed','true');
  try{
    setLanguage('en');
    renderAbilityCard(fire,null,getAbility('Mage','FIREBALL'));
    renderAbilityCard(poison,null,getAbility('Necromancer','POISON_BOLT'));
    renderAbilityCard(res,{limitedUses:{resurrection:0}},getAbility('Cleric','RESURRECTION'));
    assert.match(fire.textContent,/5×5 AREA.*Fireball.*Friendly fire/);
    assert.match(poison.textContent,/Damage.*1 ENEMY.*Poison Bolt.*Poison.*Strip buff/);
    assert.equal(poison.dataset.palette,'damage debuff');
    assert.match(poison.className,/hybrid-card mix-2-debuff/);
    assert.equal(fire.dataset.palette,'damage');
    assert.match(res.textContent,/0\/2/);assert.match(res.title,/Exhausted/);
    assert.equal(fire.attrs['data-i18n-ignore'],'');
    setLanguage('fr');refreshAbilityCards(root);
    assert.match(fire.textContent,/5×5 ZONE.*Boule de feu.*Tir ami/);
    assert.match(poison.textContent,/Dégâts.*1 ENNEMI.*Trait empoisonné.*Poison.*Dissipation/);
    assert.equal(poison.dataset.palette,'damage debuff');
    assert.match(res.title,/Épuisé/);
    assert.equal(fire.onclick,click);assert.equal(fire.attrs['aria-pressed'],'true');
    setLanguage('en');refreshAbilityCards(root);
    assert.match(fire.textContent,/Fireball.*Friendly fire/);
    assert.equal(fire.onclick,click);
  }finally{setLanguage('en');}
});
