'use strict';
class Laser extends Phaser.GameObjects.Container{
 constructor(scene,x,y,target,source,options={}){
  super(scene,x,y);scene.add.existing(this);this.target=target;this.source=source;this.options=options;this.isActive=true;this.isParried=false;this.speed=650;this.lifeMs=5000;this.radius=23;this.heading=Phaser.Math.Angle.Between(x,y,target.x,target.y-38);
  this.visual=scene.add.graphics();this.visual.fillStyle(0x5b1d32,.5);this.visual.fillRoundedRect(-30,-6,50,12,6);this.visual.lineStyle(2,0xff8c9e,.95);this.visual.strokeRoundedRect(-25,-3,44,6,3);this.visual.fillStyle(0xffd1c8);this.visual.fillCircle(18,0,3);this.add(this.visual);this.setRotation(this.heading).setDepth(35);
 }
 update(dt){
  if(!this.isActive)return;if(this.target.isDead){this.destroy();return;}this.lifeMs-=dt;if(this.lifeMs<=0){this.destroy();return;}const ax=this.x,ay=this.y;this.x+=Math.cos(this.heading)*this.speed*dt/1000;this.y+=Math.sin(this.heading)*this.speed*dt/1000;const distance=Combat.segmentDistance(this.target.x,this.target.y-38,ax,ay,this.x,this.y);if(this.target.isParrying&&distance<85){this.parry();return;}if(distance<this.radius+20)this.impact();
 }
 parry(reward=true){if(!this.isActive)return;this.isParried=true;this.isActive=false;this.scene.burst(this.x,this.y,0x5de4ef,.6);if(reward)this.scene.onParry(this.source,this);this.destroy();}
 impact(){if(!this.isActive)return;this.isActive=false;const dmg=Combat.damage(this.source?.stats||{attack:10},this.target.stats,{multiplier:this.options.multiplier||1});const before=this.scene.player.hp;this.scene.player.takeDamage({...dmg,source:this.source?.data_.name||'Снаряд'},this.scene);if(this.scene.training||this.scene.player.hp<before)this.scene._parryFailure();this.scene.burst(this.x,this.y,0xff637d,.6);this.destroy();}
 destroy(fromScene){this.isActive=false;super.destroy(fromScene);}
}
