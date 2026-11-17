'use strict';
class MenuScene extends Phaser.Scene{
 constructor(){super('Menu');}
 create(){
  MusicSystem.setMode('hub');SFX.setAmbience('hub');UI.backdrop(this);const page=Shell.view(this,'НЕОГРАД · 2184 · ПЕРВАЯ ГЛАВА','RIFTBLADE: ZERO','Город списывает людей вместе с имплантами. Доберись до архива «Миража» и реши, кому достанется правда.');page.classList.add('menu-screen');const title=page.querySelector('h1');title.textContent='RIFTBLADE';title.append(Shell.el('span','zero','ZERO'));const actions=Shell.el('div','menu-actions');page.append(actions);
  if(this.registry.get('completedLevels').includes('server')&&!this.registry.get('ending'))actions.append(Shell.button('АРХИВ · ЗАВЕРШИТЬ ГЛАВУ',()=>{this.registry.set('selectedLevel','server');Shell.startBattle(this,{archiveOnly:true});},'primary'));
  const cp=this.registry.get('checkpoint');if(cp)actions.append(Shell.button('ПРОДОЛЖИТЬ · '+GAME_DATA.LEVELS[cp.levelId].name+' · УЗЕЛ '+cp.wave,()=>{this.registry.set('selectedLevel',cp.levelId);this.registry.set('selectedChar',cp.charKey);Shell.startBattle(this,{resume:true});},'primary'));
  actions.append(Shell.button('В УБЕЖИЩЕ',()=>this.scene.start('Hub'),cp?'':'primary'),Shell.button(this.registry.get('tutorialDone')?'ПОВТОРИТЬ ТРЕНИРОВКУ':'ОСВОИТЬ БОЙ · БЕЗ РИСКА',()=>Shell.startBattle(this,{training:true})),Shell.button('ВЫБРАТЬ КОНТРАКТ',()=>this.scene.start('Levels')),Shell.button('НАСТРОЙКИ И ПРОФИЛЬ',()=>this.scene.start('Hub',{tab:'settings'})));
  Shell.paragraph(page,'Автоматическое движение и атаки. Ты выбираешь защиту, навыки и маршрут. Три района, серверный финал, 20 модулей.','menu-caption');Shell.paragraph(page,'v'+GAME_DATA.VERSION+' · локальные сохранения · без подключения к сети','version');Shell.focus();
 }
}
