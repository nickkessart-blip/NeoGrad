'use strict';
const Shell={
 root:null,token:0,
 download(name,text,type='application/json'){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},
 startBattle(scene,data={}){if(scene._launching)return;scene._launching=true;scene.events.once('shutdown',()=>scene._launching=false);SFX.init();MusicSystem.start();scene.scene.start('Assets',{payload:data});},
 el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;},
 init(scene,mode='menu'){
  this.root=document.getElementById('shell');this.root.replaceChildren();this.root.scrollTop=0;this.root.scrollLeft=0;this.root.className=mode;document.body.dataset.mode=mode;document.body.dataset.screen=scene.sys.settings.key;
  this.owner=scene;this.token++;if(!scene._shellBound){scene._shellBound=true;scene.events.once('shutdown',()=>{scene._shellBound=false;if(this.owner===scene){this.root.replaceChildren();this.root.className='';document.body.dataset.mode='';}});}return this.root;
 },
 button(label,fn,cls='',disabled=false){const b=this.el('button',cls,label);b.type='button';b.disabled=disabled;b.addEventListener('click',e=>{if(b._instant&&e.detail>0)return;SFX.init();MusicSystem.start();SFX.play('ui');fn();});return b;},
 paragraph(parent,text,cls='muted'){const p=this.el('p',cls,text);parent.append(p);return p;},
 heading(parent,text,level=2){const h=this.el('h'+level,'',text);parent.append(h);return h;},
 view(scene,kicker,title,subtitle){this.init(scene);const wrap=this.el('main','screen'),head=this.el('header','page-head');this.paragraph(head,kicker,'eyebrow');this.heading(head,title,1);if(subtitle)this.paragraph(head,subtitle);wrap.append(head);this.root.append(wrap);this.root.scrollTop=0;return wrap;},
 card(parent,title,desc,cls='card'){const c=this.el('section',cls);this.heading(c,title,3);if(desc)this.paragraph(c,desc);parent.append(c);return c;},
 focus(parent=this.root){requestAnimationFrame(()=>parent.querySelector('button:not(:disabled),input,select')?.focus({preventScroll:true}));},
 modal(scene,title,subtitle,options=[],foot=[]){
  document.getElementById('modal')?.remove();const shade=this.el('div','modal-shade');shade.id='modal';shade.setAttribute('role','presentation');
  const dialog=this.el('section','dialog');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',title);
  this.heading(dialog,title,2);if(subtitle)this.paragraph(dialog,subtitle,'modal-subtitle');const grid=this.el('div','choice-grid');
  options.forEach((o,i)=>{const c=this.el('article','choice-card');this.paragraph(c,'0'+(i+1)+(o.tag?' / '+o.tag:''),'eyebrow');this.heading(c,o.title,3);this.paragraph(c,o.desc,'choice-description');if(o.detail)this.paragraph(c,o.detail,'hint');c.append(this.button(o.disabled?(o.disabledReason||'Недоступно'):(o.button||'ВЫБРАТЬ ['+(i+1)+']'),o.action,'primary',!!o.disabled));grid.append(c);});
  dialog.append(grid);for(const f of foot)if(typeof f==='string')this.paragraph(dialog,f,'hint');else dialog.append(f);
  shade.append(dialog);this.root.append(shade);scene.modal=shade;this.focus(dialog);
  // Native focus trap. Escape stays owned by Battle; Tab always navigates the open dialog.
  shade.addEventListener('keydown',e=>{if(e.code!=='Tab')return;const list=[...dialog.querySelectorAll('button:not(:disabled),input,select,a[href]')];const i=list.indexOf(document.activeElement);if(!list.length)return;if(e.shiftKey&&i<=0){e.preventDefault();list.at(-1).focus();}else if(!e.shiftKey&&i===list.length-1){e.preventDefault();list[0].focus();}});
  return shade;
 },
 closeModal(){document.getElementById('modal')?.remove();},
 label(code){return ({Space:'ПРОБЕЛ',Tab:'TAB',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'})[code]||code?.replace('Key','').replace('Digit','')||'';},
 battle(scene){
  this.init(scene,'battle');const head=this.el('header','battle-head'),name=this.el('div','battle-name',scene.player.charData.name),meterBox=this.el('div','meters');
  this.hud={};head.append(name,meterBox);const observer=new ResizeObserver(()=>this.root.style.setProperty('--hud-height',head.offsetHeight+'px'));observer.observe(head);scene.events.once('shutdown',()=>observer.disconnect());
  for(const [key,label]of [['hp','HP'],['rage','RAGE'],['ult','УЛЬТА']]){const wrap=this.el('div','meter '+key),bar=this.el('progress');bar.max=100;const text=this.el('span','',label);wrap.append(bar,text);meterBox.append(wrap);this.hud[key]={bar,text};}
  this.hud.stage=this.el('div','battle-stage');this.hud.stats=this.el('div','battle-stats');this.hud.status=this.el('div','battle-status');this.hud.intent=this.el('div','battle-intent');this.hud.intentLabel=this.el('span');this.hud.intentProgress=this.el('progress');this.hud.intentProgress.max=1;this.hud.intent.append(this.hud.intentLabel,this.hud.intentProgress);this.hud.notice=this.el('div','battle-notice');this.hud.target=this.el('div','battle-target');
  head.append(this.hud.stage,this.hud.stats,this.hud.target,this.hud.status,this.button('ПАУЗА',()=>scene.togglePause(),'quiet'));this.root.append(head,this.hud.intent,this.hud.notice);
  const controls=this.el('nav','battle-controls');controls.setAttribute('aria-label','Боевые действия');this.hud.buttons={};
  for(const [key,title,fn]of [['parry','ПАРИРОВАНИЕ',()=>scene._tryParry()],['q',scene.player.charData.skills.q,()=>scene._useSkillQ()],['w',scene.player.charData.skills.w,()=>scene._useSkillW()],['inject','ИНЪЕКТОР',()=>scene._useInjector()],['ult',scene.player.charData.skills.ult,()=>scene._tryUlt()]]){const b=this.button('',fn,key==='parry'?'parry-control':''),label=this.el('strong','',title),value=this.el('span',''),icon=this.el('img','skill-icon');icon.src='assets/v3/ui/'+(key==='parry'||key==='inject'?key:scene.player.charKey+'_'+key)+'.svg';icon.alt='';b.append(icon,label,value);b._instant=true;b.addEventListener('pointerdown',e=>{if(b.disabled||e.button!==0)return;e.preventDefault();b.focus({preventScroll:true});SFX.init();MusicSystem.start();fn();});controls.append(b);this.hud.buttons[key]={b,value};}
  this.root.append(controls);this.hud.helper=this.el('p','battle-helper','Движение и атаки — автоматически. Пауза: Esc.');this.root.append(this.hud.helper);
 },
 updateBattle(s){
  const h=this.hud,p=s.player;if(!h||!p)return;
  h.hp.bar.value=100*p.hp/p.maxHp;h.hp.text.textContent='HP '+Math.ceil(p.hp)+' / '+p.maxHp;
  h.rage.bar.value=Math.min(100,p.rage);h.rage.text.textContent=(window.innerWidth<1000?'':'МОДУЛИ ')+s.cardChoices+'/12 · '+Math.floor(p.rage)+' R';h.ult.bar.value=p.ult;h.ult.text.textContent='УЛЬТА '+Math.floor(p.ult)+'%';
  h.stage.textContent=(s.training?'ТРЕНИРОВКА':s.endless?'ИСПЫТАНИЕ · ЦИКЛ '+s.waveSpec?.cycle:s.levelData.tag)+' · '+s.waveNumber+(s.endless?'':' / '+s.levelData.finalWave);
  h.stats.textContent='+'+s.runCreds+' CR · '+s.kills+' целей';const foe=s.currentTarget;if(foe?.isBoss&&!foe.isDead){if(!h.target.firstChild){h.target.append(this.el('span'),this.el('progress'));}h.target.firstChild.textContent=foe.data_.name+' · '+Math.ceil(foe.hp)+' / '+foe.maxHp;h.target.lastChild.max=foe.maxHp;h.target.lastChild.value=foe.hp;}else h.target.replaceChildren();
  const states=[];if(p.hasQuen)states.push('Квен: 1 удар');if(p.berserkMs)states.push('Берсерк '+(p.berserkMs/1000).toFixed(1)+' с');if(p.braceMs)states.push('Стойка '+(p.braceMs/1000).toFixed(1)+' с');if(p.invisibleMs)states.push('Инвиз '+(p.invisibleMs/1000).toFixed(1)+' с');if(p.shield>0)states.push('Барьер '+Math.ceil(p.shield));if(p.heat)states.push('Перегрев '+p.heat+'/3');if(p.cards.ember&&p.emberReady)states.push('Игни заряжен');if(p.riposteReady)states.push('Репост готов');if(p.charKey==='ezio')states.push('Ритм '+(p.attackCount%(p.cards.rhythm?4:5))+'/'+(p.cards.rhythm?4:5));h.status.textContent=states.join(' · ');
  const e=s.currentTarget,a=s.currentAction;let text='',kind='';
  if(!s.modalType&&s.phase==='enemy_windup'&&e&&!e.isDead){kind=a.type;text=(a.type==='pulse'?'◇ ПРЕРВИ Q / E ИЛИ ЗАЩИТИСЬ W · ':a.type==='melee'?'! КОНТАКТ · ':'▷ ВЫПУСК · ')+a.label+' · '+Math.max(0,s.phaseMs/1000).toFixed(1)+' с';}
  if(!s.modalType&&s._allProjectiles().length){const close=s._allProjectiles().some(x=>Math.hypot(x.x-p.x,x.y-(p.y-38))<150);text=(close?'! ОТРАЖАЙ СЕЙЧАС':'▷ СНАРЯД В ПОЛЁТЕ — ЖДИ ПРИБЛИЖЕНИЯ');kind=close?'danger':'projectile';}
  h.intentLabel.textContent=text;h.intent.style.display=text?'':'none';h.intentProgress.style.display=s.phase==='enemy_windup'?'block':'none';if(s.phase==='enemy_windup'&&a)h.intentProgress.value=Combat.clamp(1-s.phaseMs/a.duration,0,1);h.intent.dataset.kind=kind;h.notice.textContent=s.noticeText||'';
  if(s.currentTarget?.marks)states.push('Метки цели '+s.currentTarget.marks+'/3');if(s.currentTarget?.dots.burn)states.push('Ожог: '+s.currentTarget.dots.burn.ticks+' тика');if(s.currentTarget?.dots.poison)states.push('Яд: '+s.currentTarget.dots.poison.ticks+' тика');if(s.currentTarget?.isBoss&&s.levelData.id==='industrial'&&!s.flags.includes('powerOff'))states.push(s.currentTarget.openMs>0?'Цех открыт: '+(s.currentTarget.openMs/1000).toFixed(1)+' с':'Щит цеха: −50% урона');h.status.textContent=states.join(' · ');
  const discharge=p.hasQuen&&p.cards.discharge,values={parry:s.parryCd,q:s.qCd,w:discharge?0:s.wCd,inject:s.injectCd,ult:p.ult>=100?0:1},bindings=s.registry.get('bindings');
  for(const [k,o]of Object.entries(h.buttons)){const cd=values[k],ready=cd<=0&&!s.modalType&&s.gameState==='playing'&&(k!=='inject'||s.injectors>0&&p.hp<p.maxHp)&&(k!=='w'||p.charKey!=='geralt'||!p.hasQuen||discharge);o.b.disabled=!ready;o.b.dataset.ready=ready?'true':'false';o.value.textContent=Shell.label(bindings[k])+' · '+(k==='w'&&p.hasQuen?(discharge?'РАЗРЯД ГОТОВ':'ЩИТ АКТИВЕН'):k==='ult'?Math.floor(p.ult)+'%':k==='inject'?'×'+s.injectors+(cd?' / '+(cd/1000).toFixed(1)+' с':''):cd?(cd/1000).toFixed(1)+' с':'ГОТОВО');}
 }
};
