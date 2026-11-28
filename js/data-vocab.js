// ============================================================================
// JLPT N2 90分保过突击抢分网站 · 专属词库 / 核心语法 / 考前冲刺计划数据
// 深度融合个人 ChatGPT 刷题记录（2026年12月6日 N2 考前终极突击定制）
// ============================================================================

window.N2_DATA = window.N2_DATA || {};

// 个人画像与真实暴露薄弱点（源自近期刷题与查词记录）
window.N2_DATA.PROFILE = {
  examDate: "2026-12-06T09:10:00+09:00",
  examLabel: "2026年12月6日（周日）JLPT N2",
  currentLevel: "N3 基础 → N2 90分保过线",
  dailyMinutes: 120,
  passRules: [
    { name: "总分及格线", score: 90, total: 180, target: "目标 95~110 分（稳过）" },
    { name: "语言知识（词汇·语法）", score: 19, total: 60, target: "保底目标 32+ 分" },
    { name: "读解", score: 19, total: 60, target: "保底目标 30+ 分" },
    { name: "听解", score: 19, total: 60, target: "保底目标 30+ 分" }
  ],
  weaknesses: [
    {
      id: "w-oujite",
      level: "红牌·最优先",
      title: "「に応じて」vs「につれて」vs「に伴って」",
      stat: "第2~3轮测试反复错 6 次",
      desc: "看到句子容易混淆“看情况调整(に応じて)”与“两个变化同步渐进(につれて)”。",
      actionTab: "confusables",
      actionTarget: "conf-change"
    },
    {
      id: "w-particles",
      level: "红牌·最优先",
      title: "动词固定助词（に/を/で）与自他动词",
      stat: "助词第1轮 5/10",
      desc: "易按中文直译选错：環境問題に取り組む、公園を散歩する、会議で話し合う、意見に反対する、日本語を話すことができる。",
      actionTab: "confusables",
      actionTarget: "conf-particles"
    },
    {
      id: "w-star",
      level: "黄牌·抢分点",
      title: "★星号句子排序 & 篇章接续词",
      stat: "第4轮排序与「一方で」失分",
      desc: "单句语法已稳，重点练习把 4 个片段按接续先拼通顺，再确认第3位★，以及区分 一方で(对比) / したがって(推论)。",
      actionTab: "quiz",
      actionTarget: "star"
    },
    {
      id: "w-reading",
      level: "黄牌·抢分点",
      title: "阅读同义替换、动作顺序与结论定位",
      stat: "第54/57/58题复盘重点",
      desc: "牢记「词汇相同≠意思相同」；区分“作者指出的问题”与“最终解决方法/结论”（如 偏りがない形で ＝ 偏りなく）。",
      actionTab: "playbook",
      actionTarget: "reading"
    }
  ]
};

// 考前冲刺计划（重点突出最后7天 11/29–12/05，同时保留前13天便于查漏回顾）
window.N2_DATA.SPRINT_DAYS = [
  {
    day: 14, date: "11/29", phase: "终极7天·收网", isFinal7: true,
    focus: "阶段总复盘：语法混合30题 + 70旧词扫盲",
    tasks: [
      { id: "d14-1", cat: "语法", mins: 30, text: "复习第8–13天高频语法，在本站刷完「历史错题回炉」+「语法助词专杀」" },
      { id: "d14-2", cat: "词汇", mins: 20, text: "用「赤シート」遮罩复查个人亲查词 + 近5天50词，标出红牌词，不盲目贪新" },
      { id: "d14-3", cat: "阅读", mins: 35, text: "限时完成 2 篇短中篇 + 1 篇信息检索，练习标出「しかし/つまり」定位句" },
      { id: "d14-4", cat: "听力", mins: 35, text: "用本站语音刷完 12 道「即时应答」+ 跟读 15 组固定应答套路" }
    ]
  },
  {
    day: 15, date: "11/30", phase: "终极7天·模考1", isFinal7: true,
    focus: "模考卷①前半：语言知识 + 阅读前半 + 复听",
    tasks: [
      { id: "d15-1", cat: "语法", mins: 30, text: "限时完成模考卷①语言知识（词汇·语法），星号题务必先拼通全句" },
      { id: "d15-2", cat: "词汇", mins: 20, text: "把模考①生词/错词录入本站「自定义手记」，重点核对汉字读音与助词" },
      { id: "d15-3", cat: "阅读", mins: 35, text: "完成模考卷①阅读前半（优先做信息检索 + 短篇稳拿送分）" },
      { id: "d15-4", cat: "听力", mins: 35, text: "不盲目刷海量新题，精听错题20分钟，重点抓「でも/やっぱり/～てから」" }
    ]
  },
  {
    day: 16, date: "12/01", phase: "终极7天·模考1", isFinal7: true,
    focus: "模考卷①后半：吃透错题 + 正式限时听力",
    tasks: [
      { id: "d16-1", cat: "语法", mins: 30, text: "逐题复盘昨日语法错题，集中对比「に応じて/につれて/に伴って」与助词" },
      { id: "d16-2", cat: "词汇", mins: 20, text: "只刷本站「红牌词 + 错词」遮罩抽背，目标看到词 2 秒反应出中文与助词" },
      { id: "d16-3", cat: "阅读", mins: 35, text: "完成模考卷①剩余阅读并分析错因：排除极端项，核对同义替换" },
      { id: "d16-4", cat: "听力", mins: 35, text: "按正式考场节奏做完模考①听力（先扫选项预判，绝不纠结上一题）" }
    ]
  },
  {
    day: 17, date: "12/02", phase: "终极7天·弱项爆破", isFinal7: true,
    focus: "定向抢分：相似语法 + 助词 + 星号排序",
    tasks: [
      { id: "d17-1", cat: "语法", mins: 30, text: "通刷本站 8 张「易混辨析专题卡」+ 12 道★星号排序可视化特训" },
      { id: "d17-2", cat: "词汇", mins: 20, text: "重点突破自他动词对与易混动词组（欠ける/欠かす/補う/損なう、試す/試みる）" },
      { id: "d17-3", cat: "阅读", mins: 35, text: "精练中篇 2 篇 + 信息检索 1 题（信息检索目标 100% 正确率、4分钟搞定）" },
      { id: "d17-4", cat: "听力", mins: 35, text: "专项强攻最弱听力题型（推荐保底必拿：问题4即时应答 + 问题1课题理解）" }
    ]
  },
  {
    day: 18, date: "12/03", phase: "终极7天·模考2", isFinal7: true,
    focus: "模考卷②前半：卡表练配速（防阅读做不完）",
    tasks: [
      { id: "d18-1", cat: "语法", mins: 30, text: "限时完成模考卷②语言知识（控制词汇+语法在 35 分钟内，给阅读留足 70 分钟）" },
      { id: "d18-2", cat: "词汇", mins: 20, text: "记录模考②错词并加入本站错题本，复习个人亲查词（壁際/駆け込む/奪う等）" },
      { id: "d18-3", cat: "阅读", mins: 35, text: "限时完成模考卷②阅读前半，遇到超难长难句果断抓主干与转折句" },
      { id: "d18-4", cat: "听力", mins: 35, text: "复听此前错过的听力题 20 分钟 + 过一遍高频口语缩约与委婉拒绝" }
    ]
  },
  {
    day: 19, date: "12/04", phase: "终极7天·模考2", isFinal7: true,
    focus: "模考卷②收尾：错题清零 + 节奏定型",
    tasks: [
      { id: "d19-1", cat: "语法", mins: 30, text: "清空本站「错题红黑榜」里所有未掌握题目，确保常考逻辑 0 失误" },
      { id: "d19-2", cat: "词汇", mins: 20, text: "只看红牌词与助词搭配表（～に納得する/取り組む/従う/気づく/欠ける）" },
      { id: "d19-3", cat: "阅读", mins: 35, text: "完成模考②阅读后半，复盘「筆者の考え」结论定位法" },
      { id: "d19-4", cat: "听力", mins: 35, text: "完整走一遍模考②听力，适应连续 50 分钟专注听音的状态" }
    ]
  },
  {
    day: 20, date: "12/05", phase: "考前最后一天", isFinal7: true,
    focus: "轻量保温：只看红牌与易混，早睡稳心态",
    tasks: [
      { id: "d20-1", cat: "语法", mins: 25, text: "快速过一遍最易混的 15 个核心语法与 8 张辨析口诀卡，不学任何冷门新语法" },
      { id: "d20-2", cat: "词汇", mins: 20, text: "浏览个人亲查词与红牌词，保持熟悉感，不再背生僻词" },
      { id: "d20-3", cat: "阅读", mins: 20, text: "做 1 篇短篇 + 1 道信息检索找手感，背熟考场做题顺序与时间分配" },
      { id: "d20-4", cat: "听力", mins: 20, text: "轻听 15 分钟即时应答磨耳朵；核对准考证、2B铅笔、橡皮、手表，早点休息！" }
    ]
  }
];

