'use strict';
const UI={
  colors:{bg:0x070b14,panel:0x101b2b,border:0x29465a,cyan:0x60e9f5,muted:'#8faec4',white:'#edf5fc'},
  text(scene,x,y,text,size=16,color='#edf5fc',extra={}){return scene.add.text(x,y,String(text),{fontFamily:'Segoe UI, Arial, sans-serif',fontSize:size+'px',color,...extra});},
  panel(scene,x,y,w,h,accent=0x29465a){
    const c=scene.add.container(x,y).setScrollFactor(0).setSize(w,h),bg=scene.add.rectangle(0,0,w,h,0x0b1422,0.89).setStrokeStyle(1,accent,0.75);
    const trim=scene.add.graphics();trim.lineStyle(2,accent,0.8);trim.lineBetween(-w/2,-h/2,-w/2+22,-h/2);trim.lineBetween(-w/2,-h/2,-w/2,-h/2+14);trim.lineBetween(w/2,h/2,w/2-22,h/2);trim.lineBetween(w/2,h/2,w/2,h/2-14);
    trim.lineStyle(1,0x9fe5f5,0.08);trim.lineBetween(-w/2+8,-h/2+6,w/2-8,-h/2+6);bg.setScrollFactor(0);trim.setScrollFactor(0);c.add([bg,trim]);c.bg=bg;const enable=c.setInteractive.bind(c);c.setInteractive=(options={})=>enable({hitArea:new Phaser.Geom.Rectangle(-w/2,-h/2,w,h),hitAreaCallback:Phaser.Geom.Rectangle.Contains,...options});
    c.setStrokeStyle=(...args)=>{bg.setStrokeStyle(...args);return c;};return c;
  },
  button(scene,x,y,w,h,label,callback,options={}){
    const c=scene.add.container(x,y).setScrollFactor(0),color=options.color||0x60e9f5;
    const bg=scene.add.rectangle(0,0,w,h,options.primary?0x174b58:0x12273a,0.96).setStrokeStyle(1,color,0.75);
    const line=scene.add.rectangle(-w/2+3,0,3,h-8,color,0.7);
    const txt=this.text(scene,0,0,label,options.size||15,options.disabled?'#7890a3':'#edf5fc',{fontStyle:'bold'}).setOrigin(0.5);
    bg.setScrollFactor(0);line.setScrollFactor(0);txt.setScrollFactor(0);c.add([bg,line,txt]);c.bg=bg;c.label=txt;c.enabled=!options.disabled;bg.setInteractive({useHandCursor:!options.disabled});
    bg.on('pointerover',()=>{if(c.enabled){bg.setFillStyle(0x245365);SFX.play('ui');}});
    bg.on('pointerout',()=>bg.setFillStyle(options.primary?0x174b58:0x12273a));
    bg.on('pointerdown',(pointer,lx,ly,event)=>{event.stopPropagation();if(c.enabled){SFX.init();MusicSystem.start();SFX.play('ui');callback();}});
    c.setEnabled=value=>{c.enabled=value;c.alpha=value?1:0.48;bg.input.cursor=value?'pointer':'default';return c;};c.setEnabled(!options.disabled);return c;
  },
  slider(scene,x,y,w,value,change){
    const c=scene.add.container(x,y),base=scene.add.rectangle(0,0,w,5,0x294357),fill=scene.add.rectangle(-w/2,0,w*value,5,0x60e9f5).setOrigin(0,0.5),knob=scene.add.circle(-w/2+w*value,0,6,0xd6f7ff),hit=scene.add.rectangle(0,0,w,24,0x000000,0).setInteractive({useHandCursor:true});
    const text=this.text(scene,w/2+12,0,Math.round(value*100)+'%',10,'#9fbdd2').setOrigin(0,0.5);c.add([base,fill,hit,knob,text]);
    const update=v=>{v=Combat.clamp(v,0,1);fill.width=w*v;knob.x=-w/2+w*v;text.setText(Math.round(v*100)+'%');change(v);};
    hit.on('pointerdown',(p,lx,ly,e)=>{e.stopPropagation();update(lx/w);});knob.setInteractive({useHandCursor:true});scene.input.setDraggable(knob);knob.on('drag',(p,dragX)=>update((dragX+w/2)/w));return c;
  },
  hex(color){return '#'+color.toString(16).padStart(6,'0');},
  backdrop(scene){
    const hub=scene.sys.settings.key!=='Battle';
    if(hub){const art=scene.add.image(640,360,'art_hub_bg').setDisplaySize(1280,720).setScrollFactor(0).setDepth(-30);scene.add.rectangle(640,360,1280,720,0x040914,0.28).setDepth(-10);return {tilePositionX:0,art};}
    const layer=(key,depth,alpha=1)=>{const image=scene.textures.get(key).getSourceImage();const t=scene.add.tileSprite(0,0,1280,720,key).setOrigin(0).setScrollFactor(0).setDepth(depth).setAlpha(alpha).setTint(0xa0b5c0);t.tileScaleX=1280/image.width;t.tileScaleY=720/image.height;return t;};
    scene.bgFar=layer('art_city_far',-30,.72);const midKey='art_'+(scene.levelData?.background||'city_mid'),mid=layer(midKey,-20,.68);mid.tileScaleY=610/scene.textures.get(midKey).getSourceImage().height;
    scene.add.rectangle(640,360,1280,720,0x071020,0.08).setScrollFactor(0).setDepth(-10);return mid;
  }
};
