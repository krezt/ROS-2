import test from 'node:test';
import assert from 'node:assert/strict';
import {translate,setLanguage,language} from '../client/i18n.js';
import {ROSTER_IDS,getArchetype} from '../src/roster.js';
import fs from 'node:fs';
test('French and English toggle affects only presentation strings',()=>{
  for(const [source,fr] of [['LOCK ACTIONS','CONFIRMER LES ACTIONS'],['MISS','RATÉ'],['DODGE','ESQUIVE'],['RESIST','RÉSISTE'],['BLOCK','BLOQUÉ'],['INTERRUPTED','INTERROMPU'],['FIZZLE','ÉCHEC DU SORT'],['Rogue','Voleur'],['Fireball','Boule de feu'],['DEF DOWN END','DÉF − FIN'],['-250','-250']]){
    assert.equal(translate(source,'fr'),fr);assert.equal(translate(source,'en'),source);
  }
  setLanguage('fr');assert.equal(language(),'fr');setLanguage('en');assert.equal(language(),'en');
});
test('all playable roster ability labels and notes have a French entry (shared words may remain identical)',()=>{
  const same=new Set(['Mage','Paladin','Archer','Shinobi','Poison','Silence']);
  for(const id of ROSTER_IDS){const a=getArchetype(id);assert.notEqual(translate(a.identity,'fr'),a.identity);for(const b of a.abilities.filter(x=>x.playable!==false)){if(!same.has(b.label))assert.notEqual(translate(b.label,'fr'),b.label,b.id);if(b.note)assert.notEqual(translate(b.note,'fr'),b.note,b.id);}}
});
test('header contains both language controls and canvas callouts use localization',()=>{
  const html=fs.readFileSync(new URL('../client/index.html',import.meta.url),'utf8');const scene=fs.readFileSync(new URL('../client/ros2-scene.js',import.meta.url),'utf8');
  assert.match(html,/id="languageEn"/);assert.match(html,/id="languageFr"/);assert.match(scene,/String\(translate\(text\)\)/);
});
