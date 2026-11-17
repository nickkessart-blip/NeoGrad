'use strict';
const Combat = {
  clamp(v,min,max){return Math.min(max,Math.max(min,v));},
  damage(attacker,defender,options={}){
    const crit=!!options.forceCrit||(options.roll===undefined?Math.random():options.roll)<this.clamp(attacker.crit||0,0,1);
    const armor=options.ignoreArmor?0:Math.max(0,(defender.defense||0)*(1-(options.armorPen||0)));
    const amount=Math.max(1,Math.round(Math.max(0,attacker.attack||0)*(options.multiplier??1)*100/(100+armor)*(crit?attacker.critDmg||1.5:1)));
    return {amount,isCrit:crit};
  },
  reward(amount,multiplier=1,remainder=0){const total=Math.max(0,amount)*multiplier+remainder;const earned=Math.floor(total+1e-9);return {earned,remainder:Math.max(0,total-earned)};},
  segmentDistance(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy,t=len?this.clamp(((px-ax)*dx+(py-ay)*dy)/len,0,1):0;return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));},
  wave(number,endless=false,level=GAME_DATA.LEVELS.outskirts,mods={}){
    number=Math.max(1,Math.floor(number));
    const finalWave=level.finalWave||10,cycle=endless?Math.max(1,Math.ceil((number-finalWave)/5)):0;
    const boss=endless?(number-finalWave)%5===0:number===finalWave;
    // The old exponential per-wave interpretation is replaced by three encounter bands.
    const band=endless?Math.min(3,cycle):Math.floor((Math.min(number,10)-1)/3);
    let keys;
    if(boss)keys=['boss'];
    else if(level.id==='server')keys=number===1?['guard','drone','dog']:['drone','guard','drone'];
    else if(number===3)keys=['dog','dog'];
    else if(number===5)keys=['guard','gangster','guard'];
    else {
      const sequence=[['gangster','gangster','gangster'],['gangster','guard','gangster'],['dog','gangster','guard'],['gangster','drone','guard'],['dog','guard','drone']];
      keys=[...sequence[(number-1)%sequence.length]];
      if(number>=7)keys.push(level.id==='outskirts'?'dog':'drone');
    }
    if(endless&&!boss)for(let i=0;i<Math.min(3,mods.pack||0);i++)keys.push(i%2?'drone':'dog');
    return {boss,keys:keys.slice(0,7),count:keys.length,elite:!boss&&(number===3||number===5),hpScale:Math.pow(GAME_DATA.BALANCE.hpGrowth,band)*(boss?1:level.hp),attackScale:Math.pow(GAME_DATA.BALANCE.attackGrowth,band)*level.attack,final:!endless&&number===finalWave,cycle};
  },
  eligibleCards(player){
    const owned=player.cards||{},count=Object.values(owned).reduce((a,b)=>a+b,0);
    return GAME_DATA.CARDS.filter(c=>(!c.hero||c.hero===player.charKey)&&(!c.requires||owned[c.requires])&&(owned[c.id]||0)<c.max&&(c.tier===0||count>=2)&&(c.tier<2||count>=6)&&(c.stat!=='crit'||player.stats.crit<.999));
  },
  offer(player,rng=Math.random){
    const pool=this.eligibleCards(player),result=[];
    // At least one mechanic when available, two other choices remain random.
    const mechanics=pool.filter(c=>c.effect);
    if(mechanics.length)result.push(mechanics[Math.floor(rng()*mechanics.length)]);
    const rest=pool.filter(c=>!result.includes(c));
    while(result.length<3&&rest.length)result.push(rest.splice(Math.floor(rng()*rest.length),1)[0]);
    return result;
  },
  applyCard(player,card){
    player.cards=player.cards||{};if((player.cards[card.id]||0)>=card.max)return false;
    const s=player.stats;player.cards[card.id]=(player.cards[card.id]||0)+1;
    if(card.stat==='hp'){player.maxHp+=card.value;s.hp=player.maxHp;player.heal(card.value);}
    else if(card.stat==='crit'){s.crit=Math.min(1,s.crit+card.value);s.critDmg+=.2;}
    else if(card.stat)s[card.stat]=(s[card.stat]||0)+card.value;
    return true;
  },
  step(delta,fn){
    // Consume up to 250 ms through <=20 ms steps. Longer stalls pause explicitly.
    if(!Number.isFinite(delta)||delta<0)return {elapsed:0,stalled:false};
    if(delta>250)return {elapsed:0,stalled:true};
    let left=delta;while(left>1e-6){const dt=Math.min(left,20);if(fn(dt)===false)break;left-=dt;}
    return {elapsed:delta-left,stalled:false};
  }
};
if(typeof module!=='undefined')module.exports=Combat;
