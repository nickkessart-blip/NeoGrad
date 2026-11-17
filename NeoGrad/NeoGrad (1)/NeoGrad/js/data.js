'use strict';
const GAME_DATA = {
  VERSION: '3.0.0',
  BALANCE: {
    parryWindow: 250, parryCooldown: 800, turnDelayMs: 340, walkSpeed: 220,
    attackRange: 175, waveSize: 3, waveScaling: 1, maxEnemiesPerWave: 7,
    enemySpacing: 155, ragePerKill: 20, rageMax: 100, ultMax: 100,
    ultPerAutoAttack: 5, ultPerParry: 10, credsPerKill: 15, credsPerWave: 50,
    injectorCd: 10000, finalWave: 10, maxCardChoices: 12, hpGrowth: 1.15, attackGrowth: 1.10
  },
  CHARACTERS: {
    geralt: { id:'geralt', name:'Кибер-Ведьмак', role:'КОНТРОЛЬ / ВЫЖИВАНИЕ', color:0x5de4ef,
      passive:'Мутации: успешное парирование восстанавливает 3% здоровья.',
      stats:{hp:100,attack:12,defense:10,accuracy:85,evasion:10,crit:0.10,critDmg:1.5},
      skills:{q:'ИГНИ',w:'КВЕН',ult:'ВИХРЬ'}, qCd:6000,wCd:10000,
      descriptions:{q:'Огненная волна: 150% атаки по врагам в радиусе 650.',w:'Щит полностью поглощает следующий удар.',ult:'Три волны по 150% атаки врагам на экране.'}},
    guts: { id:'guts', name:'Чёрный Мечник', role:'НАТИСК / РИСК', color:0xff637d,
      passive:'Жажда крови: до +40% урона по мере потери здоровья.',
      stats:{hp:140,attack:16,defense:15,accuracy:80,evasion:5,crit:0.05,critDmg:1.5},
      skills:{q:'ПУШКА',w:'БЕРСЕРК',ult:'УДАР ДРАКОНА'},qCd:5000,wCd:12000,
      descriptions:{q:'Выстрел по ближайшей цели: 200% атаки.',w:'+10 к атаке на 5 секунд.',ult:'500% атаки ближайшей цели и пропуск её следующего хода.'}},
    ezio: { id:'ezio', name:'Скрытый Клинок', role:'ТОЧНОСТЬ / УЛОВКИ', color:0xd5c3ff,
      passive:'Скрытый клинок: каждая пятая автоатака гарантированно критическая.',
      stats:{hp:90,attack:10,defense:5,accuracy:90,evasion:20,crit:0.25,critDmg:1.7},
      skills:{q:'НОЖИ',w:'ИНВИЗ',ult:'УДАР АССАСИНА'},qCd:4000,wCd:8000,
      descriptions:{q:'Три ножа по 80% атаки. Каждый может нанести критический урон.',w:'Уклонение от следующего попадания в течение 2 секунд.',ult:'400% атаки ближайшей цели, игнорируя броню.'}}
  },
  ENEMIES: {
    gangster:{id:'gangster',name:'Гангстер',hp:30,attack:5,defense:0,rageReward:20},
    guard:{id:'guard',name:'Охранник',hp:45,attack:8,defense:5,rageReward:25},
    boss:{id:'boss',name:'Палач',hp:600,attack:15,defense:10,rageReward:100}
  },
  UPGRADES:{
    hpLevel:{title:'МОДУЛЬ ЖИЗНИ',desc:'+20 HP всем наёмникам за уровень',baseCost:100,step:50,max:6},
    atkLevel:{title:'СИСТЕМА СИЛЫ',desc:'+4 к атаке всем наёмникам за уровень',baseCost:100,step:50,max:6}
  },
  LEVELS:{
    outskirts:{id:'outskirts',order:1,background:'city_mid',name:'УЛИЦЫ НЕОГРАДА',tag:'СЕКТОР 01',desc:'Банды киборгов. Первые контракты «Миража».',hp:1,attack:1,extra:0,color:0x60e9f5},
    industrial:{id:'industrial',order:2,background:'industrial_mid',name:'ПРОМЫШЛЕННЫЙ ПОЯС',tag:'СЕКТОР 02',desc:'Усиленная охрана. Опасные заводские кварталы.',hp:1.12,attack:1.12,extra:0,color:0xffb46b},
    perimeter:{id:'perimeter',order:3,background:'perimeter_mid',name:'ПЕРИМЕТР «МИРАЖА»',tag:'СЕКТОР 03',desc:'Корпоративный рубеж. Максимальное сопротивление.',hp:1.24,attack:1.24,extra:0,color:0xce96ff}
  },
  LORE:{
    year:2184,corporation:'Мираж',
    setting:'НеоГрад, 2184 год. «Мираж» контролирует импланты. Улицы поделены бандами киборгов.',
    objective:'Зачистить сектора и добраться до главного сервера корпорации.',
    fixer:'Неплохо. Твои импланты еще не сгорели. Держи кредиты. Не подведи.',
    heroes:{geralt:'Мои мутации нестабильны. Мне нужны данные из лабораторий «Миража». Иначе я сгорю.',guts:'Я оторву голову тому, кто сделал этот протез. Но сначала — деньги. Плати.',ezio:'Корпоративные секреты стоят дорого. Ты платишь мне, я даю тебе путь внутрь.'}
  }
};

