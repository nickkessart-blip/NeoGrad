'use strict';
class AssetsScene extends Phaser.Scene{
 constructor(){super('Assets');}
 init(data){this.payload=data.payload||{};}
 preload(){
  const page=Shell.view(this,'ПОДГОТОВКА КОНТРАКТА','СИНХРОНИЗАЦИЯ','Загружаются только выбранный наёмник, нужные враги и район.');this.status=Shell.paragraph(page,'0%','loading-value');
  const cp=this.payload.resume?this.registry.get('checkpoint'):null,hero=cp?.charKey||this.registry.get('selectedChar'),level=GAME_DATA.LEVELS[cp?.levelId||this.registry.get('selectedLevel')]||GAME_DATA.LEVELS.outskirts,low=this.registry.get('graphics')==='low',dir='assets/v3/'+(low?'low/':'');
  for(const key of Art.actors)if(this.textures.exists('art_'+key))this.textures.remove('art_'+key);
  for(const key of ['city_far','city_mid','city_road','industrial_mid','perimeter_mid'])if(this.textures.exists('art_'+key))this.textures.remove('art_'+key);
  for(const key of [hero,'gangster','guard','boss','dog','drone'])this.load.image('art_'+key,dir+'sprites/'+key+'.png');
  for(const key of [...new Set(['city_far','city_road',level.background])])this.load.image('art_'+key,dir+'backgrounds/'+key+'.webp');
  this._progress=v=>{this.status.textContent=Math.round(v*100)+'%';};this._failure=file=>this.failed.push(file.src);this.failed=[];this.load.on('progress',this._progress);this.load.on('loaderror',this._failure);this.events.once('shutdown',()=>{this.load.off('progress',this._progress);this.load.off('loaderror',this._failure);});
 }
 create(){
  if(this.failed.length){const page=Shell.view(this,'НЕ УДАЛОСЬ ЗАГРУЗИТЬ РЕСУРСЫ','ПРОВЕРЬ РАСПАКОВКУ','Распакуй архив целиком. Запускай через start.bat / python start.py.');Shell.paragraph(page,this.failed.join('\n'),'warning');page.append(Shell.button('В МЕНЮ',()=>this.scene.start('Menu')));return;}
  Art.register(this);this.scene.start('Battle',this.payload);
 }
}
