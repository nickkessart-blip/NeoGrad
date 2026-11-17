'use strict';
const SFX={
  game:null,enabled:true,ctx:null,
  init(){this.game=this.game||window.game;this.ctx=this.game?.sound?.context||null;try{if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});}catch(e){}},
  play(type){
    if(!this.enabled)return;this.init();const key='sfx_'+type;
    if(this.game?.cache.audio.exists(key))this.game.sound.play(key,{volume:({ui:0.18,hit:0.3,parry:0.32,ult:0.32,victory:0.3}[type]||0.26)*(this.game.registry.get('sfxVolume')??0.8)});
  }
};
