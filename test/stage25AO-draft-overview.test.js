import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROSTER_IDS,getArchetype,getAbility} from '../src/roster.js';
import {DRAFT_DEFAULT_VIEW,draftChampionModel,draftProcDetails,draftPieGradient,renderDraftLegend,renderSimpleDraftCard} from '../client/draft-overview.js';

const model=(id,lang='en')=>draftChampionModel(getArchetype(id),lang);
const entry=(id,abilityId)=>model(id).entries.find(e=>e.id===abilityId);
test('Stage25AO draft chart covers 72 playable abilities, excludes gated experiments and uses exact base roster stats',()=>{
  let count=0;
  for(const id of ROSTER_IDS){
    const a=getArchetype(id), before=JSON.stringify(a),en=model(id),fr=model(id,'fr');
    assert.equal(en.entries.length,6,id);assert.equal(fr.entries.length,6,id);
    assert.deepEqual(en.entries.map(e=>e.id),a.abilities.filter(e=>e.playable!==false).map(e=>e.id));
    assert.deepEqual(en.stats.map(s=>s.value),[a.stats.maxHP,a.stats.QKN,a.combat.attacksMax]);
    assert.deepEqual(fr.stats.map(s=>s.value),en.stats.map(s=>s.value));
    assert.deepEqual(fr.entries.map(e=>e.color),en.entries.map(e=>e.color));
    assert.notEqual(en.summary,fr.summary,id);assert.equal(JSON.stringify(a),before);
    for(const e of en.entries){assert.ok(e.name&&e.categoryLabel&&e.detail&&/^#[0-9a-f]{6}$/i.test(e.color),e.id);}
    assert.equal(en.entries.filter(e=>e.id==='SUMMON_FAERY').length,0);
    count+=en.entries.length;
  }
  assert.equal(count,72);
  assert.equal(DRAFT_DEFAULT_VIEW,'simple');
});
test('Stage25AO proc distinctions are consistent with chance and on-hit triggers, not generic RNG',()=>{
  for(const [id,a,chance] of [['Mage','MAGE_ATTACK',.06],['Mage','METEOR',.30],['Archer','COVER_FIRE',1],['Barbarian','REND',1],['Rogue','POISON_DAGGER',1],['Mystic','MYSTIC_STUN',.45],['Electromancer','ELECTRICAL_STORM',.15],['Shinobi','BLEED_STRIKE',.15],['Electromancer','CHAIN_LIGHTNING',.80]]){
    const e=entry(id,a);assert.ok(e.hasProc,a);assert.equal(draftProcDetails(getAbility(id,a))[0].chance,chance,a);assert.equal(e.procBadge,'PROC '+Math.round(chance*100)+'%',a);
  }
  for(const [id,a] of [['Warrior','WARRIOR_ATTACK'],['Mage','FIREBALL'],['Necromancer','POISON_BOLT'],['Necromancer','PLAGUE'],['Paladin','JUDGMENT'],['Cleric','ENIDS_BLESSING'],['Rogue','BACKSTAB']])assert.equal(entry(id,a).hasProc,false,a);
  assert.notEqual(entry('Warrior','WARRIOR_ATTACK').color,entry('Mage','MAGE_ATTACK').color);
  assert.equal(entry('Mystic','MYSTIC_STUN').category,'control');
  assert.equal(entry('Necromancer','PLAGUE').category,'damage');
  assert.equal(entry('Necromancer','PLAGUE_DETONATION').category,'utility');
  assert.deepEqual(entry('Mage','MAGE_ATTACK').secondary,['control']);
  assert.deepEqual(entry('Necromancer','POISON_BOLT').secondary,['debuff']);
  assert.deepEqual(entry('Electromancer','ELECTRICAL_STORM').secondary,['heal','control']);
  assert.deepEqual(entry('Barbarian','RAMPAGE').secondary,['debuff']);
});
test('Stage25AO pie gives each of six abilities equal 60-degree weight, regardless of damage or proc rate',()=>{
  const entries=model('Mystic').entries,css=draftPieGradient(entries);
  assert.match(css,/^conic-gradient\(/);
  for(let i=0;i<6;i++){
    assert.ok(css.includes(entries[i].color+' '+(i*60)+'deg '+((i+1)*60-1.5)+'deg'),String(i));
    assert.ok(css.includes('#101824 '+((i+1)*60-1.5)+'deg '+((i+1)*60)+'deg'));
  }
  assert.equal(draftPieGradient([]),'#162130');
});
test('Stage25AO bilingual draft DOM includes six names, six primary swatches, actual stats and proc markers; leaves the pick button and portrait intact',()=>{
  class Element{
    constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.attrs={};this.style={};this.className='';this._text='';this.classList={add:(...cls)=>{this.className=[this.className,...cls].filter(Boolean).join(' ');}};}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    setAttribute(k,v){this.attrs[k]=v;}
    set textContent(v){this._text=String(v);this.children=[];}
    get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ');}
  }
  const doc={createElement:t=>new Element(doc,t)};
  const all=(node,cls)=>[...((node.className??'').split(' ').includes(cls)?[node]:[]),...node.children.flatMap(n=>all(n,cls))];
  for(const lang of ['en','fr']){
    const button=doc.createElement('button'),portrait=doc.createElement('img');const pick=()=>42;button.onclick=pick;button.disabled=true;
    renderSimpleDraftCard(button,getArchetype('Mystic'),portrait,lang);
    assert.equal(button.onclick,pick);assert.equal(button.disabled,true);
    assert.equal(button.children[0].children[0],portrait);
    assert.equal(all(button,'draft-simple-ability').length,6);
    assert.equal(all(button,'draft-simple-stat').length,3);
    assert.equal(all(button,'draft-proc-label').length,5);
    assert.equal(all(button,'draft-simple-pie').length,1);
    assert.ok(all(button,'draft-simple-pie')[0].style.background.startsWith('conic-gradient('));
    assert.match(button.textContent,/1700/);assert.match(button.textContent,/27/);
    assert.ok(button.attrs['aria-label'].includes(lang==='fr'?'Rapidité':'Quickness'));
    assert.ok(button.textContent.includes(lang==='fr'?'Prémonition':'Premonition'));
    const legend=doc.createElement('div');renderDraftLegend(legend,lang);
    assert.equal(all(legend,'draft-legend-item').length,7);
    assert.match(legend.textContent,lang==='fr'?/1 part = 1 capacité/:/1 slice = 1 ability/);
  }
});
test('Stage25AO simple default and toggles are wired into shared, local and network draft without changing pick/ban handlers',()=>{
  const main=readFileSync(new URL('../client/main.js',import.meta.url),'utf8'),html=readFileSync(new URL('../client/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../client/styles.css',import.meta.url),'utf8');
  assert.match(html,/id="draftSimpleButton" class="active" aria-pressed="true"/);
  assert.match(main,/let draftView=DRAFT_DEFAULT_VIEW/);
  assert.match(main,/q\('draftClassicButton'\)\.onclick=\(\)=>selectDraftView\('classic'\)/);
  assert.match(main,/function renderNetworkDraft\(\)[\s\S]*?syncDraftView\(\);[\s\S]*?createDraftOption\(id,archetype,\{banMode:banPhase,disabled:!mine\|\|complete\}\)/);
  assert.match(main,/function renderDraft\(\)[\s\S]*?syncDraftView\(\);[\s\S]*?createDraftOption\(id,archetype,\{disabled:!mine\|\|draftComplete\(\)\}\)/);
  assert.match(main,/banPhase\?socket\?\.submitDraftBan\(id\):socket\?\.submitDraftPick\(id\)/);
  assert.match(main,/b\.onclick=\(\)=>commitDraftPick\(SIDE\.A,id\)/);
  assert.match(main,/if\(draftView==='simple'\)\{renderSimpleDraftCard\(b,archetype,portrait\);return b;\}/);
  assert.match(main,/desc\.textContent=archetype\?\.identity/);
  assert.match(css,/draft-pool\.draft-pool-simple\{grid-template-columns:repeat\(3/);
  assert.match(css,/@media\(min-width:1200px\).*repeat\(4/);
});
