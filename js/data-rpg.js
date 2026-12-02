// ============================================================================
// 言葉遠征 × CodeCombat · JLPT N2 合格冒险 RPG & Galgame 营地核心数据
//   1. 6 大世界地图远征关卡（精准对应 assets/world-map.jpg 坐标）
//   2. CodeCombat 勇者装备与言灵魔法库（真正解锁战斗技能：排除斩/透视/时之泡/奥义）
//   3. 羁绊礼物系统（战斗掉落 + 宝石购买，赠送提升伙伴好感度）
//   4. Galgame 营地伙伴（修女艾莉亚 assets/char-sister.jpg + 樱井学姐）6 章多分支日语语音剧情
//   5. 勇者与 6 大区域 Boss 专属精绘矢量立绘 SVG
// ============================================================================

window.N2_DATA = window.N2_DATA || {};

window.N2_DATA.RPG_SPRITES = {
  hero: '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="hc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3a66b8"/><stop offset="100%" stop-color="#192c54"/></linearGradient><linearGradient id="hs" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4c4"/><stop offset="100%" stop-color="#e59d23"/></linearGradient></defs><ellipse cx="58" cy="108" rx="30" ry="7" fill="rgba(0,0,0,0.35)"/><path d="M36 62 L24 98 L48 92 Z" fill="#c9362b"/><rect x="42" y="54" width="32" height="38" rx="10" fill="url(#hc)" stroke="#9ac0ff" stroke-width="2"/><circle cx="58" cy="36" r="19" fill="#ffe4cc" stroke="#1e2d4f" stroke-width="2"/><path d="M38 33 C40 16 76 16 78 33 L74 26 L58 29 L42 26 Z" fill="#1b2a4a"/><circle cx="51" cy="37" r="2.6" fill="#172542"/><circle cx="65" cy="37" r="2.6" fill="#172542"/><path d="M53 45 Q58 49 63 45" stroke="#b05248" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M74 68 L108 32 L113 37 L79 73 Z" fill="url(#hs)" stroke="#7a4c00" stroke-width="1.5"/><rect x="70" y="64" width="14" height="5" rx="2" transform="rotate(-45 77 66)" fill="#d44237"/><path d="M34 62 L44 62 L46 84 L39 90 L32 84 Z" fill="#f6c253" stroke="#7d4f00" stroke-width="2"/><text x="39" y="79" text-anchor="middle" font-size="11" font-weight="900" fill="#7d1f18">N2</text></svg>',

  "boss-slime": '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="slg" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ffd0e3"/><stop offset="55%" stop-color="#e35688"/><stop offset="100%" stop-color="#8f1e4c"/></radialGradient></defs><ellipse cx="60" cy="106" rx="38" ry="8" fill="rgba(0,0,0,0.35)"/><path d="M20 88 C18 48 38 24 60 24 C82 24 102 48 100 88 C100 100 84 104 60 104 C36 104 20 100 20 88 Z" fill="url(#slg)" stroke="#ffc4db" stroke-width="2.5"/><circle cx="46" cy="64" r="6" fill="#1a1026"/><circle cx="74" cy="64" r="6" fill="#1a1026"/><circle cx="44" cy="62" r="2" fill="#fff"/><circle cx="72" cy="62" r="2" fill="#fff"/><path d="M48 79 Q60 72 72 79" stroke="#36091e" stroke-width="3" fill="none" stroke-linecap="round"/><text x="60" y="45" text-anchor="middle" font-size="16" font-weight="900" fill="#fff6d6">漢</text></svg>',

  "boss-guardian": '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="108" rx="34" ry="7" fill="rgba(0,0,0,0.38)"/><rect x="34" y="42" width="52" height="56" rx="12" fill="#465975" stroke="#a6c4e8" stroke-width="2.5"/><rect x="40" y="20" width="40" height="30" rx="8" fill="#2c3b54" stroke="#f6c253" stroke-width="2"/><rect x="46" y="31" width="28" height="7" rx="3" fill="#ff6b57"/><circle cx="24" cy="66" r="14" fill="#d44237" stroke="#ffd294" stroke-width="2"/><text x="24" y="71" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">に</text><circle cx="96" cy="66" r="14" fill="#2b58a8" stroke="#9ec5ff" stroke-width="2"/><text x="96" y="71" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">を</text><text x="60" y="78" text-anchor="middle" font-size="22" font-weight="900" fill="#ffe194">で</text></svg>',

  "boss-tengu": '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="108" rx="34" ry="7" fill="rgba(0,0,0,0.38)"/><path d="M14 58 Q36 30 56 54 L34 86 Z" fill="#1e2d4a" stroke="#7ea8f8" stroke-width="2"/><path d="M106 58 Q84 30 64 54 L86 86 Z" fill="#1e2d4a" stroke="#7ea8f8" stroke-width="2"/><rect x="40" y="54" width="40" height="44" rx="10" fill="#20407a" stroke="#ffd56b" stroke-width="2"/><circle cx="60" cy="36" r="20" fill="#d93e32" stroke="#ffd56b" stroke-width="2"/><polygon points="50,18 60,6 70,18" fill="#172542" stroke="#ffd56b" stroke-width="1.5"/><circle cx="52" cy="34" r="3" fill="#ffe98a"/><circle cx="68" cy="34" r="3" fill="#ffe98a"/><path d="M60 36 L75 43 L60 46 Z" fill="#b8251a"/><text x="60" y="81" text-anchor="middle" font-size="14" font-weight="900" fill="#ffe999">藍宝</text></svg>',

  "boss-golem": '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="108" rx="38" ry="8" fill="rgba(0,0,0,0.4)"/><rect x="24" y="34" width="32" height="66" rx="7" fill="#3a4563" stroke="#6ee7ff" stroke-width="2.5"/><rect x="64" y="34" width="32" height="66" rx="7" fill="#4f3763" stroke="#ff9ee0" stroke-width="2.5"/><circle cx="40" cy="54" r="9" fill="#10253a" stroke="#6ee7ff" stroke-width="2"/><circle cx="80" cy="54" r="9" fill="#2c1238" stroke="#ff9ee0" stroke-width="2"/><text x="40" y="59" text-anchor="middle" font-size="12" font-weight="900" fill="#7ff2ff">瓜</text><text x="80" y="59" text-anchor="middle" font-size="12" font-weight="900" fill="#ffb8eb">酷</text><path d="M46 78 L74 78" stroke="#ffe169" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="22" r="10" fill="#ffe169" stroke="#fff" stroke-width="2"/></svg>',

  "boss-siren": '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="108" rx="34" ry="7" fill="rgba(0,0,0,0.35)"/><path d="M32 94 Q60 112 88 94 Q80 56 60 48 Q40 56 32 94 Z" fill="#1e6b85" stroke="#8ce8ff" stroke-width="2"/><circle cx="60" cy="36" r="18" fill="#e8f6ff" stroke="#5cc7e8" stroke-width="2"/><path d="M40 38 C38 14 82 14 80 38 C76 28 44 28 40 38 Z" fill="#204b7a"/><circle cx="53" cy="36" r="2.6" fill="#153559"/><circle cx="67" cy="36" r="2.6" fill="#153559"/><path d="M18 46 Q26 36 32 46" stroke="#8ce8ff" stroke-width="3" fill="none"/><path d="M88 46 Q94 36 102 46" stroke="#8ce8ff" stroke-width="3" fill="none"/><text x="60" y="79" text-anchor="middle" font-size="17" font-weight="900" fill="#d9fbff">聴</text></svg>',

  "boss-demon": '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="dm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3c1747"/><stop offset="100%" stop-color="#140c24"/></linearGradient></defs><ellipse cx="60" cy="109" rx="40" ry="8" fill="rgba(0,0,0,0.48)"/><path d="M18 98 L34 44 L86 44 L102 98 Z" fill="url(#dm)" stroke="#f6c253" stroke-width="2.5"/><path d="M38 28 L24 8 L48 22 Z" fill="#f6c253"/><path d="M82 28 L96 8 L72 22 Z" fill="#f6c253"/><circle cx="60" cy="38" r="20" fill="#231233" stroke="#ff6154" stroke-width="2.5"/><circle cx="51" cy="36" r="4" fill="#ff5447"/><circle cx="69" cy="36" r="4" fill="#ff5447"/><polygon points="48,17 54,9 60,16 66,9 72,17" fill="#ffd966"/><text x="60" y="79" text-anchor="middle" font-size="18" font-weight="900" fill="#ffe07a">90点</text></svg>',

  "boss-oblivion": '<svg class="fighter-sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ob" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#163c5e"/><stop offset="100%" stop-color="#3d1e6d"/></linearGradient></defs><ellipse cx="60" cy="108" rx="38" ry="8" fill="rgba(0,0,0,0.42)"/><path d="M10 56 Q28 22 52 50 L30 88 Z" fill="#2c2459" stroke="#78e8ff" stroke-width="2"/><path d="M110 56 Q92 22 68 50 L90 88 Z" fill="#2c2459" stroke="#78e8ff" stroke-width="2"/><path d="M34 96 Q60 108 86 96 L80 46 Q60 34 40 46 Z" fill="url(#ob)" stroke="#93f0ff" stroke-width="2.4"/><circle cx="60" cy="36" r="19" fill="#1c274d" stroke="#78e8ff" stroke-width="2.2"/><circle cx="52" cy="35" r="3.6" fill="#7ff7ff"/><circle cx="68" cy="35" r="3.6" fill="#7ff7ff"/><path d="M48 18 L40 6 L54 15 Z" fill="#78e8ff"/><path d="M72 18 L80 6 L66 15 Z" fill="#78e8ff"/><text x="60" y="79" text-anchor="middle" font-size="17" font-weight="900" fill="#a8f7ff">忘却</text></svg>',

  "portrait-sakurai": "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">' +
    '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe7ef"/><stop offset="52%" stop-color="#ffd5c2"/><stop offset="100%" stop-color="#c9d9f8"/></linearGradient>' +
    '<linearGradient id="blazer" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#243a6b"/><stop offset="100%" stop-color="#152344"/></linearGradient></defs>' +
    '<rect width="360" height="480" fill="url(#bg)"/>' +
    '<circle cx="70" cy="80" r="42" fill="rgba(255,255,255,0.42)"/>' +
    '<circle cx="300" cy="110" r="56" fill="rgba(255,192,213,0.45)"/>' +
    '<circle cx="52" cy="240" r="26" fill="rgba(255,233,173,0.5)"/>' +
    '<ellipse cx="265" cy="215" rx="46" ry="86" fill="#5e3229" transform="rotate(14 265 215)"/>' +
    '<path d="M84 480 L102 325 C115 292 245 292 258 325 L276 480 Z" fill="url(#blazer)"/>' +
    '<polygon points="145,305 180,382 215,305" fill="#fffaf4"/>' +
    '<path d="M168 334 L180 356 L192 334 L180 344 Z" fill="#d94452"/>' +
    '<circle cx="222" cy="364" r="14" fill="#f6c253" stroke="#fff3c4" stroke-width="2.5"/>' +
    '<text x="222" y="369" text-anchor="middle" font-size="11" font-weight="900" fill="#5c3500">N2</text>' +
    '<rect x="164" y="266" width="32" height="42" rx="14" fill="#ffe1c9"/>' +
    '<ellipse cx="180" cy="188" rx="84" ry="92" fill="#5b2f26"/>' +
    '<ellipse cx="180" cy="198" rx="66" ry="74" fill="#ffe6d2"/>' +
    '<path d="M112 184 C112 110 248 110 248 184 C232 152 212 146 184 156 C158 144 132 152 112 184 Z" fill="#6b382e"/>' +
    '<circle cx="236" cy="148" r="13" fill="#ff749c" stroke="#fff" stroke-width="2.5"/>' +
    '<circle cx="236" cy="148" r="4" fill="#ffe587"/>' +
    '<ellipse cx="152" cy="204" rx="11" ry="13" fill="#2c1915"/>' +
    '<circle cx="152" cy="206" r="8" fill="#c9721e"/>' +
    '<circle cx="148" cy="199" r="3.5" fill="#fff"/>' +
    '<path d="M196 205 Q209 196 222 205" stroke="#2c1915" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="136" cy="222" rx="11" ry="6" fill="rgba(242,121,145,0.45)"/>' +
    '<ellipse cx="222" cy="222" rx="11" ry="6" fill="rgba(242,121,145,0.45)"/>' +
    '<path d="M167 236 Q180 248 194 235" stroke="#b85358" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '<rect x="52" y="346" width="74" height="96" rx="10" fill="#e0433a" stroke="#fff3c9" stroke-width="3" transform="rotate(-11 89 394)"/>' +
    '<text x="89" y="395" text-anchor="middle" font-size="16" font-weight="900" fill="#fff" transform="rotate(-11 89 394)">赤</text>' +
    '<text x="89" y="416" text-anchor="middle" font-size="11" font-weight="800" fill="#ffe299" transform="rotate(-11 89 394)">シート</text>' +
    '</svg>'
  )
};

