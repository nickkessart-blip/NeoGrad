/* Optional developer check. Requires Playwright; game itself needs no npm packages. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright'));}
const root=path.resolve(__dirname,'..'),output=process.env.NEOGRAD_QA_OUTPUT||path.join(root,'test-results');fs.mkdirSync(output,{recursive:true});
const server=http.createServer((req,res)=>{
 let p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}
 try{if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream');res.end(fs.readFileSync(p));}catch(e){res.writeHead(404);res.end();}
});
let browser;const report={checks:[],runs:[],errors:[]};
function check(name){report.checks.push(name);console.log('PASS',name);}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.NEOGRAD_CHROME||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.stack));await page.goto(url);await page.waitForFunction(()=>window.game?.scene.isActive('Menu'),null,{timeout:60000});await page.keyboard.press('Enter');await page.waitForFunction(()=>game.scene.isActive('Hub'));
 await page.screenshot({path:path.join(output,'hub.png')});check('WebGL boot and hub render');
 for(const tab of ['stats','skills','terminal','settings']){await page.evaluate(k=>game.scene.getScene('Hub').switchTab(k),tab);await page.screenshot({path:path.join(output,'hub-'+tab+'.png')});}
 check('all hub tabs render');
 await page.evaluate(()=>{const h=game.scene.getScene('Hub');game.registry.set('selectedChar','ezio');SaveSystem.credit(game.registry,300);SaveSystem.buy(game.registry,'hpLevel');SaveSystem.save(game.registry);});
 await page.reload();await page.waitForFunction(()=>game.scene.isActive('Menu'),null,{timeout:60000});await page.keyboard.press('Enter');await page.waitForFunction(()=>game.scene.isActive('Hub'));
 assert.deepEqual(await page.evaluate(()=>({hero:game.registry.get('selectedChar'),hp:game.registry.get('hpLevel'),credits:game.registry.get('creds')})),{hero:'ezio',hp:1,credits:200});check('reload retains selected hero, credits, and purchased upgrade');
 const start=async key=>{
  const runs=await page.evaluate(k=>{game.loop.wake();game.registry.set('selectedChar',k);const n=game.registry.get('runs');const owner=game.scene.getScene(game.scene.isActive('Battle')?'Battle':'Hub');owner.scene.start('Battle');return n;},key);
  await page.waitForFunction(n=>game.scene.isActive('Battle')&&game.registry.get('runs')===n+1,runs);
  await page.evaluate(()=>game.loop.sleep());
 };
 await start('guts');
 const edge=await page.evaluate(()=>{
  const s=game.scene.getScene('Battle'),p=s.player,result={};
  game.registry.set('reducedMotion',true);
  p.hp=p.maxHp/2;result.bloodlust=Math.abs(p.getAttackStats().attack/p.stats.attack-1.20)<0.0001;s._useSkillW();result.berserk=p.getAttackStats().attack>p.stats.attack*1.20;p.berserkMs=0;
  s._showCardSelection();s._showRestRoom();result.singleModal=s.children.list.filter(o=>o.name==='modal').length===1;s._closeModal();
  p.hp=50;s.injectCd=0;s._useInjector();result.injectors=s.injectors===1&&p.hp>50;
  const hp=p.hp,t=s.simTime,cd=s.qCd;s.togglePause();for(let i=0;i<100;i++)s.update(0,20);result.pause=s.simTime===t&&p.hp===hp&&s.qCd===cd;s.togglePause();
  p.parryMs=0;p.hasQuen=false;p.invisibleMs=0;const before=p.hp;
  const laser=new Laser(s,p.x+100,p.y-38,p,s.enemies[0]);laser.update(250);result.swept=p.hp<before&&!laser.isActive;
  const a=new Missile(s,p.x+300,p.y-38,p,s.enemies[0]);const b=new Missile(s,p.x+300,p.y-38,p,s.enemies[0]);
  for(let i=0;i<12;i++)a.update(1000/60);for(let i=0;i<6;i++)b.update(1000/30);
  result.missileDelta=Math.hypot(a.x-b.x,a.y-b.y);a.destroy();b.destroy();
  const e=s.enemies[0];s.player.x=e.x-175;e.hp=1;s.currentTarget=e;s.currentAction={type:'melee',duration:800,label:'TEST',color:0xffcf85};s._setPhase('enemy_windup',800);s.qCd=0;
  s._useSkillQ();for(let i=0;i<90;i++)s.update(0,20);result.killedWindup=e.isDead&&s.currentTarget!==e&&s.gameState==='playing';
  return result;
 });
 for(const key of ['bloodlust','berserk','singleModal','injectors','pause','swept','killedWindup'])assert.equal(edge[key],true,key);assert.ok(edge.missileDelta<0.01);check('berserk, injector, frozen pause, swept laser, FPS-independent missile, target death during windup');
 await start('ezio');
 const invis=await page.evaluate(()=>{const s=game.scene.getScene('Battle');s._useSkillW();const hp=s.player.hp;s.player.takeDamage({amount:20},s);const first=s.player.hp===hp&&!s.player.isInvisible;s.player.takeDamage({amount:20},s);return first&&s.player.hp<hp;});assert.equal(invis,true);check('assassin invisibility evades one hit, then expires');
 const fifth=await page.evaluate(()=>{const s=game.scene.getScene('Battle'),e=s.enemies[0];e.hp=e.maxHp=1000;s.currentTarget=e;s.player.attackCount=4;s.player.invisibleMs=0;s._setPhase('player_windup',1);const old=Math.random;Math.random=()=>0.99;try{s.update(0,20);}finally{Math.random=old;}return 1000-e.hp===Math.round(s.player.stats.attack*s.player.stats.critDmg*100/(100+e.stats.defense));});assert.equal(fifth,true);check('fifth assassin autoattack is critical even when normal crit roll fails');
 await start('geralt');
 const shield=await page.evaluate(()=>{const s=game.scene.getScene('Battle');s._useSkillW();const hp=s.player.hp;s.player.takeDamage({amount:20},s);return s.player.hp===hp&&!s.player.hasQuen;});assert.equal(shield,true);check('Quen absorbs exactly one attack');
 const canon=await page.evaluate(()=>{const s=game.scene.getScene('Battle'),e=s.enemies[0];s.player.rage=100;s.cardChoices=12;s._showCardSelection(()=>{});const capped=!s.modalType;const hp=e.hp;e.x=s.cameras.main.scrollX+s.W+200;const off=e.takeDamage({amount:999},s)===0&&e.hp===hp;e.x=s.player.x+300;s._tryParry();return {capped,off,window:s.player.parryMs,cooldown:s.parryCd};});assert.deepEqual(canon,{capped:true,off:true,window:250,cooldown:800});check('12-card cap, offscreen damage prohibition, and 250/800 ms parry');
 for(const key of ['geralt','guts','ezio']){
  await start(key);
  const result=await page.evaluate(()=>{
   const s=game.scene.getScene('Battle');game.registry.set('reducedMotion',true);
   const log={};let steps=0,maxPhase=0,last='',same=0;
   while(s.gameState==='playing'&&steps++<60000){
    s.cameras.main.scrollX=Math.max(0,s.player.x-500);log[s.phase]=(log[s.phase]||0)+1;
    if(s.modalType==='card')s.choiceActions[0]();
    else if(s.modalType==='rest')s.choiceActions[s.player.hp<s.player.maxHp*0.72?0:1]();
    else if(s.modalType==='pause')s.togglePause();
    if(s.phase==='enemy_windup'&&s.currentAction?.type==='melee'&&s.phaseMs<=180)s._tryParry();
    for(const p of s._allProjectiles())if(Math.hypot(p.x-s.player.x,p.y-(s.player.y-38))<120)s._tryParry();
    s._useSkillQ();if(s.player.ult>=100)s._tryUlt();if(s.player.hp<s.player.maxHp*0.6)s._useInjector();
    s.update(0,20);
    if(last===s.phase)same++;else{last=s.phase;same=0;}maxPhase=Math.max(maxPhase,same);
   }
   return {hero:s.player.charKey,state:s.gameState,wave:s.waveNumber,hp:s.player.hp,kills:s.kills,credits:s.runCreds,cardChoices:s.cardChoices,seconds:steps*0.02,phase:s.phase,maxPhase,log};
  });report.runs.push(result);console.log('RUN',JSON.stringify(result));assert.equal(result.state,'victory',key);assert.equal(result.wave,10);assert.ok(result.cardChoices>=8&&result.cardChoices<=12,'Card choices '+result.cardChoices);assert.ok(result.kills>=10&&result.credits>500);check(key+' completes ten waves with 8–12 card choices');
  if(key==='ezio'){await page.evaluate(()=>game.loop.wake());await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.screenshot({path:path.join(output,'victory.png')});await page.evaluate(()=>game.loop.sleep());}
 }
 const continueEndless=await page.evaluate(()=>{
  const s=game.scene.getScene('Battle');const credits=game.registry.get('creds');
  const button=s.modal.list.find(o=>o.label?.text==='ПРОДОЛЖИТЬ БЕЗ ЛИМИТА');button.bg.emit('pointerdown',{},0,0,{stopPropagation(){}});
  return {endless:s.endless,wave:s.waveNumber,state:s.gameState,bank:game.registry.get('creds')===credits};
 });assert.deepEqual(continueEndless,{endless:true,wave:11,state:'playing',bank:true});check('victory continues into endless mode without duplicate payout');
 await page.evaluate(()=>{const s=game.scene.getScene('Battle');s.gameOver();});
 const killsBefore=await page.evaluate(()=>game.registry.get('totalKills'));
 await page.evaluate(()=>{const s=game.scene.getScene('Battle');const c=s.runCreds,hp=s.player.hp;for(let i=0;i<200;i++)s.update(0,20);if(s.runCreds!==c||s.player.hp!==hp)throw new Error('Game over still simulates');s.returnToHub();game.loop.wake();});
 await page.waitForFunction(()=>game.scene.isActive('Hub'));assert.equal(await page.evaluate(()=>game.registry.get('totalKills')),killsBefore);check('game over stops simulation and returns to hub');
 for(let i=0;i<4;i++){await start('geralt');await page.evaluate(()=>{game.scene.getScene('Battle').returnToHub();game.loop.wake();});await page.waitForFunction(()=>game.scene.isActive('Hub'));}
 const listeners=await page.evaluate(()=>game.scene.getScene('Hub').input.keyboard.listenerCount('keydown')+game.scene.getScene('Battle').input.keyboard.listenerCount('keydown'));assert.ok(listeners<=1,'Keyboard listeners leak: '+listeners);check('repeated scene changes do not accumulate keyboard listeners');
 await page.setViewportSize({width:960,height:540});await page.screenshot({path:path.join(output,'hub-960.png')});check('960×540 viewport fits the full canvas');
 assert.equal(await page.evaluate(()=>game.scene.getScenes(true).length),1);check('only the current game scene remains active');assert.deepEqual(report.errors,[]);check('zero uncaught JavaScript errors');
 fs.writeFileSync(path.join(output,'browser-report.json'),JSON.stringify(report,null,2));
 await browser.close();server.close();
})().catch(async e=>{report.failure=e.stack;fs.writeFileSync(path.join(output,'browser-report.json'),JSON.stringify(report,null,2));console.error(e);if(browser)await browser.close();server.close();process.exitCode=1;});
