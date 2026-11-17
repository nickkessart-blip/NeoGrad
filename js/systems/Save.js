'use strict';
const SaveSystem={
  KEY:'neograd.save.v1',BACKUP:'neograd.save.backup',available:true,SCHEMA:4,
  defaults(){return {version:4,creds:0,hpLevel:0,atkLevel:0,reflexLevel:0,selectedChar:'geralt',bestWave:0,totalKills:0,runs:0,wins:0,music:true,sfx:true,reducedMotion:false,reducedFlashes:false,graphics:'normal',assist:false,selectedLevel:'outskirts',completedLevels:[],musicVolume:.65,sfxVolume:.8,bindings:{...GAME_DATA.BINDINGS},tutorialDone:false,storyFlags:[],journal:[],ending:'',checkpoint:null,refund:0};},
  sanitize(raw){
    const d=this.defaults();if(!raw||typeof raw!=='object'||Array.isArray(raw))return d;
    for(const k of ['creds','hpLevel','atkLevel','reflexLevel','bestWave','totalKills','runs','wins','refund'])d[k]=Number.isFinite(raw[k])?Math.floor(Combat.clamp(raw[k],0,100000000)):0;
    if((raw.version||1)<2){const n=Math.min(5,d.reflexLevel),a=Math.min(10,d.atkLevel);d.creds+=150*n+50*n*(n-1)+20*a+15*a*(a-1);d.reflexLevel=0;}
    // One-time complete refund of levels above the new campaign cap. No negative balance.
    for(const k of ['hpLevel','atkLevel'])if(d[k]>6){const n=d[k]-6,refund=Math.min(100000000,n*100+25*(d[k]+5)*n);d.refund=Math.min(100000000,d.refund+refund);d.creds=Math.min(100000000,d.creds+refund);d[k]=6;}
    d.completedLevels=Array.isArray(raw.completedLevels)?[...new Set(raw.completedLevels.filter(k=>Object.hasOwn(GAME_DATA.LEVELS,k)))]:[];
    if((raw.version||1)<3&&d.wins&&!d.completedLevels.length)d.completedLevels=['outskirts'];
    if(Object.hasOwn(GAME_DATA.LEVELS,raw.selectedLevel))d.selectedLevel=raw.selectedLevel;
    if(Object.hasOwn(GAME_DATA.CHARACTERS,raw.selectedChar))d.selectedChar=raw.selectedChar;
    for(const k of ['musicVolume','sfxVolume'])if(Number.isFinite(raw[k]))d[k]=Combat.clamp(raw[k],0,1);
    for(const k of ['music','sfx','reducedMotion','reducedFlashes','assist','tutorialDone'])if(typeof raw[k]==='boolean')d[k]=raw[k];
    if((raw.version||0)<4&&d.reducedMotion)d.reducedFlashes=true;
    if(raw.graphics==='low')d.graphics='low';
    const used=new Set();for(const k of Object.keys(d.bindings)){const v=raw.bindings?.[k];if(typeof v==='string'&&/^(Key[A-Z]|Digit[0-9]|Space|Tab|Arrow(Up|Down|Left|Right))$/.test(v)&&!used.has(v)){d.bindings[k]=v;used.add(v);}else{let code=GAME_DATA.BINDINGS[k];if(used.has(code))code=['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM'].find(x=>!used.has(x));d.bindings[k]=code;used.add(code);}}
    d.storyFlags=Array.isArray(raw.storyFlags)?[...new Set(raw.storyFlags.filter(x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]{1,64}$/.test(x)))].slice(0,120):[];
    d.journal=Array.isArray(raw.journal)?raw.journal.filter(x=>x&&typeof x.id==='string'&&typeof x.text==='string').slice(-80).map(x=>({id:x.id.slice(0,100),text:x.text.slice(0,1200)})):[];
    if(['fixer','public','private'].includes(raw.ending))d.ending=raw.ending;
    d.checkpoint=this.validateCheckpoint(raw.checkpoint);
    return d;
  },
  validateCheckpoint(c){
    if(!c||c.schema!==1||!Object.hasOwn(GAME_DATA.LEVELS,c.levelId)||!Object.hasOwn(GAME_DATA.CHARACTERS,c.charKey)||!['rest','next','route','cycle'].includes(c.stage))return null;
    if(!Number.isInteger(c.wave)||c.wave<0||c.wave>10000||typeof c.id!=='string'||c.id.length>80||!c.player||!Number.isFinite(c.player.hp)||!Number.isFinite(c.player.maxHp)||c.player.maxHp<1||c.player.hp<1||c.player.hp>c.player.maxHp||!c.player.stats)return null;
    if(!['hp','attack','defense','crit','critDmg','lifesteal','ultBonus'].every(k=>Number.isFinite(c.player.stats[k])&&c.player.stats[k]>=0))return null;
    if(!c.cards||typeof c.cards!=='object'||Array.isArray(c.cards))return null;
    if(Object.entries(c.cards).some(([k,v])=>!GAME_DATA.CARDS.some(x=>x.id===k&&(!x.hero||x.hero===c.charKey)&&Number.isInteger(v)&&v>=1&&v<=x.max)))return null;
    if(Object.values(c.cards).reduce((a,b)=>a+b,0)>12)return null;
    // Rebuild player data through an allowlist: imported JSON never assigns scene/prototype fields.
    const p=c.player,finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
    if(!finite(p.maxHp,1,1000000)||p.stats.hp!==p.maxHp)return null;
    const ranges={hp:[1,1000000],attack:[0,100000],defense:[0,100000],crit:[0,1],critDmg:[1,20],lifesteal:[0,1],ultBonus:[0,100],accuracy:[0,100],evasion:[0,100]};
    const stats={};for(const [k,range]of Object.entries(ranges)){if(!finite(p.stats[k],...range))return null;stats[k]=p.stats[k];}
    for(const [k,min,max]of [['rage',0,10000],['ult',0,100],['attackCount',0,1e9],['shield',0,p.maxHp*.15+.001],['heat',0,3]])if(!finite(p[k],min,max))return null;
    for(const k of ['hasQuen','emberReady','riposteReady'])if(typeof p[k]!=='boolean')return null;
    const copy={schema:1,id:c.id,levelId:c.levelId,charKey:c.charKey,stage:c.stage,wave:c.wave,player:{hp:p.hp,maxHp:p.maxHp,stats},cards:{...c.cards}};
    for(const k of ['rage','ult','attackCount','shield','heat','hasQuen','emberReady','riposteReady'])copy.player[k]=p[k];
    copy.paid=Array.isArray(c.paid)?c.paid.filter(x=>typeof x==='string'&&x.length<100).slice(-5000):[];
    copy.flags=Array.isArray(c.flags)?c.flags.filter(x=>typeof x==='string'&&/^[a-zA-Z]{1,40}$/.test(x)).slice(0,20):[];
    for(const k of ['kills','runCreds','cardChoices','simTime','parries','damageTaken','interrupts','damageDealt','heals','injectors']){if(!finite(c[k],0,1e9))return null;copy[k]=c[k];}
    if(c.injectors>5||c.cardChoices>12||Object.values(c.cards).reduce((a,b)=>a+b,0)!==c.cardChoices)return null;
    for(const k of ['rewardRemainder','rageConversions','qCd','wCd','injectCd']){if(!finite(c[k],0,k==='rewardRemainder'?1:1e9))return null;copy[k]=c[k];}
    for(const k of ['endless','usedUlt','challenge']){if(typeof c[k]!=='boolean')return null;copy[k]=c[k];}
    copy.nextEncounter=['gang','dogs','drones','elite'].includes(c.nextEncounter)?c.nextEncounter:null;
    copy.mods={};for(const k of ['armor','haste','pack'])copy.mods[k]=Math.floor(Combat.clamp(c.mods?.[k]||0,0,3));
    if(!copy.endless&&c.wave>GAME_DATA.LEVELS[c.levelId].finalWave)return null;
    if(c.stage==='route'&&(!GAME_DATA.ROUTES[c.levelId]||![2,6].includes(c.wave)))return null;
    if(c.stage==='cycle'&&!copy.endless)return null;
    return copy;
  },
  snapshot(registry){const raw={};for(const k of Object.keys(this.defaults()))raw[k]=registry.get(k);return this.sanitize(raw);},
  load(registry){let raw=null;try{raw=JSON.parse(localStorage.getItem(this.KEY));}catch(e){this.available=e.name!=='SecurityError'&&e.name!=='QuotaExceededError';}const d=this.sanitize(raw);for(const [k,v]of Object.entries(d))registry.set(k,v);if(raw&&(raw.version||1)<4)this.save(registry);},
  save(registry){try{localStorage.setItem(this.KEY,JSON.stringify(this.snapshot(registry)));this.available=true;return true;}catch(e){this.available=false;return false;}},
  credit(registry,amount){registry.set('creds',Math.min(100000000,(registry.get('creds')||0)+Math.max(0,Math.floor(amount))));return this.save(registry);},
  buy(registry,key){const u=GAME_DATA.UPGRADES[key];if(!u)return false;const level=registry.get(key)||0,cost=u.baseCost+level*u.step;if(level>=u.max||registry.get('creds')<cost)return false;registry.set('creds',registry.get('creds')-cost);registry.set(key,level+1);this.save(registry);return true;},
  export(registry){return JSON.stringify({format:'riftblade.profile',schema:4,game:GAME_DATA.VERSION,payload:this.snapshot(registry)},null,2);},
  preview(text){if(typeof text!=='string'||text.length>2*1024*1024)throw Error('Файл слишком большой (лимит 2 МБ).');let obj;try{obj=JSON.parse(text);}catch(e){throw Error('Файл не является корректным JSON.');}if(obj?.format!=='riftblade.profile'||obj.schema!==4||obj.payload?.version!==4)throw Error('Ожидается экспорт профиля Riftblade, схема 4.');const p=obj.payload;if(!Number.isInteger(p.creds)||p.creds<0||!Object.hasOwn(GAME_DATA.CHARACTERS,p.selectedChar)||!Array.isArray(p.completedLevels))throw Error('Профиль повреждён: отсутствуют обязательные данные.');if(p.checkpoint&&!this.validateCheckpoint(p.checkpoint))throw Error('Контрольная точка повреждена. Профиль не изменён.');return this.sanitize(p);},
  import(registry,text){const d=this.preview(text);try{const backup=this.export(registry);localStorage.setItem(this.BACKUP,backup);localStorage.setItem(this.KEY,JSON.stringify(d));}catch(e){throw Error('Браузер не разрешил запись. Текущий профиль сохранён.');}for(const [k,v]of Object.entries(d))registry.set(k,v);this.available=true;return d;},
  restoreBackup(registry){const text=localStorage.getItem(this.BACKUP);if(!text)throw Error('Резервной копии пока нет.');return this.import(registry,text);}
};
if(typeof module!=='undefined')module.exports=SaveSystem;
