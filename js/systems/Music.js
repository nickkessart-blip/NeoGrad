'use strict';
const MusicSystem={
 game:null,enabled:true,isPlaying:false,mode:'hub',current:null,previous:null,_raf:null,_mode:null,
 volume(){return (this.game?.registry.get('musicVolume')??.65)*.5;},
 setMode(mode){this.mode=mode;if(this.isPlaying)this.start();},
 make(mode){const a=new Audio();a.src='assets/audio/music_'+mode+(a.canPlayType('audio/ogg')?'.ogg':'.mp3');a.preload='none';a.loop=true;a.volume=0;a.setVolume=v=>{a.volume=Math.min(1,Math.max(0,v));};return a;},
 start(){
  this.game=this.game||window.game;if(!this.enabled||document.hidden||!this.game)return;SFX.init();SFX.startAmbience();
  if(this.current&&this._mode===this.mode){this.current.setVolume(this.volume());this.current.play().catch(()=>{});this.isPlaying=true;return;}
  if(this._raf)cancelAnimationFrame(this._raf);if(this.previous){this.previous.pause();this.previous.removeAttribute('src');this.previous.load();}
  const old=this.current,next=this.make(this.mode);this.previous=old;this.current=next;this._mode=this.mode;this.isPlaying=true;next.play().catch(()=>{});const began=performance.now(),from=old?.volume||0;
  const fade=()=>{const t=Math.min(1,(performance.now()-began)/800);next.setVolume(t*this.volume());if(old)old.setVolume((1-t)*from);if(t<1)this._raf=requestAnimationFrame(fade);else{if(old){old.pause();old.removeAttribute('src');old.load();}this.previous=null;this._raf=null;}};fade();
 },
 stop(){if(this._raf)cancelAnimationFrame(this._raf);this._raf=null;if(this.previous){this.previous.pause();this.previous.removeAttribute('src');this.previous.load();this.previous=null;}this.current?.pause();SFX.stopAmbience();this.isPlaying=false;},
 setEnabled(v){this.enabled=v;if(v)this.start();else this.stop();}
};
