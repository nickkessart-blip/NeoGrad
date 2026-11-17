'use strict';
class BattleScene extends Phaser.Scene {
  constructor(){super('Battle');}
  create(){
    this.W=1280;this.H=720;this.GROUND_Y=500;
    this.gameState='playing';this.phase='intro';this.phaseMs=700;this.turnState='WALKING';
    this.simTime=0;this.hitStopMs=0;this.waveNumber=0;this.waveSettled=false;this.endless=false;
    this.enemies=[];this.missiles=[];this.projectiles=[];this.pendingShots=[];this.effects=[];
    this.currentTarget=null;this.currentAction=null;this.modal=null;this.modalType=null;this.choiceActions=[];
    this.isChoosingCard=false;this.isResting=false;this.isPaused=false;
    this.parryCd=0;this.qCd=0;this.wCd=0;this.injectCd=0;this.injectors=2;this.runCreds=0;this.kills=0;this.level=1;this.cardChoices=0;this.lastHit=null;
    this.barrage=null;this.returning=false;
    const done=this.registry.get('completedLevels')||[],requested=GAME_DATA.LEVELS[this.registry.get('selectedLevel')]||GAME_DATA.LEVELS.outskirts;
    const prior=Object.values(GAME_DATA.LEVELS).find(l=>l.order===requested.order-1);this.levelData=requested.order===1||done.includes(prior?.id)?requested:GAME_DATA.LEVELS.outskirts;
    this.rewardMult=done.includes(this.levelData.id)?0.5:1;this.rewardRemainder=0;this.registry.set('selectedLevel',this.levelData.id);
    this.registry.set('runs',this.registry.get('runs')+1);SaveSystem.save(this.registry);
    this.bgMid=UI.backdrop(this);
    this.bgGround=this.add.tileSprite(0,0,1280,720,'art_city_road').setOrigin(0).setScrollFactor(0).setDepth(1);
    const road=this.textures.get('art_city_road').getSourceImage();this.bgGround.tileScaleX=1280/road.width;this.bgGround.tileScaleY=786/road.height;
    this.add.text(885,298,'NEOGRAD\n'+this.levelData.tag,{fontFamily:'Arial',fontSize:'25px',color:'#79d8e0',align:'center',stroke:'#152735',strokeThickness:6}).setAlpha(0.35).setScrollFactor(0.1).setDepth(-15);
    this.rain=this.add.graphics().setScrollFactor(0).setDepth(2);
    this.player=new Player(this,300,this.GROUND_Y,this.registry.get('selectedChar'));
    this.cameras.main.startFollow(this.player,true,0.08,0.08);this.cameras.main.setFollowOffset(-310,140);this.cameras.main.setDeadzone(80,720);
    this.cameras.main.setBounds(0,0,100000000,720);
    this.targetRing=this.add.ellipse(0,0,100,15,0x5de4ef,0.04).setStrokeStyle(1,0x5de4ef,0.4).setDepth(18).setVisible(false);
    this._createUI();this._bindInput();this._startNextWave();this._updateUI();
  }
  _bindInput(){
    this._onPointer=(p,over)=>{if(p.leftButtonDown() && !over.length)this._tryParry();};
    this.input.on('pointerdown',this._onPointer);
    this._onKey=e=>{
      if(e.repeat)return;
      if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
      SFX.init();MusicSystem.start();
      if(e.code==='Escape'){this.togglePause();return;}
      if(this.modalType==='result' && (e.code==='Space'||e.code==='Enter')){this.returnToHub();return;}
      if(this.modalType==='pause' && e.code==='Space'){this.togglePause();return;}
      if(this.modalType && /^Digit[123]$/.test(e.code)){this.choiceActions[Number(e.code.slice(-1))-1]?.();return;}
      if(this.modalType)return;
      const actions={Space:()=>this._tryParry(),KeyQ:()=>this._useSkillQ(),KeyW:()=>this._useSkillW(),KeyE:()=>this._tryUlt(),KeyF:()=>this._useInjector()};actions[e.code]?.();
    };
    this.input.keyboard.on('keydown',this._onKey);
    this._onBlur=()=>{MusicSystem.stop();if(this.gameState==='playing' && !this.modalType)this.togglePause();};
    window.addEventListener('blur',this._onBlur);
    this._onVisibility=()=>{if(document.hidden)this._onBlur();};document.addEventListener('visibilitychange',this._onVisibility);
    this.events.once('shutdown',()=>{
      this.input.off('pointerdown',this._onPointer);this.input.keyboard.off('keydown',this._onKey);
      window.removeEventListener('blur',this._onBlur);document.removeEventListener('visibilitychange',this._onVisibility);
      this.tweens.timeScale=1;this.effects=[];this.pendingShots=[];
    });
  }
  _createUI(){
    this.hud=this.add.container(0,0).setScrollFactor(0).setDepth(200);const a=o=>{this.hud.add(o);return o;};
    a(this.add.rectangle(640,52,1280,104,0x060d18,0.93));a(this.add.rectangle(640,104,1280,1,0x60e9f5,0.24));
    a(UI.text(this,28,15,this.player.charData.name.toUpperCase(),13,UI.hex(this.player.charData.color),{fontStyle:'bold'}));
    a(this.add.rectangle(28,43,266,14,0x263547).setOrigin(0));this.hpBar=a(this.add.rectangle(28,43,266,14,0xff637d).setOrigin(0));
    this.hpText=a(UI.text(this,306,42,'',13,'#edf5fc'));this.rageBar=a(this.add.rectangle(28,69,0,4,0xffcf85).setOrigin(0));this.ultBar=a(this.add.rectangle(28,80,0,4,0x60e9f5).setOrigin(0));
    this.resourceText=a(UI.text(this,306,70,'',10,'#91afc4'));
    this.waveText=a(UI.text(this,640,18,'',16,'#edf5fc',{fontStyle:'bold'}).setOrigin(0.5,0));
    this.waveDots=[];for(let i=0;i<10;i++){a(this.add.rectangle(514+i*28,66,17,3,0x294155));this.waveDots.push(a(this.add.rectangle(514+i*28,66,17,3,0x60e9f5).setAlpha(0)));}
    this.credsText=a(UI.text(this,1120,20,'',18,'#ffcf85',{fontStyle:'bold'}).setOrigin(1,0));this.killText=a(UI.text(this,1120,52,'',11,'#9bb6ca').setOrigin(1,0));a(UI.button(this,1203,44,94,40,'Ⅱ  ESC',()=>this.togglePause(),{size:12}));
    this.bossHud=a(this.add.container(0,0));this.bossHud.add([UI.panel(this,640,138,590,46,0xa8435e),UI.text(this,362,119,'ПАЛАЧ / БОЕВОЙ МЕХ',10,'#ff94a7')]);this.bossHp=this.add.rectangle(362,144,556,4,0xff637d).setOrigin(0);this.bossHud.add(this.bossHp);this.bossHud.visible=false;
    this.intentText=a(UI.text(this,640,252,'',16,'#ffcf85',{fontStyle:'bold',stroke:'#060b15',strokeThickness:4}).setOrigin(0.5));this.intentBg=a(this.add.rectangle(640,279,256,4,0x263b50));this.intentBar=a(this.add.rectangle(512,279,0,4,0xffcf85).setOrigin(0,0.5));
    this.notice=a(UI.text(this,640,195,'',18,'#edf5fc',{align:'center',fontStyle:'bold',stroke:'#060b15',strokeThickness:4}).setOrigin(0.5));
    a(this.add.rectangle(640,679,1280,82,0x060d18,0.97));a(this.add.rectangle(640,638,1280,1,0x60e9f5,0.23));
    a(UI.text(this,28,655,'БОЕВОЙ ПРОТОКОЛ',10,'#60e9f5'));a(UI.text(this,28,680,'Парируй перед попаданием.\nАтаки — автоматически.',12,'#9db8cd',{lineSpacing:3}));
    this.skillButtons={};const skills=[['parry','ПАРИРОВАНИЕ','ЛКМ / ПРОБЕЛ'],['q',this.player.charData.skills.q,'Q'],['w',this.player.charData.skills.w,'W'],['inject','ИНЪЕКТОР','F'],['ult',this.player.charData.skills.ult,'E']];
    skills.forEach(([key,label,hotkey],i)=>{
      const x=370+i*185,fn={parry:()=>this._tryParry(),q:()=>this._useSkillQ(),w:()=>this._useSkillW(),inject:()=>this._useInjector(),ult:()=>this._tryUlt()}[key];
      const b=UI.button(this,x,674,171,57,label,fn,{size:10,color:key==='ult'?0xffcf85:0x456a85});b.label.x=20;b.label.setWordWrapWidth(108);b.add(Art.icon(this,-56,0,key==='parry'||key==='inject'?key:this.player.charKey+'_'+key,43));a(b);
      const cdBar=this.add.rectangle(-83,26,0,2,key==='ult'?0xffcf85:0x60e9f5).setOrigin(0,0.5);b.add(cdBar);
      const status=a(UI.text(this,x,713,hotkey,10,'#9bb7cb').setOrigin(0.5));this.skillButtons[key]={b,status,hotkey,label,cdBar};
    });
  }
  _setPhase(phase,ms=0){this.phase=phase;this.phaseMs=ms;this.turnState=phase==='advance'?'WALKING':phase.startsWith('enemy')?'ENEMY_TURN':'PLAYER_TURN';}
  _startNextWave(){
    if(this.gameState!=='playing')return;
    for(const e of this.enemies)if(e.active)e.destroy();this.enemies=[];
    this.waveNumber++;this.waveSettled=false;this.currentTarget=null;this.currentAction=null;
    const spec=Combat.wave(this.waveNumber,this.endless);spec.count=spec.boss?1:Math.min(7,spec.count+this.levelData.extra);spec.hpScale*=this.levelData.hp;spec.attackScale*=this.levelData.attack;this.waveSpec=spec;MusicSystem.setMode(spec.boss?'boss':'combat');
    for(let i=0;i<spec.count;i++){
      const key=spec.boss?'boss':(this.waveNumber>=2 && i===spec.count-1?'guard':'gangster');
      const color=spec.boss?0x763746:([0x375c74,0x5e4b62,0x42635c][(this.waveNumber-1)%3]);
      const e=new Enemy(this,this.player.x+560+i*155,this.GROUND_Y+(spec.boss?-28:16),key,color,spec);this.enemies.push(e);
    }
    this.notice.setText(spec.boss?'ВОЛНА '+this.waveNumber+'  /  ПАЛАЧ':'ВОЛНА '+this.waveNumber+'  /  '+spec.count+' ПРОТИВНИКА');this.noticeMs=2000;
    this._setPhase('advance');
  }
  _target(){return this.enemies.find(e=>!e.isDead && e.active)||null;}
  _allProjectiles(){return [...this.missiles,...this.projectiles].filter(p=>p.isActive);}
  _hasThreats(){return this._allProjectiles().length>0 || this.pendingShots.length>0;}
  _safePoint(next){
    if(this.gameState!=='playing')return;
    if(this._hasThreats() || this.effects.length){this.afterEffects=next;this._setPhase('settle');return;}
    if(this.player.rage>=100 && this.cardChoices<GAME_DATA.BALANCE.maxCardChoices){this._showCardSelection(()=>this._safePoint(next));return;}
    if(!this._target()){this._finishWave();return;}
    next();
  }
  _startEnemyTurn(){
    const e=this.currentTarget;
    if(!e || e.isDead){this._setPhase('advance');return;}
    if(e.isStunned){e.isStunned=false;this.showFloatingText(e.x,e.y-150,'ОГЛУШЁН','#5de4ef');this._setPhase('enemy_recovery',360);return;}
    if(e.isGuard&&!e.hasRetreated){const to=Math.min(e.x+90,this.cameras.main.scrollX+this.W-70);e.hasRetreated=true;if(to>e.x){this.retreat={enemy:e,from:e.x,to};this._setPhase('enemy_retreat',240);return;}}
    this.currentAction=e.prepareAttack();this._setPhase('enemy_windup',this.currentAction.duration);
  }
  _resolveEnemyAction(){
    const e=this.currentTarget,a=this.currentAction;if(!e||e.isDead){this._setPhase('enemy_recovery',200);return;}
    e.clearTelegraph();e.playAttackAnimation();
    if(a.type==='melee'){
      if(this.player.isParrying){this.player.parryMs=0;e.isStunned=true;this.onParry(e);}
      else this.player.takeDamage({...Combat.damage(e.stats,this.player.stats,{multiplier:a.multiplier||1}),source:e.data_.name},this);
      this._setPhase('enemy_recovery',GAME_DATA.BALANCE.turnDelayMs);
    }else{
      if(a.type==='barrage'){
        this.barrage={source:e,total:3,parried:0};
        for(let i=0;i<3;i++)this.pendingShots.push({ms:i*GAME_DATA.BALANCE.parryCooldown,type:'missile',source:e,options:{barrage:this.barrage}});
      }else this.pendingShots.push({ms:0,type:'laser',source:e,options:{multiplier:a.multiplier||1}});
      this._setPhase('projectiles');
    }
  }
  _tickProjectiles(dt){
    const pending=this.pendingShots;this.pendingShots=[];
    for(const shot of pending){
      if(shot.source.isDead)continue;shot.ms-=dt;
      if(shot.ms<=0){const C=shot.type==='missile'?Missile:Laser,p=new C(this,shot.source.x-55,shot.source.y-44,this.player,shot.source,shot.options);(shot.type==='missile'?this.missiles:this.projectiles).push(p);SFX.play(shot.type==='missile'?'rocket':'laser');}
      else this.pendingShots.push(shot);
    }
    for(const p of this._allProjectiles()){if(this.gameState!=='playing')break;p.update(dt);}
    this.missiles=this.missiles.filter(p=>p.isActive);this.projectiles=this.projectiles.filter(p=>p.isActive);
  }
  update(time,delta){
    this._updateUI();
    if(this.gameState!=='playing' || this.modalType)return;
    const realDt=Math.min(delta,80);
    if(this.hitStopMs>0){this.hitStopMs=Math.max(0,this.hitStopMs-realDt);this.tweens.timeScale=this.hitStopMs>0?0.08:1;return;}
    const dt=realDt;this.simTime+=dt;
    for(const key of ['parryCd','qCd','wCd','injectCd'])this[key]=Math.max(0,this[key]-dt);
    this.player.tick(dt,this.phase==='advance');
    for(const enemy of this.enemies)if(enemy.active&&!enemy.isDead)enemy.tick(dt,this.phase==='enemy_retreat'&&this.retreat?.enemy===enemy);
    const effects=this.effects;this.effects=[];
    for(const effect of effects){effect.ms-=dt;if(effect.ms<=0 && this.gameState==='playing')effect.fn();else if(effect.ms>0)this.effects.push(effect);}
    if(this.gameState!=='playing')return;
    this._tickProjectiles(dt);if(this.gameState!=='playing')return;
    this.bgMid.tilePositionX=this.cameras.main.scrollX*0.22/this.bgMid.tileScaleX;this.bgGround.tilePositionX=this.cameras.main.scrollX/this.bgGround.tileScaleX;if(this.bgFar)this.bgFar.tilePositionX=this.cameras.main.scrollX*0.04/this.bgFar.tileScaleX;
    this._drawRain();
    if(this.noticeMs>0){this.noticeMs-=dt;if(this.noticeMs<=0)this.notice.setText('');}
    this.phaseMs-=dt;
    if(this.phase==='advance'){
      const e=this._target();if(!e){this._safePoint(()=>this._setPhase('advance'));return;}
      const goal=e.x-GAME_DATA.BALANCE.attackRange,d=goal-this.player.x,step=GAME_DATA.BALANCE.walkSpeed*dt/1000;
      if(Math.abs(d)>step){this.player.x+=Math.sign(d)*step;this.targetRing.visible=false;}
      else{this.player.x=goal;this.currentTarget=e;this.player.playAttackAnimation();this._setPhase('player_windup',180);}
    }else if(this.phase==='player_windup' && this.phaseMs<=0){
      const e=this.currentTarget;
      if(e&&!e.isDead){
        this.player.attackCount++;const forceCrit=this.player.charKey==='ezio'&&this.player.attackCount%5===0;
        const damage=Combat.damage(this.player.getAttackStats(),e.stats,{forceCrit});const dealt=e.takeDamage(damage,this);
        this.player.heal(dealt*this.player.stats.lifesteal);this.player.addUlt(GAME_DATA.BALANCE.ultPerAutoAttack+this.player.stats.ultBonus);SFX.play(damage.isCrit?'crit':'hit');
      }
      this._setPhase('player_recovery',GAME_DATA.BALANCE.turnDelayMs);
    }else if(this.phase==='player_recovery' && this.phaseMs<=0)this._safePoint(()=>this._startEnemyTurn());
    else if(this.phase==='enemy_retreat'){
      const r=this.retreat;if(!r.enemy.isDead){r.enemy.x=Phaser.Math.Linear(r.from,r.to,Combat.clamp(1-this.phaseMs/240,0,1));if(this.phaseMs<=0)this._startEnemyTurn();}else this._setPhase('enemy_recovery',150);
    }else if(this.phase==='enemy_windup'){
      const e=this.currentTarget;
      if(!e||e.isDead){if(e?.active)e.clearTelegraph();this._setPhase('enemy_recovery',150);}
      else{e.telegraph(this.currentAction,Combat.clamp(1-this.phaseMs/this.currentAction.duration,0,1));if(this.phaseMs<=0)this._resolveEnemyAction();}
    }else if(this.phase==='projectiles' && !this._hasThreats())this._setPhase('enemy_recovery',350);
    else if(this.phase==='enemy_recovery' && this.phaseMs<=0)this._safePoint(()=>this._setPhase('advance'));
    else if(this.phase==='settle' && !this._hasThreats() && !this.effects.length){const next=this.afterEffects||(()=>this._setPhase('advance'));this.afterEffects=null;this._safePoint(next);}
  }
  _drawRain(){
    this.rain.clear();if(this.registry.get('reducedMotion'))return;
    this.rain.lineStyle(1,0x85bbd0,0.13);for(let i=0;i<55;i++){const x=(i*149+this.simTime*0.04)%1300,y=(i*83+this.simTime*0.45)%590;this.rain.lineBetween(x,y,x-4,y+13);}
  }
  _updateUI(){
    if(!this.player?.active)return;
    this.hpBar.width=266*this.player.hp/this.player.maxHp;this.hpText.setText(Math.ceil(this.player.hp)+' / '+this.player.maxHp);
    this.rageBar.width=266*Math.min(1,this.player.rage/100);this.ultBar.width=266*this.player.ult/100;
    this.resourceText.setText(this.cardChoices>=GAME_DATA.BALANCE.maxCardChoices?'МОДУЛИ 12 / 12  ·  УЛЬТА '+Math.floor(this.player.ult)+'%':'ЯРОСТЬ '+Math.floor(this.player.rage)+'  /  УЛЬТА '+Math.floor(this.player.ult)+'%');
    this.waveText.setText((this.endless?'БЕСКОНЕЧНЫЙ РЕЖИМ':this.levelData.tag)+'   ·   '+this.waveNumber+(this.endless?'':' / '+GAME_DATA.BALANCE.finalWave));
    this.waveDots.forEach((o,i)=>o.alpha=i<this.waveNumber?1:0);
    this.credsText.setText('+'+this.runCreds+' CR');this.killText.setText('ЦЕЛЕЙ УСТРАНЕНО: '+this.kills);
    const boss=this.enemies.find(e=>e.isBoss&&!e.isDead);this.bossHud.visible=!!boss;if(boss)this.bossHp.width=556*boss.hp/boss.maxHp;
    const windup=this.phase==='enemy_windup'&&this.currentTarget&&!this.currentTarget.isDead&&!this.modalType;
    this.intentText.visible=this.intentBg.visible=this.intentBar.visible=!!windup;
    if(windup){const a=this.currentAction,p=Combat.clamp(1-this.phaseMs/a.duration,0,1);this.intentText.setText(a.label+'  /  ПАРИРУЙ ПЕРЕД ПОПАДАНИЕМ').setColor(UI.hex(a.color));this.intentBar.width=256*p;this.intentBar.fillColor=a.color;}
    const e=this.currentTarget;this.targetRing.visible=!!(e?.active&&!e.isDead&&!this.modalType);if(this.targetRing.visible)this.targetRing.setPosition(e.x,e.y+(e.isBoss?136:92));
    const values={parry:this.parryCd,q:this.qCd,w:this.wCd,inject:this.injectCd,ult:this.player.ult>=100?0:1};
    for(const [key,o] of Object.entries(this.skillButtons)){
      const cd=values[key],ready=cd<=0 && !this.modalType && this.gameState==='playing' && (key!=='inject'||(this.injectors>0&&this.player.hp<this.player.maxHp));
      o.b.alpha=ready?1:0.52;o.cdBar.width=166*(key==='ult'?this.player.ult/100:key==='parry'?1-cd/800:key==='q'?1-cd/this.player.charData.qCd:key==='w'?1-cd/this.player.charData.wCd:1-cd/10000);
      o.status.setText(key==='ult'?'E  /  '+Math.floor(this.player.ult)+'%':key==='inject'?'F  /  ×'+this.injectors+(cd>0?'  ·  '+(cd/1000).toFixed(1)+' с':''):o.hotkey+(cd>0?'  /  '+(cd/1000).toFixed(1)+' с':''));
    }
  }
  _canAct(){return this.gameState==='playing'&&!this.modalType&&!this.player.isDead;}
  _tryParry(){
    if(!this._canAct()||this.parryCd>0)return false;
    SFX.init();MusicSystem.start();this.parryCd=GAME_DATA.BALANCE.parryCooldown;
    this.player.parryMs=GAME_DATA.BALANCE.parryWindow;
    this.player.parryAura.visible=true;this.burst(this.player.x+25,this.player.y-35,0x5de4ef,0.5);
    for(const p of this._allProjectiles())if(Math.hypot(p.x-this.player.x,p.y-(this.player.y-38))<85)p.parry();return true;
  }
  onParry(source,projectile){
    this.player.addRage(10);this.player.addUlt(GAME_DATA.BALANCE.ultPerParry);
    if(this.player.charKey==='geralt')this.player.heal(this.player.maxHp*0.03);
    if(source&&!source.isDead&&!source.isBoss)source.isStunned=true;
    if(projectile?.options.barrage){const b=projectile.options.barrage;b.parried++;if(b.parried===b.total&&!source.isDead){source.isStunned=true;this.player.addRage(25);this.showFloatingText(source.x,source.y-190,'ПЕРЕГРУЗКА','#72e2b1');}}
    this.showFloatingText(this.player.x,this.player.y-145,'ПАРИРОВАНИЕ','#5de4ef');this.burst(this.player.x+45,this.player.y-40,0x5de4ef);this.triggerHitStop(80);SFX.play('parry');
  }
  _queue(ms,fn){this.effects.push({ms,fn});}
  _skillHit(target,multiplier,options={}){
    if(!target||target.isDead)return;const stats=this.player.getAttackStats();if(!options.crit)stats.crit=0;
    target.takeDamage(Combat.damage(stats,target.stats,{multiplier,ignoreArmor:options.ignoreArmor}),this);
  }
  _useSkillQ(){
    if(!this._canAct()||this.qCd>0)return false;
    const targets=this.enemies.filter(e=>!e.isDead&&this.canDamageTarget(e)&&Math.abs(e.x-this.player.x)<=650);if(!targets.length)return false;
    this.qCd=this.player.charData.qCd;this.player.castMs=230;SFX.play('skill');
    if(this.player.charKey==='geralt'){this.burst(this.player.x+180,this.player.y-35,0xffa46d,2.5);targets.forEach(e=>this._skillHit(e,1.5));}
    else if(this.player.charKey==='guts'){this.slash(targets[0].x,targets[0].y-25,0xff637d,2);this._skillHit(targets[0],2);this.feedback(100,0.002);}
    else{const target=targets[0];for(let i=0;i<3;i++)this._queue(i*110,()=>{if(!target.isDead){this.slash(target.x,target.y-30,0xd5c3ff,0.7);this._skillHit(target,0.8,{crit:true});}});}
    return true;
  }
  _useSkillW(){
    if(!this._canAct()||this.wCd>0)return false;
    if(this.player.charKey==='geralt'&&this.player.hasQuen)return false;
    this.wCd=this.player.charData.wCd;this.player.castMs=250;SFX.play('skill');
    if(this.player.charKey==='geralt'){this.player.hasQuen=true;this.player.quenAura.visible=true;}
    else if(this.player.charKey==='guts'){this.player.berserkMs=5000;this.showFloatingText(this.player.x,this.player.y-130,'БЕРСЕРК · 5 СЕК','#ff637d');}
    else{this.player.invisibleMs=2000;this.player.visual.alpha=0.3;this.showFloatingText(this.player.x,this.player.y-130,'ИНВИЗ · 2 СЕК','#d5c3ff');}
    return true;
  }
  _tryUlt(){
    if(!this._canAct()||this.player.ult<100||!this._target()||!this.canDamageTarget(this._target()))return false;
    this.player.ult=0;this.player.castMs=300;SFX.play('ult');this.feedback(200,0.004);const target=this._target();
    if(this.player.charKey==='geralt')for(let i=0;i<3;i++)this._queue(i*180,()=>{this.burst(this.player.x+190,this.player.y-30,0x5de4ef,3);this.enemies.filter(e=>this.canDamageTarget(e)).forEach(e=>this._skillHit(e,1.5));});
    else if(this.player.charKey==='guts'){this.tweens.add({targets:this.player.visual,x:{from:0,to:Math.min(80,Math.max(0,target.x-this.player.x-100))},duration:100,yoyo:true});this.slash(target.x,target.y-40,0xff637d,3);target.isStunned=true;this._skillHit(target,5);}
    else{this.player.x=target.x-GAME_DATA.BALANCE.attackRange;this.burst(this.player.x,this.player.y-25,0xd5c3ff);this.slash(target.x,target.y-40,0xd5c3ff,2);this._skillHit(target,4,{ignoreArmor:true});}
    for(const p of this._allProjectiles())p.parry(false);return true;
  }
  _useInjector(){
    if(!this._canAct()||this.injectCd>0||this.injectors<=0||this.player.hp>=this.player.maxHp)return false;
    this.injectors--;this.injectCd=GAME_DATA.BALANCE.injectorCd;const hp=this.player.heal(this.player.maxHp*0.3);
    this.showFloatingText(this.player.x,this.player.y-125,'+'+Math.round(hp)+' HP','#72e2b1');SFX.play('heal');return true;
  }
  onEnemyKilled(enemy){
    this.kills++;this.player.addRage(enemy.data_.rageReward);this.registry.set('totalKills',this.registry.get('totalKills')+1);
    this.pendingShots=this.pendingShots.filter(s=>s.source!==enemy);this._earn(enemy.isBoss?150:GAME_DATA.BALANCE.credsPerKill);
  }
  _earn(amount){const reward=Combat.reward(amount,this.rewardMult,this.rewardRemainder);this.rewardRemainder=reward.remainder;this.runCreds+=reward.earned;SaveSystem.credit(this.registry,reward.earned);}
  _finishWave(){
    if(this.waveSettled||this.gameState!=='playing')return;
    this.waveSettled=true;this._earn(GAME_DATA.BALANCE.credsPerWave);
    this.registry.set('bestWave',Math.max(this.registry.get('bestWave'),this.waveNumber));SaveSystem.save(this.registry);
    if(this.waveSpec.final){this._showResult(true);return;}this._showRestRoom();
  }
  _openModal(type,title,subtitle){
    if(this.modal)this.modal.destroy();
    this.modalType=type;this.choiceActions=[];this.tweens.pauseAll();
    this.modal=this.add.container(0,0).setName('modal').setScrollFactor(0).setDepth(1000);
    const shade=this.add.rectangle(640,360,1280,720,0x030916,0.94).setScrollFactor(0).setInteractive();shade.on('pointerdown',(p,x,y,e)=>e.stopPropagation());
    this.modal.add([shade,UI.text(this,640,150,title,32,'#e7f2fa',{fontStyle:'bold'}).setOrigin(0.5),UI.text(this,640,197,subtitle,15,'#8dacc2',{align:'center',wordWrap:{width:1000}}).setOrigin(0.5)]);
    this._updateUI();return this.modal;
  }
  _closeModal(){
    this.modal?.destroy();this.modal=null;this.modalType=null;this.choiceActions=[];this.isChoosingCard=false;this.isResting=false;this.isPaused=false;
    this.tweens.resumeAll();this.tweens.timeScale=1;this.hitStopMs=0;
  }
  _choiceCards(options,onChoose){
    let chosen=false;
    options.forEach((o,i)=>{
      const x=330+i*310,c=this.add.container(x,385),bg=UI.panel(this,0,0,286,252,o.color);
      c.add([bg,UI.text(this,-116,-100,'0'+(i+1)+'  /  ВЫБОР',10,UI.hex(o.color)),UI.text(this,0,-90,o.title,20,'#e7f2fa',{fontStyle:'bold'}).setOrigin(0.5),UI.text(this,0,35,o.desc,14,'#a5bfd0',{align:'center',wordWrap:{width:242},lineSpacing:7}).setOrigin(0.5)]);
      c.add(Art.icon(this,0,-28,o.stat||(/МЕД/.test(o.title)?'inject':/ТАЙНИК/.test(o.title)?'credits':'parry'),70));
      const choose=()=>{if(chosen||o.disabled)return;chosen=true;onChoose(o);};
      c.add(UI.button(this,0,88,238,40,o.disabled?'НЕ ТРЕБУЕТСЯ':'ВЫБРАТЬ  ['+(i+1)+']',choose,{color:o.color,disabled:o.disabled,size:12}));
      this.choiceActions[i]=choose;this.modal.add(c);
    });
    this.modal.add(UI.text(this,640,570,'Игра приостановлена. Можно выбрать мышью или клавишами 1 / 2 / 3.',13,'#668396').setOrigin(0.5));
  }
  _showCardSelection(resume=()=>this._setPhase('advance')){
    if(this.cardChoices>=GAME_DATA.BALANCE.maxCardChoices){resume();return;}
    SFX.play('card');this.isChoosingCard=true;this._openModal('card','НЕЙРОМОДУЛЬ ПОЛУЧЕН','Уровень '+this.level+' → '+(this.level+1)+'  /  Усиление действует до конца забега.');
    const cards=Phaser.Utils.Array.Shuffle([...Combat.eligibleCards(this.player,this.injectors)]).slice(0,3);
    this._choiceCards(cards,c=>{this._applyCard(c);this.player.rage=Math.max(0,this.player.rage-100);this.level++;this.cardChoices++;this._closeModal();resume();});
  }
  _applyCard(card){
    const s=this.player.stats;
    if(card.stat==='hp'){this.player.maxHp+=card.value;s.hp=this.player.maxHp;this.player.heal(card.value);}
    else if(card.stat==='injector'){this.injectors=Math.min(5,this.injectors+1);this.player.heal(this.player.maxHp*0.15);}
    else if(card.stat==='parryBonus')this.player.parryBonus=Math.min(200,this.player.parryBonus+card.value);
    else if(card.stat==='crit')s.crit=Math.min(1,s.crit+card.value);
    else if(card.stat==='lifesteal')s.lifesteal=Math.min(0.4,s.lifesteal+card.value);
    else s[card.stat]=(s[card.stat]||0)+card.value;
  }
  _showRestRoom(){
    this.isResting=true;this._openModal('rest','ПЕРЕДЫШКА','Волна '+this.waveNumber+' завершена. Выбери один ресурс перед следующим сектором.');
    const options=[{title:'МЕДСТАНЦИЯ',desc:'Восстановить 30% HP',color:0x72e2b1,disabled:this.player.hp>=this.player.maxHp,action:()=>this.player.heal(this.player.maxHp*0.3)},
      {title:'СТИМУЛЯТОР',desc:'+50 ярости\nБыстрее получить нейромодуль',color:0x5de4ef,action:()=>this.player.addRage(50)},
      {title:'ТАЙНИК',desc:'+100 кредитов\nДля постоянных имплантов',color:0xffcf85,action:()=>this._earn(100)}];
    this._choiceCards(options,o=>{o.action();this._closeModal();if(this.player.rage>=100&&this.cardChoices<GAME_DATA.BALANCE.maxCardChoices)this._showCardSelection(()=>this._startNextWave());else this._startNextWave();});
  }
  togglePause(){
    if(this.gameState!=='playing')return;
    if(this.modalType==='pause'){this._closeModal();return;}if(this.modalType)return;
    this.isPaused=true;this._openModal('pause','ПАУЗА','Движение и атаки выполняются автоматически. Защита и способности — за тобой.');
    this.modal.add(UI.text(this,640,301,'ЛКМ / ПРОБЕЛ  —  парирование в момент попадания\nQ  —  атака навыком     W  —  защита / усиление\nE  —  ульта при 100% заряда     F  —  восстановить 30% HP',19,'#b4cad8',{align:'center',lineSpacing:18}).setOrigin(0.5));
    this.modal.add(UI.button(this,640,445,320,54,'ПРОДОЛЖИТЬ  /  ESC',()=>this.togglePause(),{primary:true}));
    this.modal.add(UI.button(this,640,522,320,46,'В УБЕЖИЩЕ',()=>this.returnToHub(),{color:0x668396}));
    this.modal.add(UI.text(this,640,584,'Все заработанные кредиты уже сохранены.',13,'#72e2b1').setOrigin(0.5));
  }
  gameOver(){if(this.gameState==='playing')this._showResult(false);}
  _showResult(won){
    if(this.gameState!=='playing')return;this.gameState=won?'victory':'gameover';this.effects=[];this.pendingShots=[];
    for(const p of this._allProjectiles())p.destroy();for(const e of this.enemies)if(e.active)e.clearTelegraph();
    if(won){this.registry.set('wins',this.registry.get('wins')+1);const done=this.registry.get('completedLevels')||[];if(!done.includes(this.levelData.id))this.registry.set('completedLevels',[...done,this.levelData.id]);SaveSystem.save(this.registry);SFX.play('victory');}else SFX.play('death');
    this._openModal('result',won?'КОНТРАКТ ВЫПОЛНЕН':'СИСТЕМА ОТКЛЮЧЕНА',won?'Путь через Неоград открыт. Наёмник возвращается в убежище.':(this.lastHit?'Убийца: '+this.lastHit.source+' · Последний урон: '+this.lastHit.amount+' HP. ':'')+'Импланты и кредиты сохранены.');
    this.modal.add(UI.text(this,640,290,'+'+this.runCreds+' CR',45,'#ffcf85',{fontStyle:'bold'}).setOrigin(0.5));
    this.modal.add(UI.text(this,640,359,'ВОЛНА '+this.waveNumber+'   /   ЦЕЛЕЙ '+this.kills+'   /   УРОВЕНЬ '+this.level,15,'#8dacc2').setOrigin(0.5));
    this.modal.add(UI.button(this,640,425,340,52,'В УБЕЖИЩЕ  /  ПРОБЕЛ',()=>this.returnToHub(),{primary:true}));
    if(won)this.modal.add(UI.button(this,640,495,340,48,'ВЫБРАТЬ СЕКТОР',()=>{this._closeModal();this.scene.start('Levels');},{color:0x60e9f5,size:13}));
    if(won)this.modal.add(UI.button(this,640,563,340,44,'ПРОДОЛЖИТЬ БЕЗ ЛИМИТА',()=>{this._closeModal();this.gameState='playing';this.endless=true;this.player.heal(this.player.maxHp*0.4);this._startNextWave();},{color:0xffcf85,size:13}));
  }
  returnToHub(){if(this.returning)return;this.returning=true;SaveSystem.save(this.registry);if(this.modal)this._closeModal();this.scene.start('Hub');}
  canDamageTarget(entity){const c=this.cameras.main;return entity.x>=c.scrollX&&entity.x<=c.scrollX+c.width&&entity.y>=c.scrollY&&entity.y<=c.scrollY+c.height;}
  calcDamage(a,d){return Combat.damage(a,d);}
  triggerHitStop(ms){if(!this.registry.get('reducedMotion'))this.hitStopMs=Math.max(this.hitStopMs,Math.min(ms,120));}
  feedback(ms,intensity){if(!this.registry.get('reducedMotion'))this.cameras.main.shake(ms,intensity);}
  showFloatingText(x,y,text,color){
    const t=UI.text(this,x,y,text,19,color,{fontStyle:'bold',stroke:'#080e1a',strokeThickness:4}).setOrigin(0.5).setDepth(100);
    this.tweens.add({targets:t,y:y-46,alpha:0,duration:750,ease:'Cubic.easeOut',onComplete:()=>t.destroy()});
  }
  burst(x,y,color,scale=1){
    const row=color===0xffa46d?1:color===0xd5c3ff?2:color===0xff637d?3:0;
    Art.fx(this,x,y,row,74*scale);
  }
  slash(x,y,color,scale=1){Art.fx(this,x,y,color===0xd5c3ff?2:color===0xff637d?3:0,85*scale);}
}
