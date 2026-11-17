'use strict';
const WorldArt={
 create(s){
  const floor=s.GROUND_Y+106,g=s.add.graphics().setScrollFactor(0).setDepth(4);s.floorArt=g;
  g.fillStyle(0x07121b,.74);g.fillRect(0,floor,1280,720-floor);g.lineStyle(2,0x34515d,.65);g.lineBetween(0,floor,1280,floor);
  const id=s.levelData.id;
  for(let x=0;x<1280;x+=id==='industrial'?96:160){
   if(id==='industrial'){g.fillStyle(0x917543,.7);g.fillTriangle(x,floor+20,x+24,floor+20,x+8,floor+34);g.fillStyle(0x253640);g.fillRect(x,floor+65,70,4);}
   else if(id==='perimeter'||id==='server'){g.lineStyle(1,id==='server'?0x3d8179:0x687a86,.45);g.strokeRect(x+8,floor+18,140,70);g.lineBetween(x+12,floor+24,x+130,floor+24);}
   else{g.fillStyle(0x365260,.4);g.fillRect(x+12,floor+42,68,3);g.lineStyle(1,0x1f3644,.5);g.lineBetween(x,floor+12,x-70,720);}
  }
  s.depthFog=s.add.rectangle(640,405,1280,250,0x07121d,.28).setScrollFactor(0).setDepth(3);
 },
 landmark(s){
  s.landmark?.destroy();const c=s.add.container(s.player.x+620,s.GROUND_Y+106).setDepth(6).setAlpha(.48),g=s.add.graphics();c.add(g);s.landmark=c;const id=s.levelData.id;
  g.fillStyle(0x111f2a,.92);g.lineStyle(2,0x365160,.65);
  if(id==='outskirts'){
   const open=s.flags.includes('courier');g.fillRect(-125,-250,250,250);g.strokeRect(-125,-250,250,250);g.fillStyle(0x1b303b);g.fillRect(-103,open?-215:-25,206,open?75:25);for(let y=-215;y<(open?-145:0);y+=15)g.lineBetween(-100,y,100,y);g.fillStyle(open?0x6bab94:0x9f6b4c,.8);g.fillRect(-110,-265,8,8);g.fillStyle(0x263b46);g.fillRect(120,-90,35,90);
  }else if(id==='industrial'){
   g.fillRect(-130,-240,260,240);g.strokeRect(-130,-240,260,240);g.fillStyle(0x253944);g.fillCircle(-20,-100,69);g.lineStyle(5,0x425565);g.strokeCircle(-20,-100,69);g.lineStyle(2,0x3a4d59);g.lineBetween(-20,-168,-20,-32);g.lineBetween(-88,-100,48,-100);g.fillStyle(s.flags.includes('powerOff')?0x35534b:0x846745);g.fillRect(80,-198,12,110);g.lineStyle(9,0x2a3d48);g.lineBetween(-160,-210,150,-210);g.fillStyle(0x7c693e,.7);for(let x=-125;x<125;x+=32)g.fillTriangle(x,-14,x+16,-14,x,-1);
  }else{
   const ready=s.flags.includes('quiet')||id==='server',color=ready?0x58887b:0x6d556f;g.fillRect(-120,-270,240,270);g.lineStyle(4,0x465967);g.strokeRect(-120,-270,240,270);g.fillStyle(color,.6);g.fillRect(-105,-248,210,4);g.lineStyle(1,0x354b58);for(let x=-85;x<100;x+=42)g.strokeRect(x,-218,25,180);g.fillStyle(ready?0x639e88:0xa36372,.7);g.fillRect(91,-240,7,165);g.fillStyle(0x152b37);g.fillRect(-43,-174,86,65);g.lineStyle(2,color);g.strokeRect(-43,-174,86,65);
  }
 },
 elite(s,e){
  const g=s.add.graphics();g.fillStyle(0x6c7783);g.lineStyle(1,0xbcc5c8,.7);
  if(e.enemyKey==='dog'){for(let x=-30;x<=15;x+=15){g.fillTriangle(x,12,x+10,12,x+3,-4);g.strokeTriangle(x,12,x+10,12,x+3,-4);}}
  else{g.fillPoints([{x:-33,y:-82},{x:-27,y:-105},{x:-2,y:-110},{x:8,y:-82}],true);g.strokePoints([{x:-33,y:-82},{x:-27,y:-105},{x:-2,y:-110},{x:8,y:-82}],true);g.lineStyle(3,0xffc278);g.lineBetween(-25,-94,0,-96);}
  e.add(g);e.eliteOverlay=g;
 }
};