// 1. CodeCombat 风格 6 大区域远征战役（坐标精准锚定 assets/world-map.jpg 6 处地标）
window.N2_DATA.RPG_STAGES = [
  {
    id: "stage-1",
    order: 1,
    x: 15, y: 78,
    icon: "🌸",
    region: "第1域 · 樱花红宝村",
    title: "漢字読音と紅宝書の森",
    subtitle: "红宝书高频词 + 个人亲查词 + 中文拼音秒推音读公式",
    bossName: "漢字迷霧スライム",
    bossSprite: "boss-slime",
    bossHp: 130,
    bossAtk: 16,
    rounds: 5,
    poolType: "stage1_vocab",
    gemReward: 60,
    firstClearXp: 35,
    lootGearId: "wpn-aka-dagger",
    lootGiftId: "gift-dango",
    n2Focus: "問題1〜4 文字词汇保底抢分（红宝书200词 + 亲查词 + 音读公式）"
  },
  {
    id: "stage-2",
    order: 2,
    x: 56, y: 75,
    icon: "🌉",
    region: "第2域 · 助词断崖峡谷",
    title: "に・を・で 断橋の試練",
    subtitle: "消灭你的头号红牌弱项：固定助词搭配 & 自他动词生死线",
    bossName: "断橋の助詞番人",
    bossSprite: "boss-guardian",
    bossHp: 155,
    bossAtk: 18,
    rounds: 5,
    poolType: "stage2_particles",
    gemReward: 80,
    firstClearXp: 40,
    lootGearId: "arm-particle-shield",
    lootGiftId: "gift-bookmark",
    n2Focus: "助词 に/を/で ＋ 16 大固定动词搭配 ＋ 自他动词配对"
  },
  {
    id: "stage-3",
    order: 3,
    x: 30, y: 50,
    icon: "⛩️",
    region: "第3域 · 蓝宝竹林古社",
    title: "藍宝書・百大文法の鳥居",
    subtitle: "N2 蓝宝书核心句型连斩：时间先后 / 因果契机 / 倾向心情",
    bossName: "藍宝書の大天狗",
    bossSprite: "boss-tengu",
    bossHp: 180,
    bossAtk: 20,
    rounds: 6,
    poolType: "stage3_bluebook",
    gemReward: 100,
    firstClearXp: 45,
    lootGearId: "tome-time-bubble",
    lootGiftId: "gift-matcha",
    n2Focus: "N2 蓝宝书 100 核心语法与 20 道高频实战句型"
  },
  {
    id: "stage-4",
    order: 4,
    x: 61, y: 36,
    icon: "🗼",
    region: "第4域 · 西瓜＆卡酷双塔",
    title: "急救文法辨析 × 疑难固定搭配",
    subtitle: "专克【西瓜日语邓老师】考前急救辨析 & 【卡酷kaku】疑难固定搭配 & に応じて家族",
    bossName: "双生文法ゴーレム",
    bossSprite: "boss-golem",
    bossHp: 210,
    bossAtk: 22,
    rounds: 6,
    poolType: "stage4_cram",
    gemReward: 120,
    firstClearXp: 50,
    lootGearId: "wpn-elim-katana",
    lootGiftId: "gift-rosary",
    n2Focus: "考前急救 5 组易混文法辨析 ＋ 疑难固定搭配 ＋ に応じて/につれて/に伴って"
  },
  {
    id: "stage-5",
    order: 5,
    x: 24, y: 19,
    icon: "⚓",
    region: "第5域 · 听解迷雾渔港",
    title: "即時応答と反転信号の港",
    subtitle: "真人感日语语音盲听出招！专攻問題4即时应答与泽周周转折词",
    bossName: "霧港の即応セイレーン",
    bossSprite: "boss-siren",
    bossHp: 210,
    bossAtk: 22,
    rounds: 6,
    poolType: "stage5_listening",
    gemReward: 140,
    firstClearXp: 55,
    lootGearId: "arm-kotodama-earring",
    lootGiftId: "gift-musicbox",
    n2Focus: "聴解 問題1〜4 语音实战 ＋ 20 组即时应答黄金回应"
  },
  {
    id: "stage-6",
    order: 6,
    x: 82, y: 27,
    icon: "🏯",
    isCastle: true,
    region: "终极第6域 · 12/6 合格魔王城",
    title: "九十点突破・最終言霊決戦",
    subtitle: "混合你的历史错题、阅读陷阱、急救语法与听解的终极 Boss 战！",
    bossName: "N2 合格大魔王・九十点",
    bossSprite: "boss-demon",
    bossHp: 265,
    bossAtk: 25,
    rounds: 7,
    poolType: "stage6_boss",
    gemReward: 250,
    firstClearXp: 80,
    lootGearId: "tome-pass-ult",
    lootGiftId: "gift-crown",
    n2Focus: "12/6 考场全科终极验收：语言知识 × 读解 × 听解无短板通关！"
  }
];

