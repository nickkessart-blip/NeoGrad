'use strict';
class Enemy extends Phaser.GameObjects.Container {
  constructor(scene,x,y,enemyKey,groupColor=0x375c74,scaling={hpScale:1,attackScale:1}){
    super(scene,x,y);scene.add.existing(this);this.enemyKey=enemyKey;this.data_=GAME_DATA.ENEMIES[enemyKey];
    this.stats={hp:Math.round(this.data_.hp*scaling.hpScale),attack:Math.round(this.data_.attack*scaling.attackScale),defense:this.data_.defense};
    this.hp=this.maxHp=this.stats.hp;this.isDead=false;this.isStunned=false;this.isBoss=enemyKey==='boss';this.isGuard=enemyKey==='guard';this.groupColor=groupColor;
    this.attackCount=0;this.setScale(1).setDepth(19);this._buildBody(scene);
  }
  _buildBody(s){
    const foot=this.isBoss?134:90,size=this.isBoss?330:216;
    this.hurtMs=0;this.attackMs=0;this.telegraphProgress=null;
    this.shadow=s.add.ellipse(0,foot,this.isBoss?180:102,15,0x000000,0.5);
    this.actorSprite=Art.actor(s,0,foot,this.enemyKey,size).setFlipX(true);this.torso=this.actorSprite;
    this.armWeapon=s.add.container(0,0);
    const top=foot-size;
    this.hpBg=s.add.rectangle(0,top-14,64,5,0x1c2532);this.hpBar=s.add.rectangle(-32,top-14,64,5,this.isBoss?0xff637d:0xe5a67d).setOrigin(0,0.5);
    this.marker=s.add.text(0,top-(this.isBoss?62:38),'!',{fontFamily:'Arial',fontSize:'26px',fontStyle:'bold',color:'#ffcf85',stroke:'#080e1a',strokeThickness:3}).setOrigin(0.5).setVisible(false);
    this.add([this.shadow,this.actorSprite,this.armWeapon,this.hpBg,this.hpBar,this.marker]);
  }
  tick(dt,walking=false){
    this.hurtMs=Math.max(0,this.hurtMs-dt);this.attackMs=Math.max(0,this.attackMs-dt);
    let state=walking?'walk':'idle';if(this.attackMs>0)state='attack';if(this.hurtMs>0)state='hurt';
    if(this.telegraphProgress!==null){this.actorSprite.setFrame(this.currentAttackType==='barrage'||this.currentAttackType==='laser'?13:8+Math.min(1,Math.floor(this.telegraphProgress*2)));}
    else this.actorSprite.setFrame(Art.frame(state,state==='attack'?260-this.attackMs:this.scene.simTime));
  }
  playAttackAnimation(){this.attackMs=130;this.actorSprite.setFrame(10);}
  prepareAttack(){
    this.attackCount++;
    if(this.isGuard)return {type:'laser',duration:450,label:'ВЫСТРЕЛ',color:0xff637d};
    if(this.isBoss){
      const hp=this.hp/this.maxHp;
      if(hp>0.5)return {type:'melee',duration:700,label:'УДАР ПАЛАЧА',color:0xffcf85,multiplier:1};
      if(hp>0.2)return {type:'barrage',duration:1800,label:'ЗАЛП · 3 РАКЕТЫ',color:0xff637d};
      return {type:'laser',duration:1200,label:'ЛАЗЕР · ×3',color:0xff637d,multiplier:3};
    }
    const heavy=this.attackCount%3===0;
    return {type:'melee',duration:heavy?450:400,label:heavy?'ТЯЖЁЛЫЙ УДАР':'УДАР',color:heavy?0xff637d:0xffcf85,multiplier:heavy?1.5:1};
  }
  telegraph(action,progress){
    this.marker.setVisible(true).setColor(UI.hex(action.color));this.marker.scale=0.8+progress*0.7;
    this.telegraphProgress=progress;this.currentAttackType=action.type;
  }
  clearTelegraph(){this.marker.visible=false;this.telegraphProgress=null;}
  takeDamage(dmg,scene=this.scene){
    if(this.isDead || !this.active || scene.gameState!=='playing' || !scene.canDamageTarget(this))return 0;
    const dealt=Math.min(this.hp,Math.max(0,Math.round(dmg.amount)));this.hp=Math.max(0,this.hp-dealt);this.hurtMs=130;
    this.hpBar.width=64*this.hp/this.maxHp;
    scene.showFloatingText(this.x,this.y-(this.isBoss?205:132),(dmg.isCrit?'КРИТ ':'')+dealt,dmg.isCrit?'#ffcf85':'#e7f2fa');
    if(this.hp<=0)this.die(scene);return dealt;
  }
  die(scene=this.scene){
    if(this.isDead)return;this.isDead=true;this.actorSprite.setFrame(15);this.clearTelegraph();scene.onEnemyKilled(this);SFX.play('death');
    scene.tweens.add({targets:this,alpha:0,y:this.y+8,duration:450,onComplete:()=>this.destroy()});
  }
}
