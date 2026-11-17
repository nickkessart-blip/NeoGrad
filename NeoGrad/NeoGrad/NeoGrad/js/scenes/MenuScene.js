'use strict';
class MenuScene extends Phaser.Scene{
  constructor(){super('Menu');}
  create(){
    MusicSystem.setMode('hub');UI.backdrop(this);
    this.add.rectangle(340,360,680,720,0x030914,0.62);
    this.add.rectangle(83,209,4,136,0x60e9f5);
    UI.text(this,104,141,'МИРАЖ / ПОДКЛЮЧЕНИЕ УСТАНОВЛЕНО',11,'#60e9f5');
    UI.text(this,98,184,'RIFTBLADE',66,'#f0f7ff',{fontStyle:'bold'});UI.text(this,101,257,'ZERO',58,'#60e9f5',{fontStyle:'bold'});
    UI.text(this,105,344,'НеоГрад. 2184. Твои импланты ещё работают.',18,'#b5cede');
    UI.button(this,285,425,360,56,'В УБЕЖИЩЕ  /  ENTER',()=>this.goHub(),{primary:true,size:16});
    UI.button(this,285,500,360,52,'ВЫБРАТЬ СЕКТОР',()=>this.scene.start('Levels'),{color:0x5e8baf});
    UI.button(this,285,572,360,48,'НАСТРОЙКИ',()=>this.scene.start('Hub',{tab:'settings'}),{color:0x5e8baf});
    this.hero=Art.actor(this,966,679,this.registry.get('selectedChar'),510);
    this.add.rectangle(965,690,264,1,0x60e9f5,0.35);
    UI.text(this,966,698,GAME_DATA.CHARACTERS[this.registry.get('selectedChar')].name,12,'#d5e8f6').setOrigin(0.5);
    UI.text(this,105,675,'АВТОАТАКА · ПАРИРОВАНИЕ · РОГАЛИК',11,'#92aec1');UI.text(this,105,698,'v'+GAME_DATA.VERSION,10,'#607b91');
    this._key=e=>{if(!e.repeat&&e.code==='Enter')this.goHub();};this.input.keyboard.on('keydown',this._key);
    this.events.once('shutdown',()=>this.input.keyboard.off('keydown',this._key));
    this.input.once('pointerdown',()=>{SFX.init();MusicSystem.start();});
  }
  goHub(){SFX.init();MusicSystem.start();this.scene.start('Hub');}
  update(time){if(this.hero&&!this.registry.get('reducedMotion'))this.hero.setFrame(Art.frame('idle',time));}
}
