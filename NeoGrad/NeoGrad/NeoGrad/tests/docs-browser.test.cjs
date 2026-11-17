// Focused checks for the newly supplied Bible: complete barrage defense and lethal-hit attribution.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright'));}
const root=path.resolve(__dirname,'..');let browser;
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}try{if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':'text/html; charset=utf-8');res.end(fs.readFileSync(p));}catch(e){res.writeHead(404);res.end();}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({executablePath:process.env.NEOGRAD_CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.game?.scene.isActive('Menu'),null,{timeout:60000});await page.keyboard.press('Enter');await page.waitForFunction(()=>game.scene.isActive('Hub'));
 await page.evaluate(()=>game.scene.getScene('Hub').scene.start('Battle'));await page.waitForFunction(()=>game.scene.isActive('Battle'));
 const barrage=await page.evaluate(()=>{
  game.loop.sleep();const s=game.scene.getScene('Battle');game.registry.set('reducedMotion',true);s.waveNumber=2;s._startNextWave();
  const e=s.enemies[0];e.hp=e.maxHp*0.4;s.player.x=e.x-175;s.cameras.main.scrollX=Math.max(0,s.player.x-500);s.currentTarget=e;s.currentAction=e.prepareAttack();s._setPhase('enemy_windup',s.currentAction.duration);
  const hp=s.player.hp;let frames=0;
  while(frames++<400 && (s.barrage?.parried||0)<3){for(const p of s._allProjectiles())if(Math.hypot(p.x-s.player.x,p.y-(s.player.y-38))<120)s._tryParry();s.update(0,20);}
  return {parried:s.barrage?.parried,stunned:e.isStunned,unchangedHp:s.player.hp===hp,window:GAME_DATA.BALANCE.parryWindow,cooldown:GAME_DATA.BALANCE.parryCooldown};
 });
 assert.deepEqual(barrage,{parried:3,stunned:true,unchangedHp:true,window:250,cooldown:800});console.log('PASS all three rockets are parryable with canonical cooldown; overload stuns the boss');
 const death=await page.evaluate(()=>{const s=game.scene.getScene('Battle');s.player.hp=5;s.player.parryMs=0;s.player.hasQuen=false;s.player.invisibleMs=0;s.player.takeDamage({amount:9,source:'Палач'},s);return {state:s.gameState,lastHit:s.lastHit,shown:s.modal.list.some(o=>typeof o.text==='string'&&o.text.includes('Убийца: Палач')&&o.text.includes('9 HP'))};});
 assert.deepEqual(death,{state:'gameover',lastHit:{source:'Палач',amount:9},shown:true});console.log('PASS fatal hit records and displays killer and damage');
 await page.evaluate(()=>{game.scene.getScene('Battle').returnToHub();game.loop.wake();});await page.waitForFunction(()=>game.scene.isActive('Hub'));
 const terminal=await page.evaluate(()=>{const h=game.scene.getScene('Hub');h.switchTab('terminal');return h.contentContainer.list.some(o=>o.text===GAME_DATA.LORE.fixer);});assert.equal(terminal,true);console.log('PASS first-run Fixer message unlocks');
 assert.deepEqual(errors,[]);await browser.close();server.close();
})().catch(async e=>{console.error(e);if(browser)await browser.close();server.close();process.exitCode=1;});
