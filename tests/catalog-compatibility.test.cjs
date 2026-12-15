const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const page=path.resolve(__dirname,'../page'),catalog=require('../page/script/catalog.js'),modes=require('../page/script/modes.js'),{legacyDocument}=require('../tools/export-legacy.cjs');
const read=p=>JSON.parse(fs.readFileSync(path.join(page,p),'utf8'));
const semantic=x=>Array.isArray(x)?x.map(semantic):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>!['template','raster'].includes(k)&&x[k]!==undefined).map(k=>[k,semantic(x[k])])):x;
// Legacy arrays contain the original wording but cannot encode Classic faces.
// Derive the expected overrides from the source record, independently of modes.apply.
function expectedClassic(card,record){
 const original=modes.apply(card,'classic');
 const face=record.render.template?.classic;
 if(!face)return original;
 assert.equal(card.exp,'sow',card.id);
 assert.ok(['combat','orders','events'].includes(card.category),card.id);
 const artSrc='factions/'+card.factionId+'/classic/'+record.asset.file.replace(/\.jpg$/,'.png');
 assert.equal(face.picture,artSrc,card.id);
 const expected={...original,renderMode:'raster',artSrc};
 if(Object.hasOwn(face,'title')){
  assert.ok(typeof face.title==='string'&&face.title.trim(),card.id);
  assert.notEqual(face.title,original.title,card.id);
  return {...expected,originalTitle:original.title,title:face.title,label:face.title,text:{...original.text,title:face.title}};
 }
 return expected;
}
test('one text.json per faction preserves the cached legacy contract in every mode',()=>{
 const general=read('factions/general.json'),rnb=read('data/rnb.json');let count=0,factions=0,faces=0,titles=0,composites=0;
 for(const exp of general.expansion.folder){const doc=read('factions/'+exp+'/faction.json');for(const fac of doc.folder){
  const id=exp+'/'+fac,data=read('factions/'+id+'/text.json'),old=legacyDocument(data),name=doc.name[doc.folder.indexOf(fac)];
  assert.equal(fs.existsSync(path.join(page,'factions',id,'cards.json')),false,'No duplicate source '+id);
  assert.equal(data.id,id);assert.deepEqual(catalog.manifest(general,data),catalog.manifest(general,old));
  const current=catalog.factionCards(general,data,exp,fac,name),legacy=catalog.factionCards(general,old,exp,fac,name);
  const records=new Map(data.cards.map(c=>[c.id,c]));
  assert.deepEqual(semantic(current),semantic(legacy),id+' original');
  for(const mode of ['classic','updated','rnb']){
   const apply=c=>modes.apply(c,mode,mode==='rnb'?rnb:null);
   const expected=legacy.map(c=>mode==='classic'?expectedClassic(c,records.get(c.id)):apply(c));
   assert.deepEqual(semantic(current.map(apply)),semantic(expected),id+' '+mode);
  }
  for(const card of current){
   if(exp!=='sow'||!['combat','orders','events'].includes(card.category))continue;
   const classic=modes.apply(card,'classic');
   if(classic.renderMode==='composite')composites++;
   if(classic.artSrc){faces++;if(classic.originalTitle)titles++;}
  }
  count+=current.length;factions++;
 }}assert.equal(factions,16);assert.equal(count,551);
 assert.deepEqual({faces,titles,composites},{faces:68,titles:12,composites:40});
});
test('only Updated uses the eight finished SoW sheet sides and their abilities',()=>{
 const general=read('factions/general.json'),rnb=read('data/rnb.json'),doc=read('factions/sow/faction.json');
 assert.equal(doc.folder.length,4);
 for(const fac of doc.folder){
  const data=read('factions/sow/'+fac+'/text.json'),sheet=data.factionSheet;
  const cards=catalog.factionCards(general,data,'sow',fac).filter(c=>c.kind==='sheet');
  assert.deepEqual(cards.map(c=>c.text.side).sort(),['back','front'],data.id);
  for(const card of cards){
   const updated=modes.apply(card,'updated'),side=sheet.updated[card.text.side];
   const abilities=sheet.updated.abilities||sheet.abilities;
   assert.equal(updated.renderMode,'raster',card.id);
   assert.equal(updated.artSrc,side.picture,card.id);
   assert.equal(updated.template.preview,side.preview,card.id);
   assert.equal(updated.text.crop,null,card.id);
   assert.deepEqual(updated.text.sheet.abilities,abilities,card.id);
   assert.equal(updated.text.general,abilities.map(a=>a.title+': '+a.text).join(' *newpara* '),card.id);
   for(const mode of ['classic','rnb']){
    const original=modes.apply(card,mode,rnb);
    assert.equal(original.renderMode,mode==='classic'?'raster':'composite',card.id);
    assert.equal(original.artSrc,undefined,card.id);
    assert.deepEqual(original.text.crop,card.text.crop,card.id);
    assert.deepEqual(original.text.sheet.abilities,sheet.abilities,card.id);
   }
  }
 }
});
test('print fingerprints include the sole faction source and shared runtime inputs',()=>{
 for(const mode of ['classic','updated','rnb']){const paths=catalog.sourcePaths('base','chaos',mode);assert.ok(paths.includes('factions/base/chaos/text.json'));assert.ok(paths.includes('data/prepared-templates.json'));assert.ok(paths.includes('data/render-profiles.json'));assert.equal(paths.some(p=>p.endsWith('/cards.json')),false);assert.equal(paths.includes('data/rnb.json'),mode==='rnb');assert.equal(new Set(paths).size,paths.length);}
});