// 2. CodeCombat 勇者装备与言灵魔法库（穿戴不同装备解锁不同战斗技能与数值！）
window.N2_DATA.RPG_GEAR = [
  // 武器 Weapon
  {
    id: "wpn-wood-brush", slot: "weapon", rarity: "common", icon: "🖌️",
    name: "見習いの朱筆", price: 0, atk: 0, hp: 0, mp: 0, def: 0, crit: 5,
    skillId: "strike", skillName: "⚡ 瞬答強撃",
    desc: "初始武器。答对题目即可对 Boss 发动稳定言灵斩击。"
  },
  {
    id: "wpn-aka-dagger", slot: "weapon", rarity: "rare", icon: "🗡️",
    name: "赤シート短剣", price: 50, atk: 8, hp: 0, mp: 5, def: 0, crit: 12,
    skillId: "hint", skillName: "👁️ 赤シート透視 (10 MP)",
    desc: "第1域通关掉落或宝石解锁！战斗中可消耗 10 MP 提前透视考点提示与排除线索。"
  },
  {
    id: "wpn-elim-katana", slot: "weapon", rarity: "epic", icon: "⚔️",
    name: "文法必殺・二択斬", price: 120, atk: 16, hp: 0, mp: 10, def: 0, crit: 20,
    skillId: "eliminate", skillName: "✂️ 排除斬・50/50 (15 MP)",
    desc: "第4域双塔神器！战斗中消耗 15 MP 直接斩掉 2 个错误干扰项，秒变二选一！"
  },
  {
    id: "wpn-excalibur", slot: "weapon", rarity: "legend", icon: "🌟",
    name: "紅藍双書・合格聖剣", price: 220, atk: 26, hp: 15, mp: 15, def: 4, crit: 30,
    skillId: "eliminate", skillName: "✂️ 排除斬 ＋ 連撃倍化",
    desc: "传说级武器！附带「排除斩」并大幅提高暴击率与连击伤害，砍瓜切菜过 N2！"
  },

  // 防具 Armor
  {
    id: "arm-linen-robe", slot: "armor", rarity: "common", icon: "👘",
    name: "和紙の冒険着", price: 0, atk: 0, hp: 0, mp: 0, def: 0, crit: 0,
    skillId: null, skillName: "基础防护",
    desc: "轻便的京都和风旅装，开启 N2 合格冒险的第一步。"
  },
  {
    id: "arm-particle-shield", slot: "armor", rarity: "rare", icon: "🛡️",
    name: "助詞守護の盾", price: 65, atk: 0, hp: 25, mp: 5, def: 6, crit: 0,
    skillId: null, skillName: "受击减伤 -6",
    desc: "第2域助词峡谷神器！大幅提升最大 HP 并降低答错时 Boss 的反击伤害。"
  },
  {
    id: "arm-kotodama-earring", slot: "armor", rarity: "epic", icon: "🎧",
    name: "言霊の耳飾り", price: 130, atk: 4, hp: 35, mp: 20, def: 8, crit: 8,
    skillId: null, skillName: "专注 MP +20 & 宝石加成",
    desc: "第5域听解渔港秘宝！提升 20 点专注 MP，战斗结束额外多拿宝石！"
  },
  {
    id: "arm-omamori-cloak", slot: "armor", rarity: "legend", icon: "🏮",
    name: "京都合格神守マント", price: 200, atk: 6, hp: 60, mp: 25, def: 12, crit: 10,
    skillId: null, skillName: "HP +60 · 减伤 -12",
    desc: "传说级神守披风！单科稳过 19 分红线的绝对防御，硬抗魔王城重击。"
  },

  // 言灵魔法书 Tome（致敬《言葉遠征》魔法槽！）
  {
    id: "tome-basic-focus", slot: "tome", rarity: "common", icon: "📗",
    name: "N3 基礎言霊書", price: 0, atk: 0, hp: 0, mp: 0, def: 0, crit: 0,
    skillId: "hint", skillName: "👁️ 基礎透視 (10 MP)",
    desc: "自带基础「透视」魔法，遇到陌生题干时可消耗 10 MP 偷看语法/助词线索。"
  },
  {
    id: "tome-time-bubble", slot: "tome", rarity: "epic", icon: "🔮",
    name: "時之泡・停滞魔法書", price: 90, atk: 4, hp: 10, mp: 15, def: 2, crit: 5,
    skillId: "shield", skillName: "🔮 時之泡護盾 (15 MP)",
    desc: "致敬《言葉遠征》招牌稀有魔法「时之泡」！开启后本回合即使答错也能 100% 免疫 Boss 反击并保住连击！"
  },
  {
    id: "tome-pass-ult", slot: "tome", rarity: "legend", icon: "👑",
    name: "必勝合格奥義書", price: 180, atk: 12, hp: 20, mp: 30, def: 4, crit: 12,
    skillId: "ult", skillName: "🔥 合格奥義・倍撃 (25 MP)",
    desc: "终极言灵奥义！消耗 25 MP 使本回合答对伤害翻倍（2.2x）并回复 18 HP，一击秒杀 Boss！"
  }
];

