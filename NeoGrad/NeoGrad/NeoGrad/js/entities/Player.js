'use strict';
class Player extends Phaser.GameObjects.Container {
  constructor(scene,x,y,charKey){
    super(scene,x,y);scene.add.existing(this);
    this.charKey=charKey;this.charData=GAME_DATA.CHARACTERS[charKey];this.stats={...this.charData.stats,lifesteal:0,ultBonus:0};
    this.stats.attack+=(scene.registry.get('atkLevel')||0)*4;
    this.maxHp=this.stats.hp+(scene.registry.get('hpLevel')||0)*20;this.stats.hp=this.maxHp;this.hp=this.maxHp;
    this.rage=0;this.ult=0;this.attackCount=0;this.parryBonus=0;
    this.parryMs=0;this.berserkMs=0;this.invisibleMs=0;this.hasQuen=false;this.isDead=false;this.baseY=y;
    this.setScale(1).setDepth(20);this._buildBody(scene);
  }
  _buildBody(scene){
    this.attackMs=0;this.castMs=0;this.hurtMs=0;
    this.shadow=scene.add.ellipse(0,106,110,15,0x000000,0.45);
    this.visual=scene.add.container(0,0);
    this.actorSprite=Art.actor(scene,0,106,this.charKey,232);
    this.torso=this.actorSprite;this.armContainer=scene.add.container(0,0);
    this.visual.add([this.actorSprite,this.armContainer]);
    this.parryAura=scene.add.circle(0,-5,99,0x5de4ef,0.06).setStrokeStyle(2,0x5de4ef,0.8).setVisible(false);
    this.quenAura=scene.add.circle(0,-5,113,0x5de4ef,0.055).setStrokeStyle(2,0x5de4ef,0.9).setVisible(false);
    this.add([this.shadow,this.quenAura,this.visual,this.parryAura]);
  }
  get isParrying(){return this.parryMs>0;}
  get isInvisible(){return this.invisibleMs>0;}
  getAttackStats(){return {...this.stats,attack:(this.stats.attack+(this.berserkMs>0?10:0))*(this.charKey==='guts'?1+0.4*(1-this.hp/this.maxHp):1)};}
  tick(dt,walking){
    for(const key of ['parryMs','berserkMs','invisibleMs','attackMs','castMs','hurtMs'])this[key]=Math.max(0,this[key]-dt);
    this.parryAura.visible=this.parryMs>0;this.quenAura.visible=this.hasQuen;
    this.visual.alpha=this.isInvisible?0.28:1;
    let state=walking?'walk':'idle';
    if(this.attackMs>0)state='attack';if(this.castMs>0)state='cast';if(this.hurtMs>0)state='hurt';if(this.isParrying)state='guard';if(this.isDead)state='dead';
    this.actorSprite.setFrame(Art.frame(state,state==='attack'?260-this.attackMs:this.scene.simTime));
    this.actorSprite.setTint(this.berserkMs>0?0xffa2ab:0xffffff);
  }
  playAttackAnimation(){this.attackMs=260;this.actorSprite.setFrame(8);this.scene.slash(this.x+65,this.y-30,this.charData.color);}
  takeDamage(dmg,scene=this.scene){
    if(this.isDead || scene.gameState!=='playing' || !scene.canDamageTarget(this))return false;
    if(this.isInvisible){this.invisibleMs=0;this.visual.alpha=1;scene.showFloatingText(this.x,this.y-120,'ПРОМАХ','#d5c3ff');return false;}
    if(this.hasQuen){this.hasQuen=false;this.quenAura.visible=false;scene.showFloatingText(this.x,this.y-120,'КВЕН','#5de4ef');SFX.play('parry');return false;}
    const amount=Math.max(0,Math.round(dmg.amount));scene.lastHit={source:dmg.source||'Неизвестная цель',amount};this.hurtMs=140;this.hp=Math.max(0,this.hp-amount);
    scene.showFloatingText(this.x,this.y-120,'−'+amount,'#ff637d');scene.feedback(110,0.003);SFX.play('hit');
    if(this.hp<=0){this.isDead=true;this.actorSprite.setFrame(15);scene.gameOver();}return true;
  }
  heal(amount){const before=this.hp;this.hp=Combat.clamp(this.hp+amount,0,this.maxHp);return this.hp-before;}
  addRage(amount){this.rage=Combat.clamp(this.rage+amount,0,300);}
  addUlt(amount){this.ult=Combat.clamp(this.ult+amount,0,100);}
}
