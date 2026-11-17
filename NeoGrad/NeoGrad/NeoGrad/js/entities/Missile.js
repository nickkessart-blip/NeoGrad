'use strict';
class Missile extends Laser {
  constructor(scene,x,y,target,source,options={}){
    super(scene,x,y,target,source,options);this.speed=370;this.radius=16;this.lifeMs=5000;
    this.visual.setVisible(false);
    this.glow=scene.add.circle(0,0,14,0xff637d,0.18);
    this.bodyCircle=scene.add.circle(0,0,7,0xff637d).setStrokeStyle(2,0xffbca8);this.add([this.glow,this.bodyCircle]);
  }
  update(dt){
    if(!this.isActive)return;
    const targetHeading=Phaser.Math.Angle.Between(this.x,this.y,this.target.x,this.target.y-38);
    this.heading=Phaser.Math.Angle.RotateTo(this.heading,targetHeading,3*dt/1000);
    this.rotation=this.heading;super.update(dt);
  }
}
