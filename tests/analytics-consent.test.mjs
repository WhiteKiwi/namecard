import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync('src/analytics.js','utf8');
function run({choice=null,origin='https://example.test',blocked=false}={}) {
  const scripts=[],listeners={},nodes=new Map();
  const storage={getItem(){if(blocked)throw Error();return choice;},setItem(key,value){if(blocked)throw Error();choice=value;}};
  let reloads=0;
  const context={URL,Date,NAMECARD_CONFIG:{siteUrl:'https://example.test',gaMeasurementId:'G-TEST'},location:{origin,reload(){reloads++;}},localStorage:storage,document:{
    getElementById(id){if(!nodes.has(id)) nodes.set(id,{addEventListener(_type,fn){listeners[id]=fn;}});return nodes.get(id);},
    createElement(){return {};},head:{append(script){scripts.push(script);}}
  },addEventListener(type,fn){listeners[type]=fn;}};
  context.window=context;
  vm.createContext(context);vm.runInContext(source,context);
  return {context,scripts,listeners,reloads:()=>reloads,choice:()=>choice};
}
test('unknown, denied and storage failure never load or send',()=>{
  for(const options of [{},{choice:'deny'},{choice:'unknown'},{blocked:true}]) {
    const result=run(options);result.context.trackNamecard('card_view');
    assert.equal(result.scripts.length,0);
    assert.equal(result.context.dataLayer,undefined);
    if(options.blocked) {result.listeners['analytics-allow']();assert.equal(result.scripts.length,0);}
  }
});
test('allow starts one tag with advertising denied and canonical event; deny disables immediately',()=>{
  const r=run();r.listeners['analytics-allow']();r.listeners['analytics-allow']();
  assert.equal(r.scripts.length,1); assert.equal(r.choice(),'allow');
  const calls=r.context.dataLayer.map(args=>Array.from(args));
  assert.equal(calls[0][2].ad_storage,'denied');
  assert.equal(calls[1][2].analytics_storage,'granted');
  assert.equal(calls.at(-1)[2].page_location,'https://example.test/');
  r.listeners['analytics-deny']();r.context.trackNamecard('card_view');
  assert.equal(r.context['ga-disable-G-TEST'],true);
  assert.equal(r.context.dataLayer.length,calls.length);
  assert.equal(r.reloads(),1);
});
test('saved allow cannot activate on a noncanonical origin',()=>{
  const r=run({choice:'allow',origin:'http://localhost:4173'});
  assert.equal(r.scripts.length,0);
});
