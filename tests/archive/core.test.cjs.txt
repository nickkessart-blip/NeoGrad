const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const store=new Map();
const context=vm.createContext({console,Math,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
for(const file of ['js/data.js','js/systems/Combat.js','js/systems/Save.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const {Combat,SaveSystem,GAME_DATA}=vm.runInContext('({Combat,SaveSystem,GAME_DATA})',context);
const registry=()=>{const data=new Map();return {get:k=>data.get(k),set:(k,v)=>data.set(k,v)};};
test('armor, guaranteed crit, damage floor, and true damage',()=>{
 assert.equal(Combat.damage({attack:20},{defense:100},{roll:1}).amount,10);
 assert.equal(Combat.damage({attack:20,crit:0,critDmg:2},{defense:100},{forceCrit:true}).amount,20);
 assert.equal(Combat.damage({attack:0},{defense:1000},{roll:1}).amount,1);
 assert.equal(Combat.damage({attack:20},{defense:1000},{ignoreArmor:true,roll:1}).amount,20);
 assert.equal(Combat.damage({attack:20,crit:2},{},{roll:0.8}).isCrit,true);
});
test('swept collision catches fast projectiles crossing the player',()=>{
 assert.equal(Combat.segmentDistance(50,0,0,0,100,0),0);
 assert.equal(Combat.segmentDistance(50,30,0,0,100,0),30);
 assert.equal(Combat.segmentDistance(3,4,0,0,0,0),5);
});
test('wave schedule has boss encounters, a final contract, and endless continuation',()=>{
 assert.equal(Combat.wave(3).boss,true);assert.equal(Combat.wave(10).final,true);
 assert.equal(Combat.wave(10,true).final,false);assert.equal(Combat.wave(10,true).boss,true);
 assert.ok(Combat.wave(50,true).count<=7);assert.ok(Combat.wave(8).hpScale>Combat.wave(2).hpScale);
});
test('malformed saves reset safely, finite values and upgrades are bounded',()=>{
 const s=SaveSystem.sanitize({version:2,creds:Infinity,hpLevel:200,atkLevel:-5,selectedChar:'__proto__',music:'false',runs:7.5});
 assert.equal(s.creds,0);assert.equal(s.hpLevel,200);assert.equal(s.atkLevel,0);assert.equal(s.selectedChar,'geralt');assert.equal(s.music,true);assert.equal(s.runs,7);
 store.set(SaveSystem.KEY,'{bad json');const r=registry();SaveSystem.load(r);assert.equal(r.get('creds'),0);
});
test('banking and upgrades use the canonical cost and survive a fresh load',()=>{
 const r=registry();SaveSystem.load(r);SaveSystem.credit(r,300);assert.equal(r.get('creds'),300);
 assert.equal(SaveSystem.buy(r,'hpLevel'),true);assert.equal(r.get('creds'),200);assert.equal(r.get('hpLevel'),1);
 assert.equal(SaveSystem.buy(r,'nope'),false);r.set('creds',0);assert.equal(SaveSystem.buy(r,'atkLevel'),false);
 r.set('hpLevel',10);r.set('creds',1000);assert.equal(SaveSystem.buy(r,'hpLevel'),true);SaveSystem.save(r);
 const fresh=registry();SaveSystem.load(fresh);assert.equal(fresh.get('hpLevel'),11);assert.equal(fresh.get('creds'),400);
});
test('storage denial does not prevent play or memory-only rewards',()=>{
 const old=context.localStorage;context.localStorage={getItem:()=>{throw Object.assign(new Error(),{name:'SecurityError'});},setItem:()=>{throw new Error('Denied');}};
 const r=registry();assert.doesNotThrow(()=>SaveSystem.load(r));assert.doesNotThrow(()=>SaveSystem.credit(r,15));assert.equal(r.get('creds'),15);assert.equal(SaveSystem.available,false);context.localStorage=old;
});
test('card pool excludes capped upgrades',()=>{
 const p={stats:{crit:1,lifesteal:0.4},parryBonus:200};
 const ids=Combat.eligibleCards(p,5).map(x=>x.stat);
 assert.ok(!ids.includes('crit'));assert.ok(!ids.includes('parryBonus'));assert.ok(!ids.includes('lifesteal'));assert.ok(!ids.includes('injector'));assert.ok(ids.includes('attack'));
});

test('legacy prototype purchases are refunded once on migration',()=>{
 store.set(SaveSystem.KEY,JSON.stringify({version:1,creds:100,reflexLevel:2,atkLevel:2,hpLevel:1,selectedChar:'guts'}));
 const r=registry();SaveSystem.load(r);
 assert.equal(r.get('creds'),570);assert.equal(r.get('reflexLevel'),0);assert.equal(r.get('version'),3);assert.equal(r.get('atkLevel'),2);
 const fresh=registry();SaveSystem.load(fresh);assert.equal(fresh.get('creds'),570);
});
test('canonical baseline and rewards match Bible 6.1',()=>{
 assert.equal(GAME_DATA.BALANCE.parryWindow,250);assert.equal(GAME_DATA.BALANCE.parryCooldown,800);
 assert.equal(GAME_DATA.ENEMIES.boss.hp,600);assert.equal(GAME_DATA.ENEMIES.gangster.rageReward,20);assert.equal(GAME_DATA.ENEMIES.guard.rageReward,25);
 assert.equal(GAME_DATA.UPGRADES.atkLevel.baseCost,100);assert.equal(GAME_DATA.UPGRADES.atkLevel.step,50);
 assert.equal(GAME_DATA.CARDS.find(c=>c.stat==='attack').value,5);assert.equal(GAME_DATA.CARDS.find(c=>c.stat==='defense').value,5);
 assert.ok(Math.abs(Combat.wave(3).hpScale-1.15**2)<1e-10);assert.ok(Math.abs(Combat.wave(3).attackScale-1.1**2)<1e-10);
});

test('sector completion and volume survive version migration',()=>{
 const s=SaveSystem.sanitize({version:2,wins:1,musicVolume:2,sfxVolume:-1,selectedLevel:'industrial'});
 assert.equal(s.version,3);assert.equal(s.completedLevels[0],'outskirts');assert.equal(s.selectedLevel,'industrial');assert.equal(s.musicVolume,1);assert.equal(s.sfxVolume,0);
});

test('50% replay payout carries fractional coins instead of rounding each kill upward',()=>{
 let sum=0,remainder=0;for(let i=0;i<4;i++){const r=Combat.reward(15,.5,remainder);sum+=r.earned;remainder=r.remainder;}assert.equal(sum,30);assert.equal(remainder,0);
});