// 专属 N2 高频词库（完整整合你的个人亲查词 + 每日十词 + 阅读高频词，共 140 词）
// category: 'personal' | 'sprint' | 'daily' | 'reading'
window.N2_DATA.VOCAB = [
  // ================= 1. 个人亲查必杀词（你亲自查问/拍照问过的词，25词） =================
  { id: "v-p01", cat: "personal", word: "乱れる", kana: "みだれる", meaning: "混乱、紊乱、凌乱（自动词）", collocation: "生活リズムが乱れる / 髪が乱れる", example: "試験前で生活リズムが乱れている。", translation: "考前生活作息紊乱了。", tip: "自动词配「が」；他动词是 乱す（みだす）", priority: "high" },
  { id: "v-p02", cat: "personal", word: "険しい", kana: "けわしい", meaning: "陡峭的、险峻的；表情严峻的", collocation: "険しい山道 / 険しい表情", example: "山頂までの道はとても険しい。", translation: "通往山顶的路非常陡峭。", tip: "注意完整写法是「険しい」，不要漏掉「しい」", priority: "high" },
  { id: "v-p03", cat: "personal", word: "眩しい", kana: "まぶしい", meaning: "耀眼的、刺眼的", collocation: "日差しが眩しい", example: "朝の日差しが眩しくて目が覚めた。", translation: "清晨的阳光太刺眼，把我照醒了。", tip: "完整写法「眩しい」，听力生活场景常出现", priority: "high" },
  { id: "v-p04", cat: "personal", word: "機嫌", kana: "きげん", meaning: "心情、情绪", collocation: "機嫌がいい / 機嫌が悪い / 機嫌を取る", example: "今日の課長は機嫌が良さそうだ。", translation: "今天的课长看起来心情不错。", tip: "听力人物态度题高频词！", priority: "high" },
  { id: "v-p05", cat: "personal", word: "布", kana: "ぬの", meaning: "布、布料", collocation: "布で拭く（ふく）", example: "柔らかい布でテーブルを拭く。", translation: "用柔软的布擦桌子。", tip: "使用工具/材料用助词「で」", priority: "normal" },
  { id: "v-p06", cat: "personal", word: "駆け込む", kana: "かけこむ", meaning: "跑进去、匆忙冲进去", collocation: "電車に駆け込む / 駆け込み乗車", example: "ドアが閉まる直前に電車に駆け込んだ。", translation: "在车门关闭前一刻冲进了电车。", tip: "移动到达点用助词「に」；日本电车广播天天听「駆け込み乗車はおやめください」", priority: "high" },
  { id: "v-p07", cat: "personal", word: "飛び出す", kana: "とびだす", meaning: "突然冲出、跳出", collocation: "道路に飛び出す / 部屋を飛び出す", example: "子どもが急に道路に飛び出した。", translation: "孩子突然冲到马路上。", tip: "「飛ぶ（とぶ）」复合动词：飛び出す(冲出) / 飛び込む(跳入)", priority: "high" },
  { id: "v-p08", cat: "personal", word: "壁際", kana: "かべぎわ", meaning: "墙边、靠墙的位置", collocation: "壁際に立つ / 壁際に机を置く", example: "大きな本棚は壁際に置いたほうがいい。", translation: "大书架还是靠墙放比较好。", tip: "「際」在复合词后浊音读 ぎわ：窓際(窗边)、水際(水边)、瀬戸際(紧要关头)、間際(即将…之际)；单独读 さい 表“……的时候”", priority: "high" },
  { id: "v-p09", cat: "personal", word: "押す", kana: "おす", meaning: "推、按、盖章", collocation: "ドアを押す / ボタンを押す / 印鑑を押す", example: "このボタンを押すと、ドアが開きます。", translation: "一按这个按钮，门就会打开。", tip: "「押すと」＝一按就……（「と」表自然/必然结果）", priority: "normal" },
  { id: "v-p10", cat: "personal", word: "蹴る", kana: "ける", meaning: "踢、踹；拒绝（提议等）", collocation: "ボールを蹴る / 提案を蹴る", example: "せっかくの提案を蹴ってしまった。", translation: "把难得的提议给拒绝了。", tip: "五段动词，配助词「を」；注意别和片假名 ケール(羽衣甘蓝) 混", priority: "high" },
  { id: "v-p11", cat: "personal", word: "奪う", kana: "うばう", meaning: "夺取、抢夺、剥夺", collocation: "AからBを奪う / 自由を奪う / 目を奪う", example: "過度な保護は子どもから成長の機会を奪う。", translation: "过度保护会剥夺孩子的成长机会。", tip: "阅读真题高频！固定结构「AからBを奪う」", priority: "high" },
  { id: "v-p12", cat: "personal", word: "消える", kana: "きえる", meaning: "消失、熄灭（自动词）", collocation: "電気が消える / 不安が消える", example: "停電で部屋の電気が消えた。", translation: "因为停电，房间的灯灭了。", tip: "自动词「が消える」vs 他动词「を消す（けす）」", priority: "high" },
  { id: "v-p13", cat: "personal", word: "傷つく", kana: "きずつく", meaning: "受伤、感情受伤害（自动词）", collocation: "心が傷つく / 言葉に傷つく", example: "彼の何気ない一言に深く傷ついた。", translation: "被他不经意的一句话深深伤害了。", tip: "自动词 傷つく(受伤害) vs 他动词 傷つける(伤害别人)", priority: "high" },
  { id: "v-p14", cat: "personal", word: "気づく", kana: "きづく", meaning: "注意到、察觉到、意识到", collocation: "間違いに気づく / 変化に気づく", example: "自分の弱点に気づくことが大切だ。", translation: "意识到自己的弱点很重要。", tip: "必考助词「～に気づく」！区分：気をつける(小心) / 気になる(在意) / 気にする(介意)", priority: "high" },
  { id: "v-p15", cat: "personal", word: "振り込み", kana: "ふりこみ", meaning: "汇款、银行转账", collocation: "銀行振込 / 口座に振り込む / 振込手数料", example: "来週の金曜日までに口座に振り込んでください。", translation: "请在下周五之前汇款到账户。", tip: "切勿与 振り仮名（ふりがな，汉字注音）混淆！日本生活&听力高频", priority: "high" },
  { id: "v-p16", cat: "personal", word: "帯びる", kana: "おびる", meaning: "带有、具有、肩负", collocation: "熱を帯びる / 緊張感を帯びる / 使命を帯びる", example: "試合終盤、会場は緊張感を帯びてきた。", translation: "比赛尾声，会场渐渐带上了紧张感。", tip: "名词「帯（おび）」= 腰带/地带(時間帯)；动词「帯びる」搭配助词「を」", priority: "high" },
  { id: "v-p17", cat: "personal", word: "瀬戸際", kana: "せとぎわ", meaning: "紧要关头、生死攸关之际", collocation: "瀬戸際に立つ", example: "会社は今、存続の瀬戸際に立たされている。", translation: "公司现在正处于存亡的紧要关头。", tip: "「～際(ぎわ)」家族常考词，与 壁際/窓際/間際 一起记", priority: "normal" },
  { id: "v-p18", cat: "personal", word: "間際", kana: "まぎわ", meaning: "即将……之际、临近", collocation: "出発の間際 / 締切間際", example: "出発の間際になって忘れ物に気づいた。", translation: "临近出发时才发现忘了东西。", tip: "听力时间紧迫场景高频词", priority: "normal" },
  { id: "v-p19", cat: "personal", word: "傷つける", kana: "きずつける", meaning: "伤害别人、损伤某物（他动词）", collocation: "人を傷つける / 自尊心を傷つける", example: "相手を傷つけるような言い方は避けたい。", translation: "想避免会伤害对方的说法。", tip: "他动词配「を」；自「傷つく」配「が/に」", priority: "high" },
  { id: "v-p20", cat: "personal", word: "気にする", kana: "きにする", meaning: "介意、放在心上（主动在意）", collocation: "細かいことを気にする", example: "失敗してもあまり気にしないでください。", translation: "就算失败了也请别太放在心上。", tip: "「を気にする」(主观介意) vs 「が気になる」(自然而然挂念)", priority: "high" },
  { id: "v-p21", cat: "personal", word: "包む", kana: "つつむ", meaning: "包裹、包起来", collocation: "木の葉で卵を包む / プレゼントを包む", example: "卵を木の葉で丁寧に包んでから落とす。", translation: "用树叶把虫卵仔细包裹后再扔下。", tip: "第54题阅读核心动词！材料用「で」、对象用「を」", priority: "normal" },
  { id: "v-p22", cat: "personal", word: "落とす", kana: "おとす", meaning: "使掉落、扔下；弄丢（他动词）", collocation: "地面に落とす / 財布を落とす", example: "うっかり財布を落としてしまった。", translation: "一不小心把钱包弄丢了。", tip: "自「落ちる(掉落)」vs 他「落とす(使其掉落)」", priority: "high" },
  { id: "v-p23", cat: "personal", word: "産む", kana: "うむ", meaning: "生育、产卵；产生（成果）", collocation: "卵を産む / 新しい価値を生む", example: "この虫は木の葉に卵を産む。", translation: "这种虫在树叶上产卵。", tip: "自「生まれる」vs 他「産む/生む」", priority: "normal" },
  { id: "v-p24", cat: "personal", word: "育つ", kana: "そだつ", meaning: "成长、长大（自动词）", collocation: "子どもが育つ / 幼虫が育つ", example: "自然豊かな環境で育った。", translation: "在自然丰富的环境中长大。", tip: "自「育つ(成长)」vs 他「育てる(养育、培养)」", priority: "high" },
  { id: "v-p25", cat: "personal", word: "孵る", kana: "かえる", meaning: "孵化（自动词）", collocation: "卵から孵る / 中で孵った幼虫", example: "中で孵った幼虫は葉を食べて成長する。", translation: "在里面孵化的幼虫吃树叶长大。", tip: "第54题原文关键替换：「孵った幼虫」＝「生まれた幼虫」", priority: "normal" },

  // ================= 2. 考前冲刺核心词（11/24–11/28 五天高含金量 45 词） =================
  { id: "v-s01", cat: "sprint", word: "踏まえる", kana: "ふまえる", meaning: "以……为依据、考虑到、立足于", collocation: "調査結果を踏まえて判断する", example: "過去の経験を踏まえ、今後の計画を立てる。", translation: "立足于过去的经验，制定今后的计划。", tip: "N2 议论文和听力会议讨论超高频！常以「～を踏まえて」出现", priority: "high" },
  { id: "v-s02", cat: "sprint", word: "一概に", kana: "いちがいに", meaning: "一概地、笼统地（后接否定）", collocation: "一概に～とは言えない", example: "値段が高いからといって、一概に良いとは言えない。", translation: "不能因为价格贵就一概而论地说好。", tip: "呼应否定！阅读判断作者“不绝对化”态度必看", priority: "high" },
  { id: "v-s03", cat: "sprint", word: "必ずしも", kana: "かならずしも", meaning: "未必、不一定（后接否定）", collocation: "必ずしも～とは限らない", example: "努力が必ずしも報われるとは限らない。", translation: "努力未必一定会有回报。", tip: "和「とは限らない」铁搭档！", priority: "high" },
  { id: "v-s04", cat: "sprint", word: "むしろ", kana: "むしろ", meaning: "反而、倒不如说（比较后更倾向另一方）", collocation: "むしろ～のほうがいい", example: "失敗はむしろ良い経験になった。", translation: "失败倒不如说成了一次好经历。", tip: "区分 かえって(实际结果与预期相反) vs むしろ(比较后更倾向于)", priority: "high" },
  { id: "v-s05", cat: "sprint", word: "あえて", kana: "あえて", meaning: "特意、敢于、明知困难仍主动去做", collocation: "あえて難しい道を選ぶ / あえて言う", example: "あえて厳しい意見を言うことにした。", translation: "特意决定说出严厉的意见。", tip: "阅读作者态度关键词：主动迎难而上", priority: "high" },
  { id: "v-s06", cat: "sprint", word: "捉える", kana: "とらえる", meaning: "捕捉、理解、看待", collocation: "物事を客観的に捉える / 本質を捉える", example: "問題を感情的ではなく客観的に捉えるべきだ。", translation: "应当客观而非情绪化地看待问题。", tip: "阅读同义替换高频词（≒ 理解する / 考える）", priority: "high" },
  { id: "v-s07", cat: "sprint", word: "見落とす", kana: "みおとす", meaning: "看漏、忽略", collocation: "重要な点を見落とす", example: "急いでチェックしたので、ミスを見落としてしまった。", translation: "因为急着检查，看漏了错误。", tip: "复合动词「見＋落とす」＝看漏掉", priority: "high" },
  { id: "v-s08", cat: "sprint", word: "妨げる", kana: "さまたげる", meaning: "妨碍、阻碍", collocation: "集中を妨げる / 成長を妨げる", example: "騒音が勉強の集中を妨げている。", translation: "噪音妨碍了学习集中注意力。", tip: "汉字读音考点：さまたげる！搭配「を」", priority: "high" },
  { id: "v-s09", cat: "sprint", word: "著しい", kana: "いちじるしい", meaning: "显著的、明显的", collocation: "著しい進歩 / 著しい変化", example: "近年、AI技術の進歩が著しい。", translation: "近年来，AI技术进步显著。", tip: "N2 汉字读音必杀题：いちじるしい（不是あらわしい！）", priority: "high" },
  { id: "v-s10", cat: "sprint", word: "乏しい", kana: "とぼしい", meaning: "缺乏的、不足的", collocation: "経験が乏しい / 知識に乏しい", example: "まだ経験が乏しいので、先輩に教えてもらっている。", translation: "因为还缺乏经验，正在请前辈指教。", tip: "注意读音 とぼしい，常配「が/に」", priority: "high" },
  { id: "v-s11", cat: "sprint", word: "及ぼす", kana: "およぼす", meaning: "施加、带来、造成（影响）", collocation: "悪影響を及ぼす", example: "睡眠不足は健康に悪影響を及ぼす。", translation: "睡眠不足会对健康造成不良影响。", tip: "你曾做错过这题！固定搭配：Aに悪影響を及ぼす", priority: "high" },
  { id: "v-s12", cat: "sprint", word: "損なう", kana: "そこなう", meaning: "损害、损伤", collocation: "健康を損なう / 信頼を損なう", example: "無理を続けると健康を損なうおそれがある。", translation: "一直勉强下去恐怕会损害健康。", tip: "读音 そこなう！搭配「を」", priority: "high" },
  { id: "v-s13", cat: "sprint", word: "補う", kana: "おぎなう", meaning: "补充、弥补", collocation: "欠点を補う / 栄養を補う", example: "足りない知識を復習で補う。", translation: "通过复习来弥补不足的知识。", tip: "对比：欠ける(本身缺少) / 欠かす(中断某活动) / 補う(弥补)", priority: "high" },
  { id: "v-s14", cat: "sprint", word: "取り組む", kana: "とりくむ", meaning: "着手、致力于、认真处理", collocation: "環境問題に取り組む / 課題に取り組む", example: "私たちは環境問題に真剣に取り組む必要がある。", translation: "我们有必要认真致力于解决环境问题。", tip: "你曾错选を！牢记铁律：～に取り組む", priority: "high" },
  { id: "v-s15", cat: "sprint", word: "見直す", kana: "みなおす", meaning: "重新审视、重新评价；刮目相看", collocation: "生活習慣を見直す / 計画を見直す", example: "模試の結果を見て、勉強法を見直した。", translation: "看了模考结果，重新审视了学习方法。", tip: "「V＋直す」＝重新做一遍", priority: "high" },
  { id: "v-s16", cat: "sprint", word: "依然として", kana: "いぜんとして", meaning: "依然、仍然（多用于问题持续存在）", collocation: "依然として厳しい / 依然として残っている", example: "対策を取ったが、問題は依然として残っている。", translation: "虽然采取了措施，问题依然存在。", tip: "书面副词，阅读高频", priority: "normal" },
  { id: "v-s17", cat: "sprint", word: "徐々に", kana: "じょじょに", meaning: "逐渐、慢慢地", collocation: "徐々に回復する / 徐々に伸びる", example: "毎日練習すれば、実力は徐々に伸びていく。", translation: "每天练习的话，实力会逐渐提升。", tip: "同义词：少しずつ / だんだん", priority: "normal" },
  { id: "v-s18", cat: "sprint", word: "少なくとも", kana: "すくなくとも", meaning: "至少、最起码", collocation: "少なくとも一週間 / 少なくとも19点", example: "N2合格には各科目少なくとも19点必要だ。", translation: "N2合格需要每科至少19分。", tip: "阅读数据/条件题高频词", priority: "normal" },
  { id: "v-s19", cat: "sprint", word: "試みる", kana: "こころみる", meaning: "尝试、试图（正式书面）", collocation: "新しい方法を試みる", example: "コスト削減のため新しい方法を試みた。", translation: "为了削减成本尝试了新方法。", tip: "读音 こころみる！区分 試す(ためす，检验效果/实力)", priority: "high" },
  { id: "v-s20", cat: "sprint", word: "生じる", kana: "しょうじる", meaning: "产生、发生（自动词）", collocation: "誤解が生じる / 問題が生じる", example: "説明が不十分だと誤解が生じやすい。", translation: "说明不充分的话容易产生误解。", tip: "自动词配「が」！对比 他动词 招く配「を」", priority: "high" },
  { id: "v-s21", cat: "sprint", word: "招く", kana: "まねく", meaning: "招致、导致（多指不良后果）；邀请", collocation: "混乱を招く / 誤解を招く", example: "急な予定変更は現場の混乱を招く。", translation: "突然变更计划会引发混乱。", tip: "他动词配「を」：混乱を招く vs 混乱が生じる", priority: "high" },
  { id: "v-s22", cat: "sprint", word: "欠かす", kana: "かかす", meaning: "缺少、中断（某项常规活动）", collocation: "練習を欠かさない / 欠かせない存在", example: "彼は毎日の復習を一日も欠かさない。", translation: "他每天的复习一天也不间断。", tip: "必背句型「～に欠かせない」（对……不可或缺）", priority: "high" },
  { id: "v-s23", cat: "sprint", word: "異なる", kana: "ことなる", meaning: "不同、有差异（书面）", collocation: "人によって異なる", example: "購入する数量に応じて価格が異なります。", translation: "根据购买数量，价格有所不同。", tip: "≒ 違う，但更书面，N2阅读听力极高频", priority: "normal" },
  { id: "v-s24", cat: "sprint", word: "偏る", kana: "かたよる", meaning: "偏向、偏颇、不均衡", collocation: "考え方が偏る / 偏りなく処理する", example: "好きな情報ばかり見ると考え方が偏ってしまう。", translation: "只看喜欢的信息思维就会变得片面。", tip: "你刷过的第58题核心词！名词 偏り(かたより)，偏りなく＝不带偏向地", priority: "high" },
  { id: "v-s25", cat: "sprint", word: "望ましい", kana: "のぞましい", meaning: "理想的、值得提倡的、最好……", collocation: "～ことが望ましい", example: "早めに対応することが望ましい。", translation: "最好尽早采取应对措施。", tip: "阅读作者委婉提建议的标志句尾！", priority: "high" },
  { id: "v-s26", cat: "sprint", word: "あらかじめ", kana: "あらかじめ", meaning: "预先、事先", collocation: "あらかじめ確認しておく / あらかじめ予約する", example: "試験会場の場所をあらかじめ確認しておこう。", translation: "事先确认好考场地点吧。", tip: "近义词：前もって / 事前に", priority: "high" },
  { id: "v-s27", cat: "sprint", word: "欠ける", kana: "かける", meaning: "缺乏、欠缺；缺口", collocation: "説得力に欠ける / 配慮に欠ける", example: "根拠が不十分で説得力に欠ける。", translation: "依据不足，缺乏说服力。", tip: "必考助词「～に欠ける」！与 欠かす(中断) 严格区分", priority: "high" },
  { id: "v-s28", cat: "sprint", word: "見なす", kana: "みなす", meaning: "视为、当作、认为", collocation: "AをBと見なす", example: "失敗を成長の機会と見なす人もいる。", translation: "也有人把失败视为成长的机会。", tip: "固定搭配：AをBと見なす", priority: "high" },
  { id: "v-s29", cat: "sprint", word: "当てはまる", kana: "あてはまる", meaning: "适用、符合（规则/条件）", collocation: "条件に当てはまる / すべての人に当てはまる", example: "このルールは全員に当てはまる。", translation: "这条规则适用于所有人。", tip: "自动词配「に」！他动词是 当てはめる", priority: "high" },
  { id: "v-s30", cat: "sprint", word: "限る", kana: "かぎる", meaning: "限制、限定；唯独", collocation: "学生に限る / ～とは限らない", example: "参加者を学生に限るイベントだ。", translation: "这是仅限学生参加的活动。", tip: "延伸出高频语法：～に限らず(不限于) / ～とは限らない(未必)", priority: "high" },
  { id: "v-s31", cat: "sprint", word: "占める", kana: "しめる", meaning: "占据、占有（比例/位置）", collocation: "全体の半分を占める / 大きな割合を占める", example: "食費が生活費の大きな割合を占めている。", translation: "伙食费占生活费的很大比例。", tip: "图表/说明文高频搭配：～を占める", priority: "high" },
  { id: "v-s32", cat: "sprint", word: "抑える", kana: "おさえる", meaning: "抑制、控制；压住", collocation: "費用を抑える / 感情を抑える", example: "無駄な支出を抑えて節約する。", translation: "控制不必要的支出进行节约。", tip: "读音 おさえる，搭配「を」", priority: "high" },
  { id: "v-s33", cat: "sprint", word: "省く", kana: "はぶく", meaning: "省略、省去、去除", collocation: "手間を省く / 無駄な作業を省く", example: "手続きを簡略化して手間を省く。", translation: "简化手续省去麻烦。", tip: "读音 はぶく！高频搭配 手間を省く(省事/省工夫)", priority: "high" },
  { id: "v-s34", cat: "sprint", word: "いわゆる", kana: "いわゆる", meaning: "所谓的、通常所说的", collocation: "いわゆる専門家 / いわゆるZ世代", example: "彼はいわゆる仕事人間だ。", translation: "他就是所谓的工作狂。", tip: "连体词，直接接名词", priority: "normal" },
  { id: "v-s35", cat: "sprint", word: "さほど", kana: "さほど", meaning: "不怎么、并不那么（后接否定）", collocation: "さほど難しくない / さほど変わらない", example: "見かけほどさほど難しくなかった。", translation: "并没有看上去那么难。", tip: "与 あまり～ない / それほど～ない 同义，呼应否定！", priority: "high" },
  { id: "v-s36", cat: "sprint", word: "見極める", kana: "みきわめる", meaning: "看清、彻底弄清、准确判断", collocation: "本質を見極める / 状況を見極める", example: "物事の本質を見極める力が求められている。", translation: "需要看清事物本质的能力。", tip: "比 見る 更深一层：仔细看清真相并做判断", priority: "high" },
  { id: "v-s37", cat: "sprint", word: "試す", kana: "ためす", meaning: "试验、检验（实力/效果）", collocation: "実力を試す / 新商品を試す", example: "模試を受けて自分の実力を試す。", translation: "做模拟题来检验自己的实力。", tip: "对比 試みる(尝试采取某行动)", priority: "normal" },
  { id: "v-s38", cat: "sprint", word: "遂げる", kana: "とげる", meaning: "完成、实现、取得（重大进展）", collocation: "発展を遂げる / 目的を遂げる", example: "この国は短期間で著しい発展を遂げた。", translation: "这个国家在短期内取得了显著发展。", tip: "读音 とげる！经典搭配「著しい発展を遂げる」", priority: "high" },
  { id: "v-s39", cat: "sprint", word: "陥る", kana: "おちいる", meaning: "陷入、落入（危机/困境）", collocation: "危機に陥る / 困難な状況に陥る", example: "会社は深刻な経営危機に陥った。", translation: "公司陷入了严重的经营危机。", tip: "读音必考陷阱：おちいる（不是おちる！过去式 陥った＝おちいった）；助词配「に」", priority: "high" },
  { id: "v-s40", cat: "sprint", word: "適する", kana: "てきする", meaning: "适合、适宜", collocation: "学習に適した環境 / 生活に適する", example: "静かで学習に適した場所を探している。", translation: "正在寻找安静且适合学习的地方。", tip: "常以「～に適した＋名词」修饰名词，助词配「に」", priority: "normal" },
  { id: "v-s41", cat: "sprint", word: "反映", kana: "はんえい", meaning: "反映、体现", collocation: "意見を反映する / 世相を反映する", example: "利用者の意見をサービスに反映させた。", translation: "把使用者的意见反映到了服务中。", tip: "注意别和 反対(はんたい)/反応(はんのう) 看串", priority: "normal" },
  { id: "v-s42", cat: "sprint", word: "根拠", kana: "こんきょ", meaning: "根据、依据", collocation: "根拠に基づく / 根拠を示す", example: "十分な根拠に基づいて判断すべきだ。", translation: "应该基于充分的依据作出判断。", tip: "读音 こんきょ；区分 前提(前提条件)", priority: "high" },
  { id: "v-s43", cat: "sprint", word: "一層", kana: "いっそう", meaning: "更加、进一步", collocation: "一層努力する / 一層深刻になる", example: "試験まであと一週間、一層気を引き締めよう。", translation: "离考试只剩一周，要更加集中精力。", tip: "≒ さらに / もっと", priority: "normal" },
  { id: "v-s44", cat: "sprint", word: "おのずと", kana: "おのずと", meaning: "自然而然地", collocation: "おのずと見えてくる / おのずと決まる", example: "復習を続ければ、答えはおのずと見えてくる。", translation: "只要坚持复习，答案自然就会明朗。", tip: "N2 高频书面副词，同义词：自然に", priority: "high" },
  { id: "v-s45", cat: "sprint", word: "伴う", kana: "ともなう", meaning: "伴随、附带、随着", collocation: "責任が伴う / 危険を伴う / ～に伴って", example: "大きな利益にはリスクが伴う。", translation: "高收益往往伴随着风险。", tip: "既考动词也考核心语法「～に伴って / に伴い」", priority: "high" },

  // ================= 3. Day 1–10 每日十词精华（去重精选 50 词） =================
  { id: "v-d01", cat: "daily", word: "把握", kana: "はあく", meaning: "掌握、准确了解", collocation: "現状を把握する / 全体像を把握する", example: "対策を立てる前にまず現状を把握しよう。", translation: "制定对策前先掌握现状吧。", tip: "读音 はあく（不是はくあく）", priority: "high" },
  { id: "v-d02", cat: "daily", word: "検討", kana: "けんとう", meaning: "研究、考虑、商讨", collocation: "導入を検討する / 計画を検討する", example: "新しい制度の導入を検討している。", translation: "正在研究考虑是否引入新制度。", tip: "区分：検討(研究考虑) / 確認(核实) / 承認(正式批准)", priority: "high" },
  { id: "v-d03", cat: "daily", word: "承認", kana: "しょうにん", meaning: "批准、认可", collocation: "計画を承認する", example: "上司に企画書を承認してもらった。", translation: "让上司批准了企划书。", tip: "职场/听力常考词", priority: "normal" },
  { id: "v-d04", cat: "daily", word: "拒否", kana: "きょひ", meaning: "拒绝", collocation: "要求を拒否する", example: "無理な要求をはっきり拒否した。", translation: "明确拒绝了无理要求。", tip: "正式书面语，口语常说 断る(ことわる)", priority: "normal" },
  { id: "v-d05", cat: "daily", word: "納得", kana: "なっとく", meaning: "理解并接受、信服", collocation: "説明に納得する", example: "詳しい説明を聞いてようやく納得した。", translation: "听了详细说明后终于信服了。", tip: "必背助词：～に納得する（不要用を！）", priority: "high" },
  { id: "v-d06", cat: "daily", word: "指摘", kana: "してき", meaning: "指出、指摘", collocation: "問題点を指摘する / 間違いを指摘される", example: "先生にレポートのミスを指摘された。", translation: "被老师指出了报告中的错误。", tip: "阅读问“作者指出了什么问题”常见", priority: "normal" },
  { id: "v-d07", cat: "daily", word: "主張", kana: "しゅちょう", meaning: "主张、坚持己见", collocation: "意見を主張する", example: "筆者は環境保護の重要性を主張している。", translation: "作者主张环境保护的重要性。", tip: "阅读题干高频词（筆者の主張）", priority: "normal" },
  { id: "v-d08", cat: "daily", word: "促す", kana: "うながす", meaning: "促使、促进、敦促", collocation: "参加を促す / 成長を促す", example: "市民に積極的な参加を促す。", translation: "鼓励敦促市民积极参加。", tip: "你Day3小测曾错读音！牢记 うながす", priority: "high" },
  { id: "v-d09", cat: "daily", word: "避ける", kana: "さける", meaning: "避开、避免", collocation: "混雑を避ける / 危険を避ける", example: "渋滞を避けるため早めに出発した。", translation: "为了避开堵车提前出发了。", tip: "搭配「を」", priority: "normal" },
  { id: "v-d10", cat: "daily", word: "従う", kana: "したがう", meaning: "遵从、服从；按照", collocation: "指示に従う / 規則に従う", example: "係員の指示に従って行動してください。", translation: "请按照工作人员的指示行动。", tip: "你Day8曾错助词！必用「に」：指示に従う", priority: "high" },
  { id: "v-d11", cat: "daily", word: "削減", kana: "さくげん", meaning: "削减、缩减（经费/人数/排放）", collocation: "経費を削減する / コストを削減する", example: "人件費の削減に取り組んでいる。", translation: "正致力于削减人工成本。", tip: "对比：削減(有计划削减) / 減少(自然变少) / 制限(设上限)", priority: "high" },
  { id: "v-d12", cat: "daily", word: "制限", kana: "せいげん", meaning: "限制", collocation: "利用時間を制限する / 年齢制限", example: "入場人数に制限がある。", translation: "入场人数有限制。", tip: "信息检索题常考「制限」条件", priority: "normal" },
  { id: "v-d13", cat: "daily", word: "維持", kana: "いじ", meaning: "维持、保持", collocation: "健康を維持する / 現状を維持する", example: "今の成績を維持したい。", translation: "想保持现在的成绩。", tip: "读音 いじ", priority: "normal" },
  { id: "v-d14", cat: "daily", word: "改善", kana: "かいぜん", meaning: "改善、改进", collocation: "生活習慣を改善する", example: "職場の環境を改善する必要がある。", translation: "有必要改善工作环境。", tip: "对比：改善(变好) vs 解消(消除不良状态)", priority: "normal" },
  { id: "v-d15", cat: "daily", word: "解消", kana: "かいしょう", meaning: "消除、缓解（压力/不足）", collocation: "ストレスを解消する / 不安を解消する", example: "運動はストレスの解消に役立つ。", translation: "运动有助于缓解压力。", tip: "高频搭配：ストレスを解消する / 誤解を解消する", priority: "high" },
  { id: "v-d16", cat: "daily", word: "適切", kana: "てきせつ", meaning: "恰当的、合适的", collocation: "適切な対応 / 適切な方法", example: "状況に応じて適切に対応してください。", translation: "请根据情况妥善应对。", tip: "な形容词，常见于说明文结论句", priority: "normal" },
  { id: "v-d17", cat: "daily", word: "余裕", kana: "よゆう", meaning: "富余、宽裕、从容", collocation: "時間に余裕がある / 余裕を持つ", example: "時間に余裕を持って会場へ向かう。", translation: "留出充裕的时间前往考场。", tip: "读音 よゆう（不是ようゆ！）", priority: "high" },
  { id: "v-d18", cat: "daily", word: "明確", kana: "めいかく", meaning: "明确、清楚", collocation: "目的を明確にする", example: "合格という目標を明確にしよう。", translation: "把合格的目标明确下来吧。", tip: "反义词：曖昧（あいまい）", priority: "normal" },
  { id: "v-d19", cat: "daily", word: "曖昧", kana: "あいまい", meaning: "模糊、含糊", collocation: "曖昧な返事 / 曖昧な表現", example: "彼の説明は曖昧でよく分からなかった。", translation: "他的说明太含糊，没太听懂。", tip: "读音 あいまい；听力委婉拒绝题常考", priority: "high" },
  { id: "v-d20", cat: "daily", word: "妥当", kana: "だとう", meaning: "妥当、合理", collocation: "妥当な判断 / 妥当な金額", example: "この条件なら妥当だと思う。", translation: "这个条件的话我觉得是合理的。", tip: "读音 だとう（不是たと）", priority: "high" },
  { id: "v-d21", cat: "daily", word: "慎重", kana: "しんちょう", meaning: "慎重、谨慎", collocation: "慎重に判断する", example: "重要な選択ほど慎重に決めるべきだ。", translation: "越重要的选择越应该慎重决定。", tip: "读音 しんちょう（与「身長」同音）", priority: "normal" },
  { id: "v-d22", cat: "daily", word: "効率", kana: "こうりつ", meaning: "效率", collocation: "効率を上げる / 効率よく勉強する", example: "残り7日は効率よく復習したい。", translation: "剩下7天想高效率地复习。", tip: "你第4轮排序题里出现过「効率よく」", priority: "normal" },
  { id: "v-d23", cat: "daily", word: "負担", kana: "ふたん", meaning: "负担", collocation: "負担を減らす / 家計の負担", example: "家事の負担を家族で分け合う。", translation: "全家人分担家务负担。", tip: "读音 ふたん", priority: "normal" },
  { id: "v-d24", cat: "daily", word: "需要", kana: "じゅよう", meaning: "需求", collocation: "需要が高まる / 需要と供給", example: "オンライン授業の需要が高まっている。", translation: "网课的需求正在提高。", tip: "读音坑！需要＝じゅよう（短音），重要＝じゅうよう（长音）", priority: "high" },
  { id: "v-d25", cat: "daily", word: "供給", kana: "きょうきゅう", meaning: "供给、供应", collocation: "電力を供給する / 供給が不足する", example: "需要に対して供給が追いつかない。", translation: "相对于需求，供应跟不上。", tip: "与 需要 成对记忆", priority: "normal" },
  { id: "v-d26", cat: "daily", word: "評価", kana: "ひょうか", meaning: "评价、评估", collocation: "高く評価する", example: "彼の努力は周囲から高く評価されている。", translation: "他的努力受到了周围人的高度评价。", tip: "读音 ひょうか", priority: "normal" },
  { id: "v-d27", cat: "daily", word: "傾向", kana: "けいこう", meaning: "倾向、趋势", collocation: "増加する傾向にある / 傾向がある", example: "若者は動画で情報を得る傾向にある。", translation: "年轻人有通过视频获取信息的趋势。", tip: "读音 けいこう；搭配「～傾向にある」", priority: "normal" },
  { id: "v-d28", cat: "daily", word: "相違", kana: "そうい", meaning: "差异、不同、分歧", collocation: "意見に相違がある / 相違点", example: "二人の意見には大きな相違がある。", translation: "两人的意见存在很大分歧。", tip: "反义词：共通（きょうつう）", priority: "normal" },
  { id: "v-d29", cat: "daily", word: "矛盾", kana: "むじゅん", meaning: "矛盾", collocation: "矛盾が生じる / 矛盾がある", example: "彼の話には矛盾点が多い。", translation: "他的话里矛盾点很多。", tip: "读音 むじゅん", priority: "normal" },
  { id: "v-d30", cat: "daily", word: "前提", kana: "ぜんてい", meaning: "前提", collocation: "～を前提とする", example: "この計画は全員の参加を前提としている。", translation: "这个计划以全员参加为前提。", tip: "固定表达：Aを前提とする / Aを前提に", priority: "normal" },
  { id: "v-d31", cat: "daily", word: "要因", kana: "よういん", meaning: "主要因素、成因", collocation: "成功の要因 / さまざまな要因", example: "人口減少には複数の要因が絡んでいる。", translation: "人口减少交织着多种因素。", tip: "比 原因 更强调构成结果的“主要因素”", priority: "normal" },
  { id: "v-d32", cat: "daily", word: "対照的", kana: "たいしょうてき", meaning: "形成鲜明对比的", collocation: "対照的な性格", example: "兄と弟は対照的な性格をしている。", translation: "哥哥和弟弟性格截然相反。", tip: "阅读对比题常见词", priority: "normal" },
  { id: "v-d33", cat: "daily", word: "対策", kana: "たいさく", meaning: "对策、应对措施", collocation: "対策を立てる / 対策を講じる", example: "地震に備えて日頃から対策を立てておく。", translation: "为防备地震平时就制定好对策。", tip: "搭配动词：立てる / 取る / 講じる(こうじる)", priority: "normal" },
  { id: "v-d34", cat: "daily", word: "促進", kana: "そくしん", meaning: "促进、推动", collocation: "交流を促進する", example: "新しいイベントが地域の交流を促進した。", translation: "新活动促进了地区交流。", tip: "区分：普及(广泛传播) vs 促進(推动发展)", priority: "normal" },
  { id: "v-d35", cat: "daily", word: "実施", kana: "じっし", meaning: "实施、执行", collocation: "調査を実施する / 試験を実施する", example: "来週アンケート調査を実施します。", translation: "下周开展问卷调查。", tip: "公告/信息检索高频词", priority: "normal" },
  { id: "v-d36", cat: "daily", word: "普及", kana: "ふきゅう", meaning: "普及、推广", collocation: "スマホの普及に伴い", example: "インターネットの普及に伴い生活が変わった。", translation: "随着互联网的普及生活发生了变化。", tip: "常和「に伴い」一起考！", priority: "normal" },
  { id: "v-d37", cat: "daily", word: "拡大", kana: "かくだい", meaning: "扩大、扩展", collocation: "事業を拡大する / 格差が拡大する", example: "海外市場への販売を拡大する。", translation: "扩大对海外市场的销售。", tip: "反义词：縮小（しゅくしょう）", priority: "normal" },
  { id: "v-d38", cat: "daily", word: "縮小", kana: "しゅくしょう", meaning: "缩小、缩减", collocation: "規模を縮小する", example: "利用者減に伴い、店舗の規模を縮小した。", translation: "随着顾客减少，缩小了店铺规模。", tip: "读音 しゅくしょう", priority: "normal" },
  { id: "v-d39", cat: "daily", word: "推測", kana: "すいそく", meaning: "推测、推断", collocation: "原因を推測する", example: "限られた情報から結果を推測する。", translation: "根据有限的信息推测结果。", tip: "读音 すいそく；对比 予測(预测未来)", priority: "normal" },
  { id: "v-d40", cat: "daily", word: "認識", kana: "にんしき", meaning: "认识、认知", collocation: "問題を認識する / 認識が甘い", example: "自分の弱点を正しく認識することが大事だ。", translation: "正确认识自己的弱点很重要。", tip: "读音 にんしき", priority: "normal" },
  { id: "v-d41", cat: "daily", word: "疑問", kana: "ぎもん", meaning: "疑问、怀疑", collocation: "疑問を抱く（いだく）", example: "調査結果の信頼性に疑問を抱いている。", translation: "对调查结果的可靠性抱有疑问。", tip: "固定搭配：疑問を抱く / 疑問を持つ", priority: "normal" },
  { id: "v-d42", cat: "daily", word: "確実", kana: "かくじつ", meaning: "确实、可靠、稳妥", collocation: "確実な方法 / 確実に身につく", example: "毎日少しずつ復習すれば確実に身につく。", translation: "每天复习一点就能稳妥掌握。", tip: "近义词：確か", priority: "normal" },
  { id: "v-d43", cat: "daily", word: "戸惑う", kana: "とまどう", meaning: "困惑、不知所措", collocation: "質問に戸惑う / 変化に戸惑う", example: "突然の質問に戸惑って言葉が出なかった。", translation: "面对突然的提问不知所措，说不出话。", tip: "听力人物心情题必考！助词配「に」", priority: "high" },
  { id: "v-d44", cat: "daily", word: "焦る", kana: "あせる", meaning: "着急、焦躁", collocation: "時間がなくて焦る", example: "試験中に時間が足りなくて焦ってしまった。", translation: "考试时因为时间不够而慌了。", tip: "听力心情词！反义心态：落ち着く(冷静)", priority: "high" },
  { id: "v-d45", cat: "daily", word: "ためらう", kana: "ためらう", meaning: "犹豫、迟疑", collocation: "返事をためらう / 言うのをためらう", example: "本当のことを言うべきかためらっている。", translation: "正在犹豫要不要说实话。", tip: "听力概要理解高频情绪词", priority: "high" },
  { id: "v-d46", cat: "daily", word: "憧れる", kana: "あこがれる", meaning: "憧憬、向往", collocation: "海外生活に憧れる", example: "昔から日本での生活に憧れていた。", translation: "从以前就向往在日本生活。", tip: "助词配「に」：～に憧れる", priority: "high" },
  { id: "v-d47", cat: "daily", word: "悔しい", kana: "くやしい", meaning: "不甘心、懊悔", collocation: "負けて悔しい", example: "あと1点で落ちて本当に悔しい。", translation: "只差1分没过真是不甘心。", tip: "区分 羨ましい(うらやましい，羡慕)", priority: "high" },
  { id: "v-d48", cat: "daily", word: "励ます", kana: "はげます", meaning: "鼓励、激励", collocation: "友達を励ます", example: "落ち込んでいる友達を励ました。", translation: "鼓励了情绪低落的朋友。", tip: "他动词配「を」；对比 慰める(なぐさめる，安慰)", priority: "normal" },
  { id: "v-d49", cat: "daily", word: "遠慮", kana: "えんりょ", meaning: "客气、顾虑；委婉谢绝", collocation: "遠慮なく～ / ご遠慮ください", example: "分からないことがあれば遠慮なく聞いてください。", translation: "有不懂的请别客气尽管问。", tip: "「ご遠慮ください」＝请勿/请不要（公告禁用语！）", priority: "high" },
  { id: "v-d50", cat: "daily", word: "誤解", kana: "ごかい", meaning: "误解、误会", collocation: "誤解が生じる / 誤解を招く", example: "言葉足らずで相手に誤解を与えてしまった。", translation: "言辞不足让对方产生了误会。", tip: "区分 理解(りかい)", priority: "normal" },

  // ================= 4. 真题阅读高频词（来自你亲自刷的 3 篇真题阅读，20 词） =================
  { id: "v-r01", cat: "reading", word: "ひたすら", kana: "ひたすら", meaning: "一味地、一心一意地", collocation: "ひたすら守る / ひたすら努力する", example: "大人が善意で子どもをひたすら守るとき…", translation: "当大人出于善意一味地保护孩子时……", tip: "你刷过的“孩子天性”篇核心副词！", priority: "high" },
  { id: "v-r02", cat: "reading", word: "かえって", kana: "かえって", meaning: "反而（实际结果与预期相反）", collocation: "かえって逆効果になる", example: "薬を飲んだら、かえって具合が悪くなった。", translation: "吃了药身体反而更不舒服了。", tip: "阅读反转信号词！和 むしろ(倒不如说) 对比记", priority: "high" },
  { id: "v-r03", cat: "reading", word: "とりわけ", kana: "とりわけ", meaning: "尤其、特别是", collocation: "とりわけ身近な他者", example: "どの科目も大切だが、とりわけ読解の配分が鍵だ。", translation: "每科都很重要，尤其是读解的时间分配是关键。", tip: "≒ 特に（とくに），议论文超高频", priority: "high" },
  { id: "v-r04", cat: "reading", word: "身近な", kana: "みぢかな", meaning: "身边的、亲近的", collocation: "身近な例 / 身近な問題", example: "身近なところから環境保護を始めよう。", translation: "从身边小事开始环保吧。", tip: "读音 みぢかな（不是みちか）", priority: "normal" },
  { id: "v-r05", cat: "reading", word: "役立つ", kana: "やくだつ", meaning: "有用、起作用", collocation: "相手に役立つ / 勉強に役立つ", example: "このまとめは直前の見直しにとても役立つ。", translation: "这份总结对考前最后检查非常有用。", tip: "助词配「に」：～に役立つ", priority: "normal" },
  { id: "v-r06", cat: "reading", word: "膨大", kana: "ぼうだい", meaning: "庞大的（信息/数据/费用）", collocation: "膨大な情報 / 膨大な時間", example: "毎日膨大なSNSの情報に接している。", translation: "每天都在接触庞大的社交媒体信息。", tip: "第57/58题原文首段词！读音 ぼうだい", priority: "high" },
  { id: "v-r07", cat: "reading", word: "費やす", kana: "ついやす", meaning: "花费、耗费（时间/金钱/精力）", collocation: "時間を費やす / 労力を費やす", example: "多くの人がニュース閲覧に長い時間を費やす。", translation: "许多人在浏览新闻上耗费很长时间。", tip: "读音必考：ついやす！配助词「を」", priority: "high" },
  { id: "v-r08", cat: "reading", word: "追われる", kana: "おわれる", meaning: "被追赶、忙得不可开交", collocation: "情報に追われる / 仕事に追われる", example: "毎日の課題に追われて考える時間がない。", translation: "被每天的作业追着跑，没时间思考。", tip: "被动搭配「に」：仕事に追われる", priority: "high" },
  { id: "v-r09", cat: "reading", word: "じっくり", kana: "じっくり", meaning: "静下心来、仔细地、踏实地", collocation: "じっくり考える / じっくり読む", example: "じっくり物を考える時間が減っている。", translation: "静下心来思考的时间正在减少。", tip: "N2 高频拟态副词", priority: "high" },
  { id: "v-r10", cat: "reading", word: "接する", kana: "せっする", meaning: "接触、对待", collocation: "情報に接する / 人に接する", example: "自分に都合のいい情報だけに接する人が増えた。", translation: "只接触对自己有利信息的人变多了。", tip: "助词配「に」：情報に接する", priority: "high" },
  { id: "v-r11", cat: "reading", word: "都合", kana: "つごう", meaning: "情况、方便、合意", collocation: "都合がいい / 都合が悪い", example: "ご都合のよろしい日時をお知らせください。", translation: "请告知您方便的时间。", tip: "听力约时间 & 阅读「自分に都合のいい情報」超高频！", priority: "high" },
  { id: "v-r12", cat: "reading", word: "関心", kana: "かんしん", meaning: "关心、兴趣", collocation: "関心を持つ / 関心が高い", example: "環境問題に関心を持つ若者が増えている。", translation: "对环境问题感兴趣的年轻人增多了。", tip: "第57题同义替换实证：関心を持っている ⇔ 興味！", priority: "high" },
  { id: "v-r13", cat: "reading", word: "工夫", kana: "くふう", meaning: "想办法、下功夫、巧妙设计", collocation: "工夫を凝らす / 工夫して処理する", example: "読みやすくするためにレイアウトを工夫した。", translation: "为了更易读在排版上下了功夫。", tip: "注意中文“功夫(时间)”≠日语「工夫(巧思/办法)」！", priority: "high" },
  { id: "v-r14", cat: "reading", word: "発想", kana: "はっそう", meaning: "思路、构想、点子", collocation: "発想が固定化する / 柔軟な発想", example: "偏った情報ばかり見ていると発想が固定化する。", translation: "只看片面信息思路就会固化。", tip: "第58题高频词！读音 はっそう", priority: "normal" },
  { id: "v-r15", cat: "reading", word: "抜き出す", kana: "ぬきだす", meaning: "抽取、挑选出来", collocation: "一部だけ抜き出す", example: "情報の一部だけを最初から抜き出してはいけない。", translation: "不能从一开始就只抽取一部分信息。", tip: "第58题结论句核心词！", priority: "normal" },
  { id: "v-r16", cat: "reading", word: "見かける", kana: "みかける", meaning: "偶然看到、碰见", collocation: "街で見かける / 落ちているのを見かける", example: "森を歩くと小さな物体が落ちているのを見かける。", translation: "在森林里走时会偶然看到地上掉着小物体。", tip: "区分 見つける(刻意找到) vs 見かける(无意瞥见)", priority: "normal" },
  { id: "v-r17", cat: "reading", word: "しばしば", kana: "しばしば", meaning: "经常、屡次（书面）", collocation: "しばしば起こる / しばしば見られる", example: "このような現象はしばしば見られる。", translation: "这种现象屡见不鲜。", tip: "≒ よく / たびたび", priority: "normal" },
  { id: "v-r18", cat: "reading", word: "目立つ", kana: "めだつ", meaning: "显眼、引人注目", collocation: "とてもよく目立つ / ミスが目立つ", example: "白い雪の中で赤い服がよく目立つ。", translation: "白雪中红色衣服非常显眼。", tip: "读音 めだつ", priority: "normal" },
  { id: "v-r19", cat: "reading", word: "意欲", kana: "いよく", meaning: "意愿、干劲、积极性", collocation: "意欲が湧く / 学習意欲が高い", example: "仲間と一緒なら頑張ろうという意欲がわいてくる。", translation: "和伙伴一起的话就会涌现想要努力的干劲。", tip: "搭配自动词：意欲が湧く（わく）", priority: "normal" },
  { id: "v-r20", cat: "reading", word: "気楽", kana: "きらく", meaning: "轻松、无压力、自在", collocation: "気楽にできる / 気楽な気持ち", example: "一人のほうが自分のペースでできて気楽だ。", translation: "一个人能按自己节奏来比较轻松。", tip: "区分 気軽(きがる，爽快/不拘束，如 気軽に聞いてください)", priority: "normal" }
];

