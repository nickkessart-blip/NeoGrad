'use strict';
class Missile extends Laser{
 constructor(scene,x,y,target,source,options={}){
  super(scene,x,y,target,source,options);this.speed=options.bomb?280:370;this.radius=options.bomb?19:16;this.visual.clear();
  const g=this.visual;if(options.bomb){g.fillStyle(0x182632);g.fillCircle(0,0,15);g.lineStyle(3,0xffa77c);g.strokeCircle(0,0,13);g.lineBetween(-7,-7,7,7);g.lineBetween(7,-7,-7,7);}
  else{g.fillStyle(0x354958);g.fillTriangle(-12,-5,-22,-11,-20,0);g.fillTriangle(-12,5,-22,11,-20,0);g.fillStyle(0xb7c9cf);g.fillRoundedRect(-19,-5,29,10,3);g.fillStyle(0xff7185);g.fillTriangle(10,-5,21,0,10,5);g.fillStyle(0xffcf85,.6);g.fillTriangle(-19,-3,-31,0,-19,3);}
 }
 update(dt){if(!this.isActive)return;const heading=Phaser.Math.Angle.Between(this.x,this.y,this.target.x,this.target.y-38);this.heading=Phaser.Math.Angle.RotateTo(this.heading,heading,3*dt/1000);this.rotation=this.heading;super.update(dt);}
}
