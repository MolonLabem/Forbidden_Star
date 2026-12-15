const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),page=path.join(root,'page');
const catalog=require('../page/script/catalog.js'),model=require('../page/script/faction-data.js'),legacy=require('./export-legacy.cjs');
const {inputs,hash}=require('./template-inputs.cjs');
const read=p=>JSON.parse(fs.readFileSync(path.join(page,p),'utf8'));
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function localAsset(relative){const file=path.resolve(page,relative.split('?')[0]);assert.ok(file.startsWith(page+path.sep),'Asset escapes page: '+relative);assert.ok(fs.statSync(file).isFile(),'Missing asset: '+relative);return file;}
function validateSowImages(texts){
 const images={};
 function check(actual,expected){
  assert.equal(actual,expected);
  assert.ok(!Object.hasOwn(images,actual),'Repeated SoW image '+actual);
  images[actual]=digest(localAsset(actual));
 }
 for(const [id,data] of Object.entries(texts)){
  if(!id.startsWith('sow/'))continue;
  const folder='factions/'+id+'/';
  for(const record of data.cards){
   const face=record.render.template?.classic;
   if(face)check(face.picture,folder+'classic/'+record.asset.file.replace(/\.jpg$/,'.png'));
  }
  for(const side of ['front','back']){
   const image=data.factionSheet.updated[side],base=folder+'faction_card/fv-'+side;
   check(image.picture,base+'.webp');
   check(image.preview,base+'-preview.webp');
  }
 }
 // Sorted path → SHA-256 map of the 68 Classic faces (d979cb8) and 16 sheet files (8ce11fa).
 assert.equal(Object.keys(images).length,84);
 assert.equal(hash(images),'0f39baef493431e48a644f18d4eef1630cf4c658c8e6b96a6e2bf9857c5addf7','SoW image fingerprints');
}
function validatePrepared(job,asset){
 const id=job.key;
 assert.ok(asset,'Missing prepared asset '+id);
 assert.equal(asset.cardId,job.recipe.cardId,id);
 assert.equal(asset.mode,job.recipe.mode,id);
 assert.equal(asset.output,job.recipe.output,id);
 assert.equal(digest(localAsset(asset.output)),asset.sha256,'Prepared PNG hash '+id);
 assert.deepEqual(asset.sourceHashes,job.sourceHashes,id);
 // 87a47a8 generated the stored PNGs. All 355 recipe comparisons were pixel-exact
 // with 8ce11fa. Any other renderer change requires fresh verification.
 if(asset.rendererHash!==job.rendererHash){
  assert.equal(asset.rendererHash,'e671fbea727bc915a011330e72181f5524f0557f37a22c52963a879cf9f7cb2b','Unverified preparation renderer '+id);
  assert.equal(job.rendererHash,'f2497305dcfb7382cf3805bd3f5ce4969b66ac02008b620108585d465fbc1d6b','Unverified runtime renderer '+id);
 }
 assert.equal(asset.inputHash,job.inputHashFor(asset.rendererHash),'Stale prepared input '+id);
 assert.deepEqual(asset.comparisons.map(c=>c.mode),job.comparisons.map(c=>c.mode),'Missing comparisons '+id);
 assert.ok(asset.comparisons.every(c=>c.changedPixels===0&&c.maxDelta===0&&c.pixels>0&&!c.error),'Invalid comparison '+id);
}
function validate(){
 const general=read('factions/general.json'),docs={},texts={},allIds=new Set();let total=0,hashes=0;
 for(const exp of general.expansion.folder){const doc=docs[exp]=read('factions/'+exp+'/faction.json');for(const fac of doc.folder){
  const id=exp+'/'+fac,data=texts[id]=read('factions/'+id+'/text.json');model.validate(data);
  const cards=catalog.factionCards(general,data,exp,fac,doc.name[doc.folder.indexOf(fac)]);
  for(const card of cards){assert.ok(!allIds.has(card.id),'Duplicate card ID: '+card.id);allIds.add(card.id);localAsset(card.src.split('?')[0]);
   const t=card.template;if(t?.picture)localAsset(t.picture);if(t?.artwork){assert.equal(digest(localAsset(t.artwork.src)),t.artwork.sha256,'Artwork hash: '+card.id);hashes++;}
   if(t?.frame)localAsset(t.frame.picture);
  }
  for(const [file,hash] of Object.entries(data.provenance?.wordingSource?.imageSha256||{})){assert.equal(digest(localAsset('factions/'+id+'/'+file)),hash,'Original raster hash: '+id+'/'+file);hashes++;}
  for(const asset of Object.values(data.provenance?.assetSources||{})){assert.match(asset.sha256,/^[a-f0-9]{64}$/);}
  total+=cards.length;
 }}
 const spec=read('data/print-catalog.json'),rnb=read('data/rnb.json');
 for(const mode of ['classic','updated','rnb']){const print=catalog.printCatalog(spec,general,docs,texts,mode,mode==='rnb'?rnb:null);assert.equal(print.cards.length,324,'Print eligibility changed');assert.ok(print.cards.every(c=>c.exp!=='dl'),'DL printing remains excluded');}
 for(const [id,shape] of Object.entries({'dl/adeptuscustodes':[5,4,3,2],'dl/leaguesofvotann':[5,5,4,3]}))assert.deepEqual(catalog.manifest(general,texts[id]).combat.map(g=>g.length),shape,id+' combat groups');
 assert.equal(catalog.manifest(general,texts['dl/adeptuscustodes']).orders.length,6);
 assert.equal(catalog.manifest(general,texts['dl/genestealercult']).orders.length,6);
 assert.equal(catalog.manifest(general,texts['dl/leaguesofvotann']).orders.length,6);
 assert.equal(catalog.manifest(general,texts['dl/thousandsons']).events.length,9);
 for(const [id,data] of Object.entries(texts)){
  const manifest=catalog.manifest(general,data);if(id.startsWith('dl/'))assert.deepEqual(manifest.map,['map_A.jpg','map_B.jpg']);
  assert.equal(data.cards.filter(c=>c.category==='faction_card').length,2,id+' sheet sides');
 }
 validateSowImages(texts);
 const prepared=read('data/prepared-templates.json'),jobs=inputs();
 assert.equal(Object.keys(prepared.assets).length,jobs.length,'Prepared asset cardinality');
 for(const job of jobs)validatePrepared(job,prepared.assets[job.key]);
 // The cross-version comparison covers only this exact set of runtime
 // fingerprints and PNGs, even if someone also updates the stored metadata.
 if(jobs.some(job=>prepared.assets[job.key].rendererHash!==job.rendererHash)){
  const pairs=Object.fromEntries(jobs.map(job=>[job.key,[job.inputHash,prepared.assets[job.key].sha256]]));
  assert.equal(hash(pairs),'7d4606f9c5208210a33df51b4c2159af1813157d67c753aae68006c412407a7b','Recheck prepared images with the current renderer');
 }
 assert.equal(Object.keys(texts).length,16);
 for(const data of Object.values(texts))for(const record of data.cards){assert.ok(!record.render.template?.patches,'Runtime repair recipe '+record.id);assert.ok(!record.render.profile.startsWith('baked-'),'Runtime raster cleanup '+record.id);}
 for(const [id,patch] of Object.entries(rnb.cards))if(patch.artSrc&&jobs.some(j=>j.recipe.cardId===id)){const record=texts[id.split('/').slice(0,2).join('/')].cards.find(c=>c.id===id);assert.ok(record.render.template?.variants?.[patch.artSrc],'Missing prepared artwork variant '+id);}
 legacy.run(false);
 console.log('Verified '+jobs.length+' prepared outputs, source hashes, recipe fingerprints and zero-difference evidence');
 console.log('Validated '+Object.keys(texts).length+' factions, '+total+' stable records, '+hashes+' source/artwork hashes and all 3 print modes');
 return {factions:Object.keys(texts).length,cards:total,hashes};
}
if(require.main===module)validate();
module.exports={validate,localAsset,digest};
