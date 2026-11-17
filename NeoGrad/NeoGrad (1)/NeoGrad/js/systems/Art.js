'use strict';
const Art={
 actors:['geralt','guts','ezio','gangster','guard','boss','dog','drone'],
 register(scene){
  const layouts=scene.cache.json.get('art_layouts')||{};for(const key of this.actors){if(!scene.textures.exists('art_'+key))continue;const texture=scene.textures.get('art_'+key),source=texture.getSourceImage(),cell=source.width/2;
   for(let i=0;i<4;i++){if(texture.has(i))continue;const f=texture.add(i,0,i%2*cell,Math.floor(i/2)*cell,cell,cell);f.customPivot=true;f.pivotX=.5;f.pivotY=layouts[key]?.frames[i].pivotY??.9375;}texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
 },
 frame(state,time){if(state==='walk')return Math.floor(time/160)%2;if(state==='attack')return time>=140&&time<235?2:0;return state==='guard'||state==='cast'?3:0;},
 actor(scene,x,y,key,size=216,frame=0){const meta=scene.cache.json.get('art_layouts')?.[key],renderSize=size*(meta?meta.cell/meta.referenceHeight:1),sprite=scene.add.sprite(x,y,'art_'+key,frame).setOrigin(.5,.9375).setDisplaySize(renderSize,renderSize);sprite._artBase={x,y,sx:sprite.scaleX,sy:sprite.scaleY};return sprite;},
 pose(sprite,state,time,quiet=false){
  const b=sprite._artBase;if(!b)return;const dir=sprite.flipX?-1:1;sprite.setFrame(this.frame(state,time));let x=0,y=0,angle=0,sx=1,sy=1;
  if(!quiet){if(state==='idle'){sy=1+Math.sin(time/600)*.003;}if(state==='walk'){y=-Math.abs(Math.sin(time/160*Math.PI))*2;}if(state==='attack'){const t=Math.min(1,time/260);x=Math.sin(t*Math.PI)*8*dir;angle=(time<140?-2:2)*dir;}if(state==='guard')angle=-1.5*dir;if(state==='hurt')angle=-3*dir;}
  sprite.setPosition(b.x+x,b.y+y).setScale(b.sx*sx,b.sy*sy).setAngle(angle);
 },
 fx(scene,x,y,row,size=90){
  const colors=[0x60e9f5,0xffaa69,0xc4b3ff,0xff7185],g=scene.add.graphics().setPosition(x,y).setDepth(45),color=colors[row]||colors[0],quiet=scene.registry.get('reducedFlashes')||scene.registry.get('graphics')==='low';
  g.lineStyle(quiet?2:3,color,quiet?.55:.85);
  if(row===1){g.fillStyle(color,quiet?.04:.12);g.fillTriangle(-size*.5,size*.2,size*.5,0,-size*.5,-size*.3);g.lineBetween(-size*.5,0,size*.5,0);}
  else if(row===2){g.lineBetween(-size*.5,size*.15,size*.5,-size*.15);g.lineBetween(-size*.35,size*.3,size*.3,0);}
  else if(row===3){g.strokeCircle(0,0,size*.2);g.lineBetween(-size*.45,0,size*.45,0);}
  else{g.beginPath();g.arc(0,0,size*.34,-.7,1.2,false);g.strokePath();g.lineBetween(-size*.25,size*.2,size*.3,-size*.22);}
  if(!quiet)g.setBlendMode(Phaser.BlendModes.ADD);scene.tweens.add({targets:g,alpha:0,scaleX:1.2,scaleY:1.2,duration:quiet?130:210,onComplete:()=>g.destroy()});return g;
 },
 trail(scene,kind,from,to,color){
  const quiet=scene.registry.get('reducedFlashes')||scene.registry.get('graphics')==='low',g=scene.add.graphics().setDepth(40);g.lineStyle(kind==='cannon'?quiet?3:6:2,color,quiet?.5:.8);
  if(kind==='knives'){for(let i=-1;i<=1;i++){const y=from.y+i*8;g.lineBetween(from.x,y,to.x,to.y+i*5);g.fillStyle(color,.8);g.fillTriangle(to.x,to.y+i*5,to.x-12,to.y-4+i*5,to.x-12,to.y+4+i*5);}}
  else if(kind==='teleport'){g.strokeEllipse(from.x,from.y,28,110);g.strokeEllipse(to.x,to.y,28,110);}
  else if(kind==='cannon'){g.lineBetween(from.x,from.y,to.x,to.y);g.strokeCircle(to.x,to.y,18);}
  scene.tweens.add({targets:g,alpha:0,duration:quiet?100:180,onComplete:()=>g.destroy()});return g;
 },
 icon(scene,x,y,name,size=36){return scene.add.text(x,y,{parry:'◇',inject:'✚',attack:'╱',hp:'♥',defense:'⬡',crit:'◎',credits:'CR'}[name]||'◇',{fontSize:size+'px',color:'#60e9f5'}).setOrigin(.5);}
};
