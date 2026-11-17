'use strict';
class Laser extends Phaser.GameObjects.Container {
  constructor(scene,x,y,target,source,options={}){
    super(scene,x,y);scene.add.existing(this);this.target=target;this.source=source;this.options=options;
    this.isActive=true;this.isParried=false;this.speed=650;this.lifeMs=5000;this.radius=23;
    this.heading=Phaser.Math.Angle.Between(x,y,target.x,target.y-38);
    this.visual=scene.add.image(0,0,'fx_laser').setScale(1.4);this.add(this.visual);this.setRotation(this.heading).setDepth(35);
  }
  update(dt){
    if(!this.isActive)return;
    if(this.target.isDead){this.destroy();return;}
    this.lifeMs-=dt;if(this.lifeMs<=0){this.destroy();return;}
    const ax=this.x,ay=this.y;
    this.x+=Math.cos(this.heading)*this.speed*dt/1000;this.y+=Math.sin(this.heading)*this.speed*dt/1000;
    const dist=Combat.segmentDistance(this.target.x,this.target.y-38,ax,ay,this.x,this.y);
    if(this.target.isParrying && dist<85){this.parry();return;}
    if(dist<this.radius+20)this.impact();
  }
  parry(reward=true){
    if(!this.isActive)return;this.isParried=true;this.isActive=false;
    this.scene.burst(this.x,this.y,0x5de4ef);if(reward)this.scene.onParry(this.source,this);this.destroy();
  }
  impact(){
    if(!this.isActive)return;this.isActive=false;
    const dmg=Combat.damage(this.source?.stats||{attack:10},this.target.stats,{multiplier:this.options.multiplier||1});
    this.scene.player.takeDamage({...dmg,source:this.source?.data_.name||'Снаряд'},this.scene);
    this.scene.burst(this.x,this.y,0xff637d);this.destroy();
  }
  destroy(fromScene){if(!this.scene)return;this.isActive=false;super.destroy(fromScene);}
}
