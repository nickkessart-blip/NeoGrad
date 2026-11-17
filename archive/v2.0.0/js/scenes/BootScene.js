'use strict';
class BootScene extends Phaser.Scene {
  constructor(){super('Boot');}
  preload(){
    const actors=['geralt','guts','ezio','gangster','guard','boss'];
    actors.forEach(k=>this.load.image('art_'+k,'assets/sprites/'+k+'.png'));
    ['city_far','city_mid','city_road','hub_bg','industrial_mid','perimeter_mid'].forEach(k=>this.load.image('art_'+k,'assets/backgrounds/'+k+'.png'));
    this.load.json('art_layouts','assets/sprites/layouts.json');
    this.load.image('art_icons','assets/ui/icons.png');this.load.image('art_effects','assets/fx/effects.png');
    ['hub','combat','boss'].forEach(k=>this.load.audio('music_'+k,['assets/audio/music_'+k+'.ogg','assets/audio/music_'+k+'.mp3']));
    ['hit','parry','death','skill','ui','crit','ult','card','heal','laser','rocket','victory'].forEach(k=>this.load.audio('sfx_'+k,'assets/audio/sfx_'+k+'.wav'));
    this.load.on('progress',value=>{const el=document.getElementById('status');if(el)el.textContent='Загрузка НеоГрада · '+Math.round(value*100)+'%';});
  }
  create(){
    SaveSystem.load(this.registry);SFX.enabled=this.registry.get('sfx');MusicSystem.enabled=this.registry.get('music');
    TextureFactory.generateAll(this);this._generateBgTextures();Art.register(this);SFX.game=this.game;MusicSystem.game=this.game;
    const loading=document.getElementById('loading');if(loading)loading.remove();
    this.scene.start('Menu');
  }
  _generateBgTextures(){
    const W=1280,H=720,rand=new Phaser.Math.RandomDataGenerator(['NEOGRAD-1']);
    let g=this.make.graphics({x:0,y:0,add:false});
    for(let y=0;y<H;y+=4){const t=y/H;g.fillStyle(Phaser.Display.Color.GetColor(6+t*8,13+t*10,28+t*13));g.fillRect(0,y,W,4);}
    g.fillStyle(0x566479,0.18);g.fillCircle(930,176,84);g.fillStyle(0x101c30,0.85);g.fillCircle(900,157,78);
    for(let x=0;x<W;x+=64){const h=rand.between(90,300),top=510-h;g.fillStyle(0x101e31);g.fillRect(x,top,58,h);g.fillStyle(0x45677a,0.15);g.fillRect(x,top,2,h);}
    g.generateTexture('bg_far',W,H);g.destroy();
    g=this.make.graphics({x:0,y:0,add:false});
    for(let x=0;x<W;x+=110){const h=rand.between(110,290),top=575-h;g.fillStyle(0x122436,0.95);g.fillRect(x,top,90,h);
      g.fillStyle(0x213b4e);g.fillRect(x,top,90,3);
      for(let wy=top+18;wy<560;wy+=21)for(let wx=x+10;wx<x+80;wx+=16){if(rand.frac()>.52){g.fillStyle(rand.frac()>.25?0x73b9c7:0xd494a5,rand.realInRange(0.15,0.55));g.fillRect(wx,wy,5,8);}}
    }
    g.lineStyle(1,0x385a70,0.4);g.lineBetween(0,260,1280,290);g.lineBetween(0,290,1280,260);
    g.generateTexture('bg_mid',W,H);g.destroy();
    g=this.make.graphics({x:0,y:0,add:false});g.fillStyle(0x09111c);g.fillRect(0,0,W,150);
    g.lineStyle(2,0x5de4ef,0.35);g.lineBetween(0,0,W,0);g.fillStyle(0x182e3f);g.fillRect(0,12,W,6);
    for(let x=0;x<W;x+=160){g.fillStyle(0x345064,0.35);g.fillRect(x,67,60,2);g.lineStyle(1,0x254354,0.25);g.lineBetween(x,20,x-60,150);}
    g.generateTexture('bg_ground',W,150);g.destroy();
  }
}
