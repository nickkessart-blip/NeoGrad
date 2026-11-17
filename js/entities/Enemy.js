'use strict';
class Enemy extends Phaser.GameObjects.Container{
 constructor(s,x,y,key,groupColor=0x375c74,scaling={hpScale:1,attackScale:1}){
  super(s,x,y);s.add.existing(this);this.enemyKey=key;this.data_=GAME_DATA.ENEMIES[key];this.stats={hp:Math.round(this.data_.hp*scaling.hpScale),attack:Math.round(this.data_.attack*scaling.attackScale),defense:this.data_.defense+(s.mods?.armor||0)*15};this.hp=this.maxHp=this.stats.hp;this.isDead=false;this.isStunned=false;this.isBoss=key==='boss';this.isGuard=key==='guard';this.groupColor=groupColor;this.attackCount=0;this.dots={};this.marks=0;this.openMs=0;this.setDepth(19);this._buildBody(s);
 }
 _buildBody(s){
  const foot=this.isBoss?134:this.enemyKey==='drone'?-30:90,size=this.isBoss?310:this.enemyKey==='dog'?120:this.enemyKey==='drone'?125:205;this.hurtMs=0;this.attackMs=0;this.telegraphProgress=null;this.shadow=s.add.ellipse(0,foot,this.isBoss?180:102,15,0x000000,.5);
  const artKey=this.enemyKey;this.actorSprite=Art.actor(s,0,foot,artKey,size).setFlipX(true);this.torso=this.actorSprite;this.armWeapon=s.add.container(0,0);const top=foot-size;this.hpBg=s.add.rectangle(0,top-14,64,5,0x1c2532);this.hpBar=s.add.rectangle(-32,top-14,64,5,0xe5a67d).setOrigin(0,.5);this.marker=s.add.text(0,top-45,'!',{fontFamily:'Arial',fontSize:'26px',fontStyle:'bold',color:'#ffcf85',stroke:'#080e1a',strokeThickness:3}).setOrigin(.5).setVisible(false);this.add([this.shadow,this.actorSprite,this.armWeapon,this.hpBg,this.hpBar,this.marker]);
 }
 tick(dt,walking=false){
  this.hurtMs=Math.max(0,this.hurtMs-dt);this.attackMs=Math.max(0,this.attackMs-dt);this.openMs=Math.max(0,this.openMs-dt);
  for(const [id,d]of Object.entries(this.dots)){d.ms-=dt;if(d.ms<=0){d.ms+=1000;d.ticks--;this.takeDamage({amount:d.damage,kind:id},this.scene);if(d.ticks<=0)delete this.dots[id];if(this.isDead)return;}}
  let state=walking?'walk':'idle';if(this.attackMs)state='attack';if(this.hurtMs)state='hurt';if(this.telegraphProgress!==null)state='guard';Art.pose(this.actorSprite,state,state==='attack'?180+(130-this.attackMs):this.scene.simTime,this.scene.registry.get('reducedMotion'));if(this.enemyKey==='drone'&&!this.scene.registry.get('reducedMotion'))this.actorSprite.y+=Math.sin(this.scene.simTime/230)*3;
 }
 playAttackAnimation(){this.attackMs=130;this.actorSprite.setFrame(2);}
 prepareAttack(){
  this.attackCount++;const n=this.attackCount,s=this.scene,level=s.levelData.id;let action;
  if(this.enemyKey==='drone')action=n%2?{type:'pulse',duration:1600,label:'ИМПУЛЬС ГЛУШЕНИЯ',multiplier:1.8}:{type:'bomb',duration:800,label:'БОМБА'};
  else if(this.enemyKey==='dog')action={type:'melee',duration:n%2?400:900,label:n%2?'РЫВОК':'ЗАДЕРЖАННЫЙ РЫВОК',multiplier:n%2?1:1.5};
  else if(this.isGuard)action={type:'laser',duration:this.elite?700:450,label:'ВЫСТРЕЛ'};
  else if(this.isBoss){
   if(level==='industrial')action=n%(s.flags.includes('cooling')?4:2)===0?{type:'pulse',duration:1700,label:'ПЕРЕГРЕВ ЦЕХА',multiplier:1.8}:n%3===0?{type:'barrage',duration:1800,label:'КАССЕТА · 3 РАКЕТЫ'}:{type:'melee',duration:700,label:'ПРЕСС',multiplier:1.25};
   else if(level==='perimeter'||level==='server'){
    const shift=s.flags.includes('alert')?1:0,index=(n+shift+(this.hp/this.maxHp<.35?1:0))%4;
    action=[{type:'pulse',duration:1600,label:'ПРОТОКОЛ СБРОСА',multiplier:1.8},{type:'melee',duration:900,label:'ЗАДЕРЖАННЫЙ КЛИНОК',multiplier:1.3},{type:'laser',duration:1200,label:'ЛАЗЕР · ×3',multiplier:3},{type:'barrage',duration:1800,label:'ПРОТОКОЛ ПЕРЕХВАТА'}][index];
   }else{const hp=this.hp/this.maxHp;action=n%3===0?{type:'pulse',duration:1800,label:'УЧЕБНЫЙ ПЕРЕГРУЗ',multiplier:1.5}:hp>.5?{type:'melee',duration:700,label:'УДАР ПАЛАЧА'}:hp>.2?{type:'barrage',duration:1800,label:'ЗАЛП · 3 РАКЕТЫ'}:{type:'laser',duration:1200,label:'ЛАЗЕР · ×3',multiplier:3};}
  }else action={type:'melee',duration:n%3?400:650,label:n%3?'УДАР':'ТЯЖЁЛЫЙ УДАР',multiplier:n%3?1:1.5};
  if(this.elite&&this.enemyKey==='dog'&&n%3===0)action={type:'pulse',duration:1500,label:'ОГЛУШАЮЩИЙ ВОЙ',multiplier:1.6};
  action.color=action.type==='pulse'?0x72e2b1:action.type==='melee'?0xffcf85:0xff637d;action.duration=Math.max(350,action.duration*(1-.1*(s.mods?.haste||0)));return action;
 }
 telegraph(a,p){this.marker.setVisible(true).setText(a.type==='pulse'?'◇':a.type==='melee'?'!':'▷').setColor(UI.hex(a.color));this.telegraphProgress=p;this.currentAttackType=a.type;}
 clearTelegraph(){this.marker.visible=false;this.telegraphProgress=null;}
 takeDamage(dmg,s=this.scene){
  if(this.isDead||!this.active||s.gameState!=='playing'||!s.canDamageTarget(this))return 0;
  let amount=dmg.amount;if(this.isBoss&&s.levelData.id==='industrial'&&!s.flags.includes('powerOff')&&this.openMs<=0){amount*=.5;s.showFloatingText(this.x,this.y-190,'ЩИТ ЦЕХА: −50%','#9cd5e8');}
  const dealt=Math.min(this.hp,Math.max(0,Math.round(amount)));this.hp=Math.max(0,this.hp-dealt);this.hurtMs=130;this.hpBar.width=64*this.hp/this.maxHp;s.damageDealt+=dealt;s.showFloatingText(this.x,this.y-(this.isBoss?205:132),(dmg.isCrit?'КРИТ ':'')+dealt,dmg.isCrit?'#ffcf85':'#e7f2fa');if(this.hp<=0)this.die(s);return dealt;
 }
 die(s=this.scene){if(this.isDead)return;this.isDead=true;this.actorSprite.setFrame(3);this.clearTelegraph();s.onEnemyKilled(this);SFX.play('death');s.tweens.add({targets:this,alpha:0,y:this.y+8,duration:350,onComplete:()=>this.destroy()});}
}
