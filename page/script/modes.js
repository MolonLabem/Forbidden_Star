/* Display variants share card identities, manifests and rendering. */
(function (root) {
  'use strict';
  var definitions=[
    {id:'classic',label:'Классический',description:'Оригинальные карты. Часть карт — на английском; карты SoW — с русским текстом.'},
    {id:'updated',label:'Обновлённый',description:'Карты на русском с обновлённым оформлением.'},
    {id:'rnb',label:'RNB',description:'Карты с правилами RNB из FS League. Для The Dying Light — обновлённые карты.'},
  ];
  function normalize(value) {return definitions.some(function (m) {return m.id===value;})?value:'updated';}
  function label(value) {return definitions.find(function (m) {return m.id===normalize(value);}).label;}
  function initial(hash) {
    var p=new URLSearchParams((hash||'').replace(/^#/,''));
    if(!p.has('mode') && p.has('print')) {
      try {return normalize(JSON.parse(p.get('print')).displayMode);} catch(error) {return 'updated';}
    }
    // A version belongs to its link or imported print set. New visits start Updated.
    return normalize(p.get('mode'));
  }
  function load(value) {
    if(normalize(value)!=='rnb')return Promise.resolve(null);
    return root.FSCache.json('data/rnb.json').then(function (data) {
      if(data.schemaVersion!==1 || !data.cards || !data.factions)throw new Error('Некорректные правила RNB');
      return data;
    });
  }
  function apply(card,value,data) {
    var mode=normalize(value),result=Object.assign({},card,{displayMode:mode,renderMode:'composite'});
    var updated=card.text?.sheet?.updated;
    if(mode==='updated' && card.kind==='sheet' && updated) {
      // Each localized side is already trimmed and printed. Keep src for shared links.
      var side=updated[card.text.side];
      result.renderMode='raster';
      result.artSrc=side.picture;
      result.template={preview:side.preview};
      result.text=Object.assign({},card.text,{crop:null});
      if(updated.abilities) {
        result.text.sheet=Object.assign({},card.text.sheet,{abilities:updated.abilities});
        result.text.general=updated.abilities.map(function(a){return a.title+': '+a.text;}).join(' *newpara* ');
      }
    }
    if(mode==='classic') {
      var classic=card.template?.classic;
      if(classic || card.nativeText!==false)result.renderMode='raster';
      if(classic) {
        // Preserve the original route and print ID even when the printed title differs.
        result.artSrc=classic.picture;
        if(classic.title) {
          result.originalTitle=card.title;
          result.title=result.label=classic.title;
          result.text=Object.assign({},card.text,{title:classic.title});
        }
      }
    }
    if(mode!=='rnb')return result;
    if(!data || data.schemaVersion!==1 || !data.cards || !data.factions)throw new Error('Не загружены правила RNB');
    var faction=data.factions[card.factionId];
    if(!faction) {result.displayMode='updated';result.modeFallback=true;return result;}
    var patch=data.cards[card.id];
    if(['combat','orders','events'].includes(card.category) && !patch) {result.displayMode='updated';result.modeFallback=true;return result;}
    if(patch) {
      result.text=Object.assign({},card.text,patch.text);
      result.title=result.label=result.text.title;
      if(result.title!==card.title)result.originalTitle=card.title;
      result.ruleSource=patch.source;
      if(patch.artSrc) {
        result.artSrc=patch.artSrc;
        if(card.template?.variants?.[patch.artSrc])result.template=card.template.variants[patch.artSrc];
      }
    }
    if(card.kind==='sheet')result.ruleSource=faction.source;
    return result;
  }
  var api={definitions:definitions,normalize:normalize,label:label,initial:initial,load:load,apply:apply};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FSModes=api;
})(typeof window!=='undefined'?window:globalThis);
