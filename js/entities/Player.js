'use strict';
class Player extends Phaser.GameObjects.Container{
 constructor(scene,x,y,charKey){
  super(scene,x,y);scene.add.existing(this);this.charKey=charKey;this.charData=GAME_DATA.CHARACTERS[charKey];this.stats={...this.charData.stats,lifesteal:0,ultBonus:0};this.stats.attack+=(scene.registry.get('atkLevel')||0)*4;this.maxHp=this.stats.hp+(scene.registry.get('hpLevel')||0)*20;this.stats.hp=this.maxHp;this.hp=this.maxHp;
  this.cards={};this.shield=0;this.heat=0;this.riposteReady=false;this.emberReady=false;this.rage=0;this.ult=0;this.attackCount=0;this.parryMs=0;this.berserkMs=0;this.braceMs=0;this.invisibleMs=0;this.hasQuen=false;this.isDead=false;this.baseY=y;this.setDepth(20);this._buildBody(scene);
 }
 _buildBody(s){this.attackMs=0;this.castMs=0;this.hurtMs=0;this.shadow=s.add.ellipse(0,106,110,15,0x000000,.45);this.visual=s.add.container(0,0);this.actorSprite=Art.actor(s,0,106,this.charKey,216);this.torso=this.actorSprite;this.armContainer=s.add.container(0,0);this.visual.add([this.actorSprite,this.armContainer]);this.parryAura=s.add.circle(0,-5,99,0x5de4ef,.03).setStrokeStyle(2,0x5de4ef,.8).setVisible(false);this.quenAura=s.add.circle(0,-5,113,0x5de4ef,.035).setStrokeStyle(2,0x5de4ef,.8).setVisible(false);this.add([this.shadow,this.quenAura,this.visual,this.parryAura]);}
 get isParrying(){return this.parryMs>0;}
 get isInvisible(){return this.invisibleMs>0;}
 getAttackStats(){return {...this.stats,attack:(this.stats.attack+(this.berserkMs>0?10:0))*(this.charKey==='guts'?1+.4*(1-this.hp/this.maxHp):1)};}
 tick(dt,walking){for(const k of ['parryMs','berserkMs','braceMs','invisibleMs','attackMs','castMs','hurtMs'])this[k]=Math.max(0,this[k]-dt);this.parryAura.visible=this.isParrying;this.quenAura.visible=this.hasQuen;this.visual.alpha=this.isInvisible?.35:1;let state=walking?'walk':'idle';if(this.castMs>0)state='cast';if(this.attackMs>0)state='attack';if(this.hurtMs>0)state='hurt';if(this.isParrying)state='guard';if(this.isDead)state='dead';Art.pose(this.actorSprite,state,state==='attack'?260-this.attackMs:this.scene.simTime,this.scene.registry.get('reducedMotion'));this.actorSprite.setTint(this.berserkMs?0xffb3bc:0xffffff);}
 playAttackAnimation(){this.attackMs=260;this.actorSprite.setFrame(0);}
 takeDamage(dmg,s=this.scene){
  if(this.isDead||s.gameState!=='playing'||!s.canDamageTarget(this))return false;
  if(this.isInvisible){this.invisibleMs=0;s.showFloatingText(this.x,this.y-120,'ИНВИЗ: УКЛОНЕНИЕ','#d5c3ff');s.log('defense',{type:'invis'});return false;}
  if(this.hasQuen){this.hasQuen=false;this.quenAura.visible=false;if(this.cards.renewal){this.heal(this.maxHp*.1);s.qCd=Math.max(0,s.qCd-2000);}s.showFloatingText(this.x,this.y-120,'КВЕН: ПОГЛОЩЕНО','#5de4ef');s.log('defense',{type:'quen'});SFX.play('parry');return false;}
  let amount=Math.max(0,Math.round(dmg.amount));if(this.braceMs){this.braceMs=0;amount=Math.round(amount*.3);s.showFloatingText(this.x,this.y-145,'СТОЙКА: −70%','#ffcf85');}
  const shielded=Math.min(amount,this.shield);this.shield-=shielded;amount-=shielded;if(s.training)amount=0;
  s.lastHit={source:dmg.source||'Неизвестная цель',amount};this.hurtMs=140;this.hp=Math.max(0,this.hp-amount);s.damageTaken+=amount;s.log('damage',{source:s.lastHit.source,amount});
  if(amount){s.showFloatingText(this.x,this.y-120,'−'+amount,'#ff637d');s.feedback(90,.002);SFX.play('hit');}
  if(this.hp<=0){this.isDead=true;this.actorSprite.setFrame(3);s.gameOver();}return true;
 }
 heal(amount){const before=this.hp,excess=Math.max(0,this.hp+amount-this.maxHp);this.hp=Combat.clamp(this.hp+amount,0,this.maxHp);if(this.cards.overflow)this.shield=Math.min(this.maxHp*.15,this.shield+excess);return this.hp-before;}
 addRage(amount){this.rage=Combat.clamp(this.rage+amount,0,this.scene.cardChoices>=12?10000:300);}
 addUlt(amount){this.ult=Combat.clamp(this.ult+amount,0,100);}
}
