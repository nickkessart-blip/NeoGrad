'use strict';
const GAME_DATA = {
  VERSION: '2.0.0',
  BALANCE: {
    parryWindow: 250, parryCooldown: 800, turnDelayMs: 620, walkSpeed: 220,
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
  CARDS:[
    {id:'atk_up',title:'УСИЛИТЕЛЬ',desc:'+5 к атаке',stat:'attack',value:5,color:0x91a4b5},
    {id:'hp_up',title:'БИОИМПЛАНТ',desc:'+20 к максимуму HP\nВосстановить 20 HP',stat:'hp',value:20,color:0x91a4b5},
    {id:'def_up',title:'ЭКЗОБРОНЯ',desc:'+5 к защите',stat:'defense',value:5,color:0x91a4b5},
    {id:'crit_up',title:'ОПТИКА',desc:'+10% к шансу крита\nМаксимум: 100%',stat:'crit',value:0.1,color:0x91a4b5}
  ],
  // Earlier prototype proposals: preserved, excluded from the canonical card pool.
  EXPERIMENTAL_CARDS:[
    {id:'leech',title:'ГЕМОКОНТУР',desc:'Автоатаки лечат на 8%\nот нанесённого урона',stat:'lifesteal',value:0.08,color:0xb7a2ff},
    {id:'charge',title:'КОНДЕНСАТОР',desc:'+3 заряда ульты\nза каждую автоатаку',stat:'ultBonus',value:3,color:0x5de4ef},
    {id:'parry',title:'РЕФЛЕКСЫ',desc:'+40 мс к окну парирования\nМаксимум: 520 мс',stat:'parryBonus',value:40,color:0x72e2b1},
    {id:'medic',title:'АПТЕЧКА',desc:'+1 инъектор\nВосстановить 15% HP',stat:'injector',value:1,color:0xffcf85}
  ],
  UPGRADES:{
    hpLevel:{title:'МОДУЛЬ ЖИЗНИ',desc:'+20 HP всем наёмникам за уровень',baseCost:100,step:50},
    atkLevel:{title:'СИСТЕМА СИЛЫ',desc:'+4 к атаке всем наёмникам за уровень',baseCost:100,step:50}
  },
  LEVELS:{
    outskirts:{id:'outskirts',order:1,background:'city_mid',name:'УЛИЦЫ НЕОГРАДА',tag:'СЕКТОР 01',desc:'Банды киборгов. Первые контракты «Миража».',hp:1,attack:1,extra:0,color:0x60e9f5},
    industrial:{id:'industrial',order:2,background:'industrial_mid',name:'ПРОМЫШЛЕННЫЙ ПОЯС',tag:'СЕКТОР 02',desc:'Усиленная охрана. Опасные заводские кварталы.',hp:1.35,attack:1.2,extra:1,color:0xffb46b},
    perimeter:{id:'perimeter',order:3,background:'perimeter_mid',name:'ПЕРИМЕТР «МИРАЖА»',tag:'СЕКТОР 03',desc:'Корпоративный рубеж. Максимальное сопротивление.',hp:1.75,attack:1.4,extra:2,color:0xce96ff}
  },
  LORE:{
    year:2184,corporation:'Мираж',
    setting:'НеоГрад, 2184 год. «Мираж» контролирует импланты. Улицы поделены бандами киборгов.',
    objective:'Зачистить сектора и добраться до главного сервера корпорации.',
    fixer:'Неплохо. Твои импланты еще не сгорели. Держи кредиты. Не подведи.',
    heroes:{geralt:'Мои мутации нестабильны. Мне нужны данные из лабораторий «Миража». Иначе я сгорю.',guts:'Я оторву голову тому, кто сделал этот протез. Но сначала — деньги. Плати.',ezio:'Корпоративные секреты стоят дорого. Ты платишь мне, я даю тебе путь внутрь.'}
  }
};
