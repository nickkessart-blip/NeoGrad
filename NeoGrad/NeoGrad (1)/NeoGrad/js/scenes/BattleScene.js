'use strict';
class BattleScene extends Phaser.Scene{
 constructor(){super('Battle');}
 create(data={}){
  this.W=1280;this.H=720;this.GROUND_Y=430;this.gameState='playing';this.phase='intro';this.phaseMs=0;this.simTime=0;this.hitStopMs=0;this.waveNumber=0;this.waveSettled=false;this.endless=false;this.mods={armor:0,haste:0,pack:0};
  this.enemies=[];this.missiles=[];this.projectiles=[];this.pendingShots=[];this.effects=[];this.currentTarget=null;this.currentAction=null;this.modal=null;this.modalType=null;this.choiceActions=[];this.isPaused=false;this.isChoosingCard=false;this.isResting=false;this.returning=false;
  this.parryCd=0;this.qCd=0;this.wCd=0;this.injectCd=0;this.injectors=2;this.runCreds=0;this.kills=0;this.level=1;this.cardChoices=0;this.lastHit=null;this.parries=0;this.damageTaken=0;this.damageDealt=0;this.interrupts=0;this.heals=0;this.logs=[];this.flags=[];this.paid=new Set();this.rageConversions=0;this.usedUlt=false;this.challenge=!!data.challenge;this.training=!!data.training;this.noticeText='';this.runId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  const done=this.registry.get('completedLevels')||[],requested=GAME_DATA.LEVELS[this.registry.get('selectedLevel')]||GAME_DATA.LEVELS.outskirts,prior=Object.values(GAME_DATA.LEVELS).find(l=>l.order===requested.order-1);this.levelData=requested.order===1||done.includes(prior?.id)?requested:GAME_DATA.LEVELS.outskirts;this.rewardMult=this.levelData.reward;this.rewardRemainder=0;
  if(this.levelData.id==='server'&&!data.resume){const known=this.registry.get('storyFlags')||[];if(known.some(x=>x.endsWith('.evidence')))this.flags.push('archiveAccess');if(known.includes('perimeter.alert'))this.flags.push('alert');}
  this.bgMid=UI.backdrop(this);this.bgGround=this.add.tileSprite(0,0,1280,720,'art_city_road').setOrigin(0).setScrollFactor(0).setDepth(1).setAlpha(.6).setTint(0x8ca7b1);const road=this.textures.get('art_city_road').getSourceImage();this.bgGround.tileScaleX=1280/road.width;this.bgGround.tileScaleY=720/road.height;this.rain=this.add.graphics().setScrollFactor(0).setDepth(7);WorldArt.create(this);
  this.player=new Player(this,300,this.GROUND_Y,this.registry.get('selectedChar'));this.cameras.main.startFollow(this.player,true,.12,.12);this.cameras.main.setFollowOffset(-310,30);this.cameras.main.setBounds(0,0,100000000,1000);this._onResize=()=>{this.cameras.main.setZoom(window.innerWidth<600&&window.innerHeight>window.innerWidth?1.3:1);};this.scale.on('resize',this._onResize);this._onResize();this.events.once('shutdown',()=>this.scale.off('resize',this._onResize));
  this.targetRing=this.add.ellipse(0,0,100,15,0x5de4ef,.03).setStrokeStyle(2,0x5de4ef,.7).setDepth(18).setVisible(false);this._createUI();this._bindInput();SFX.setAmbience(this.training?'hub':this.levelData.id);
  if(data.archiveOnly&&(this.registry.get('completedLevels')||[]).includes('server')){this.gameState='victory';this._showEnding();}
  else if(this.training){this.trainingStage=0;this._showTrainingBrief();}
  else if(data.resume&&this.registry.get('checkpoint'))this._restoreCheckpoint(this.registry.get('checkpoint'));
  else{this.registry.set('runs',this.registry.get('runs')+1);this.registry.set('checkpoint',null);Story.intro(this.registry);this._saveCheckpoint('next');this._startNextWave();}
  this._updateUI();
 }
 _createUI(){Shell.battle(this);}
 log(type,data={}){this.logs.push({t:Math.round(this.simTime),wave:this.waveNumber,type,...data});if(this.logs.length>500)this.logs.shift();}
 _bindInput(){
  this._onPointer=(p,over)=>{if(p.leftButtonDown()&&!over.length)this._tryParry();};this.input.on('pointerdown',this._onPointer);
  this._onKey=e=>{
   if(e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
   if(e.code==='Escape'){e.preventDefault();this.togglePause();return;}
   if(this.modalType){if(/^Digit[123]$/.test(e.code)){e.preventDefault();this.choiceActions[Number(e.code.slice(-1))-1]?.();}return;}
   const binding=this.registry.get('bindings'),key=Object.keys(binding).find(k=>binding[k]===e.code),actions={parry:()=>this._tryParry(),q:()=>this._useSkillQ(),w:()=>this._useSkillW(),ult:()=>this._tryUlt(),inject:()=>this._useInjector(),build:()=>this.togglePause()};if(key){e.preventDefault();SFX.init();MusicSystem.start();actions[key]?.();}
  };document.addEventListener('keydown',this._onKey);
  this._onBlur=()=>{MusicSystem.stop();if(this.gameState==='playing'&&!this.modalType)this.togglePause();};window.addEventListener('blur',this._onBlur);this._onVisibility=()=>{if(document.hidden)this._onBlur();};document.addEventListener('visibilitychange',this._onVisibility);
  this.events.once('shutdown',()=>{this.input.off('pointerdown',this._onPointer);document.removeEventListener('keydown',this._onKey);window.removeEventListener('blur',this._onBlur);document.removeEventListener('visibilitychange',this._onVisibility);this.tweens.timeScale=1;this.effects=[];this.pendingShots=[];});
 }
 _setPhase(phase,ms=0){this.phase=phase;this.phaseMs=ms;this.turnState=phase==='advance'?'WALKING':phase.startsWith('enemy')?'ENEMY_TURN':'PLAYER_TURN';}
 _startNextWave(){
  if(this.gameState!=='playing')return;for(const e of this.enemies)if(e.active)e.destroy();this.enemies=[];this.waveNumber++;this.waveSettled=false;this.currentTarget=null;this.currentAction=null;
  const spec=Combat.wave(this.waveNumber,this.endless,this.levelData,this.mods);if(this.levelData.id==='server'&&this.waveNumber===1&&this.flags.includes('archiveAccess')){spec.keys=['guard','drone'];spec.count=2;Story.event(this.registry,'server.override','Сохранённая улика раскрыла резервный допуск: один пост охраны сервера отключён до боя.');}if(this.nextEncounter&&!spec.boss){const variants={gang:['gangster','guard','gangster'],dogs:['dog','dog','guard'],drones:['drone','guard','drone'],elite:['guard','dog','guard']};spec.keys=variants[this.nextEncounter];spec.count=spec.keys.length;spec.elite=this.nextEncounter==='elite';this.nextEncounter=null;}this.waveSpec=spec;MusicSystem.setMode(spec.boss?'boss':'combat');
  spec.keys.forEach((key,i)=>{const e=new Enemy(this,this.player.x+500+i*170,this.GROUND_Y+(key==='boss'?-28:16),key,0x638898,spec);e.slot=i;if(spec.elite&&i===0){e.elite=true;e.hp=e.maxHp=e.stats.hp=Math.round(e.hp*1.8);e.stats.attack=Math.round(e.stats.attack*1.1);}if(e.elite){e.data_={...e.data_,name:key==='dog'?'Альфа-пёс':'Капитан охраны'};WorldArt.elite(this,e);}if(e.isBoss)e.data_={...e.data_,name:({outskirts:'Палач',industrial:'Надсмотрщик цеха',perimeter:'Охотник Периметра',server:'Контур архива'})[this.levelData.id]};this.enemies.push(e);});WorldArt.landmark(this);
  const names={outskirts:'ПАЛАЧ / ОБУЧАЮЩИЙ КОНТУР',industrial:'НАДСМОТРЩИК ЦЕХА',perimeter:'ОХОТНИК ПЕРИМЕТРА',server:'КОНТУР АРХИВА'};
  this.noticeText=spec.boss?names[this.levelData.id]:'УЗЕЛ '+this.waveNumber+' · '+spec.count+' ЦЕЛИ';this.noticeMs=1800;this.log('wave',{keys:spec.keys,elite:spec.elite});this._setPhase('advance');
 }
 _target(){return this.enemies.find(e=>e.active&&!e.isDead)||null;}
 _allProjectiles(){return [...this.missiles,...this.projectiles].filter(p=>p.isActive);}
 _hasThreats(){return this._allProjectiles().length>0||this.pendingShots.length>0;}
 _safePoint(next){
  if(this.gameState!=='playing')return;if(this._hasThreats()||this.effects.length){this.afterEffects=next;this._setPhase('settle');return;}
  // Final outcome always precedes a temporary card. No vanishing last upgrade.
  if(!this._target()&&this.waveSpec.final){this._finishWave();return;}
  if(this.player.rage>=100&&this.cardChoices<12){this._showCardSelection(()=>this._safePoint(next));return;}
  if(!this._target()){this._finishWave();return;}next();
 }
 _startEnemyTurn(){
  const e=this.currentTarget;if(!e||e.isDead){this._setPhase('advance');return;}
  if(e.isStunned){e.isStunned=false;e.openMs=900;this.showFloatingText(e.x,e.y-150,'ОГЛУШЁН','#5de4ef');this._setPhase('enemy_recovery',240);return;}
  if(e.isGuard&&!e.hasRetreated){e.hasRetreated=true;const to=Math.min(e.x+80,this.cameras.main.scrollX+this.W-100);if(to>e.x){this.retreat={enemy:e,from:e.x,to};this._setPhase('enemy_retreat',200);return;}}
  this.currentAction=e.prepareAttack();this._setPhase('enemy_windup',this.currentAction.duration);SFX.play(this.currentAction.type==='pulse'?'warning':'cue');
 }
 _resolveEnemyAction(){
  const e=this.currentTarget,a=this.currentAction;if(!e||e.isDead){this._setPhase('enemy_recovery',180);return;}e.clearTelegraph();e.playAttackAnimation();e.openMs=900;
  if(a.type==='melee'){
   if(this.player.isParrying){this.player.parryMs=0;e.isStunned=true;this.onParry(e);}
   else{const before=this.player.hp;this.player.takeDamage({...Combat.damage(e.stats,this.player.stats,{multiplier:a.multiplier||1}),source:e.data_.name},this);if(this.training||this.player.hp<before)this._parryFailure();}
   if(this.training&&this.trainingStage===0&&this.trainingEarly){this._trainingSuccess('Раннее окно закончилось до контакта. В бою это был бы урон.');return;}
   this._setPhase('enemy_recovery',300);
  }else if(a.type==='pulse'){
   const guarded=this.player.hasQuen||this.player.isInvisible||this.player.braceMs>0;this.player.takeDamage({...Combat.damage(e.stats,this.player.stats,{multiplier:a.multiplier||1.8}),source:e.data_.name+' · импульс'},this);this.burst(this.player.x,this.player.y-30,0x72e2b1,.8);this.log('pulse',{guarded});
   if(this.training&&this.trainingStage===3&&guarded){this._trainingSuccess('Защита W остановила импульс. Q или E могут прервать его подготовку.');return;}this._setPhase('enemy_recovery',300);
  }else{
   if(a.type==='barrage'){this.barrage={source:e,total:3,parried:0};for(let i=0;i<3;i++)this.pendingShots.push({ms:i*800,type:'missile',source:e,options:{barrage:this.barrage}});}
   else this.pendingShots.push({ms:0,type:a.type==='bomb'?'bomb':'laser',source:e,options:{multiplier:a.multiplier||1}});this._setPhase('projectiles');
  }
 }
 _tickProjectiles(dt){
  const pending=this.pendingShots;this.pendingShots=[];for(const shot of pending){if(shot.source.isDead)continue;shot.ms-=dt;if(shot.ms<=0){const C=shot.type==='laser'?Laser:Missile,p=new C(this,shot.source.x-55,shot.source.y-44,this.player,shot.source,{...shot.options,bomb:shot.type==='bomb'});(shot.type==='laser'?this.projectiles:this.missiles).push(p);SFX.play(shot.type==='laser'?'laser':'rocket');}else this.pendingShots.push(shot);}
  for(const p of this._allProjectiles()){if(this.gameState!=='playing'||this.modalType)break;p.update(dt);}this.missiles=this.missiles.filter(p=>p.isActive);this.projectiles=this.projectiles.filter(p=>p.isActive);
 }
 update(time,delta){
  this._updateUI();if(this.gameState!=='playing'||this.modalType)return;
  const result=Combat.step(delta,dt=>{if(this.gameState!=='playing'||this.modalType)return false;if(this.hitStopMs>0){this.hitStopMs=Math.max(0,this.hitStopMs-dt);return;}this._step(dt);});
  if(result.stalled&&!this.modalType){this.stallPause=true;this.togglePause();}
 }
 _step(dt){
  this.simTime+=dt;for(const key of ['parryCd','qCd','wCd','injectCd'])this[key]=Math.max(0,this[key]-dt);this.player.tick(dt,this.phase==='advance');for(const e of this.enemies)if(e.active&&!e.isDead)e.tick(dt,this.phase==='enemy_retreat'&&this.retreat?.enemy===e);if(this.gameState!=='playing')return;
  const effects=this.effects;this.effects=[];for(const effect of effects){effect.ms-=dt;if(effect.ms<=0)effect.fn();else this.effects.push(effect);if(this.gameState!=='playing'||this.modalType)return;}
  this._tickProjectiles(dt);if(this.gameState!=='playing'||this.modalType)return;
  this.bgMid.tilePositionX=this.cameras.main.scrollX*.22/this.bgMid.tileScaleX;this.bgGround.tilePositionX=this.cameras.main.scrollX/this.bgGround.tileScaleX;if(this.bgFar)this.bgFar.tilePositionX=this.cameras.main.scrollX*.04/this.bgFar.tileScaleX;this.bgGround.y=-this.cameras.main.scrollY;this.floorArt.y=-this.cameras.main.scrollY;this._drawRain();if(this.noticeMs>0){this.noticeMs-=dt;if(this.noticeMs<=0)this.noticeText='';}this.phaseMs-=dt;
  if(this.training){this._trainingStep();return;}
  if(this.phase==='advance'){
   const e=this._target();if(!e){this._safePoint(()=>this._setPhase('advance'));return;}const goal=e.x-GAME_DATA.BALANCE.attackRange,d=goal-this.player.x,step=GAME_DATA.BALANCE.walkSpeed*dt/1000;
   if(Math.abs(d)>step)this.player.x+=Math.sign(d)*step;else{this.player.x=goal;this.currentTarget=e;this.player.playAttackAnimation();this._setPhase('player_windup',180);}
  }else if(this.phase==='player_windup'&&this.phaseMs<=0){
   const e=this.currentTarget;if(e&&!e.isDead){this.player.attackCount++;let mult=this.player.riposteReady?1.6:1;this.player.riposteReady=false;if(e.marks&&this.player.cards.marks){mult*=1+.2*e.marks;e.marks=0;}const forceCrit=this.player.charKey==='ezio'&&this.player.attackCount%(this.player.cards.rhythm?4:5)===0,damage=Combat.damage(this.player.getAttackStats(),e.stats,{forceCrit,multiplier:mult});const dealt=e.takeDamage(damage,this);this.player.heal(dealt*this.player.stats.lifesteal);this.player.addUlt(5+this.player.stats.ultBonus);this.slash(e.x-35,e.y-30,this.player.charData.color);SFX.play(damage.isCrit?'crit':'hit');}
   this._setPhase('player_recovery',GAME_DATA.BALANCE.turnDelayMs);
  }else if(this.phase==='player_recovery'&&this.phaseMs<=0)this._safePoint(()=>this._startEnemyTurn());
  else if(this.phase==='enemy_retreat'){const r=this.retreat;if(r.enemy.isDead)this._setPhase('enemy_recovery',120);else{r.enemy.x=Phaser.Math.Linear(r.from,r.to,Combat.clamp(1-this.phaseMs/200,0,1));if(this.phaseMs<=0)this._startEnemyTurn();}}
  else if(this.phase==='enemy_windup'){const e=this.currentTarget;if(!e||e.isDead){e?.clearTelegraph();this._setPhase('enemy_recovery',120);}else{e.telegraph(this.currentAction,Combat.clamp(1-this.phaseMs/this.currentAction.duration,0,1));if(this.phaseMs<=0)this._resolveEnemyAction();}}
  else if(this.phase==='projectiles'&&!this._hasThreats())this._setPhase('enemy_recovery',240);
  else if(this.phase==='enemy_recovery'&&this.phaseMs<=0)this._safePoint(()=>this._setPhase('advance'));
  else if(this.phase==='settle'&&!this._hasThreats()&&!this.effects.length){const next=this.afterEffects||(()=>this._setPhase('advance'));this.afterEffects=null;this._safePoint(next);}
 }
 _drawRain(){this.rain.clear();if(this.registry.get('reducedMotion')||this.registry.get('graphics')==='low')return;this.rain.lineStyle(1,0x85bbd0,.10);for(let i=0;i<28;i++){const x=(i*149+this.simTime*.04)%1300,y=(i*83+this.simTime*.45)%580;this.rain.lineBetween(x,y,x-4,y+13);}}
 _updateUI(){if(!this.player?.active)return;Shell.updateBattle(this);const e=this.currentTarget;this.targetRing.visible=!!(e?.active&&!e.isDead&&!this.modalType);if(this.targetRing.visible)this.targetRing.setPosition(e.x,e.y+(e.isBoss?136:92));for(const enemy of this.enemies)if(enemy.active&&!enemy.isDead){enemy.actorSprite.alpha=1;enemy.actorSprite.setTint(enemy===e?0xffffff:0x808b9c);}}
 _canAct(){return this.gameState==='playing'&&!this.modalType&&!this.player.isDead;}
 _tryParry(){
  if(!this._canAct()||this.parryCd>0)return false;this.parryCd=800;this.player.parryMs=250+(this.registry.get('assist')?100:0);this.player.parryAura.visible=true;this.lastParryAt=this.simTime;this.log('parry.press',{phase:this.phase,remaining:Math.round(this.phaseMs)});
  if(this.training&&this.trainingStage===0&&this.phase==='enemy_windup'&&this.phaseMs>400)this.trainingEarly=true;
  for(const p of this._allProjectiles())if(Math.hypot(p.x-this.player.x,p.y-(this.player.y-38))<85)p.parry();return true;
 }
 _parryFailure(){const ago=this.simTime-(this.lastParryAt??-100000),reason=ago<1100?'РАНО: ОКНО ЗАЩИТЫ УЖЕ ЗАКРЫЛОСЬ':'ПОПАДАНИЕ: ЗАЩИТА НЕ АКТИВНА';if(this.training||this.registry.get('assist')){this.noticeText=reason;this.noticeMs=2200;}this.log('parry.miss',{reason});}
 onParry(source,projectile){
  this.parries++;this.player.addRage(10);this.player.addUlt(10);if(this.player.charKey==='geralt')this.player.heal(this.player.maxHp*.03);if(this.player.cards.riposte)this.player.riposteReady=true;if(this.player.cards.ember)this.player.emberReady=true;if(this.player.cards.ghost)this.wCd=Math.max(0,this.wCd-2000);if(source&&!source.isDead&&!source.isBoss)source.isStunned=true;
  if(projectile?.options.barrage){const b=projectile.options.barrage;b.parried++;if(b.parried===3&&!source.isDead){source.isStunned=true;this.player.addRage(25);this.showFloatingText(source.x,source.y-190,'ПЕРЕГРУЗКА','#72e2b1');}}
  this.log('parry.success',{source:source?.enemyKey});this.showFloatingText(this.player.x,this.player.y-145,'ПАРИРОВАНИЕ','#5de4ef');this.burst(this.player.x+45,this.player.y-40,0x5de4ef,.8);this.triggerHitStop(65);SFX.play('parry');if(this.training&&(this.trainingStage===1||this.trainingStage===2))this._trainingSuccess(this.trainingStage===1?'Верно: защита была активна при контакте.':'Верно: снаряд отражён при приближении, после выпуска.');
 }
 _queue(ms,fn){this.effects.push({ms,fn});}
 _interrupt(target){if(target!==this.currentTarget||this.phase!=='enemy_windup'||this.currentAction?.type!=='pulse')return false;target.clearTelegraph();target.openMs=1100;this.interrupts++;this.log('interrupt',{source:target.enemyKey});if(this.player.cards.dragon)this.player.addUlt(15);this.showFloatingText(target.x,target.y-150,'ПРЕРВАНО','#72e2b1');this._setPhase('enemy_recovery',240);if(this.training&&this.trainingStage===3)this._trainingSuccess('Контакт Q прервал подготовку импульса. Подожди выпуска обычного снаряда — это другое намерение.');return true;}
 _skillHit(target,multiplier,options={}){if(!target||target.isDead)return 0;const stats=this.player.getAttackStats();if(!options.crit)stats.crit=0;const dealt=target.takeDamage(Combat.damage(stats,target.stats,{multiplier,ignoreArmor:options.ignoreArmor}),this);if(dealt>0)this._interrupt(target);return dealt;}
 _dot(target,kind,ticks,mult){if(!target.isDead)target.dots[kind]={ticks,ms:1000,damage:Math.max(1,Math.round(this.player.getAttackStats().attack*mult))};}
 _useSkillQ(){
  if(!this._canAct()||this.qCd>0)return false;const targets=this.enemies.filter(e=>!e.isDead&&this.canDamageTarget(e)&&Math.abs(e.x-this.player.x)<=650);if(!targets.length)return false;this.qCd=this.player.charData.qCd;this.player.castMs=230;this.log('skill.q');SFX.play('skill');
  if(this.player.charKey==='geralt'){
   const burn=this.player.cards.ember&&this.player.emberReady;this.player.emberReady=false;
   this._queue(120,()=>{this.burst(this.player.x+150,this.player.y-35,0xffa46d,1.7);for(const e of targets){const burning=!!e.dots.burn;this._skillHit(e,1.5);if(burn)this._dot(e,'burn',3,.35);if(burning&&this.player.cards.conduction)for(const other of this.enemies)if(other!==e&&!other.isDead&&Math.abs(other.x-e.x)<250&&this.canDamageTarget(other))this._skillHit(other,.7);}});
  }else if(this.player.charKey==='guts'){
   const heat=this.player.cards.heat?this.player.heat:0;this._queue(120,()=>{Art.trail(this,'cannon',{x:this.player.x+30,y:this.player.y-40},{x:targets[0].x,y:targets[0].y-35},0xff9f92);this._skillHit(targets[0],2*(1+.3*heat));if(this.player.cards.impact&&!targets[0].isDead)targets[0].isStunned=true;this.slash(targets[0].x,targets[0].y-25,0xff637d,1.5);});
   if(this.player.cards.heat){this.player.heat=Math.min(3,this.player.heat+1);const cost=Math.min(this.player.hp-1,Math.ceil(this.player.maxHp*.03));this.player.hp-=Math.max(0,cost);this.log('heat',{stacks:this.player.heat,cost});}
  }else{const target=targets[0];for(let i=0;i<3;i++)this._queue(130+i*110,()=>{if(!target.isDead){Art.trail(this,'knives',{x:this.player.x+35,y:this.player.y-40},{x:target.x,y:target.y-35},0xc7b9f2);this._skillHit(target,.8,{crit:true});if(this.player.cards.marks)target.marks=Math.min(3,target.marks+1);if(this.player.cards.poison)this._dot(target,'poison',3,.25);this.slash(target.x,target.y-30,0xd5c3ff,.6);}});}
  return true;
 }
 _useSkillW(){
  if(!this._canAct())return false;
  if(this.player.charKey==='geralt'&&this.player.hasQuen&&this.player.cards.discharge){const targets=this.enemies.filter(e=>!e.isDead&&this.canDamageTarget(e)&&Math.abs(e.x-this.player.x)<400);if(!targets.length)return false;this.player.hasQuen=false;targets.forEach(e=>this._skillHit(e,1.6));this.burst(this.player.x+90,this.player.y-30,0x5de4ef,1.4);this.log('quen.discharge');return true;}
  if(this.wCd>0||this.player.charKey==='geralt'&&this.player.hasQuen)return false;this.wCd=this.player.charData.wCd;this.player.castMs=220;
  if(this.player.charKey==='geralt')this.player.hasQuen=true;
  else if(this.player.charKey==='guts'){this.player.berserkMs=5000;this.player.braceMs=2000;if(this.player.cards.vent&&this.player.heat){this.player.heal(this.player.maxHp*.04*this.player.heat);this.player.heat=0;this.qCd=Math.max(0,this.qCd-2000);}}
  else this.player.invisibleMs=2000;this.log('skill.w');SFX.play('skill');return true;
 }
 _tryUlt(){
  if(!this._canAct()||this.player.ult<100||!this._target()||!this.canDamageTarget(this._target()))return false;this.player.ult=0;this.player.castMs=300;this.usedUlt=true;this.log('skill.ult');SFX.play('ult');const target=this._target();
  if(this.player.charKey==='geralt')for(let i=0;i<3;i++)this._queue(120+i*180,()=>{this.burst(this.player.x+170,this.player.y-30,0x5de4ef,1.8);this.enemies.filter(e=>!e.isDead&&this.canDamageTarget(e)).forEach(e=>this._skillHit(e,1.5));});
  else if(this.player.charKey==='guts'){this._queue(120,()=>{this.slash(target.x,target.y-40,0xff637d,2);target.isStunned=true;this._skillHit(target,5);if(this.player.cards.dragon)this.player.heal(this.player.maxHp*.1);});}
  else{const from={x:this.player.x,y:this.player.y-30};this.player.x=target.x-175;Art.trail(this,'teleport',from,{x:this.player.x,y:this.player.y-30},0xc7b9f2);this.burst(this.player.x,this.player.y-25,0xd5c3ff,.8);this._queue(100,()=>{this.slash(target.x,target.y-40,0xd5c3ff,1.4);this._skillHit(target,4,{ignoreArmor:true});});}
  for(const p of this._allProjectiles())p.parry(false);return true;
 }
 _useInjector(){if(!this._canAct()||this.injectCd>0||this.injectors<=0||this.player.hp>=this.player.maxHp)return false;this.injectors--;this.injectCd=10000;const healed=this.player.heal(this.player.maxHp*.3);this.heals++;this.showFloatingText(this.player.x,this.player.y-125,'+'+Math.round(healed)+' HP','#72e2b1');this.log('heal',{amount:healed});SFX.play('heal');return true;}
 onEnemyKilled(enemy){this.kills++;this.player.addRage(enemy.data_.rageReward);this.pendingShots=this.pendingShots.filter(s=>s.source!==enemy);if(this._earn(enemy.isBoss?120:15,'w'+this.waveNumber+'.kill'+enemy.slot))this.registry.set('totalKills',this.registry.get('totalKills')+1);if(this.player.cards.ghost&&this.player.isInvisible)this.wCd=0;SaveSystem.save(this.registry);this.log('kill',{enemy:enemy.enemyKey});}
 _claim(key){if(this.paid.has(key))return false;this.paid.add(key);const cp=this.registry.get('checkpoint');if(cp?.id===this.runId){cp.paid=[...this.paid];this.registry.set('checkpoint',cp);}return true;}
 _earn(amount,key){if(this.training||!this._claim(key))return false;const reward=Combat.reward(amount,this.rewardMult,this.rewardRemainder);this.rewardRemainder=reward.remainder;this.runCreds+=reward.earned;SaveSystem.credit(this.registry,reward.earned);this.log('credit',{key,amount:reward.earned});return true;}
 _convertRage(final=false){if(!final&&this.cardChoices<12)return;const chunks=final?this.player.rage:Math.floor(this.player.rage/100)*100;if(chunks>0){this.player.rage-=chunks;this._earn(Math.floor(chunks*.5),'rage.'+(this.rageConversions++));}}
 _finishWave(){
  if(this.waveSettled||this.gameState!=='playing')return;this.waveSettled=true;this._earn(50+this.waveNumber*10,'w'+this.waveNumber+'.clear');this.registry.set('bestWave',Math.max(this.registry.get('bestWave'),this.waveNumber));
  if(this.waveSpec.final){this._showResult(true);return;}this._convertRage();
  if(this.endless&&this.waveSpec.boss){this._earn(200+this.waveSpec.cycle*100,'cycle.'+this.waveSpec.cycle);this._saveCheckpoint('cycle');this._showCycleChoice();return;}
  if(!this.endless&&[2,6].includes(this.waveNumber)&&GAME_DATA.ROUTES[this.levelData.id]){this._saveCheckpoint('route');this._showRoute();return;}
  this._saveCheckpoint('rest');this._showRestRoom();
 }
 _openModal(type,title,subtitle,options=[],foot=[]){this.modalType=type;this.choiceActions=[];this.tweens.pauseAll();const token=this.modalToken=(this.modalToken||0)+1;let chosen=false;const choices=options.map((o,i)=>{const fn=o.action;const wrapped=()=>{if(chosen||this.modalToken!==token||this.modalType!==type||o.disabled)return;chosen=true;fn();};this.choiceActions[i]=wrapped;return {...o,action:wrapped};});Shell.modal(this,title,subtitle,choices,foot);this._updateUI();}
 _closeModal(){Shell.closeModal();this.modal=null;this.modalType=null;this.choiceActions=[];this.isPaused=this.isResting=this.isChoosingCard=false;this.hitStopMs=0;this.tweens.resumeAll();this.tweens.timeScale=1;}
 _showCardSelection(resume=()=>this._setPhase('advance')){
  const cards=Combat.offer(this.player);if(!cards.length||this.cardChoices>=12){this.cardChoices=12;resume();return;}
  this.isChoosingCard=true;SFX.play('card');this._openModal('card','НЕЙРОМОДУЛЬ '+(this.cardChoices+1)+' / 12','Действует до конца попытки. Редкие эффекты открыты с 3-го выбора, синергии — с 7-го.',cards.map(c=>({title:c.title,desc:c.desc,tag:c.tier===2?'СИНЕРГИЯ':c.tier===1?'МЕХАНИКА':'ХАРАКТЕРИСТИКА',detail:this._cardPreview(c),action:()=>{this._applyCard(c);this.player.rage=Math.max(0,this.player.rage-100);this.cardChoices++;this.level++;this.log('card',{id:c.id});this._closeModal();resume();}})));
 }
 _cardPreview(c){const p=this.player;if(c.stat==='attack')return 'ATK '+p.stats.attack+' → '+(p.stats.attack+c.value);if(c.stat==='defense')return 'DEF '+p.stats.defense+' → '+(p.stats.defense+c.value);if(c.stat==='crit')return 'Crit '+Math.round(p.stats.crit*100)+'% → '+Math.round(Math.min(1,p.stats.crit+c.value)*100)+'%';if(c.stat==='hp')return 'HP '+p.maxHp+' → '+(p.maxHp+c.value);return c.requires?'Связка с «'+GAME_DATA.CARDS.find(x=>x.id===c.requires).title+'»':'Условие эффекта отображается в боевом статусе.';}
 _applyCard(c){return Combat.applyCard(this.player,c);}
 _showRestRoom(){
  this.isResting=true;const capped=this.cardChoices>=12,full=this.player.hp>=this.player.maxHp;
  const options=[{title:'МЕДСТАНЦИЯ',desc:'Восстановить 30% максимального HP.',disabled:full,disabledReason:'ЗДОРОВЬЕ ПОЛНОЕ',action:()=>this.player.heal(this.player.maxHp*.3)},
   capped?{title:'СНАБЖЕНИЕ',desc:'+1 инъектор (не более 5).',disabled:this.injectors>=5,disabledReason:'ИНЪЕКТОРЫ ПОЛНЫ',action:()=>this.injectors++}:{title:'СТИМУЛЯТОР',desc:'+50 Rage. Следующая карта за 100.',action:()=>this.player.addRage(50)},
   {title:'ТАЙНИК',desc:'+50 CR × коэффициент района '+this.rewardMult.toFixed(2)+'. Основная оплата — за завершение.',action:()=>this._earn(50,'w'+this.waveNumber+'.cache')}];
  this._openModal('rest','УЗЕЛ '+this.waveNumber+' ЗАЧИЩЕН','Безопасная точка сохранена. Можно закрыть игру и продолжить отсюда.',options.map(o=>({...o,action:()=>{o.action();this._closeModal();this._saveCheckpoint('next');if(this.player.rage>=100&&this.cardChoices<12)this._showCardSelection(()=>{this._saveCheckpoint('next');this._startNextWave();});else this._startNextWave();}})),[Shell.button('СОХРАНИТЬ И В УБЕЖИЩЕ',()=>this.returnToHub(true),'quiet')]);
 }
 _showRoute(){
  const index=this.waveNumber===2?0:1,options=GAME_DATA.ROUTES[this.levelData.id][index];this._openModal('route','РАЗВИЛКА РАЙОНА','Выбор меняет следующую встречу и оставляет запись в терминале.',options.map(o=>({...o,action:()=>{this.flags.push(o.flag);this.nextEncounter=o.kind;Story.route(this.registry,this.levelData.id,o);if(o.reward)this._earn(o.reward,'route.'+index);this.log('route',{id:o.id});this._closeModal();this._saveCheckpoint('rest');this._showRestRoom();}})));
 }
 _showCycleChoice(){const options=GAME_DATA.ENDLESS_MODS.map(m=>({...m,disabled:this.mods[m.id]>=3,disabledReason:'ПРЕДЕЛ МОДИФИКАТОРА',action:()=>{this.mods[m.id]++;this._closeModal();this.player.heal(this.player.maxHp*.25);this._saveCheckpoint('next');this._startNextWave();}}));this._openModal('cycle',this.waveNumber===this.levelData.finalWave?'ИСПЫТАНИЕ ВЕТЕРАНА / ПЕРВЫЙ ЦИКЛ':'ЦИКЛ ЗАВЕРШЁН','HP ограничено тремя ступенями роста. После 12 карт каждые 100 Rage → 50 CR. Эвакуация сохраняет заработок.',options,[Shell.button('ЭВАКУИРОВАТЬСЯ',()=>this.returnToHub(false),'primary')]);}
 togglePause(){
  if(this.gameState!=='playing')return;if(this.modalType==='pause'){this._closeModal();return;}if(this.modalType)return;this.isPaused=true;
  const p=this.player,owned=Object.entries(p.cards).map(([k,n])=>GAME_DATA.CARDS.find(c=>c.id===k).title+(n>1?' ×'+n:'')),stats=p.getAttackStats();
  this._openModal('pause',this.stallPause?'ИГРА ПРИОСТАНОВЛЕНА ПОСЛЕ ЗАДЕРЖКИ':'ПАУЗА / ТЕКУЩАЯ СБОРКА','ATK '+stats.attack.toFixed(1)+' · DEF '+p.stats.defense+' · Crit '+Math.round(p.stats.crit*100)+'% ×'+p.stats.critDmg.toFixed(2)+' · Парирований '+this.parries+' · Прерываний '+this.interrupts,[{title:'ПРОДОЛЖИТЬ',desc:owned.join(' · ')||'Карты пока не выбраны. Crit работает у автоатак и ножей; случайных Accuracy/Evasion нет.',action:()=>{this.stallPause=false;this._closeModal();}},{title:'В УБЕЖИЩЕ',desc:this.training?'Тренировка не расходует ресурсы.':'Контрольная точка останется. Награды уже в профиле; повторная загрузка не выдаёт их второй раз.',action:()=>this.returnToHub(true)}],[this._buildDetails(),Shell.button('СКАЧАТЬ ЖУРНАЛ ПОПЫТКИ',()=>this._exportRun(),'quiet')]);
 }
 gameOver(){if(this.gameState==='playing')this._showResult(false);}
 _showResult(won){
  if(this.gameState!=='playing')return;this.gameState=won?'victory':'gameover';this.effects=[];this.pendingShots=[];for(const p of this._allProjectiles())p.destroy();for(const e of this.enemies)if(e.active)e.clearTelegraph();
  if(won){const done=this.registry.get('completedLevels')||[],first=!done.includes(this.levelData.id);this._earn(this.levelData.completion,'completion');if(first)this._earn(this.levelData.firstBonus,'first');if(this.challenge&&!this.usedUlt)this._earn(250,'challenge');this.registry.set('wins',this.registry.get('wins')+1);if(first)this.registry.set('completedLevels',[...done,this.levelData.id]);Story.complete(this.registry,this.levelData.id);SFX.play('victory');}else{Story.loss(this.registry,this.levelData.id);SFX.play('playerDeath');}
  this._convertRage(true);this.registry.set('checkpoint',null);SaveSystem.save(this.registry);this.log('result',{won});
  const options=[{title:'УБЕЖИЩЕ',desc:'Банк профиля: '+this.registry.get('creds')+' CR. Импланты и журнал сохранены.',action:()=>this.returnToHub(false)}];
  if(won&&this.levelData.id==='server')options.unshift({title:'ОТКРЫТЬ АРХИВ',desc:'Защита отключена. Реши судьбу корпоративных данных и заверши главу.',action:()=>{this._closeModal();this._showEnding();}});
  else if(won)options.push({title:'СЛЕДУЮЩИЙ КОНТРАКТ',desc:'Новые данные и доступный район отмечены в терминале.',action:()=>{this._closeModal();this.scene.start('Levels');}},{title:'ИСПЫТАНИЕ ВЕТЕРАНА',desc:'Циклы по 5 волн, ограниченный рост HP и выбор модификатора. Эвакуация после каждого цикла.',action:()=>{this._closeModal();this.gameState='playing';this.endless=true;this.player.heal(this.player.maxHp*.4);this._saveCheckpoint('cycle');this._showCycleChoice();}});
  this._openModal('result',won?'КОНТРАКТ ВЫПОЛНЕН':'СИСТЕМА ОТКЛЮЧЕНА','+'+this.runCreds+' CR · '+this.kills+' целей · урон '+Math.round(this.damageDealt)+' / получено '+this.damageTaken+' · защита '+this.parries+' · прерывания '+this.interrupts+(this.lastHit&&!won?' · Убийца: '+this.lastHit.source+' ('+this.lastHit.amount+' HP)':''),options,[Shell.button('СКАЧАТЬ СТАТИСТИКУ',()=>this._exportRun(),'quiet')]);
 }
 _showEnding(){
  const flags=this.registry.get('storyFlags'),canPublish=flags.some(x=>x.endsWith('.evidence'))&&flags.includes('outskirts.courier');const choices=[{id:'fixer',title:'ПЕРЕДАТЬ ФИКСЕРУ',desc:'Внутренний аудит получит оригинал. Наёмнику останется личное досье.'},{id:'public',title:'ОПУБЛИКОВАТЬ КОПИЮ',desc:'Связной распространит свидетельства. Нужны спасённый курьер и сохранённая улика.',disabled:!canPublish,disabledReason:'НУЖНЫ КУРЬЕР И УЛИКА'},{id:'private',title:'ОСТАВИТЬ В УБЕЖИЩЕ',desc:'Сохранить оригинал как страховку. Личное досье позволит продолжить поиски ремонта.'}];
  if(this.registry.get('ending')){this._showEpilogue();return;}this._openModal('ending','ГЛАВНЫЙ СЕРВЕР / АРХИВ','Журнал подтверждает списания имплантов без согласия владельцев. Заказчик Фиксера — внутренний аудитор, который готовит смену руководства.',choices.map(c=>({...c,action:()=>{Story.ending(this.registry,c.id);this._closeModal();this._showEpilogue();}})));
 }
 _showEpilogue(){const entry=this.registry.get('journal').find(x=>x.id==='ending');this._openModal('epilogue','ГЛАВА I ЗАВЕРШЕНА',entry?.text||'Архив сохранён.',[{title:'В УБЕЖИЩЕ',desc:'Все районы доступны для повторов и испытаний. Следующая сюжетная глава остаётся в плане.',action:()=>this.returnToHub(false)}]);}
 _saveCheckpoint(stage){
  if(this.training||this.player.isDead)return;const p=this.player;const cp={schema:1,id:this.runId,levelId:this.levelData.id,charKey:p.charKey,stage,wave:this.waveNumber,endless:this.endless,mods:{...this.mods},player:{hp:p.hp,maxHp:p.maxHp,stats:{...p.stats},rage:p.rage,ult:p.ult,attackCount:p.attackCount,hasQuen:p.hasQuen,shield:p.shield,heat:p.heat,emberReady:p.emberReady,riposteReady:p.riposteReady},cards:{...p.cards},paid:[...this.paid],flags:[...this.flags],nextEncounter:this.nextEncounter||null,kills:this.kills,runCreds:this.runCreds,cardChoices:this.cardChoices,simTime:this.simTime,parries:this.parries,damageTaken:this.damageTaken,interrupts:this.interrupts,damageDealt:this.damageDealt,heals:this.heals,injectors:this.injectors,rewardRemainder:this.rewardRemainder,rageConversions:this.rageConversions,usedUlt:this.usedUlt,challenge:this.challenge,qCd:this.qCd,wCd:this.wCd,injectCd:this.injectCd};this.registry.set('checkpoint',cp);SaveSystem.save(this.registry);
 }
 _restoreCheckpoint(raw){
  const c=SaveSystem.validateCheckpoint(raw);if(!c){this.registry.set('checkpoint',null);this._startNextWave();return;}this.runId=c.id;this.levelData=GAME_DATA.LEVELS[c.levelId];this.rewardMult=this.levelData.reward;this.waveNumber=c.wave;this.endless=!!c.endless;this.mods=c.mods;this.paid=new Set(c.paid);this.flags=c.flags;this.nextEncounter=c.nextEncounter;
  for(const k of ['kills','runCreds','cardChoices','simTime','parries','damageTaken','interrupts','damageDealt','heals','injectors','rewardRemainder','rageConversions','usedUlt','challenge','qCd','wCd','injectCd'])this[k]=c[k]??0;
  Object.assign(this.player,c.player);this.player.cards={...c.cards};this.level=this.cardChoices+1;this.waveSpec=Combat.wave(this.waveNumber,this.endless,this.levelData,this.mods);this.waveSettled=true;
  if(c.stage==='rest')this._showRestRoom();else if(c.stage==='route')this._showRoute();else if(c.stage==='cycle')this._showCycleChoice();else this._startNextWave();
 }
 returnToHub(preserve=false){if(this.returning)return;this.returning=true;if(!preserve&&!this.training)this.registry.set('checkpoint',null);SaveSystem.save(this.registry);if(this.modalType)this._closeModal();this.scene.start('Hub');}
 _buildDetails(){const details=Shell.el('details','build-details');details.append(Shell.el('summary','', 'ВЫБРАННЫЕ МОДУЛИ · '+this.cardChoices));for(const [id,n]of Object.entries(this.player.cards)){const c=GAME_DATA.CARDS.find(x=>x.id===id);Shell.paragraph(details,c.title+(n>1?' ×'+n:'')+' — '+c.desc);}return details;}
 _exportRun(){const data={version:GAME_DATA.VERSION,runId:this.runId,hero:this.player.charKey,level:this.levelData.id,result:this.gameState,simTime:this.simTime,cards:this.player.cards,flags:this.flags,creds:this.runCreds,parries:this.parries,interrupts:this.interrupts,damageTaken:this.damageTaken,damageDealt:this.damageDealt,events:this.logs};Shell.download('Riftblade_run.json',JSON.stringify(data,null,2),'application/json');}
 canDamageTarget(entity){const c=this.cameras.main,z=c.zoom,left=c.scrollX+c.width*.5*(1-1/z),top=c.scrollY+c.height*.5*(1-1/z);return entity.active&&!entity.isDead&&entity.x>=left&&entity.x<=left+c.width/z&&entity.y>=top&&entity.y<=top+c.height/z;}
 calcDamage(a,d){return Combat.damage(a,d);}
 triggerHitStop(ms){if(!this.registry.get('reducedMotion')&&this.registry.get('graphics')!=='low')this.hitStopMs=Math.max(this.hitStopMs,Math.min(ms,80));}
 feedback(ms,intensity){if(!this.registry.get('reducedMotion')&&this.registry.get('graphics')!=='low')this.cameras.main.shake(ms,intensity);}
 showFloatingText(x,y,text,color){const t=UI.text(this,x,y,text,19,color,{fontStyle:'bold',stroke:'#080e1a',strokeThickness:4}).setOrigin(.5).setDepth(100);this.tweens.add({targets:t,y:y-36,alpha:0,duration:600,onComplete:()=>t.destroy()});}
 burst(x,y,color,scale=1){if(this.registry.get('reducedFlashes')||this.registry.get('graphics')==='low'){const ring=this.add.circle(x,y,14*scale).setStrokeStyle(2,color,.6).setDepth(40);this.tweens.add({targets:ring,alpha:0,duration:180,onComplete:()=>ring.destroy()});return;}Art.fx(this,x,y,color===0xffa46d?1:color===0xd5c3ff?2:color===0xff637d?3:0,64*scale);}
 slash(x,y,color,scale=1){this.burst(x,y,color,scale);}
 _showTrainingBrief(){
  const lessons=[['1 / 4 — РАННЕЕ НАЖАТИЕ','Нажми парирование в начале длинного замаха. Аура живёт 250 мс: увидишь, почему ранний ответ не защищает при контакте.'],['2 / 4 — МОМЕНТ КОНТАКТА','Дождись конца замаха, затем парируй. Окно 250 мс, восстановление 800 мс. Шкала замаха показывает контакт только у ближнего удара.'],['3 / 4 — ЛЕТЯЩИЙ СНАРЯД','Стрелок сначала выпускает лазер. Дождись приближения к герою; отражать нужно полёт, а не конец шкалы выпуска.'],['4 / 4 — ДРУГОЙ ОТВЕТ','Зелёный ромб — импульс, его нельзя парировать. Прерви подготовку навыком Q или закрой попадание W. У Мечника стойка уменьшает урон на 70%.']];const [title,desc]=lessons[this.trainingStage];this._openModal('training',title,desc,[{title:'НАЧАТЬ УПРАЖНЕНИЕ',desc:'HP и ресурсы профиля не расходуются. Попытки не ограничены.',action:()=>{this._closeModal();this._startTraining();}},{title:'В УБЕЖИЩЕ',desc:'К тренировке можно вернуться из меню в любой момент.',action:()=>this.returnToHub(true)}]);
 }
 _startTraining(){
  for(const e of this.enemies)if(e.active)e.destroy();for(const p of this._allProjectiles())p.destroy();this.enemies=[];this.pendingShots=[];this.effects=[];this.waveNumber=1;this.parryCd=this.qCd=this.wCd=0;this.player.parryMs=0;this.player.hasQuen=false;this.player.invisibleMs=0;this.player.braceMs=0;this.trainingEarly=false;
  const e=new Enemy(this,this.player.x+240,this.GROUND_Y+16,this.trainingStage===2?'guard':this.trainingStage===3?'drone':'gangster');e.hp=e.maxHp=99999;this.enemies=[e];this.currentTarget=e;const type=this.trainingStage===2?'laser':this.trainingStage===3?'pulse':'melee';this.currentAction={type,duration:this.trainingStage===0?1600:this.trainingStage===3?2000:900,label:type==='pulse'?'ПРЕРВИ Q ИЛИ ЗАЩИТИСЬ W':type==='laser'?'ВЫПУСК СНАРЯДА':'УЧЕБНЫЙ КОНТАКТ',color:type==='pulse'?0x72e2b1:0xffcf85};this._setPhase('enemy_windup',this.currentAction.duration);this.waveSpec={cycle:0};
 }
 _trainingStep(){
  if(this.phase==='enemy_windup'){this.currentTarget.telegraph(this.currentAction,1-this.phaseMs/this.currentAction.duration);if(this.phaseMs<=0)this._resolveEnemyAction();}
  else if(this.phase==='projectiles'&&!this._hasThreats()){this.noticeText='Снаряд попал. HP не потеряно: дождись его приближения и повтори.';this._setPhase('enemy_recovery',1600);}
  else if(this.phase==='enemy_recovery'&&this.phaseMs<=0){this.parryCd=this.qCd=this.wCd=0;this._setPhase('enemy_windup',this.currentAction.duration);}
 }
 _trainingSuccess(text){
  if(this.modalType)return;const last=this.trainingStage===3;this._openModal('trainingSuccess','УПРАЖНЕНИЕ ВЫПОЛНЕНО',text,[{title:last?'ТРЕНИРОВКА ЗАВЕРШЕНА':'СЛЕДУЮЩЕЕ УПРАЖНЕНИЕ',desc:last?'Можно начинать первый контракт. Помощь +100 мс включается отдельно и отмечается в профиле.':'Следующий приём можно повторять сколько угодно.',action:()=>{this._closeModal();if(last){this.registry.set('tutorialDone',true);SaveSystem.save(this.registry);this.returnToHub(true);}else{this.trainingStage++;this._showTrainingBrief();}}},{title:'ПОВТОРИТЬ',desc:'Повтор текущего упражнения.',action:()=>{this._closeModal();this._startTraining();}}]);
 }
}