// 3. 羁绊礼物系统（战斗通关掉落 + 宝石商店购买，送给营地伙伴拉满好感度！）
window.N2_DATA.RPG_GIFTS = [
  { id: "gift-dango",    icon: "🍡", name: "京都抹茶団子",   price: 30, baseAff: 15, favBy: "sakurai", desc: "京都老铺三色团子，学姐熬夜刷题时的心头好。" },
  { id: "gift-bookmark", icon: "📖", name: "古代助詞しおり", price: 40, baseAff: 18, favBy: "aria",    desc: "刻着「に取り組む」金纹的羊皮纸书签，修女非常喜欢。" },
  { id: "gift-matcha",   icon: "🍵", name: "宇治玉露茶セット", price: 55, baseAff: 22, favBy: "sakurai", desc: "香气扑鼻的宇治玉露，提神醒脑保过必备。" },
  { id: "gift-rosary",   icon: "🌸", name: "桜のロザリオ",   price: 75, baseAff: 28, favBy: "aria",    desc: "樱花水晶念珠！送给修女艾莉亚可触发双倍心动反应（+35 好感）。" },
  { id: "gift-musicbox", icon: "🎵", name: "オルゴール小箱", price: 75, baseAff: 28, favBy: "sakurai", desc: "清脆的京都八音盒！送给樱井学姐可触发专属语音彩蛋（+35 好感）。" },
  { id: "gift-crown",    icon: "👑", name: "合格祈願ティアラ", price: 140, baseAff: 45, favBy: "both",   desc: "通关魔王城获得的荣耀冠冕，送给任意伙伴直接飙升好感度！" }
];

