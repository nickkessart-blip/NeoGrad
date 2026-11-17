'use strict';
const SaveSystem = {
  KEY:'neograd.save.v1',available:true,
  defaults(){return {version:3,creds:0,hpLevel:0,atkLevel:0,reflexLevel:0,selectedChar:'geralt',bestWave:0,totalKills:0,runs:0,wins:0,music:true,sfx:true,reducedMotion:false,selectedLevel:'outskirts',completedLevels:[],musicVolume:0.65,sfxVolume:0.8};},
  sanitize(raw){
    const d=this.defaults(); if(!raw || typeof raw!=='object') return d;
    for(const k of ['creds','hpLevel','atkLevel','reflexLevel','bestWave','totalKills','runs','wins']){
      const max=GAME_DATA.UPGRADES[k]?.max ?? 100000000;
      d[k]=Number.isFinite(raw[k]) ? Math.floor(Combat.clamp(raw[k],0,max)) : 0;
    }
    if((raw.version||1)<2){
      // Refund removed prototype reflexes and the excess attack-upgrade costs once.
      const n=Math.min(5,d.reflexLevel),a=Math.min(10,d.atkLevel);
      d.creds=Math.min(100000000,d.creds+150*n+50*n*(n-1)+20*a+15*a*(a-1));
      d.reflexLevel=0;
    }
    d.completedLevels=Array.isArray(raw.completedLevels)?[...new Set(raw.completedLevels.filter(k=>Object.hasOwn(GAME_DATA.LEVELS,k)))]:[];
    if((raw.version||1)<3 && d.wins>0 && !d.completedLevels.length)d.completedLevels=['outskirts'];
    if(Object.hasOwn(GAME_DATA.LEVELS,raw.selectedLevel))d.selectedLevel=raw.selectedLevel;
    if(Object.hasOwn(GAME_DATA.CHARACTERS,raw.selectedChar)) d.selectedChar=raw.selectedChar;
    for(const k of ['musicVolume','sfxVolume'])if(Number.isFinite(raw[k]))d[k]=Combat.clamp(raw[k],0,1);
    for(const k of ['music','sfx','reducedMotion']) if(typeof raw[k]==='boolean') d[k]=raw[k];
    return d;
  },
  load(registry){
    let raw=null;
    try {raw=JSON.parse(localStorage.getItem(this.KEY));} catch(e){this.available=e.name!=='SecurityError' && e.name!=='QuotaExceededError';}
    const data=this.sanitize(raw);
    for(const [k,v] of Object.entries(data)) registry.set(k,v);
    if(raw && (raw.version||1)<3)this.save(registry);
  },
  save(registry){
    const raw={};for(const k of Object.keys(this.defaults())) raw[k]=registry.get(k);
    try{localStorage.setItem(this.KEY,JSON.stringify(this.sanitize(raw)));this.available=true;return true;}
    catch(e){this.available=false;return false;}
  },
  credit(registry,amount){registry.set('creds',registry.get('creds')+Math.max(0,Math.floor(amount)));this.save(registry);},
  buy(registry,key){
    const u=GAME_DATA.UPGRADES[key];if(!u)return false;
    const level=registry.get(key)||0,cost=u.baseCost+level*u.step;
    if((Number.isFinite(u.max)&&level>=u.max) || registry.get('creds')<cost) return false;
    registry.set('creds',registry.get('creds')-cost);registry.set(key,level+1);this.save(registry);return true;
  }
};
if(typeof module!=='undefined') module.exports=SaveSystem;
