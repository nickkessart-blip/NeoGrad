/* Accelerated expert policy; timings exclude reading, decisions and rendering. */
module.exports=function(o={}){
  const s=game.scene.getScene('Battle'),oldRandom=Math.random;let seed=o.seed||1;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};let steps=0,lastWave=s.waveNumber,lastTime=s.simTime;const waves=[];
  try{while(s.gameState==='playing'&&steps++<(o.maxSteps||90000)){
   s.cameras.main.scrollX=Math.max(0,s.player.x-400);if(s.waveNumber!==lastWave){waves.push({wave:lastWave,ms:s.simTime-lastTime,hp:s.player.hp});lastWave=s.waveNumber;lastTime=s.simTime;}
   if(s.modalType==='card'){const titles=[...document.querySelectorAll('.choice-card h3')].map(x=>x.textContent),desired=o.build==='mechanic'?['ОТВЕТНЫЙ ОГОНЬ','ЦЕПНАЯ РЕАКЦИЯ','ПЕРЕГРЕТАЯ ПУШКА','КЛАПАН СБРОСА','ОХОТНИЧЬИ МЕТКИ','НАНОТОКСИН','РЕПОСТ','УСИЛИТЕЛЬ']:['УСИЛИТЕЛЬ','ТОЧНАЯ ОПТИКА','КОНДЕНСАТОР','РЕПОСТ','БИОИМПЛАНТ'];const i=desired.map(x=>titles.indexOf(x)).find(x=>x>=0)??0;s.choiceActions[i]();}
   else if(s.modalType==='rest'){const idx=s.player.hp<s.player.maxHp*.72?0:s.cardChoices<12&&o.rest!=='cache'?1:2;s.choiceActions[idx]();}
   else if(s.modalType==='route')s.choiceActions[o.route||0]();
   else if(s.modalType==='cycle'){if(o.stopCycle&&s.waveSpec.cycle>=o.stopCycle)break;s.choiceActions[(o.mod||0)%3]();}
   else if(s.modalType==='pause')s.togglePause();
   else if(s.modalType)break;
   if(o.stopAtRest&&s.modalType==='rest')break;
   if(o.policy!=='passive'){
    if(o.policy!=='noParry'){
     if(s.phase==='enemy_windup'&&s.currentAction?.type==='melee'&&s.phaseMs<=(o.policy==='imprecise'?o.threshold||300:180))s._tryParry();
     for(const p of s._allProjectiles())if(Math.hypot(p.x-s.player.x,p.y-(s.player.y-38))<115)s._tryParry();
    }
    if(s.phase==='enemy_windup'&&s.currentAction?.type==='pulse'&&s.phaseMs<700){if(!s._useSkillQ())s._useSkillW();}
    else if(s.qCd===0&&(s.phase==='advance'||(!s.currentTarget?.isBoss&&!['dog','drone'].includes(s.currentTarget?.enemyKey))))s._useSkillQ();
    if(o.policy==='noParry'&&s.phase==='enemy_windup'&&s.phaseMs<300)s._useSkillW();
    if(s.player.ult>=100)s._tryUlt();if(s.player.hp<s.player.maxHp*.5)s._useInjector();
   }
   s.update(0,20);s.tweens.update(s.simTime,20);for(const fx of s.children.list.slice())if(fx.type==='Sprite'&&fx.anims?.isPlaying)fx.preUpdate(s.simTime,20);
   if(o.stopWave&&s.waveNumber>=o.stopWave)break;
  }
  waves.push({wave:lastWave,ms:s.simTime-lastTime,hp:s.player.hp});return {hero:s.player.charKey,sector:s.levelData.id,route:o.route||0,build:o.build||'stats',rest:o.rest||'rage',meta:{atk:game.registry.get('atkLevel'),hp:game.registry.get('hpLevel')},policy:o.policy||'expert',seed:o.seed,state:s.gameState,wave:s.waveNumber,hp:s.player.hp,maxHp:s.player.maxHp,kills:s.kills,creds:s.runCreds,cards:{...s.player.cards},cardChoices:s.cardChoices,parries:s.parries,interrupts:s.interrupts,damageTaken:s.damageTaken,simSeconds:s.simTime/1000,waves,phase:s.phase,modal:s.modalType,steps};
  }finally{Math.random=oldRandom;}
 };