// N2 90分保过必背 32 核心语法（按逻辑分类，全部带接续、口诀、例句与赤シート遮罩支持）
window.N2_DATA.GRAMMAR = [
  { id: "g01", group: "变化与基准（最弱必背）", pattern: "～に応じて（におうじて）", connection: "名 ＋ に応じて / に応じた＋名", meaning: "根据……、视……而定（按条件调整）", formula: "看 A 的标准/情况 → 决定或调整 B", example: "利用者の年齢に応じて、文字の大きさを変更できる。", cn: "可以根据使用者的年龄调整文字大小。", hot: true },
  { id: "g02", group: "变化与基准（最弱必背）", pattern: "～につれて", connection: "动辞 / 动作性名 ＋ につれて", meaning: "随着……（A渐进变化，B同步渐进变化）", formula: "A 慢慢变 → B 也跟着一起慢慢变（多单向自然变化）", example: "仕事に慣れるにつれて、作業時間が短くなってきた。", cn: "随着逐渐习惯工作，作业时间变短了。", hot: true },
  { id: "g03", group: "变化与基准（最弱必背）", pattern: "～に伴って（にともなって）", connection: "动辞 / 动作性名 ＋ に伴って / に伴い", meaning: "伴随着……（某大事件/社会变化带来另一变化）", formula: "大事件/社会趋势(普及/減少/接近) → 伴随连锁影响", example: "台風の接近に伴って、電車が運休する可能性がある。", cn: "随着台风接近，电车有可能停运。", hot: true },
  { id: "g04", group: "变化与基准（最弱必背）", pattern: "～に従って（にしたがって）", connection: "动辞 / 名 ＋ に従って", meaning: "①随着…… ②遵照、按照……", formula: "一词两用：可表渐进变化，也可表「遵照指示/规则」", example: "係員の指示に従って行動してください。", cn: "请按照工作人员的指示行动。", hot: true },
  { id: "g05", group: "变化与基准（最弱必背）", pattern: "～によって / による", connection: "名 ＋ によって", meaning: "①通过(手段) ②由于(原因) ③因……而异", formula: "看到「異なる/違う」秒选 によって（因人而异）", example: "適切な管理によって安全性が保たれている。", cn: "通过妥善管理保持了安全性。", hot: false },

  { id: "g06", group: "否定判断与转折（必考）", pattern: "～とは限らない", connection: "普通形（な形/名去だ可）＋ とは限らない", meaning: "未必……、不一定……", formula: "铁搭档：「からといって / 必ずしも ～ とは限らない」", example: "収入が増えたからといって、生活に余裕ができるとは限らない。", cn: "不能因为收入增加了，就说生活一定宽裕。", hot: true },
  { id: "g07", group: "否定判断与转折（必考）", pattern: "～わけではない", connection: "普通形（な形＋な / 名＋の）＋ わけではない", meaning: "并不是……（部分否定/澄清误解）", formula: "不是完全否定，而是澄清「并非如此」", example: "甘いものが嫌いなわけではないが、今は控えたい。", cn: "倒不是讨厌甜食，只是现在想控制一下。", hot: true },
  { id: "g08", group: "否定判断与转折（必考）", pattern: "～ものの", connection: "普通形（な形＋な / 名＋である）＋ ものの", meaning: "虽然……但是……", formula: "承认前句事实，后句是「预期落空」的遗憾/转折", example: "彼は十分に準備したものの、試験に合格できなかった。", cn: "虽然他做了充分准备，但还是没能合格。", hot: true },
  { id: "g09", group: "否定判断与转折（必考）", pattern: "～にもかかわらず", connection: "名/な形(去だ) / 动·い形普通形 ＋ にもかかわらず", meaning: "尽管……却……（强转折）", formula: "语气比 ものの 更强，常接「反対/雨/努力」", example: "彼は周囲の反対にもかかわらず、考えを変えなかった。", cn: "尽管遭到周围反对，他还是没有改变想法。", hot: true },
  { id: "g10", group: "否定判断与转折（必考）", pattern: "～反面 / 一方で", connection: "普通形（な形＋な/である）＋ 反面 / 一方で", meaning: "另一方面……（对比同一事物的正反两面）", formula: "前夸优点、后提缺点（或两者对比）", example: "この仕事は収入が高い反面、責任も重い。", cn: "这份工作收入高的同时，责任也很重。", hot: true },

  { id: "g11", group: "义务、不能与可能性", pattern: "～わけにはいかない", connection: "动辞 / 动ない ＋ わけにはいかない", meaning: "不能……（出于社会常识/责任/立场）", formula: "心里想做/不想做，但情理/责任上「不能」", example: "明日は大事な試験なので、休むわけにはいかない。", cn: "明天是重要考试，绝对不能缺席。", hot: true },
  { id: "g12", group: "义务、不能与可能性", pattern: "～ざるを得ない", connection: "动ない形去ない ＋ ざるを得ない（する→せざるを得ない）", meaning: "不得不……（迫不得已）", formula: "内心不情愿，但别无选择只能做", example: "台風が近づいているので、旅行を中止せざるを得ない。", cn: "台风逼近，不得不取消旅行。", hot: true },
  { id: "g13", group: "义务、不能与可能性", pattern: "～おそれがある", connection: "动辞 / 名＋の ＋ おそれがある", meaning: "恐怕会……、有……的风险（坏结果）", formula: "后接一定是不良后果（故障/氾濫/遅れ）", example: "このまま雨が降り続けば、川が氾濫するおそれがある。", cn: "照这样继续下雨，河水恐怕会泛滥。", hot: true },
  { id: "g14", group: "义务、不能与可能性", pattern: "～かねない", connection: "动ます形 ＋ かねない", meaning: "有可能……、说不定会……（坏事）", formula: "口诀：金(かね)没有→可能出坏事！", example: "不注意な発言は大きな誤解を招きかねない。", cn: "不注意的发言可能会招致重大误解。", hot: true },
  { id: "g15", group: "义务、不能与可能性", pattern: "～かねる", connection: "动ます形 ＋ かねる", meaning: "难以……、不便……（委婉拒绝）", formula: "敬语/商务拒绝王牌！听力即时应答必考", example: "その件については、私からはお答えしかねます。", cn: "关于那件事，我这边不便回答。", hot: true },
  { id: "g16", group: "义务、不能与可能性", pattern: "～得る（うる/える）/ 得ない", connection: "动ます形 ＋ 得る / 得ない", meaning: "有可能…… / 绝不可能……", formula: "客观上的可能性；「あり得ない」＝绝不可能", example: "誰にでも同じミスは起こり得る。", cn: "同样的失误在任何人身上都有可能发生。", hot: false },
  { id: "g17", group: "义务、不能与可能性", pattern: "～に違いない", connection: "普通形（な形/名去だ）＋ に違いない", meaning: "一定……、肯定……（强烈主观断定）", formula: "99% 确信的推测，区别于 とは限らない", example: "あんなに毎日復習したのだから、合格するに違いない。", cn: "每天都那样复习，肯定会合格的。", hot: false },
  { id: "g18", group: "义务、不能与可能性", pattern: "～わけがない", connection: "普通形（な形＋な / 名＋の）＋ わけがない", meaning: "不可能……、绝不会……", formula: "从常理推断绝不可能（比 はずがない 更主观）", example: "一日で全部覚えられるわけがない。", cn: "一天怎么可能全背完呢。", hot: false },

  { id: "g19", group: "范围、对象与基准", pattern: "～にかかわらず", connection: "名 / 动辞＋动ない ＋ にかかわらず", meaning: "不论……、无论……（不受条件限制）", formula: "常接「年齢/性別/経験/天気 ＋ にかかわらず」", example: "この制度は年齢にかかわらず、誰でも利用できる。", cn: "这项制度不论年龄，任何人都可以使用。", hot: true },
  { id: "g20", group: "范围、对象与基准", pattern: "～を問わず", connection: "名 ＋ を問わず", meaning: "不管……、不论……（比にかかわらず更书面）", formula: "常接「国籍/昼夜/経験/男女 ＋ を問わず」", example: "経験の有無を問わず、やる気のある人を募集します。", cn: "不论有无经验，招募有干劲的人。", hot: false },
  { id: "g21", group: "范围、对象与基准", pattern: "～に限らず（にかぎらず）", connection: "名 ＋ に限らず", meaning: "不仅限于……（范围更广）", formula: "A 不仅如此，连 B 也一样（常与 も 呼应）", example: "この漫画は日本に限らず、世界中で人気がある。", cn: "这部漫画不仅在日本，在全世界都很受欢迎。", hot: false },
  { id: "g22", group: "范围、对象与基准", pattern: "～に関して（にかんして）", connection: "名 ＋ に関して / に関する＋名", meaning: "关于……（比 について 更正式书面）", formula: "修饰名词用「に関する」：専門分野に関する研究", example: "新しい規則に関する質問はこちらまで。", cn: "关于新规则的提问请到这里。", hot: false },
  { id: "g23", group: "范围、对象与基准", pattern: "～に対して（にたいして）", connection: "名 / 普通形＋の ＋ に対して", meaning: "①对于……（对象/态度） ②与……相对（对比）", formula: "一词两用：对某人的态度，或前后两者的对比", example: "需要に対して供給が不足している。", cn: "相对于需求，供应不足。", hot: true },
  { id: "g24", group: "范围、对象与基准", pattern: "～に基づいて（にもとづいて）", connection: "名 ＋ に基づいて / に基づく＋名", meaning: "基于……、以……为依据", formula: "常接「データ/事実/経験/根拠 ＋ に基づいて」", example: "調査データに基づいて計画を立てた。", cn: "基于调查数据制定了计划。", hot: false },

  { id: "g25", group: "因果、程度与时间", pattern: "～からこそ", connection: "普通形（名/な形去だ）＋ からこそ", meaning: "正因为……才……（强调唯一真正原因）", formula: "强调原因！常与「～のだ」呼应", example: "難しいからこそ、挑戦する価値がある。", cn: "正因为难，才有挑战的价值。", hot: false },
  { id: "g26", group: "因果、程度与时间", pattern: "～ばかりに", connection: "普通形（な形＋な / 名＋である）＋ ばかりに", meaning: "只因为……结果导致（坏结果/后悔）", formula: "后句必定是遗憾、后悔的负面结果！", example: "確認を怠ったばかりに、大きなミスをしてしまった。", cn: "只因为疏忽了确认，结果犯了大错。", hot: true },
  { id: "g27", group: "因果、程度与时间", pattern: "～以上は / ～からには", connection: "普通形 ＋ 以上は / からには", meaning: "既然……就（必须/应该/决心）……", formula: "后句多为意志、义务、建议（べき/たい/つもり）", example: "受験すると決めた以上は、最後まで諦めない。", cn: "既然决定参加考试，就不放弃到底。", hot: false },
  { id: "g28", group: "因果、程度与时间", pattern: "～にすぎない", connection: "普通形（な形/名去だ）＋ にすぎない", meaning: "只不过是……而已", formula: "降低评价/程度，常与「ただ/単なる」连用", example: "それは個人の意見にすぎない。", cn: "那只不过是个人的意见而已。", hot: false },
  { id: "g29", group: "因果、程度与时间", pattern: "～たとたん（に）", connection: "动た形 ＋ とたん（に）", meaning: "刚一……就（瞬间发生意外变化）", formula: "后句不能是主观意志！必须是瞬间/意外的事", example: "家を出たとたん、急に雨が降り出した。", cn: "刚一出门，突然就下起雨来。", hot: true },
  { id: "g30", group: "因果、程度与时间", pattern: "～次第（しだい）", connection: "动ます形 ＋ 次第 / 名＋次第だ", meaning: "①一……就立刻（书面） ②全凭/取决于……", formula: "接动词ます形＝一…就；接名词＝取决于(努力次第だ)", example: "結果が分かり次第、すぐにご連絡します。", cn: "结果一出来就立刻联系您。", hot: true },
  { id: "g31", group: "因果、程度与时间", pattern: "～にしては / ～わりに", connection: "名・普通形 ＋ にしては / わりに", meaning: "就……而言却……（与预期不符）", formula: "にしては(接客观标准/身份)；わりに(程度超预期)", example: "このレストランは値段のわりに量が多い。", cn: "这家餐厅就这个价格而言分量很足。", hot: false },
  { id: "g32", group: "因果、程度与时间", pattern: "～どころか / ～どころではない", connection: "普通形（名/な形去だ）＋ どころか", meaning: "岂止……甚至…… / 根本谈不上……", formula: "どころか(前后反差极大)；どころではない(忙/惨得顾不上)", example: "忙しくて、旅行どころではない。", cn: "忙得根本顾不上旅行。", hot: true }
];
