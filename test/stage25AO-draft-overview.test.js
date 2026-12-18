import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROSTER_IDS,getArchetype,getAbility} from '../src/roster.js';
import {DRAFT_DEFAULT_VIEW,draftChampionModel,draftCategory,draftPieGradient,renderDraftLegend,renderSimpleDraftCard} from '../client/draft-overview.js';

const model=(id,lang='en')=>draftChampionModel(getArchetype(id),lang);
const expected={
  Warrior:{attack:2,support:3,control:1},
  Barbarian:{attack:4,spell:1,support:1},
  Rogue:{attack:2,support:1,debuff:2,utility:1},
  Cleric:{attack:1,spell:1,support:4},
  Mage:{attack:1,spell:2,support:2,utility:1},
  Paladin:{attack:2,spell:1,support:3},
  Archer:{attack:4,support:1,debuff:1},
  Monk:{attack:2,support:4},
  Necromancer:{attack:1,spell:4,utility:1},
  Mystic:{attack:1,spell:1,support:1,control:3},
  Shinobi:{attack:1,support:2,debuff:1,utility:2},
  Electromancer:{attack:1,spell:2,support:2,utility:1}
};
test('Stage25AR chart covers all 72 playable abilities once, preserves authoritative stats, and provides bilingual two-word playstyles',()=>{
  let count=0;
  for(const id of ROSTER_IDS){
    const a=getArchetype(id),before=JSON.stringify(a),en=model(id),fr=model(id,'fr');
    assert.equal(en.entries.length,6,id);assert.equal(fr.entries.length,6,id);
    assert.deepEqual(en.entries.map(e=>e.id),a.abilities.filter(e=>e.playable!==false).map(e=>e.id));
    assert.deepEqual(en.stats.map(s=>s.value),[a.stats.maxHP,a.stats.QKN,a.combat.attacksMax]);
    assert.deepEqual(fr.stats.map(s=>s.value),en.stats.map(s=>s.value));
    assert.equal(en.playstyle.trim().split(/\s+/).length,2,id);assert.equal(fr.playstyle.trim().split(/\s+/).length,2,id);
    assert.notEqual(en.playstyle,fr.playstyle,id);
    assert.notEqual(en.summary,fr.summary,id);assert.equal(JSON.stringify(a),before);
    assert.deepEqual(Object.fromEntries(en.sectors.map(s=>[s.key,s.count])),expected[id],id);
    assert.deepEqual(fr.sectors.map(s=>[s.key,s.count,s.color]),en.sectors.map(s=>[s.key,s.count,s.color]));
    assert.equal(en.sectors.reduce((sum,s)=>sum+s.count,0),6);
    assert.equal(new Set(en.sectors.map(s=>s.color)).size,en.sectors.length);
    assert.equal(en.entries.some(e=>e.id==='SUMMON_FAERY'),false);
    count+=en.entries.length;
  }
  assert.equal(count,72);assert.equal(DRAFT_DEFAULT_VIEW,'simple');
});
test('Stage25AR category choice is tactical primary purpose, not proc rates or number of secondary effects',()=>{
  for(const [id,a,category] of [
    ['Warrior','WARRIOR_ATTACK','attack'],['Mage','MAGE_ATTACK','attack'],['Archer','VOLLEY','attack'],
    ['Mage','METEOR','spell'],['Necromancer','PLAGUE','spell'],['Necromancer','POISON_BOLT','spell'],
    ['Necromancer','PLAGUE_DETONATION','utility'],['Rogue','POISON_DAGGER','support'],
    ['Mystic','MYSTIC_STUN','control'],['Mystic','MENTAL_BREAKDOWN','control'],
    ['Cleric','ENIDS_BLESSING','support'],['Paladin','CLEANSE','support'],['Shinobi','REGEN_POTION','support'],
    ['Shinobi','DISPEL','debuff'],['Rogue','SHADOWSTEP','utility'],['Electromancer','ELECTRICAL_STORM','spell']
  ])assert.equal(draftCategory(getAbility(id,a)),category,a);
});
test('Stage25AR each category forms one contiguous pie sector with exact proportional size, in stable order',()=>{
  for(const id of ROSTER_IDS){
    const m=model(id),css=draftPieGradient(m.sectors);
    const actual=Array.from(css.matchAll(/(#[0-9a-f]{6}) ([\d.]+)deg ([\d.]+)deg/g)).map(m=>[m[1],Number(m[2]),Number(m[3])]);
    assert.equal(actual.length,m.sectors.length,id);
    let offset=0;
    for(let i=0;i<m.sectors.length;i++){
      const sector=m.sectors[i];
      assert.deepEqual(actual[i],[sector.color,offset*60,(offset+sector.count)*60]);
      offset+=sector.count;
    }
    assert.equal(offset,6,id);
    // Rearranging the underlying ability list should not change the pie.
    const a=getArchetype(id),shuffled={...a,abilities:[...a.abilities].reverse()};
    assert.equal(draftPieGradient(draftChampionModel(shuffled,'en').sectors),css,id);
  }
  assert.equal(draftPieGradient([]),'#162130');
  assert.equal(draftPieGradient([{color:'#ff0000',count:6}]),'conic-gradient(#ff0000 0deg 360deg)');
  assert.equal(draftPieGradient(model('Mystic').sectors),'conic-gradient(#d46564 0deg 60deg, #eea24f 60deg 120deg, #53b68b 120deg 180deg, #a98ce5 180deg 360deg)');
});
test('Stage25AR draft card has only portrait, champion identity, two-word role, three stats, and grouped pie; legend is shared',()=>{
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
  for(const lang of ['en','fr'])for(const id of ROSTER_IDS){
    const button=doc.createElement('button'),portrait=doc.createElement('img');const pick=()=>42;button.onclick=pick;button.disabled=true;
    const m=renderSimpleDraftCard(button,getArchetype(id),portrait,lang);
    assert.equal(button.onclick,pick);assert.equal(button.disabled,true);
    assert.equal(button.children.length,3);assert.equal(button.children[0],portrait);
    assert.equal(all(button,'draft-simple-style')[0].textContent,m.playstyle);
    assert.equal(all(button,'draft-simple-stat').length,3);
    assert.equal(all(button,'draft-simple-pie').length,1);
    assert.equal(all(button,'draft-simple-pie')[0].style.background,draftPieGradient(m.sectors));
    assert.equal(all(button,'draft-simple-pie')[0].title,m.chartSummary);
    assert.equal(all(button,'draft-simple-ability').length,0);
    assert.equal(all(button,'draft-proc-label').length,0);
    assert.equal(all(button,'draft-chart-swatch').length,0);
    assert.match(button.textContent,new RegExp(String(m.stats[0].value)));
    assert.ok(button.attrs['aria-label'].includes(lang==='fr'?'Rapidité':'Quickness'));
    assert.ok(button.attrs['aria-label'].includes(m.chartSummary));
    assert.doesNotMatch(button.textContent+' '+button.attrs['aria-label'],/PROC|Premonition|Prémonition|\d+%/i);
    const legend=doc.createElement('div');renderDraftLegend(legend,lang);
    assert.equal(all(legend,'draft-legend-item').length,6);
    assert.equal(all(legend,'draft-chart-swatch').length,6);
    assert.match(legend.textContent,lang==='fr'?/Bonus et soins/:/Buffs & heals/);
    assert.doesNotMatch(legend.textContent,/PROC/i);
  }
});
test('Stage25AR simple default and toggles remain wired into shared local and network draft without changing pick/ban handlers',()=>{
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
  assert.match(main,/installLocalization\(\(\)=>\{[\s\S]*?if\(networkDraftState\)renderNetworkDraft\(\);else if\(draftState\)renderDraft\(\);/);
  assert.match(css,/draft-pool\.draft-pool-simple\{grid-template-columns:repeat\(3/);
  assert.match(css,/@media\(min-width:1200px\).*repeat\(4/);
  assert.match(css,/\.draft-option\.draft-option-simple\{display:grid;grid-template-columns:46px minmax\(0,1fr\) 60px/);
  assert.doesNotMatch(css,/\.draft-proc-label|\.draft-simple-ability\{/);
});
