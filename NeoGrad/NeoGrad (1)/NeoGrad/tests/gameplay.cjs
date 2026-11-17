/* Instrumented real Phaser scenes. No victory calls, HP/damage/cooldown bonuses. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright'));}
const root=path.resolve(__dirname,'..'),out=process.env.NEOGRAD_QA_OUTPUT||path.join(root,'test-results');fs.mkdirSync(out,{recursive:true});
const mime={'.js':'application/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.json':'application/json','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');res.end(fs.readFileSync(p));}catch{res.writeHead(404).end();}});
let browser;const report={protocol:'Seeded real BattleScene, 20 ms steps. Camera synchronized. No forced victories, HP/damage/cooldown bonuses. Isolated sectors unlock prerequisites only. Simulation timings exclude menus, reading, load and rendering.',runs:[],checks:[],errors:[]};
const check=(name,condition)=>{assert.ok(condition,name);report.checks.push(name);console.log('PASS',name);};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({headless:true,executablePath:process.env.NEOGRAD_CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});page.on('pageerror',e=>report.errors.push(e.stack));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.game?.scene.isActive('Menu'),null,{timeout:60000});
 await page.evaluate(()=>{window.__qa={};window.__qa.sim=function(o={}){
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
 };});
 let nonce=0;
 const start=async(hero,level,reset=true,data={})=>{const qaNonce=++nonce;
  await page.evaluate(o=>{window.__qaRunning=false;if(!window.__qaPatched){window.__qaPatched=true;const create=BattleScene.prototype.create,update=BattleScene.prototype.update;BattleScene.prototype.create=function(d){create.call(this,d);this.qaNonce=d?.qaNonce;this.game.loop.sleep();};BattleScene.prototype.update=function(...args){if(window.__qaRunning)return update.apply(this,args);};}game.loop.wake();if(o.reset){for(const[k,v]of Object.entries(SaveSystem.defaults()))game.registry.set(k,v);game.registry.set('completedLevels',Object.values(GAME_DATA.LEVELS).filter(l=>l.order<GAME_DATA.LEVELS[o.level].order).map(l=>l.id));}game.registry.set('selectedChar',o.hero);game.registry.set('selectedLevel',o.level);game.registry.set('reducedMotion',true);game.registry.set('reducedFlashes',true);const owner=game.scene.getScenes(true)[0];Shell.startBattle(owner,o.data);},{hero,level,reset,data:{...data,qaNonce}});
  await page.waitForFunction(o=>game.scene.isActive('Battle')&&game.scene.getScene('Battle').player?.charKey===o.hero&&game.scene.getScene('Battle').levelData?.id===o.level&&game.scene.getScene('Battle').qaNonce===o.qaNonce,{hero,level,qaNonce});await page.evaluate(()=>{game.loop.sleep();window.__qaRunning=true;});
 };
 if(!process.env.NEOGRAD_QA_SMOKE){
 for(const hero of ['geralt','guts','ezio'])for(const level of ['outskirts','industrial','perimeter','server']){
  await start(hero,level);const r=await page.evaluate(o=>__qa.sim(o),{seed:73,build:'mechanic',route:0});report.runs.push(r);console.log('RUN',hero,level,r.state,r.wave,r.simSeconds,r.damageTaken);check(hero+' naturally wins '+level,r.state==='victory');if(level!=='server')check(hero+' '+level+' has 8–12 choices',r.cardChoices>=8&&r.cardChoices<=12);
 }
 for(const level of ['outskirts','industrial','perimeter']){await start('geralt',level);const r=await page.evaluate(o=>__qa.sim(o),{seed:41,build:'mechanic',route:1});report.runs.push(r);check('alternate routes '+level,r.state==='victory');}
 // Sequential campaign, legitimate purchases funded by previous wins.
 report.campaign=[];for(const [i,level]of ['outskirts','industrial','perimeter','server'].entries()){
  if(i)await page.evaluate(()=>{for(const k of ['atkLevel','hpLevel'])while(game.registry.get(k)<3&&SaveSystem.buy(game.registry,k)){};});await start('geralt',level,i===0);const r=await page.evaluate(()=>__qa.sim({seed:101,route:0,rest:'cache',build:'mechanic'}));report.campaign.push(r);check('sequential campaign '+level,r.state==='victory');
 }
 const ending=await page.evaluate(()=>{const s=game.scene.getScene('Battle');s._closeModal();s._showEnding();const available=!document.querySelectorAll('.choice-card button')[1].disabled;s.choiceActions[1]();return {available,ending:game.registry.get('ending'),complete:Story.has(game.registry,'chapter1.complete'),modal:s.modalType};});check('earned courier and evidence unlock public ending',ending.available&&ending.ending==='public'&&ending.complete&&ending.modal==='epilogue');
 for(const hero of ['geralt','guts','ezio'])for(const policy of ['noParry','imprecise','passive']){await start(hero,'outskirts');const r=await page.evaluate(o=>__qa.sim(o),{seed:19,policy,threshold:320,build:'mechanic',route:1});report.runs.push(r);console.log('POLICY',hero,policy,r.state,r.wave,r.damageTaken);}
 }
 // Reload during wave one: safe checkpoint rewinds combat; already paid kills never duplicate.
 await start('geralt','outskirts');const before=await page.evaluate(()=>{const s=game.scene.getScene('Battle');while(s.kills<1){s.cameras.main.scrollX=Math.max(0,s.player.x-400);s._useSkillQ();if(s.phase==='enemy_windup'&&s.phaseMs<180)s._tryParry();s.update(0,20);}return {bank:game.registry.get('creds'),kills:game.registry.get('totalKills'),cp:game.registry.get('checkpoint')};});
 await page.reload();await page.waitForFunction(()=>game.scene.isActive('Menu'),null,{timeout:60000});await page.getByRole('button',{name:/ПРОДОЛЖИТЬ ·/}).click();await page.waitForFunction(()=>game.scene.isActive('Battle'));await page.evaluate(()=>game.loop.sleep());
 const re=await page.evaluate(()=>{const s=game.scene.getScene('Battle'),bank=game.registry.get('creds'),total=game.registry.get('totalKills');while(s.kills<1){s.cameras.main.scrollX=Math.max(0,s.player.x-400);s._useSkillQ();if(s.phase==='enemy_windup'&&s.phaseMs<180)s._tryParry();s.update(0,20);}return {bankBefore:bank,bankAfter:game.registry.get('creds'),killsBefore:total,killsAfter:game.registry.get('totalKills')};});check('reload does not duplicate kill credits or account kills',re.bankBefore===before.bank&&re.bankAfter===re.bankBefore&&re.killsAfter===re.killsBefore);report.checkpoint={before:before.bank,...re};
 // Training tests use each intended response, not victory flags.
 await start('geralt','outskirts',true,{training:true});const training=await page.evaluate(()=>{const s=game.scene.getScene('Battle'),stages=[];for(let stage=0;stage<4;stage++){if(s.modalType==='training')s.choiceActions[0]();let n=0;while(s.modalType!=='trainingSuccess'&&n++<3000){s.cameras.main.scrollX=Math.max(0,s.player.x-400);if(stage===0&&s.phase==='enemy_windup'&&s.phaseMs>1200)s._tryParry();if(stage===1&&s.phase==='enemy_windup'&&s.phaseMs<180)s._tryParry();if(stage===2)for(const p of s._allProjectiles())if(Math.hypot(p.x-s.player.x,p.y-(s.player.y-38))<115)s._tryParry();if(stage===3&&s.phaseMs<700)s._useSkillQ();s.update(0,20);}stages.push(s.modalType==='trainingSuccess');if(stage<3)s.choiceActions[0]();}return {stages,hp:s.player.hp,bank:game.registry.get('creds')};});check('all four safe training exercises work through intended inputs',training.stages.every(Boolean)&&training.bank===0);report.training=training;
 check('zero uncaught browser exceptions',!report.errors.length);fs.writeFileSync(path.join(out,'gameplay.json'),JSON.stringify(report,null,2));await browser.close();server.close();
})().catch(async e=>{report.failure=e.stack;fs.writeFileSync(path.join(out,'gameplay.json'),JSON.stringify(report,null,2));console.error(e);if(browser)await browser.close();server.close();process.exitCode=1;});
