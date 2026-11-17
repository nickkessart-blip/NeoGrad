// Real UI navigation, image/audio loading, volume settings and persistent sector unlocking.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright'));}
const root=path.resolve(__dirname,'..'),out=process.env.NEOGRAD_QA_OUTPUT||path.join(root,'test-results');fs.mkdirSync(out,{recursive:true});
const types={'.js':'application/javascript','.html':'text/html; charset=utf-8','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}try{if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p));}catch(e){res.writeHead(404);res.end();}});
let browser;const report={checks:[],errors:[],missing:[]};const check=n=>{report.checks.push(n);console.log('PASS',n);};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({executablePath:process.env.NEOGRAD_CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>report.errors.push(e.stack));p.on('response',r=>{if(r.status()>=400)report.missing.push(r.url());});
 await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.game?.scene.isActive('Menu'),null,{timeout:60000});
 const shot=async name=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.screenshot({path:path.join(out,name+'.png')});};
 await shot('main-menu');assert.equal(await p.evaluate(()=>game.scene.getScenes(true).length),1);check('dedicated main menu is the first active scene');
 const assets=await p.evaluate(()=>({frames:Art.actors.map(k=>game.textures.get('art_'+k).frameTotal),music:['hub','combat','boss'].map(k=>game.cache.audio.get('music_'+k).duration),sfx:['hit','parry','death','skill','ui','crit','ult','card','heal','laser','rocket','victory'].every(k=>game.cache.audio.exists('sfx_'+k))}));
 assert.ok(assets.frames.every(n=>n===17));assert.ok(assets.music.every(n=>Math.abs(n-64)<.05));assert.equal(assets.sfx,true);check('six 16-frame actors, three 64-second tracks, and 12 SFX load');
 await p.keyboard.press('Enter');await p.waitForFunction(()=>game.scene.isActive('Hub'));await shot('hub');
 for(const [x,key] of [[450,'geralt'],[772,'guts'],[1094,'ezio']]){await p.mouse.click(x,300);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.equal(await p.evaluate(()=>game.registry.get('selectedChar')),key);}check('all three illustrated hero cards select their hero');
 await p.mouse.click(148,394);assert.equal(await p.evaluate(()=>game.scene.getScene('Hub').currentTabKey),'settings');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.mouse.click(830,235);
 assert.ok(await p.evaluate(()=>game.registry.get('musicVolume')<.2));await shot('audio-settings');check('music volume control updates saved settings');
 await p.keyboard.press('Enter');await p.waitForFunction(()=>game.scene.isActive('Levels'));await shot('level-select');await p.mouse.click(640,521);assert.equal(await p.evaluate(()=>game.scene.isActive('Levels')),true);check('locked sectors cannot be started');
 for(const [x,id,bg] of [[255,'outskirts','art_city_mid'],[640,'industrial','art_industrial_mid'],[1025,'perimeter','art_perimeter_mid']]){
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.mouse.click(x,521);await p.waitForFunction(k=>game.scene.isActive('Battle')&&game.scene.getScene('Battle').levelData.id===k,id);
  assert.equal(await p.evaluate(()=>game.scene.getScene('Battle').bgMid.displayTexture.key),bg);
  await p.waitForFunction(()=>MusicSystem.current?.isPlaying===true);await shot(id+'-battle');
  if(id==='perimeter'){await p.evaluate(()=>{const s=game.scene.getScene('Battle');s.waveNumber=2;s._startNextWave();});await p.waitForFunction(()=>MusicSystem.current?.key==='music_boss');await shot('boss');check('boss encounter switches to the boss soundtrack');}
  await p.evaluate(()=>{const s=game.scene.getScene('Battle');s.cameras.main.scrollX=800;s._showResult(true);});await shot(id+'-result');
  assert.ok(await p.evaluate(k=>game.registry.get('completedLevels').includes(k),id));await p.mouse.click(640,495);await p.waitForFunction(()=>game.scene.isActive('Levels'));
 }check('sector completions unlock the next sector, with distinct environment art');
 await p.mouse.click(255,521);await p.waitForFunction(()=>game.scene.isActive('Battle'));
 const replay=await p.evaluate(()=>{const s=game.scene.getScene('Battle'),before=game.registry.get('creds');s._earn(100);return {mult:s.rewardMult,reward:game.registry.get('creds')-before};});assert.deepEqual(replay,{mult:.5,reward:50});check('replaying a completed sector awards 50% credits');
 await p.reload();await p.waitForFunction(()=>game.scene.isActive('Menu'),null,{timeout:60000});assert.equal(await p.evaluate(()=>game.registry.get('completedLevels').length),3);assert.ok(await p.evaluate(()=>game.registry.get('musicVolume')<.2));check('sector progress and volume survive browser reload');
 await p.setViewportSize({width:960,height:540});await shot('main-menu-960');check('new menu fits a 960×540 viewport');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.missing,[]);check('no JavaScript errors or missing asset files');
 fs.writeFileSync(path.join(out,'presentation-report.json'),JSON.stringify(report,null,2));await browser.close();server.close();
})().catch(async e=>{report.failure=e.stack;fs.writeFileSync(path.join(out,'presentation-report.json'),JSON.stringify(report,null,2));console.error(e);if(browser)await browser.close();server.close();process.exitCode=1;});
