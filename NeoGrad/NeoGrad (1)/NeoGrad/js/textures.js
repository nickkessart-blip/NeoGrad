'use strict';
const TextureFactory={
  generateAll(scene){
    const part=(key,w,h,draw)=>{if(scene.textures.exists(key))return;const g=scene.make.graphics({x:0,y:0,add:false});draw(g);g.generateTexture(key,w,h);g.destroy();};
    const rect=(g,x,y,w,h,c)=>{g.fillStyle(c);g.fillRect(x,y,w,h);};
    for(const [key,d] of Object.entries(GAME_DATA.CHARACTERS)){
      const heavy=key==='guts',assassin=key==='ezio',w=heavy?60:assassin?42:50;
      part(key+'_torso',w,62,g=>{
        const base=assassin?0xbac4ce:heavy?0x28303d:0x344c60;
        g.fillStyle(0x101a27);g.fillPoints([{x:5,y:2},{x:w-5,y:2},{x:w,y:16},{x:w-4,y:53},{x:w/2,y:62},{x:4,y:53}],true);
        g.fillStyle(base);g.fillPoints([{x:6,y:3},{x:w-6,y:3},{x:w-2,y:17},{x:w-5,y:48},{x:w/2,y:56},{x:5,y:48},{x:2,y:17}],true);
        rect(g,6,9,w-12,5,assassin?0xe4e7e9:0x53677c);
        rect(g,w/2-7,17,14,29,assassin?0x843446:0x1d2b3b);
        rect(g,5,34,w-10,5,0x182331);rect(g,w/2-4,33,8,7,0x9a7d54);
        g.lineStyle(2,d.color,0.8);g.lineBetween(3,16,8,32);g.lineBetween(w-3,16,w-8,32);
        if(heavy){for(let i=0;i<3;i++)rect(g,9,19+i*8,w-18,3,0x475363);rect(g,3,9,7,19,0x596274);}
        else if(!assassin){g.lineStyle(3,0x192a3a);g.lineBetween(7,11,w-9,31);g.fillStyle(d.color,0.8);g.fillCircle(w/2,18,2);}
        else{g.lineStyle(3,0x9da9b6);g.lineBetween(4,10,w/2,27);g.lineBetween(w-4,10,w/2,27);rect(g,7,43,w-14,7,0x9f3a4f);}
        rect(g,7,15,2,3,0x99aabb);rect(g,w-9,15,2,3,0x99aabb);
      });
      part(key+'_head',36,43,g=>{
        const hair=heavy?0x17202c:0xc8d2d8;
        if(assassin){g.fillStyle(0xb8c3d0);g.fillTriangle(1,38,35,38,18,0);g.fillStyle(0xe2e7ee);g.fillTriangle(5,28,17,5,17,34);rect(g,10,19,18,17,0x263041);rect(g,12,26,14,5,0xb4978b);rect(g,13,24,4,2,d.color);rect(g,21,24,4,2,d.color);}
        else{
          g.fillStyle(hair);g.fillRoundedRect(4,0,27,25,5);
          if(!heavy){rect(g,2,14,6,27,0xa2afb9);rect(g,28,15,5,25,0xa2afb9);}
          rect(g,7,12,23,21,0xcda78f);rect(g,8,13,5,18,0xa78273);rect(g,13,33,12,8,0xa78273);
          rect(g,6,6,25,8,hair);if(heavy){g.fillStyle(hair);g.fillTriangle(4,8,9,0,13,10);g.fillTriangle(12,8,19,0,24,10);}
          rect(g,14,20,5,2,0xe5d4b8);rect(g,23,19,7,3,heavy?0x8398ae:d.color);rect(g,19,25,6,2,0x856b63);
          if(heavy){rect(g,26,24,1,6,0x8a4c51);rect(g,18,31,9,2,0x877068);}
          else rect(g,10,32,19,2,0xa9a3a3);
        }
      });
      part(key+'_sword',heavy?32:12,heavy?116:80,g=>{
        const w=heavy?32:12,h=heavy?116:80;
        rect(g,w/2-3,h-21,6,21,0x586071);rect(g,w/2-7,h-24,14,4,0x9da4a9);
        g.fillStyle(heavy?0x727e90:0x9adbe4);g.fillPoints([{x:heavy?3:3,y:h-26},{x:w-3,y:h-26},{x:w-2,y:14},{x:w/2,y:0},{x:2,y:13}],true);
        rect(g,w/2-1,10,2,h-38,heavy?0xa1abb5:0xe5fcff);
        g.lineStyle(1,d.color,0.9);g.lineBetween(2,14,3,h-26);if(heavy){rect(g,9,84,14,3,0x303b4c);rect(g,9,76,14,3,0x303b4c);}
      });
    }
    part('p_leg',20,60,g=>{rect(g,3,0,14,43,0x273548);rect(g,5,3,4,34,0x35485d);rect(g,2,19,16,11,0x425367);g.fillStyle(0x1c2839);g.fillRoundedRect(0,44,20,16,3);rect(g,1,55,18,3,0x748b9a);});
    part('p_arm',20,60,g=>{g.fillStyle(0x34495f);g.fillRoundedRect(2,0,16,43,5);rect(g,3,7,13,9,0x516377);rect(g,2,32,16,12,0x182739);rect(g,5,35,10,2,0x5de4ef);g.fillStyle(0x243549);g.fillRoundedRect(2,45,16,13,3);});
    part('e_leg',20,62,g=>{g.fillStyle(0xb9c5d1);g.fillRoundedRect(3,0,14,50,3);rect(g,3,24,14,8,0x3a4b60);rect(g,3,48,17,13,0x25364a);rect(g,5,4,3,17,0xe7f2fa);});
    part('e_torso',60,70,g=>{g.fillStyle(0xc3cfdc);g.fillPoints([{x:6,y:1},{x:54,y:1},{x:60,y:15},{x:52,y:64},{x:30,y:70},{x:8,y:64},{x:0,y:15}],true);rect(g,6,6,48,8,0xf0f3f5);rect(g,13,19,34,27,0x162738);rect(g,16,22,28,3,0x4f6a83);rect(g,8,50,44,7,0x25374b);rect(g,26,48,9,11,0xa2afb8);rect(g,5,17,4,19,0x8c9bae);rect(g,51,17,4,19,0x8c9bae);});
    part('e_arm',20,50,g=>{g.fillStyle(0xd0d7df);g.fillRoundedRect(2,0,16,40,4);rect(g,2,3,16,10,0xf1f3f5);rect(g,3,22,14,8,0x475b70);rect(g,2,38,16,12,0x182a3d);});
    for(let i=0;i<3;i++)part('e_head_'+i,38,42,g=>{
      g.fillStyle(i===1?0x342c38:0x243647);g.fillRoundedRect(2,8,34,31,5);rect(g,4,11,30,6,0x4e5b70);rect(g,6,22,26,8,0x0b1420);
      if(i===1){g.fillStyle(0x9b6874);g.fillTriangle(3,16,7,0,14,13);g.fillTriangle(24,13,31,0,35,16);rect(g,9,23,7,3,0xff637d);rect(g,23,23,7,3,0xff637d);rect(g,13,33,13,3,0x6a4b58);}
      else{rect(g,7,24,24,3,i===2?0x5de4ef:0xff637d);rect(g,13,33,12,2,0x7a8c9d);}
    });
    part('e_weap_0',60,20,g=>{rect(g,0,7,60,7,0x7e8e9d);rect(g,16,4,4,13,0xcfab71);rect(g,43,4,17,13,0x3a4d62);rect(g,45,6,12,2,0xc8dce4);});
    part('e_weap_1',55,42,g=>{rect(g,0,18,40,5,0x8d7f76);g.fillStyle(0x8a94a7);g.fillTriangle(24,4,53,1,53,39);g.lineStyle(2,0xff637d);g.lineBetween(53,2,53,37);});
    part('e_weap_2',72,24,g=>{rect(g,0,8,72,10,0x2e4157);rect(g,19,5,27,14,0x6e8297);rect(g,39,8,14,3,0x5de4ef);rect(g,27,2,7,4,0x93aabd);rect(g,64,6,7,14,0x9aafbd);});
    part('fx_spark',8,8,g=>{g.fillStyle(0xffffff);g.fillCircle(4,4,3);});
    part('fx_slash',100,100,g=>{g.lineStyle(5,0xffffff,0.8);g.beginPath();g.arc(45,50,40,-1.1,1.1,false);g.strokePath();g.lineStyle(2,0xffffff,0.4);g.beginPath();g.arc(45,50,33,-1.1,1.1,false);g.strokePath();});
    part('fx_laser',38,12,g=>{rect(g,0,1,38,10,0xff637d);rect(g,9,4,29,4,0xffd7db);});
  }
};
