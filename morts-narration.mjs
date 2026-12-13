import {ids,names,readManifest,setupPlayer} from './narration-player.mjs';

export async function activate(bridge){
  const el=id=>document.getElementById(id);
  const modern=el('mortsNarration'),legacy=el('mortsLegacy');
  const chapter=el('fullNarrationChapter'),voice=el('fullNarrationVoice');
  const player=el('fullNarrationAudio'),status=el('fullNarrationStatus');
  const url=new URL('./audio/narration-manifest.v1.json',import.meta.url);
  const response=await fetch(url,{cache:'no-cache'});
  if(!response.ok)return null;
  const data=readManifest(await response.json(),{base:url.href,expectedParagraphs:bridge.paragraphs});
  if(!data.size)return null;
  const pref='tmf-narrator-v1';
  let initialVoice;
  try{initialVoice=localStorage.getItem(pref);}catch{}
  const visible=(item,on)=>{item.hidden=!on;item.style.display=on?'':'none';};
  const controller=setupPlayer({
    player,chapters:data,currentAnchor:bridge.current,syncAnchor:bridge.sync,clearAnchor:bridge.clear,initialVoice,
    onStatus(message){status.textContent=message;},
    onSelection(s){voice.value=s.voice;if(s.section!==null)chapter.value=String(s.section);}
  });
  for(const id of ids)voice.add(new Option(names[id],id));
  for(const [number,{title}] of Array.from(data.entries()).sort(([a],[b])=>a-b))chapter.add(new Option(title,String(number)));
  const showLegacy=on=>visible(legacy,on);
  const open=()=>{
    visible(modern,true);
    const section=Number(bridge.current().split('-')[0]);
    if(player.paused&&data.has(section)&&controller.section!==section)controller.selectSection(section);
    if(controller.section===null)controller.selectSection(Number(chapter.options[0].value));
    showLegacy(!data.has(section));
    if(!data.has(section))status.textContent='Ce chapitre garde sa lecture d’origine. Choisis un chapitre disponible pour essayer les nouvelles voix.';
  };
  voice.addEventListener('change',()=>{if(controller.selectVoice(voice.value))try{localStorage.setItem(pref,voice.value);}catch{}});
  chapter.addEventListener('change',()=>{showLegacy(false);bridge.stopLegacy();controller.selectSection(Number(chapter.value));});
  el('fullNarrationFromPage').addEventListener('click',()=>{
    if(!controller.playFromCurrent()){showLegacy(true);status.textContent='Ce chapitre garde sa lecture d’origine.';}
    else{bridge.stopLegacy();showLegacy(false);}
  });
  el('fullNarrationStop').addEventListener('click',()=>{controller.stop();open();});
  for(const id of ['audioPlay','voiceTest'])el(id)?.addEventListener('click',()=>player.pause(),true);
  player.addEventListener('play',()=>{bridge.stopLegacy();bridge.duck(true);showLegacy(false);});
  for(const event of ['pause','ended','error'])player.addEventListener(event,()=>bridge.duck(false));
  const result={open};
  window.tmfMortsAudio=result;
  return result;
}
