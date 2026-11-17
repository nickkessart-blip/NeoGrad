'use strict';
const MusicSystem={
  game:null,enabled:true,isPlaying:false,mode:'hub',current:null,previous:null,_raf:null,_mode:null,
  volume(){return (this.game?.registry.get('musicVolume')??0.65)*0.5;},
  setMode(mode){if(this.mode===mode)return;this.mode=mode;if(this.isPlaying)this.start();},
  start(){
    this.game=this.game||window.game;if(!this.enabled||document.hidden||!this.game?.cache.audio.exists('music_'+this.mode))return;
    SFX.init();
    if(this.current&&this._mode===this.mode){if(this.current.isPaused)this.current.resume();else if(!this.current.isPlaying)this.current.play();this.isPlaying=true;return;}
    if(this._raf)cancelAnimationFrame(this._raf);if(this.previous){this.previous.stop();this.previous.destroy();}
    this.previous=this.current;this.current=this.game.sound.add('music_'+this.mode,{loop:true,volume:0});this._mode=this.mode;this.current.play();this.isPlaying=true;
    const began=performance.now(),next=this.current,old=this.previous,from=old?.volume||0;
    const fade=()=>{
      const t=Math.min(1,(performance.now()-began)/800);next.setVolume(t*this.volume());if(old)old.setVolume((1-t)*from);
      if(t<1)this._raf=requestAnimationFrame(fade);else{if(old){old.stop();old.destroy();}this.previous=null;this._raf=null;}
    };fade();
  },
  stop(){
    if(this._raf)cancelAnimationFrame(this._raf);this._raf=null;
    if(this.previous){this.previous.stop();this.previous.destroy();this.previous=null;}
    if(this.current?.isPlaying)this.current.pause();if(this.current)this.current.setVolume(this.volume());this.isPlaying=false;
  },
  setEnabled(value){this.enabled=value;if(value)this.start();else this.stop();}
};