// 4. Galgame 营地伙伴（修女艾莉亚 + 樱井学姐 · 含完整多分支 N2 日语语音对话与好感羁绊）
window.N2_DATA.RPG_COMPANIONS = [
  {
    id: "aria",
    name: "シスター・アリア（修女艾莉亚）",
    shortName: "修女艾莉亚",
    title: "言霊教会のシスター · 癒やしと紅藍文法の守り手",
    portrait: "assets/char-sister.jpg",
    themeColor: "#9d2f5d",
    supportSkillName: "💖 聖女の祈り (20 MP)",
    supportSkillDesc: "在战斗中召唤艾莉亚祈祷：立刻恢复 30+ HP 并对 Boss 造成神圣言灵伤害（随好感度增强）！",
    greetingJp: "おかえりなさい、冒険者さん。今日も無理をせず、自分のペースに応じて一歩ずつ進みましょうね。",
    greetingCn: "欢迎回来，冒险者。今天也别勉强自己，按照自己的节奏一步一步前进吧。",
    giftThanksFavJp: "まあ…こんなに美しい贈り物を私に？ありがとうございます！あなたのN2合格を、心から祈り続けますね。",
    giftThanksNormalJp: "わあ、嬉しい！わざわざ持ってきてくださったんですね。さっそく一緒にいただきましょう。",
    chapters: [
      {
        id: "aria-ch1",
        title: "第1章：焚き火の教会と紅藍の魔導書",
        reqAff: 0,
        badge: "好感 Lv.1 开放",
        steps: [
          {
            mood: "😊 微笑迎候",
            jp: "12月6日の決戦まで、もう残りわずかですね。最近の調子はどうですか？無理していませんか？",
            cn: "距离 12 月 6 日的决战只剩没几天了呢。最近状态怎么样？没有太勉强自己吧？",
            choices: [
              {
                jp: "おかげさまで、少しずつ手応えを感じてきました。",
                cn: "托您的福，渐渐找到一点手感了。",
                aff: 15, best: true,
                replyMood: "💖 欣慰心动",
                replyJp: "それはよかったです！努力したおかげで実力がついてきたんですね。その調子ですよ♪",
                replyCn: "那真是太好了！多亏了你的努力实力才涨上来了呢。保持这个势头哦♪",
                note: "N2 听力即時応答神句「おかげさまで（托您的福）」＋因果搭配「～おかげで（好结果）」！"
              },
              {
                jp: "全然ダメで、もう諦めるしかないんです…。",
                cn: "完全不行，只能放弃了……",
                aff: 6, best: false,
                replyMood: "🥺 温柔鼓励",
                replyJp: "そんなこと言わないで。まだ時間はあるから、そんなに焦ることはないですよ。私がついていますから。",
                replyCn: "别说那种丧气话呀。还有时间呢，用不着那么着急（～ことはない）。我会一直陪着你的。",
                note: "蓝宝书语法「～ことはない（没必要…）」和「～しかない（只好…）」的双重复习！"
              },
              {
                jp: "勉強のせいで、とても元気に合格しました。",
                cn: "都怪学习，我非常精神地合格了。（语法搭配怪异）",
                aff: 3, best: false,
                replyMood: "😅 温柔纠错",
                replyJp: "ふふっ、惜しいです！「せいで」は悪い結果に使いますよ。良い結果なら「おかげで」を使いましょうね。",
                replyCn: "噗呼，差一点点！『せいで』只能接坏结果哦，好结果要说『おかげで』呢。",
                note: "避坑：せいで(坏结果) vs おかげで(好结果)，绝对不能混用！"
              }
            ]
          },
          {
            mood: "📖 翻开红蓝魔导书",
            jp: "この魔導書には N2 の大事な文法が書かれています。ほら、「参加者のレベル（　）、クラスを分ける」——ここには何が入りますか？",
            cn: "这本魔导书里写着 N2 的核心语法。你看，「根据参加者的水平来分班」——这里该填什么呢？",
            choices: [
              {
                jp: "レベル「に応じて」クラスを分けます！",
                cn: "选「に応じて」（根据静态标准做调整）！",
                aff: 15, best: true,
                replyMood: "✨ 眼神发亮",
                replyJp: "大正解です！静的な基準に合わせて調整するときは「に応じて」ですね。もう完全に克服しましたね！",
                replyCn: "完全正确！看静态标准做调整就是『に応じて』呢。你已经彻底克服头号弱项啦！",
                note: "消灭你的历史红牌头号弱项：静态标准→に応じて；同步渐进变化→につれて！"
              },
              {
                jp: "レベル「につれて」クラスを分けます。",
                cn: "选「につれて」（随着……逐渐变化）。",
                aff: 4, best: false,
                replyMood: "📝 轻声提醒",
                replyJp: "あっ、惜しい！「につれて」は『年を取るにつれて』のように徐々に変化するときです。基準で分けるなら「に応じて」ですよ。",
                replyCn: "啊，差点点！『につれて』用于『随着年龄增长』这种渐进变化；按标准分班要用『に応じて』哦。",
                note: "高频易错：看到 年齢/レベル/希望＋分ける/変える → 锁死 に応じて！"
              },
              {
                jp: "レベル「に伴って」クラスを分けます。",
                cn: "选「に伴って」（伴随宏观事件）。",
                aff: 4, best: false,
                replyMood: "📝 轻声提醒",
                replyJp: "「に伴って」は台風の接近やスマホの普及など、大きな出来事の連鎖反応に使うんですよ。",
                replyCn: "『に伴って』用于台风接近、手机普及这类宏观事件的连锁反应哦。",
                note: "三兄弟辨析：标准调整(に応じて) vs 渐进同步(につれて) vs 大事件连锁(に伴って)！"
              }
            ]
          },
          {
            mood: "🕯️ 暖灯祈祷",
            jp: "お疲れさま！今夜、教会の食堂で温かいスープを用意しました。よかったら一緒に食べていきませんか？",
            cn: "辛苦啦！今晚我在教会食堂准备了热汤。如果不介意的话，要不要一起吃点再走？",
            choices: [
              {
                jp: "わざわざありがとうございます！ぜひご一緒させてください。",
                cn: "劳您特意准备，太感谢了！请一定让我一起吃。",
                aff: 15, best: true,
                replyMood: "💗 脸颊微红",
                replyJp: "ふふ、喜んでいただけて嬉しいです。温かい料理は、冷めないうちにいただきましょうね♪",
                replyCn: "呼呼，你能喜欢我就太开心了。热乎的料理，我们趁还没凉（冷めないうちに）赶紧吃吧♪",
                note: "地道敬语回应「わざわざ（特意）＋ させてください（请允许我）」＋ 蓝宝书「冷めないうちに（趁热）」！"
              },
              {
                jp: "せっかくですが、今から魔王城の模試を解かなきゃいけなくて…。",
                cn: "虽然难得，但我现在必须去做魔王城模考……（委婉拒绝）",
                aff: 10, best: false,
                replyMood: "😊 贴心理解",
                replyJp: "まあ、勉強熱心ですね！じゃあ水筒に入れておきますから、休憩のときに飲んでくださいね。",
                replyCn: "哇，学习真刻苦呢！那我帮你装进保温杯，休息的时候喝哦。",
                note: "N2 听力問題4 黄金委婉拒绝模板：「せっかくですが、ちょっと…（虽然难得，但是…）」！"
              },
              {
                jp: "いいえ、スープを飲みかねないです。",
                cn: "不用了，我可能会出坏事喝汤。（误用 かねない）",
                aff: 3, best: false,
                replyMood: "🤭 忍俊不禁",
                replyJp: "えっ、私のスープそんなに危ないですか？(笑) 断るときは「かねます（不便）」、悪い可能性は「かねない」ですよ！",
                replyCn: "诶，我的汤有那么危险吗(笑)？委婉不便做是『かねます』，可能出坏事才是『かねない』哦！",
                note: "双胞胎必考：かねない(可能出坏事) vs かねます(难以/不便，商务拒绝)！"
              }
            ]
          }
        ]
      },
      {
        id: "aria-ch2",
        title: "第2章：雨夜の図書館と助詞の約束",
        reqAff: 30,
        badge: "好感 ≥ 30 解锁",
        steps: [
          {
            mood: "🌧️ 窗外细雨",
            jp: "雨が降ってきましたね。ねえ、この前つまずいていた助詞、今なら秒殺できるか試しても差し支えないでしょうか？",
            cn: "下起雨来了呢。呐，之前卡住的助词，我现在考考你能不能秒杀，不介意（差し支えない）吧？",
            choices: [
              {
                jp: "ええ、もちろんです！どうぞ出題してください。",
                cn: "嗯，当然可以！请尽管出题吧。",
                aff: 15, best: true,
                replyMood: "😊 自信满满",
                replyJp: "素敵な敬語の返し方ですね！「差し支えないでしょうか」には「ええ、どうぞ」が完璧な応答です。",
                replyCn: "很棒的敬语回应呢！听到『差し支えないでしょうか（不碍事吗）』，回『ええ、どうぞ』满分！",
                note: "N2 听力即时应答高频敬语：「差し支えない（没有妨碍/没关系）」！"
              },
              {
                jp: "はい、とても差し支えますからどうぞ。",
                cn: "是的，非常碍事所以请吧。（前后矛盾）",
                aff: 4, best: false,
                replyMood: "😅 温柔提醒",
                replyJp: "「差し支える」は『邪魔になる・困る』という意味なので、OKなら「差し支えありません」と否定で答えますよ！",
                replyCn: "『差し支える』是妨碍/不便的意思，同意时要用否定『差し支えありません』哦！",
                note: "注意别被否定词绕晕：差し支えない ＝ 没关系！"
              },
              {
                jp: "ちょっと待って、まず深呼吸してからにするね。",
                cn: "稍等一下，我先深呼吸再开始哦。",
                aff: 10, best: false,
                replyMood: "🌸 轻笑点头",
                replyJp: "ふふ、「まず～てから」の順番バッチリですね。じゃあ準備ができたら行きますよ。",
                replyCn: "呼呼，『まず～てから（先做A再做B）』的顺序用得很地道呢，准备好就开始咯。",
                note: "听力問題1 课题理解核心信号词：「まず～てから」！问接下来先做什么就盯它！"
              }
            ]
          },
          {
            mood: "⚡ 助词突击考验",
            jp: "問題です！「新しい企画案（　）反対する人が多いので、みんなで真剣に問題（　）取り組む必要がある。」——助詞の組み合わせは？",
            cn: "出题咯！「反对新企划案的人很多，所以大家有必要认真处理问题。」——助词组合是？",
            choices: [
              {
                jp: "「に」反対する ／ 問題「に」取り組む！両方とも「に」！",
                cn: "全部都是「に」！（意見に反対する ＋ 問題に取り組む）",
                aff: 18, best: true,
                replyMood: "💖 欢呼拍手",
                replyJp: "すごい！完璧です！中国語につられず『に』をロックオンできましたね！ご褒美に熱いお茶を淹れますね♪",
                replyCn: "太厉害了！满分！完全没被中文直译带偏，精准锁死了『に』呢！奖励你一杯热茶♪",
                note: "你的核心抢分铁律：意見に反対する / 問題に取り組む / 説明に納得する / 指示に従う，清一色用「に」！"
              },
              {
                jp: "「を」反対する ／ 問題「を」取り組む。",
                cn: "用「を」。（中式直译陷阱！）",
                aff: 4, best: false,
                replyMood: "🥺 轻点书页",
                replyJp: "あぁ、中国語の『反对意见・处理问题』に引っ張られちゃいましたね。日本語ではどちらも「に」が固定搭配ですよ！",
                replyCn: "啊，被中文直译拉偏了呢。日语里这两个都是死搭配「に」哦，记进错题本再也不错！",
                note: "绝对避坑：绝不按中文动宾结构瞎填「を」，先看句末动词锁固定助词！"
              },
              {
                jp: "「で」反対する ／ 問題「を」取り組む。",
                cn: "用「で」和「を」。",
                aff: 3, best: false,
                replyMood: "📖 耐心讲解",
                replyJp: "「で」は『会議で話し合う』のような場所・手段に使います。反対する・取り組むの対象は「に」ですよ。",
                replyCn: "『で』用于『会議で話し合う』这种动作场合；反对和投入的对象都是『に』哦。",
                note: "に(投入/赞成反对对象) vs を(经过离开/宾语) vs で(会议等活动场所)！"
              }
            ]
          }
        ]
      },
      {
        id: "aria-ch3",
        title: "第3章：12月6日の誓い・必勝の祈り",
        reqAff: 75,
        badge: "好感 ≥ 75 解锁",
        steps: [
          {
            mood: "✨ 星空圣堂",
            jp: "いよいよ本番が目の前ですね。ここまで毎日頑張ってきたあなたが合格するのは、地道な努力の成果（　）と思います。",
            cn: "正式考试终于就在眼前了呢。一路坚持到现在的你能合格，我觉得无非就是脚踏实地努力的成果（　）。",
            choices: [
              {
                jp: "「にほかならない」ですね！アリアさんの応援のおかげです。",
                cn: "是「にほかならない（无非就是/正是）」！也多亏了艾莉亚的应援。",
                aff: 20, best: true,
                replyMood: "💗 感动落泪",
                replyJp: "…そんなこと言われたら、嬉しくて涙を流さずにはいられないじゃないですか。本番、絶対に90点以上掴み取って帰ってきてくださいね！",
                replyCn: "……你这么说，人家高兴得都要禁不住流眼泪（ずにはいられない）了呀。上考场，一定要稳稳拿下 90 分以上回来见我哦！",
                note: "压轴 N2 书面双绝：「～にほかならない（无非正是…）」＋「～ずにはいられない（情不自禁…）」！"
              },
              {
                jp: "「とは限らない」ですね、頑張ります！",
                cn: "是「とは限らない（未必如此）」！我会加油的！",
                aff: 8, best: false,
                replyMood: "😊 俏皮鼓脸",
                replyJp: "もうっ、謙遜しすぎですよ！「とは限らない」は部分否定。ここは自信を持って「にほかならない」と言い切りましょう！",
                replyCn: "真是的，太谦虚啦！『とは限らない』是未必如此。这时候要自信地说『にほかならない』呀！",
                note: "区分：とは限らない(未必如此) vs にほかならない(无非正是，强烈断定)！"
              },
              {
                jp: "「わけがない」と思います。",
                cn: "我觉得「わけがない（不可能）」。",
                aff: 4, best: false,
                replyMood: "😠 温柔抗议",
                replyJp: "「わけがない」は『絶対ありえない』という意味ですよ！自分の努力を信じないわけにはいかないんですから！",
                replyCn: "『わけがない』是绝不可能的意思啦！都努力这么久了，怎么能不相信自己呢（～ないわけにはいかない）！",
                note: "必考对比：わけがない(绝不可能) vs ないわけにはいかない(不能不/必须)！"
              }
            ]
          }
        ]
      }
    ]
  },

  {
    id: "sakurai",
    name: "桜井先輩（樱井学姐）",
    shortName: "樱井学姐",
    title: "京都学院の首席先輩 · 赤シートと速攻の達人",
    portrait: null, // 渲染时取 RPG_SPRITES["portrait-sakurai"]
    themeColor: "#294c8a",
    supportSkillName: "⚡ 先輩の赤シート一閃 (20 MP)",
    supportSkillDesc: "在战斗中召唤樱井学姐联手：本回合直接斩除 1 个错项并赋予 1.8x 暴击增益（随好感度增强）！",
    greetingJp: "よっ、後輩くん！赤シートの準備はいい？N2なんてポイント押さえれば余裕で突破できるんだから！",
    greetingCn: "哟，学弟/学妹！赤片遮罩准备好了吗？N2 只要抓住得分点，轻轻松松就能突破啦！",
    giftThanksFavJp: "えっ、これ私に！？センス良すぎじゃない？よし、お礼にN2の極秘裏ワザ全部教えてあげる！",
    giftThanksNormalJp: "おっ、気が利くじゃん！ありがとう、これで一気にやる気出てきたよ！",
    chapters: [
      {
        id: "sakurai-ch1",
        title: "第1章：放課後の和風カフェ特訓",
        reqAff: 0,
        badge: "好感 Lv.1 开放",
        steps: [
          {
            mood: "😉 自信眨眼",
            jp: "はい、資料、机の上に置いといたからね。聴解の問題4、口語縮約が聞き取れないと痛いよ？今の「置いといた」どういう意味？",
            cn: "喏，资料我已经提前放桌上了哦（置いといた）。听力问题4听不懂口语缩约可吃亏啦？刚才的「置いといた」啥意思？",
            choices: [
              {
                jp: "「置いておいた（提前放好了）」ですね！ありがとう、後で確認しておくよ！",
                cn: "是「置いておいた（提前放好了）」！谢谢学姐，我等会儿确认！",
                aff: 15, best: true,
                replyMood: "🌟 竖起大拇指",
                replyJp: "ナイス反応！ついでに「～ちゃった＝てしまった」「～なきゃ＝なければならない」もセットで頭に入れときなよ！",
                replyCn: "反应绝佳！顺手把『～ちゃった(てしまった)』『～なきゃ(なければならない)』也打包焊死在脑子里哦！",
                note: "聴解問題4 必杀口语缩约三大天王：とく(ておく) / ちゃう(てしまう) / なきゃ(なければならない)！"
              },
              {
                jp: "「置いていた」の丁寧語ですよね？",
                cn: "是「置いていた」的敬语吧？",
                aff: 5, best: false,
                replyMood: "😏 敲敲黑板",
                replyJp: "ブブー！縮約形はカジュアルな口語だよ。「～ておく（提前做好）」が縮んで「～とく」になるんだ！",
                replyCn: "答错咯！缩约形是地道口语啦，『～ておく（提前做好）』缩略成『～とく』！",
                note: "听解必记：置いといた ＝ 置いておいた（提前放好了）！"
              },
              {
                jp: "「起きといた」つまり早起きしたってこと！",
                cn: "是「起きといた」也就是早起了的意思！",
                aff: 4, best: false,
                replyMood: "😆 忍不住大笑",
                replyJp: "あはは、資料が早起きしたら怖いでしょ！置く（おく）＋ ておく ＝ 置いといた！次からは一発で聞き取ってね。",
                replyCn: "哈哈哈，资料自己早起也太吓人了吧！置く＋ておく＝置いといた！下次要一秒听出来哦。",
                note: "动词原形辨音：置く(放)→置いておいた→置いといた！"
              }
            ]
          },
          {
            mood: "🍵 抿口抹茶",
            jp: "じゃあ第2問！読解で『確かに一人で運動するのは気楽だ。しかし、続けるのは難しい』って書いてあったら、筆者の本当の主張はどっち？",
            cn: "那第2题！阅读里写『确实一个人运动很轻松。但是，坚持下去很难』，作者真正的主张是哪边？",
            choices: [
              {
                jp: "「しかし」の後ろ！一人だと続けにくいから工夫が必要、が本音です！",
                cn: "在「しかし」后面！一个人难坚持才是作者真正想说的！",
                aff: 15, best: true,
                replyMood: "💖 超级满意",
                replyJp: "完璧！！「確かにA。しかしB。」の鉄板パターンだね。それと『絶対に・全く～ない』みたいな極端な選択肢も即バツだよ！",
                replyCn: "满分！！这就是『確かにA。しかしB。』的铁板结构！另外看到『絶対に/全く～ない』这种极端选项直接打叉哦！",
                note: "复盘你的真实阅读经验：先抑后扬转折定主旨＋排除极端词！"
              },
              {
                jp: "前半の「一人で運動するのは気楽だ」が結論です！",
                cn: "前半句「一个人运动很轻松」是结论！",
                aff: 4, best: false,
                replyMood: "😤 鼓腮吐槽",
                replyJp: "コラッ、一番分かりやすい罠に引っかかったな！日本語の文章は譲歩の「確かに」を捨てて、「しかし」の後を拾うのが鉄則！",
                replyCn: "喂，踩进最经典的陷阱啦！日语文章的铁律是扔掉让步的『確かに』，死盯『しかし』后面！",
                note: "阅读保底 28+ 核心：作者观点 100% 站在逆接词（しかし/ところが/だが）之后！"
              },
              {
                jp: "運動は全く必要ないと言っています。",
                cn: "作者说完全没必要运动。",
                aff: 3, best: false,
                replyMood: "🙅‍♀️ 举牌打叉",
                replyJp: "ほら出た「全く～ない」の極端トラップ！N2の筆者はそんな過激なことはめったに言わないから、すぐ消去してOK！",
                replyCn: "看，『全く～ない』极端词陷阱又来了！N2 作者几乎不说这种绝对极端的话，直接排除！",
                note: "考场秒排法则：绝对化极端词（絶対に/すべて/必要はない）90% 是干扰项！"
              }
            ]
          }
        ]
      },
      {
        id: "sakurai-ch2",
        title: "第2章：副詞トラップと★並び替えの極意",
        reqAff: 30,
        badge: "好感 ≥ 30 解锁",
        steps: [
          {
            mood: "🔥 考前特训模式",
            jp: "親切のつもりで手伝ったのに、（　）相手の迷惑になってしまった——さあ、ここは「むしろ」と「かえって」、どっち？",
            cn: "本来是好心想帮忙，结果（　）反而给对方添了麻烦——来，这里选「むしろ」还是「かえって」？",
            choices: [
              {
                jp: "「かえって」！好意が裏目に出て予想と逆の結果になったから！",
                cn: "选「かえって」！因为好心办坏事，结果与预期相反！",
                aff: 18, best: true,
                replyMood: "🤩 眼睛放光",
                replyJp: "お見事！まさに「適得其反＝かえって」だね！これで語彙・文法どっちに出ても瞬殺確定！",
                replyCn: "干得漂亮！正是『适得其反＝かえって』！这下不管词汇还是语法考到都稳稳秒杀！",
                note: "高频副词王牌辨析：かえって(适得其反/反效果) vs むしろ(比较之下倒不如说更倾向)！"
              },
              {
                jp: "「むしろ」のほうが自然かな？",
                cn: "是不是「むしろ」更自然？",
                aff: 5, best: false,
                replyMood: "🧐 晃晃手指",
                replyJp: "「むしろ」はAよりBのほうがまだマシ・近いって比較だよ。予想と逆の悪い結果（迷惑になった）なら「かえって」一択！",
                replyCn: "『むしろ』是比较后倒不如说；好心却添了麻烦（与预期相反的坏结果）必选『かえって』！",
                note: "例句对比：過度な保護はかえって成長を妨げる（适得其反）！"
              },
              {
                jp: "「あらかじめ」で事前準備！",
                cn: "选「あらかじめ（事先）」！",
                aff: 3, best: false,
                replyMood: "😅 无奈笑",
                replyJp: "事前に迷惑かける気満々じゃん！(笑) 「あらかじめ」は『あらかじめ予約する』みたいに事前準備だよ〜。",
                replyCn: "听起来像提前蓄谋给人添麻烦一样(笑)！『あらかじめ』是事先准备哦～",
                note: "副词串联：あらかじめ(事先) / おのずと(自然而然) / あえて(明知困难刻意)！"
              }
            ]
          }
        ]
      },
      {
        id: "sakurai-ch3",
        title: "第3章：合格祝いの京都カフェへ",
        reqAff: 75,
        badge: "好感 ≥ 75 解锁",
        steps: [
          {
            mood: "🌸 夕阳樱花",
            jp: "ねえ、12月6日の試験が終わったらさ、合格祝いに京都の抹茶パフェ食べに行こうよ！あ、もちろん…受かるに決まってるよね？",
            cn: "呐，12 月 6 号考完试之后，我们去吃京都抹茶芭菲庆祝合格吧！啊，当然……肯定会考过的吧？",
            choices: [
              {
                jp: "もちろんです！先輩の特訓の成果、本番で存分に発揮してきます！",
                cn: "当然！我会把学姐特训的成果在考场上充分发挥（発揮する）出来的！",
                aff: 20, best: true,
                replyMood: "💗 难得害羞",
                replyJp: "っ…急に真面目なこと言うなよもう！…でも約束だからね。最高の点数持って帰ってきたら、パフェは私のおごりにしてあげる！",
                replyCn: "唔……别突然说这么正经的话嘛！……不过拉钩说好了哦。带着好成绩回来，芭菲学姐请客！",
                note: "红宝书高频搭配：「実力・成果を発揮する（发挥实力/成果）」＋ 蓝宝书「～に決まっている（肯定…）」！"
              },
              {
                jp: "せっかくですが、試験の後はぐっすり寝たいです！",
                cn: "虽然难得，但考完我想呼呼大睡（ぐっすり）！",
                aff: 12, best: false,
                replyMood: "😆 叉腰大笑",
                replyJp: "あはは、正直でよろしい！じゃあぐっすり寝て体力を回復した上で、次の日にでも行こうな！",
                replyCn: "哈哈哈，够坦率！那就等你睡饱恢复体力之后（～た上で），第二天再去吧！",
                note: "红宝书拟态副词「ぐっすり眠る（熟睡）」＋ 蓝宝书「～た上で（先做A再做B）」！"
              },
              {
                jp: "うっかり受験票を忘れそうです…。",
                cn: "我感觉会一不小心（うっかり）忘带准考证……",
                aff: 6, best: false,
                replyMood: "😱 瞬间紧张",
                replyJp: "おいおい、それだけは絶対ダメ！前の夜にあらかじめカバンに入れといて、確認を怠るなよ！",
                replyCn: "喂喂，唯独这个绝对不行！前一天晚上事先（あらかじめ）放包里，千万别疏忽确认（確認を怠る）哦！",
                note: "考前防坑连击：うっかり(一不小心) ＋ あらかじめ(事先) ＋ 確認を怠る(疏忽确认)！"
              }
            ]
          }
        ]
      }
    ]
  }
];
