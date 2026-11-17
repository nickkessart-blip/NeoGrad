'use strict';
class HubScene extends Phaser.Scene {
  constructor(){super('Hub');}
  create(data={}){
    MusicSystem.setMode('hub');this.heroCards=[];
    this.currentTabKey='chars';this.bgMid=UI.backdrop(this);this.contentContainer=this.add.container(0,0);
    this.add.rectangle(640,45,1280,90,0x080f1c,0.94);
    UI.text(this,32,20,'RIFTBLADE: ZERO',23,'#e7f2fa',{fontStyle:'bold',letterSpacing:6});
    UI.text(this,34,57,'Н Е О Г Р А Д  /  2 1 8 4',10,'#5de4ef');
    UI.text(this,304,28,'УБЕЖИЩЕ / КОРПОРАЦИЯ «МИРАЖ»',12,'#8dacc2');
    this.creditsText=UI.text(this,1248,25,'',22,'#ffcf85',{fontStyle:'bold'}).setOrigin(1,0);this.updateCredsUI();
    UI.text(this,1248,57,'КРЕДИТЫ',10,'#8dacc2').setOrigin(1,0);
    UI.panel(this,148,339,232,450);
    UI.text(this,54,137,'СИСТЕМА В СЕТИ',11,'#72e2b1');
    this.tabButtons={};
    [['chars','НАЁМНИКИ'],['stats','ИМПЛАНТЫ'],['skills','СПОСОБНОСТИ'],['terminal','ТЕРМИНАЛ'],['settings','НАСТРОЙКИ']].forEach(([key,title],i)=>{
      const b=UI.button(this,148,190+i*51,196,43,title,()=>this.switchTab(key),{size:14});this.tabButtons[key]=b;
    });
    UI.text(this,54,468,'ЛУЧШАЯ ВОЛНА',10,'#8dacc2');UI.text(this,54,488,String(this.registry.get('bestWave')).padStart(2,'0'),28,'#e7f2fa');
    UI.text(this,180,468,'ПОБЕДЫ',10,'#8dacc2');UI.text(this,180,488,this.registry.get('wins'),28,'#e7f2fa');
    UI.text(this,54,541,'v'+GAME_DATA.VERSION+'  /  ЛОКАЛЬНЫЙ КЛИЕНТ',9,'#668396');
    this.add.rectangle(640,647,1280,146,0x080f1c,0.95).setDepth(-1);
    UI.text(this,32,601,'КОНТРАКТ 01  /  ПРОРЫВ ЧЕРЕЗ НЕОГРАД',12,'#5de4ef');
    UI.text(this,32,630,'Десять волн. Один путь к серверу «Миража».',20,'#e7f2fa');
    UI.text(this,32,664,'Атаки и движение — автоматически. Твой выбор: момент защиты и способности.',13,'#8dacc2');
    UI.button(this,1122,645,250,62,'ВЫБРАТЬ СЕКТОР  →',()=>this.startRun(),{primary:true,size:16});
    this._onKey=e=>{if(e.repeat)return;if(e.code==='Enter')this.startRun();if(e.code==='Escape')this.scene.start('Menu');};this.input.keyboard.on('keydown',this._onKey);
    this.events.once('shutdown',()=>this.input.keyboard.off('keydown',this._onKey));
    this.input.on('pointerdown',()=>{SFX.init();MusicSystem.start();});this.switchTab(data.tab||'chars');
    UI.button(this,920,44,156,34,'ГЛАВНОЕ МЕНЮ',()=>this.scene.start('Menu'),{size:10,color:0x4b728f});
  }
  startRun(){SFX.init();MusicSystem.start();this.scene.start('Levels');}
  updateCredsUI(){this.creditsText.setText(this.registry.get('creds').toLocaleString('ru-RU')+' CR');}
  addContent(...objects){this.contentContainer.add(objects);return objects[0];}
  switchTab(key){
    this.currentTabKey=key;this.heroCards=[];this.contentContainer.removeAll(true);
    for(const [k,b] of Object.entries(this.tabButtons))b.bg.setStrokeStyle(1,k===key?0x5de4ef:0x263b50);
    const titles={chars:'Выбери своего наёмника',stats:'Постоянное усиление',skills:'Боевой протокол',settings:'Настрой свой терминал',terminal:'Канал Фиксера'};
    this.addContent(UI.text(this,304,119,titles[key],26,'#e7f2fa',{fontStyle:'bold'}));
    if(key==='chars')this.renderCharsTab();else if(key==='stats')this.renderStatsTab();else if(key==='skills')this.renderSkillsTab();else if(key==='terminal')this.renderTerminalTab();else this.renderSettingsTab();
  }
  renderCharsTab(){
    this.addContent(UI.text(this,304,159,'Три стиля боя. Общие импланты. Разные решения.',14,'#8dacc2'));
    Object.values(GAME_DATA.CHARACTERS).forEach((d,i)=>{
      const x=450+i*322,selected=this.registry.get('selectedChar')===d.id;
      const bg=UI.panel(this,x,378,294,360,selected?d.color:0x263b50).setInteractive({useHandCursor:true});
      bg.on('pointerdown',(p,lx,ly,event)=>{event.stopPropagation();if(this.registry.get('selectedChar')===d.id)return;this.registry.set('selectedChar',d.id);SaveSystem.save(this.registry);this.switchTab('chars');SFX.play('ui');});
      const halo=this.add.ellipse(x,409,176,15,d.color,0.1);
      const portrait=Art.actor(this,x,417,d.id,218);this.heroCards.push(portrait);
      this.addContent(bg,halo,portrait,UI.text(this,x-122,216,'0'+(i+1),11,UI.hex(d.color)),
        UI.text(this,x,433,d.name,20,'#edf5fc',{fontStyle:'bold'}).setOrigin(0.5),
        UI.text(this,x,458,d.role,10,UI.hex(d.color)).setOrigin(0.5),
        UI.text(this,x,482,'HP '+(d.stats.hp+this.registry.get('hpLevel')*20)+'     АТК '+(d.stats.attack+this.registry.get('atkLevel')*4)+'     КРИТ '+Math.round(d.stats.crit*100)+'%',12,'#b3c9d8').setOrigin(0.5),
        UI.text(this,x,517,d.passive,12,'#a7bfd1',{align:'center',wordWrap:{width:253},lineSpacing:3}).setOrigin(0.5),
        UI.text(this,x,548,selected?'●  ВЫБРАН':'ВЫБРАТЬ НАЁМНИКА',10,selected?'#79e6b9':'#8faec4',{fontStyle:'bold'}).setOrigin(0.5));
    });
  }
  renderStatsTab(){
    this.addContent(UI.text(this,304,159,'Импланты сохраняются между забегами и действуют на всех героев.',14,'#8dacc2'));
    Object.entries(GAME_DATA.UPGRADES).forEach(([key,u],i)=>{
      const y=246+i*123,l=this.registry.get(key),cost=u.baseCost+l*u.step,max=Number.isFinite(u.max)&&l>=u.max;
      this.addContent(UI.panel(this,776,y,944,106),UI.text(this,328,y-34,u.title,18,'#e7f2fa',{fontStyle:'bold'}),
        UI.text(this,328,y-6,u.desc,14,'#8dacc2'),UI.text(this,328,y+21,'УРОВЕНЬ '+l+(Number.isFinite(u.max)?' / '+u.max:''),11,'#5de4ef'));
      const b=UI.button(this,1117,y,208,48,max?'МАКСИМУМ':cost+' CR  /  КУПИТЬ',()=>{if(SaveSystem.buy(this.registry,key)){this.updateCredsUI();this.switchTab('stats');SFX.play('ui');}},{disabled:max||this.registry.get('creds')<cost,size:13});this.addContent(b);
    });
  }
  renderSkillsTab(){
    const d=GAME_DATA.CHARACTERS[this.registry.get('selectedChar')];
    this.addContent(UI.text(this,304,159,d.name+'  /  '+d.passive,14,UI.hex(d.color),{wordWrap:{width:930}}));
    [['q','Q',d.qCd/1000+' с'],['w','W',d.wCd/1000+' с'],['ult','E','100 заряда']].forEach(([k,hotkey,cd],i)=>{
      const y=253+i*118;
      this.addContent(UI.panel(this,776,y,944,102),UI.text(this,332,y-17,hotkey,29,UI.hex(d.color),{fontStyle:'bold'}),
        UI.text(this,399,y-30,d.skills[k],17,'#e7f2fa',{fontStyle:'bold'}),UI.text(this,399,y,d.descriptions[k],14,'#8dacc2',{wordWrap:{width:650}}),
        UI.text(this,1223,y-30,cd,12,'#ffcf85').setOrigin(1,0));
    });
    this.addContent(UI.text(this,304,552,'ЛКМ / ПРОБЕЛ — парирование    F — лечение    ESC — пауза',13,'#8dacc2'));
  }
  renderTerminalTab(){
    const d=GAME_DATA.CHARACTERS[this.registry.get('selectedChar')],lore=GAME_DATA.LORE;
    this.addContent(UI.text(this,304,159,lore.setting,14,'#8dacc2',{wordWrap:{width:925}}));
    this.addContent(UI.panel(this,776,274,944,130),UI.text(this,328,225,'МИРАЖ / ЗАДАНИЕ',11,'#5de4ef'),UI.text(this,328,256,lore.objective,19,'#e7f2fa',{wordWrap:{width:880}}));
    const firstRun=this.registry.get('runs')>0;
    this.addContent(UI.panel(this,776,406,944,106),UI.text(this,328,370,'ФИКСЕР / ЗАЩИЩЁННЫЙ КАНАЛ',11,'#ffcf85'),UI.text(this,328,398,firstRun?lore.fixer:'Канал откроется после первого забега.',16,'#b4cad8',{wordWrap:{width:880}}));
    this.addContent(UI.text(this,328,486,d.name.toUpperCase(),11,UI.hex(d.color)),UI.text(this,328,514,lore.heroes[d.id],15,'#b4cad8',{wordWrap:{width:880},lineSpacing:4}));
  }
  renderSettingsTab(){
    this.addContent(UI.text(this,304,159,'Параметры сохраняются автоматически.',14,'#8dacc2'));
    [['music','МУЗЫКА'],['sfx','ЗВУКИ БОЯ'],['reducedMotion','СНИЗИТЬ ВСПЫШКИ И ТРЯСКУ']].forEach(([key,label],i)=>{
      const y=235+i*78,value=this.registry.get(key);
      this.addContent(UI.panel(this,776,y,944,66),UI.text(this,328,y-10,label,16,'#e7f2fa'),
        UI.button(this,1137,y,170,40,value?'ВКЛЮЧЕНО':'ВЫКЛЮЧЕНО',()=>{this.registry.set(key,!value);SaveSystem.save(this.registry);SFX.enabled=this.registry.get('sfx');MusicSystem.setEnabled(this.registry.get('music'));this.switchTab('settings');},{color:value?0x72e2b1:0x668396,size:12}));
    });
    for(const [key,y] of [['musicVolume',235],['sfxVolume',313]])this.addContent(UI.slider(this,895,y,145,this.registry.get(key),value=>{this.registry.set(key,value);SaveSystem.save(this.registry);MusicSystem.current?.setVolume(MusicSystem.volume());}));
    this.addContent(UI.text(this,304,484,'Кредиты начисляются сразу. После закрытия игры они останутся.',14,'#8dacc2'),
      UI.text(this,304,511,'Текущий бой начинается заново; импланты и выбор героя сохраняются.',14,'#8dacc2'),
      UI.text(this,304,541,SaveSystem.available?'● Сохранение доступно':'● Браузер запретил сохранение: прогресс доступен до закрытия вкладки',12,SaveSystem.available?'#72e2b1':'#ffcf85'));
  }
  update(time){if(!this.registry.get('reducedMotion'))for(const p of this.heroCards||[])if(p.active)p.setFrame(Art.frame('idle',time));}
}