// Design changes for the first complete chapter. Original GDD/Bible remain in docs/reference.
Object.assign(GAME_DATA.ENEMIES,{
 dog:{id:'dog',name:'Кибер-пёс',hp:38,attack:7,defense:2,rageReward:25},
 drone:{id:'drone',name:'Дрон-глушитель',hp:48,attack:8,defense:3,rageReward:30}
});
GAME_DATA.CHARACTERS.guts.descriptions.w='+10 атаки на 5 с. Стойка 2 с: первый удар слабее на 70%.';
GAME_DATA.LEVELS.server={id:'server',order:4,background:'perimeter_mid',name:'ГЛАВНЫЙ СЕРВЕР',tag:'ФИНАЛ ГЛАВЫ',desc:'Три узла защиты. Добраться до архива и решить судьбу данных.',hp:1.15,attack:1.18,extra:0,color:0x72e2b1,finalWave:3};
Object.values(GAME_DATA.LEVELS).forEach((d,i)=>{d.reward=1+i*.35;d.completion=500+i*250;d.firstBonus=250+i*100;d.finalWave=d.finalWave||10;});
GAME_DATA.BINDINGS={parry:'Space',q:'KeyQ',w:'KeyW',ult:'KeyE',inject:'KeyF',build:'KeyB'};
GAME_DATA.CARDS=[
 {id:'atk_up',title:'УСИЛИТЕЛЬ',desc:'+3 ATK: автоатаки и все навыки.',stat:'attack',value:3,max:3},
 {id:'hp_up',title:'БИОИМПЛАНТ',desc:'+20 максимального HP и лечение 20.',stat:'hp',value:20,max:3},
 {id:'def_up',title:'ЭКЗОБРОНЯ',desc:'+15 DEF. Снижает любой входящий урон.',stat:'defense',value:15,max:3},
 {id:'crit_up',title:'ТОЧНАЯ ОПТИКА',desc:'+15 п.п. Crit и +20 п.п. силы крита. Автоатаки и ножи.',stat:'crit',value:.15,max:3},
 {id:'leech',title:'ГЕМОКОНТУР',desc:'Автоатаки лечат на 6% нанесённого урона.',stat:'lifesteal',value:.06,max:2},
 {id:'charge',title:'КОНДЕНСАТОР',desc:'+3 заряда ульты за автоатаку.',stat:'ultBonus',value:3,max:2},
 {id:'riposte',title:'РЕПОСТ',desc:'После парирования следующая автоатака ×1,6. Не складывается.',effect:'riposte',max:1,tier:1},
 {id:'overflow',title:'РЕЗЕРВ БИОГЕЛЯ',desc:'Избыточное лечение создаёт барьер до 15% max HP.',effect:'overflow',max:1,tier:1},
 {id:'ember',hero:'geralt',title:'ОТВЕТНЫЙ ОГОНЬ',desc:'Парирование заряжает Игни: ожог на 3 тика по 35% ATK.',effect:'ember',max:1,tier:1},
 {id:'conduction',hero:'geralt',title:'ЦЕПНАЯ РЕАКЦИЯ',desc:'Игни по горящей цели: 70% ATK соседям на экране.',effect:'conduction',requires:'ember',max:1,tier:2},
 {id:'discharge',hero:'geralt',title:'РАЗРЯД КВЕНА',desc:'Повтор W тратит щит: импульс 160% ATK и прерывание.',effect:'discharge',max:1,tier:1},
 {id:'renewal',hero:'geralt',title:'ЗАМКНУТЫЙ КОНТУР',desc:'Поглощение Квеном лечит 10% HP и ускоряет Игни на 2 с.',effect:'renewal',max:1,tier:1},
 {id:'heat',hero:'guts',title:'ПЕРЕГРЕТАЯ ПУШКА',desc:'Q: +30% за заряд перегрева (до 3); отдача 3% max HP.',effect:'heat',max:1,tier:1},
 {id:'vent',hero:'guts',title:'КЛАПАН СБРОСА',desc:'W сбрасывает перегрев: лечение 4% HP за заряд и −2 с КД Q.',effect:'vent',requires:'heat',max:1,tier:2},
 {id:'impact',hero:'guts',title:'ТЯЖЁЛЫЙ КАЛИБР',desc:'Пушка пропускает следующий ход цели; повторный стан не копится.',effect:'impact',max:1,tier:1},
 {id:'dragon',hero:'guts',title:'ХЛАДНОКРОВИЕ',desc:'Прерывание даёт 15 заряда ульты. Удар Дракона лечит 10% HP.',effect:'dragon',max:1,tier:1},
 {id:'marks',hero:'ezio',title:'ОХОТНИЧЬИ МЕТКИ',desc:'Ножи дают до 3 меток. Автоатака тратит их: +20% за метку.',effect:'marks',max:1,tier:1},
 {id:'poison',hero:'ezio',title:'НАНОТОКСИН',desc:'Ножи оставляют яд: 3 тика по 25% ATK. Обновляют, не суммируют.',effect:'poison',max:1,tier:1},
 {id:'rhythm',hero:'ezio',title:'РИТМ КЛИНКА',desc:'Каждая четвёртая автоатака — гарантированный крит вместо пятой.',effect:'rhythm',max:1,tier:1},
 {id:'ghost',hero:'ezio',title:'ВЫХОД ИЗ ТЕНИ',desc:'Парирование −2 с КД W. Убийство в Инвизе сбрасывает КД W.',effect:'ghost',max:1,tier:1}
].map(c=>({tier:0,color:c.tier===2?0xffcf85:c.tier===1?0x60e9f5:0x91a4b5,...c}));
GAME_DATA.ROUTES={
 outskirts:[
  [{id:'rescue',title:'ВЫВЕСТИ СВЯЗНОГО',desc:'Защити курьера: следующая встреча с бандой. Он расшифрует протоколы сервера.',flag:'courier',kind:'gang',reward:0},
   {id:'depot',title:'СКЛАД БАНДЫ',desc:'Альфа-пёс в следующей встрече. +90 CR за риск; курьер уходит сам.',flag:'depot',kind:'dogs',reward:90}],
  [{id:'serial',title:'СОХРАНИТЬ СЕРИЙНИК',desc:'Сохрани свидетельство о списанном наёмнике. Откроет тихий путь в архив.',flag:'evidence',kind:'drones',reward:0},
   {id:'sell',title:'ПРОДАТЬ КОД',desc:'+140 CR. Следующую группу охраняет капитан. Фиксер получает оригинал.',flag:'soldCode',kind:'elite',reward:140}]
 ],
 industrial:[
  [{id:'power',title:'ОТКЛЮЧИТЬ ЩИТ ЦЕХА',desc:'Дрон в следующем узле. У финального меха не будет щита.',flag:'powerOff',kind:'drones',reward:0},
   {id:'cooling',title:'ОХЛАДИТЬ ЦЕХ',desc:'Псы в следующем узле. Финальный мех реже использует импульс.',flag:'cooling',kind:'dogs',reward:0}],
  [{id:'keepLog',title:'СКОПИРОВАТЬ ЖУРНАЛ',desc:'Сохрани улику. Капитан охраны в следующем узле. Данные помогут на сервере.',flag:'evidence',kind:'elite',reward:0},
   {id:'eraseLog',title:'СТЕРЕТЬ ЗАПИСЬ',desc:'+160 CR. Обычный патруль. Фиксер просит не задавать вопросов.',flag:'erasedLog',kind:'gang',reward:160}]
 ],
 perimeter:[
  [{id:'stealth',title:'ПОДМЕНИТЬ ДОПУСК',desc:'Дрон-сканер. Тревога снижается: финал начнётся с обычного удара.',flag:'quiet',kind:'drones',reward:0},
   {id:'assault',title:'ПРОЙТИ НАПРОЛОМ',desc:'Усиленная группа и +180 CR. Охотник начнёт с ракетного протокола.',flag:'alert',kind:'elite',reward:180}],
  [{id:'copy',title:'СОХРАНИТЬ КОПИЮ',desc:'Псы охраны. Сохрани архив для финального выбора.',flag:'evidence',kind:'dogs',reward:0},
   {id:'contract',title:'ТОЛЬКО КОНТРАКТ',desc:'+160 CR. Патруль без псов; копия останется у Фиксера.',flag:'loyal',kind:'gang',reward:160}]
 ]
};
GAME_DATA.ENDLESS_MODS=[
 {id:'armor',title:'БРОНЕПАКЕТ',desc:'Враги +15 DEF за цикл (не более +45). Премия цикла +200 CR.'},
 {id:'haste',title:'ФОРСАЖ',desc:'Замахи на 10% быстрее за цикл (не короче 350 мс). Премия +200 CR.'},
 {id:'pack',title:'СТАЯ',desc:'Дополнительный пёс или дрон; всего не более 7 целей. Премия +200 CR.'}
];
