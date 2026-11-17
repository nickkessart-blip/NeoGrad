'use strict';
const SFX={
 game:null,enabled:true,ctx:null,last:{},ambient:null,ambientKey:'hub',
 init(){this.game=this.game||window.game;this.ctx=this.game?.sound?.context||null;try{if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});}catch{}},
 play(type){
  if(!this.enabled)return;this.init();const now=performance.now(),gap={ui:70,hit:35,death:65,warning:150}[type]||30;if(now-(this.last[type]||-100000)<gap)return;this.last[type]=now;
  const key='sfx_'+type;if(this.game?.cache.audio.exists(key))this.game.sound.play(key,{volume:({ui:.12,hit:.25,parry:.36,ult:.3,victory:.28,cue:.26,warning:.4,playerDeath:.4}[type]||.24)*(this.game.registry.get('sfxVolume')??.8)});
 },
 setAmbience(key){if(this.ambientKey!==key){this.stopAmbience();this.ambientKey=key;}this.startAmbience();},
 startAmbience(){if(!this.game||!this.game.registry.get('music')||document.hidden)return;if(!this.ambient){const a=new Audio();a.src='assets/audio/ambient_'+this.ambientKey+(a.canPlayType('audio/ogg')?'.ogg':'.mp3');a.preload='none';a.loop=true;this.ambient=a;}this.ambient.volume=(this.game.registry.get('musicVolume')??.65)*.26;this.ambient.play().catch(()=>{});},
 stopAmbience(){if(this.ambient){this.ambient.pause();this.ambient.removeAttribute('src');this.ambient.load();this.ambient=null;}}
};
