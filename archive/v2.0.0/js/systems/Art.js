'use strict';
const Art={
  actors:['geralt','guts','ezio','gangster','guard','boss'],
  icons:{parry:0,geralt_q:1,geralt_w:2,geralt_ult:3,guts_q:4,guts_w:5,guts_ult:6,ezio_q:7,ezio_w:8,ezio_ult:9,inject:10,attack:11,hp:12,defense:13,crit:14,credits:15},
  register(scene){
    for(const key of [...this.actors,'icons','effects']){
      const texture=scene.textures.get('art_'+key),source=texture.getSourceImage();
      for(let row=0;row<4;row++)for(let col=0;col<4;col++){
        const x=Math.round(col*source.width/4),y=Math.round(row*source.height/4);
        const frame=texture.add(row*4+col,0,x,y,Math.round((col+1)*source.width/4)-x,Math.round((row+1)*source.height/4)-y);
        const pivot=scene.cache.json.get('art_layouts')?.[key]?.frames[row*4+col];if(pivot){frame.customPivot=true;frame.pivotX=pivot.pivotX;frame.pivotY=pivot.pivotY;}
      }
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    for(let row=0;row<4;row++)if(!scene.anims.exists('art_fx_'+row))scene.anims.create({key:'art_fx_'+row,frames:[0,1,2,3].map(i=>({key:'art_effects',frame:row*4+i})),frameRate:16,repeat:0});
  },
  frame(state,time){
    if(state==='idle')return Math.floor(time/220)%4;
    if(state==='walk')return 4+Math.floor(time/105)%4;
    if(state==='attack')return 8+Math.floor(time/65)%4;
    return {guard:12,cast:13,hurt:14,dead:15}[state]??0;
  },
  icon(scene,x,y,name,size=42){return scene.add.image(x,y,'art_icons',this.icons[name]??0).setDisplaySize(size,size);},
  actor(scene,x,y,key,size=220,frame=0){const sprite=scene.add.sprite(x,y,'art_'+key,frame);return sprite.setOrigin(0.5,sprite.frame.customPivot?sprite.frame.pivotY:0.98).setDisplaySize(size,size);},
  fx(scene,x,y,row,size=100){
    const sprite=scene.add.sprite(x,y,'art_effects',row*4).setDisplaySize(size,size).setDepth(45).setBlendMode(Phaser.BlendModes.ADD);
    sprite.play('art_fx_'+row);sprite.once('animationcomplete',()=>sprite.destroy());return sprite;
  }
};
