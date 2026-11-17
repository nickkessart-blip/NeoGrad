'use strict';
class LevelScene extends Phaser.Scene{
  constructor(){super('Levels');}
  create(){
    MusicSystem.setMode('hub');UI.backdrop(this);this.add.rectangle(640,360,1280,720,0x050b15,0.35);
    UI.text(this,70,54,'МИРАЖ / КОНТРАКТЫ',12,'#60e9f5');UI.text(this,70,85,'ВЫБОР СЕКТОРА',34,'#edf5fc',{fontStyle:'bold'});
    UI.text(this,70,139,'Следующий сектор открывается после победы в предыдущем. Повторное прохождение: 50% кредитов.',14,'#a7c3d7');
    const done=this.registry.get('completedLevels')||[];
    Object.values(GAME_DATA.LEVELS).forEach((d,i)=>{
      const x=255+i*385,unlocked=i===0||done.includes(Object.values(GAME_DATA.LEVELS)[i-1].id),complete=done.includes(d.id);
      UI.panel(this,x,371,344,388,unlocked?d.color:0x3e4b5b);
      this.add.image(x,267,d.order===1?'art_city_far':'art_'+d.background).setDisplaySize(328,164).setTint(d.color).setAlpha(unlocked?0.9:0.24);
      UI.text(this,x-147,198,d.tag,12,unlocked?UI.hex(d.color):'#738393');
      UI.text(this,x,368,d.name,20,unlocked?'#edf5fc':'#77899a',{fontStyle:'bold'}).setOrigin(0.5);
      UI.text(this,x,413,d.desc,14,'#9bb5ca',{wordWrap:{width:292},align:'center',lineSpacing:6}).setOrigin(0.5);
      UI.text(this,x,461,complete?'ПРОЙДЕН · НАГРАДА 50%':unlocked?'10 ВОЛН · ПЕРВОЕ ПРОХОЖДЕНИЕ':'ПРОЙДИ ПРЕДЫДУЩИЙ СЕКТОР',10,complete?'#79e6b9':'#829eb4').setOrigin(0.5);
      UI.button(this,x,521,292,48,unlocked?'НАЧАТЬ КОНТРАКТ':'ЗАКРЫТО',()=>{this.registry.set('selectedLevel',d.id);SaveSystem.save(this.registry);this.scene.start('Battle');},{primary:unlocked,disabled:!unlocked,color:d.color,size:14});
    });
    UI.button(this,180,655,220,46,'←  В УБЕЖИЩЕ',()=>this.scene.start('Hub'),{size:13,color:0x5e8baf});
    UI.text(this,400,644,'НАЁМНИК: '+GAME_DATA.CHARACTERS[this.registry.get('selectedChar')].name,14,'#d4e8f8');
    UI.text(this,400,671,'Импланты общие для всех секторов. Карты выбираются заново в каждом забеге.',12,'#8faec4');
    this._key=e=>{if(e.code==='Escape')this.scene.start('Hub');};this.input.keyboard.on('keydown',this._key);this.events.once('shutdown',()=>this.input.keyboard.off('keydown',this._key));
  }
}
