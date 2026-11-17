'use strict';
const config={type:Phaser.AUTO,parent:'game',width:1280,height:720,backgroundColor:'#080e1a',
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:1280,height:720},
  render:{antialias:true,roundPixels:true},disableContextMenu:true,
  input:{activePointers:2},scene:[BootScene,MenuScene,HubScene,LevelScene,AssetsScene,BattleScene]};
if(location.protocol!=='file:')window.game=new Phaser.Game(config);
document.addEventListener('visibilitychange',()=>{if(document.hidden)MusicSystem.stop();});
