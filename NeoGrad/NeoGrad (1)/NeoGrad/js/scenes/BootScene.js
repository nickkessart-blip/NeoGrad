'use strict';
class BootScene extends Phaser.Scene{
 constructor(){super('Boot');}
 preload(){
  this.load.image('art_hub_bg','assets/v3/low/backgrounds/hub_bg.webp');this.load.json('art_layouts','assets/v3/layouts.json');
  for(const key of ['hit','parry','death','skill','ui','crit','ult','card','heal','laser','rocket','victory','cue','warning','playerDeath'])this.load.audio('sfx_'+key,'assets/audio/sfx_'+key+'.wav');
  this.failed=[];this.load.on('loaderror',f=>this.failed.push(f.src));this.load.on('progress',v=>{const e=document.getElementById('status');if(e)e.textContent='Терминал · '+Math.round(v*100)+'%';});
 }
 create(){
  if(this.failed.length){document.getElementById('status').textContent='Не загружены файлы: распакуй архив целиком и запусти start.bat / python start.py.';return;}
  SaveSystem.load(this.registry);SFX.enabled=this.registry.get('sfx');MusicSystem.enabled=this.registry.get('music');SFX.game=this.game;MusicSystem.game=this.game;document.getElementById('loading')?.remove();this.scene.start('Menu');
 }
}
