'use strict';
const Combat = {
  clamp(v,min,max){ return Math.min(max,Math.max(min,v)); },
  damage(attacker,defender,options={}) {
    const crit=!!options.forceCrit || (options.roll === undefined ? Math.random() : options.roll) < this.clamp(attacker.crit||0,0,1);
    const armor=options.ignoreArmor ? 0 : Math.max(0,defender.defense||0);
    const amount=Math.max(1,Math.round(Math.max(0,attacker.attack||0)*(options.multiplier||1)*100/(100+armor)*(crit ? attacker.critDmg||1.5 : 1)));
    return {amount,isCrit:crit};
  },
  reward(amount,multiplier,remainder=0){const total=Math.max(0,amount)*multiplier+remainder;const earned=Math.floor(total+1e-9);return {earned,remainder:Math.max(0,total-earned)};},
  segmentDistance(px,py,ax,ay,bx,by){
    const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
    const t=len ? this.clamp(((px-ax)*dx+(py-ay)*dy)/len,0,1) : 0;
    return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
  },
  wave(number,endless=false){
    const boss=number===3 || number%5===0;
    return {boss,count:boss?1:Math.min(GAME_DATA.BALANCE.maxEnemiesPerWave,3+Math.floor(number/2)),
      hpScale:Math.pow(GAME_DATA.BALANCE.hpGrowth,number-1),
      attackScale:Math.pow(GAME_DATA.BALANCE.attackGrowth,number-1),final:!endless && number===GAME_DATA.BALANCE.finalWave};
  },
  eligibleCards(player,injectors){
    return GAME_DATA.CARDS.filter(c=>c.stat==='crit'?player.stats.crit<1-0.001:c.stat==='parryBonus'?(player.parryBonus||0)<200:c.stat==='lifesteal'?(player.stats.lifesteal||0)<0.4:c.stat==='injector'?injectors<5:true);
  }
};
if(typeof module!=='undefined') module.exports=Combat;
