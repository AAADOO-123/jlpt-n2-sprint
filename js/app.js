// ============================================================================
// JLPT N2 90分保过抢分台 · 核心应用逻辑（状态持久化 + 赤シート + 刷题 + 语音 + 导入导出）
// ============================================================================

(function () {
  "use strict";

  var STORAGE_KEY = "jlpt_n2_pass90_sprint_v1";
  var DATA = window.N2_DATA;
  var SRS = window.N2_SRS;

  // 默认持久化状态
  function createDefaultRpgState() {
    return {
      heroName: "合格見習い騎士",
      gems: 60,
      ownedGear: ["wpn-wood-brush", "arm-linen-robe", "tome-basic-focus"],
      equipped: { weapon: "wpn-wood-brush", armor: "arm-linen-robe", tome: "tome-basic-focus" },
      stageStars: {},
      stageClears: {},
      gifts: { "gift-dango": 1 },
      activeCompanion: "aria",
      affection: { aria: 10, sakurai: 10 },
      galDoneChoices: {},
      galClearedChapters: {}
    };
  }

  function createDefaultState() {
    return {
      vocabStatus: {},        // id -> 'mastered' | 'shaky' | 'red'
      grammarStatus: {},      // id -> 'mastered' | 'shaky' | 'red'
      sprintDone: {},         // taskId -> true
      wrongIds: DATA.INITIAL_WRONG_IDS.slice(), // 首次进入预置你的真实历史错题
      quizHistory: {},        // qId -> { correct: 0, wrong: 0, lastAt: ts }
      customItems: [],        // { id, type: 'vocab'|'grammar', word, kana, meaning, collocation, tip, createdAt }
      examRecords: [],        // 历次全真模考成绩单
      xp: 0,                  // 合格御守养成经验值
      xpClaimed: {},          // 已领取过 XP 的项目（防重复点击刷经验）
      matchBestScore: 0,      // 60秒闪电消消乐最高分
      sniperBestStreak: 0,    // 助词神枪手最高连击
      mnemonicDone: {},       // 已记住的脑洞谐音卡
      rpg: createDefaultRpgState(),
      srs: SRS ? SRS.createDefaultSrsState() : null,
      ttsRate: 0.95,
      selectedDay: 14         // 默认定位 11/29 第14天（距考7天）
    };
  }

  function ensureRpgState(st) {
    var def = createDefaultRpgState();
    st.rpg = Object.assign({}, def, st.rpg || {});
    st.rpg.equipped = Object.assign({}, def.equipped, st.rpg.equipped || {});
    st.rpg.affection = Object.assign({}, def.affection, st.rpg.affection || {});
    st.rpg.gifts = Object.assign({}, st.rpg.gifts || {});
    st.rpg.stageStars = st.rpg.stageStars || {};
    st.rpg.stageClears = st.rpg.stageClears || {};
    st.rpg.galDoneChoices = st.rpg.galDoneChoices || {};
    st.rpg.galClearedChapters = st.rpg.galClearedChapters || {};
    if (!Array.isArray(st.rpg.ownedGear) || !st.rpg.ownedGear.length) {
      st.rpg.ownedGear = def.ownedGear.slice();
    }
    if (SRS) SRS.ensureSrsState(st);
    return st;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return ensureRpgState(createDefaultState());
      var parsed = JSON.parse(raw);
      return ensureRpgState(Object.assign(createDefaultState(), parsed));
    } catch (e) {
      return ensureRpgState(createDefaultState());
    }
  }

  var state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast("本地存储空间不足，建议先导出 JSON 备份");
    }
    updateTopIndicators();
  }

  // 运行时 UI 状态（无需持久化）
  var ui = {
    activeTab: "adventure",     // 默认首屏即进入 CodeCombat × 言葉遠征 N2 冒险 RPG 主页！
    // RPG × Galgame 冒险引擎状态
    rpgSubTab: "map",           // 'map' | 'battle' | 'armory' | 'camp'
    rpgSelectedStageId: "stage-1",
    rpgBattle: null,
    galCompId: "aria",
    galChapterId: null,
    galStepIdx: 0,
    galStepPicked: null,
    galShowCn: true,
    galLastGiftReply: null,
    // 艾宾浩斯遗忘曲线高频复习状态
    srsDeck: "all",             // 'all' | 'vocab' | 'grammar' | 'urgent'
    srsIncludeUpcoming: false,
    srsRevealed: false,
    srsPinnedKey: null,
    srsRequeue: [],             // 本轮按「忘了」临时插队复测的卡片 key
    srsRadarFilter: "all",      // 'all' | 'due' | 'critical' | 'mastered'
    srsRadarLimit: 24,
    // 词库 & 语法页状态
    studySubTab: "vocab",       // 'vocab' | 'grammar'
    vocabCat: "all",            // 'all' | 'personal' | 'sprint' | 'daily' | 'reading' | 'custom'
    vocabStatusFilter: "all",   // 'all' | 'red' | 'shaky' | 'unseen' | 'mastered'
    vocabSearch: "",
    grammarGroup: "all",
    mask: { kana: false, meaning: true, collocation: false },
    // 翻卡弹窗状态
    flashcards: { open: false, list: [], index: 0, revealed: false, kind: "vocab" },
    // 锦囊页状态
    playbookSubTab: "hacks",    // 'hacks' | 'reading' | 'listening'
    irMaskReply: true,
    // 刷题实战状态
    quizMode: "history",        // 'history' | 'grammar' | 'star' | 'vocab' | 'reading' | 'listening' | 'wrongbook' | 'mock20'
    quizList: [],
    quizIndex: 0,
    quizAnswered: false,
    quizSelectedOpt: null,
    quizStarSlots: [null, null, null, null], // 存 parts 下标
    quizScore: 0,
    quizSessionWrongs: [],
    quizShowScript: false,
    quizFinished: false,
    quizSeconds: 0,
    quizTimerId: null,
    // 错题本筛选
    wrongFilter: "all",
    // 全真套卷模考状态
    examActiveId: null,         // 'exam-1' | 'exam-2' | null
    examScope: "all",           // 'all' | 'lang' | 'read' | 'listen'
    examAnswers: {},            // qId -> selected option index
    examSubmitted: false,
    examResult: null,
    examShowOnlyWrong: false,
    examScriptShown: {},        // qId -> true
    examSeconds: 0,
    examTimerId: null,
    // 趣味闯关记忆馆状态
    gameSubTab: "match",        // 'match' | 'sniper' | 'mnemonics'
    matchPool: "redbook",       // 'redbook' | 'personal' | 'bluebook' | 'red'
    matchRunning: false,
    matchFinished: false,
    matchTimeLeft: 60,
    matchTimerId: null,
    matchScore: 0,
    matchCombo: 0,
    matchMaxCombo: 0,
    matchCleared: 0,
    matchPairs: [],             // 当前5对 { id, jp, kana, cn }
    matchRightOrder: [],        // 右侧打乱后的索引数组
    matchMatchedIds: {},        // 当前轮已消除 id -> true
    matchSelLeft: null,
    matchSelRight: null,
    matchShowKana: false,
    // 助词神枪手状态
    sniperRunning: false,
    sniperOver: false,
    sniperHearts: 3,
    sniperStreak: 0,
    sniperQueue: [],
    sniperIdx: 0,
    sniperFeedback: null,       // { ok, note, picked }
    // 20分钟番茄钟状态
    pomoMins: 20,
    pomoLeft: 20 * 60,
    pomoRunning: false,
    pomoTimerId: null,
    // 辨析迷你题 & 汉字公式小测已作答锁定记录（答完即锁，不可改选）
    confAnswered: {},
    phAnswered: {}
  };

  // ==================== 工具函数 ====================
  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    var box = document.getElementById("toast-container");
    if (!box) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2600);
  }

  // Web Speech API 日语朗读引擎
  function speakJa(text, rateOverride) {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持语音朗读，请使用 Chrome / Edge 打开");
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ja-JP";
      utter.rate = rateOverride || state.ttsRate || 0.95;
      var voices = window.speechSynthesis.getVoices() || [];
      var jaVoice = voices.find(function (v) { return /ja/i.test(v.lang); });
      if (jaVoice) utter.voice = jaVoice;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      showToast("语音播放失败，请检查系统声音设置");
    }
  }

  // 获取全部词汇（自定义 + 个人专属 140 词 + N2 红宝书高频 200 词）
  function getAllVocab() {
    var customs = state.customItems
      .filter(function (c) { return c.type === "vocab"; })
      .map(function (c) {
        return {
          id: c.id,
          cat: "custom",
          word: c.word,
          kana: c.kana || "",
          meaning: c.meaning || "",
          collocation: c.collocation || "",
          example: c.example || "",
          translation: "",
          tip: c.tip || "自定义录入词条",
          priority: "high"
        };
      });
    var redbook = DATA.REDBOOK_VOCAB || [];
    return customs.concat(DATA.VOCAB, redbook);
  }

  // 获取全部语法（自定义 + 核心保过 32 条 + N2 蓝宝书核心 100 条）
  function getAllGrammar() {
    var customs = state.customItems
      .filter(function (c) { return c.type === "grammar"; })
      .map(function (c) {
        return {
          id: c.id,
          group: "我的自定义语法",
          pattern: c.word,
          connection: c.kana || "自定义接续",
          meaning: c.meaning || "",
          formula: c.tip || "个人重点手记",
          example: c.collocation || "",
          cn: "",
          hot: true
        };
      });
    var bluebook = DATA.BLUEBOOK_GRAMMAR || [];
    return customs.concat(DATA.GRAMMAR, bluebook);
  }

  function getQuizById(id) {
    return DATA.QUIZZES.find(function (q) { return q.id === id; });
  }

  // 计算倒计时与整体保过准备度
  function computeMetrics() {
    var allVocab = getAllVocab();
    var allGrammar = getAllGrammar();
    var vMastered = allVocab.filter(function (v) { return state.vocabStatus[v.id] === "mastered"; }).length;
    var vRed = allVocab.filter(function (v) { return state.vocabStatus[v.id] === "red"; }).length;
    var gMastered = allGrammar.filter(function (g) { return state.grammarStatus[g.id] === "mastered"; }).length;
    var gRed = allGrammar.filter(function (g) { return state.grammarStatus[g.id] === "red"; }).length;

    var totalTasks = 0;
    var doneTasks = 0;
    DATA.SPRINT_DAYS.forEach(function (d) {
      d.tasks.forEach(function (t) {
        totalTasks++;
        if (state.sprintDone[t.id]) doneTasks++;
      });
    });

    var solvedQuizzes = Object.keys(state.quizHistory).filter(function (k) {
      return state.quizHistory[k].correct > 0;
    }).length;

    var vPct = allVocab.length ? Math.round((vMastered / allVocab.length) * 100) : 0;
    var gPct = allGrammar.length ? Math.round((gMastered / allGrammar.length) * 100) : 0;
    var tPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
    var qPct = DATA.QUIZZES.length ? Math.round((solvedQuizzes / DATA.QUIZZES.length) * 100) : 0;
    var readiness = Math.round(vPct * 0.25 + gPct * 0.30 + qPct * 0.25 + tPct * 0.20);

    return {
      vTotal: allVocab.length, vMastered: vMastered, vRed: vRed, vPct: vPct,
      gTotal: allGrammar.length, gMastered: gMastered, gRed: gRed, gPct: gPct,
      totalTasks: totalTasks, doneTasks: doneTasks, tPct: tPct,
      qTotal: DATA.QUIZZES.length, solvedQuizzes: solvedQuizzes, qPct: qPct,
      wrongCount: state.wrongIds.length,
      readiness: readiness
    };
  }

  function updateTopIndicators() {
    var now = new Date();
    var exam = new Date(DATA.PROFILE.examDate);
    var diffMs = exam.getTime() - now.getTime();
    var daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    var cdEl = document.getElementById("countdown-text");
    if (cdEl) {
      if (daysLeft > 0) {
        cdEl.textContent = "距 12/6 N2 考试剩 " + daysLeft + " 天";
      } else if (daysLeft === 0) {
        cdEl.textContent = "今天上考场！稳拿 90+ 合格";
      } else {
        cdEl.textContent = "12/6 考季复盘模式";
      }
    }
    var m = computeMetrics();
    var rEl = document.getElementById("readiness-pct");
    if (rEl) rEl.textContent = m.readiness + "%";
    var badge = document.getElementById("wrong-badge");
    if (badge) {
      badge.textContent = String(m.wrongCount);
      badge.style.display = m.wrongCount > 0 ? "inline-flex" : "none";
    }
    var om = getOmamoriInfo(state.xp || 0);
    var oi = document.getElementById("omamori-icon");
    var ot = document.getElementById("omamori-title");
    var ox = document.getElementById("omamori-xp");
    if (oi) oi.textContent = om.current.icon;
    if (ot) ot.textContent = "Lv." + om.current.level + " " + om.current.title;
    if (ox) ox.textContent = (state.xp || 0) + " XP";

    if (SRS) {
      var srsAn = SRS.getAnalytics(state);
      var duePill = document.getElementById("srs-due-pill");
      var dueTxt = document.getElementById("srs-due-count");
      var navB = document.getElementById("srs-nav-badge");
      if (duePill) duePill.classList.toggle("has-due", srsAn.dueCount > 0);
      if (dueTxt) dueTxt.textContent = srsAn.dueCount > 0 ? (srsAn.dueCount + " 待刷") : "已清零";
      if (navB) {
        navB.textContent = String(srsAn.dueCount);
        navB.style.display = srsAn.dueCount > 0 ? "inline-flex" : "none";
      }
    }
  }

  function getOmamoriInfo(xp) {
    var levels = DATA.OMAMORI_LEVELS || [{ level: 1, minXp: 0, icon: "🌱", title: "N3 起步御守", desc: "" }];
    var current = levels[0];
    var next = null;
    for (var i = 0; i < levels.length; i++) {
      if (xp >= levels[i].minXp) {
        current = levels[i];
        next = levels[i + 1] || null;
      }
    }
    var pct = 100;
    if (next) {
      pct = Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100));
    }
    return { current: current, next: next, pct: pct };
  }

  function awardXp(delta, toastText) {
    if (!delta) return;
    var beforeLv = getOmamoriInfo(state.xp || 0).current.level;
    state.xp = (state.xp || 0) + delta;
    var afterOm = getOmamoriInfo(state.xp);
    saveState();
    if (afterOm.current.level > beforeLv) {
      showToast("🎉 御守升级！" + afterOm.current.icon + " 晋升为 Lv." + afterOm.current.level + "「" + afterOm.current.title + "」！");
    } else if (toastText) {
      showToast(toastText);
    }
  }

  // 防重复刷经验：同一个题目/打卡/词条只奖励一次 XP
  function awardXpOnce(claimKey, delta, toastText) {
    state.xpClaimed = state.xpClaimed || {};
    if (state.xpClaimed[claimKey]) {
      saveState();
      return false;
    }
    state.xpClaimed[claimKey] = true;
    awardXp(delta, toastText);
    return true;
  }

  // ==================== 导航切换 ====================
  function switchTab(tab, subTarget) {
    stopQuizTimer();
    stopExamTimer();
    stopMatchTimer();
    ui.activeTab = tab;

    if (tab === "adventure" && subTarget) {
      ui.rpgSubTab = subTarget;
    }

    if (tab === "games" && subTarget) {
      ui.gameSubTab = subTarget;
    }

    if (tab === "confusables" && subTarget) {
      render();
      setTimeout(function () {
        var el = document.getElementById(subTarget);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
      return;
    }

    if (tab === "quiz" && subTarget) {
      startQuizSession(subTarget);
      return;
    }

    if (tab === "playbook" && subTarget) {
      ui.playbookSubTab = subTarget;
    }

    if (tab === "study" && subTarget) {
      if (subTarget === "red") {
        ui.studySubTab = "vocab";
        ui.vocabCat = "all";
        ui.vocabStatusFilter = "red";
      } else if (subTarget === "personal") {
        ui.studySubTab = "vocab";
        ui.vocabCat = "personal";
        ui.vocabStatusFilter = "all";
      } else if (subTarget === "grammar") {
        ui.studySubTab = "grammar";
      }
    }

    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function syncNavButtons() {
    var btns = document.querySelectorAll("#main-nav .nav-btn");
    btns.forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-tab") === ui.activeTab);
    });
  }

  // ==================== 渲染入口 ====================
  function render() {
    syncNavButtons();
    updateTopIndicators();
    var main = document.getElementById("app-main");
    if (!main) return;

    if (ui.activeTab === "adventure") {
      main.innerHTML = renderAdventure();
      bindAdventureEvents();
    } else if (ui.activeTab === "srs") {
      main.innerHTML = renderSrs();
      bindSrsEvents();
    } else if (ui.activeTab === "dashboard") {
      main.innerHTML = renderDashboard();
      bindDashboardEvents();
    } else if (ui.activeTab === "study") {
      main.innerHTML = renderStudy();
      bindStudyEvents();
    } else if (ui.activeTab === "games") {
      main.innerHTML = renderGames();
      bindGamesEvents();
    } else if (ui.activeTab === "confusables") {
      main.innerHTML = renderConfusables();
      bindConfusablesEvents();
    } else if (ui.activeTab === "quiz") {
      if (!ui.quizList.length) {
        initQuizListOnly(ui.quizMode);
      }
      main.innerHTML = renderQuiz();
      bindQuizEvents();
    } else if (ui.activeTab === "exams") {
      main.innerHTML = renderExams();
      bindExamsEvents();
    } else if (ui.activeTab === "playbook") {
      main.innerHTML = renderPlaybook();
      bindPlaybookEvents();
    } else if (ui.activeTab === "custom") {
      main.innerHTML = renderCustom();
      bindCustomEvents();
    }
  }

  // ============================================================================
  // VIEW 0: CodeCombat × 言葉遠征 · N2 合格冒险 RPG & Galgame 营地引擎
  // ============================================================================
  function getGearById(id) {
    return (DATA.RPG_GEAR || []).find(function (g) { return g.id === id; }) || null;
  }

  function getGiftById(id) {
    return (DATA.RPG_GIFTS || []).find(function (g) { return g.id === id; }) || null;
  }

  var SRS_BOSS_STAGE = {
    id: "stage-srs",
    order: 99,
    icon: "🧠",
    region: "🧠 艾宾浩斯抗遗忘突击",
    title: "忘却の幻影ドラゴン討伐戦",
    subtitle: "专门抽取此刻最濒临遗忘的高频词汇与语法！答对同步推进艾宾浩斯记忆曲线！",
    bossName: "忘却の幻影ドラゴン",
    bossSprite: "boss-oblivion",
    bossHp: 175,
    bossAtk: 19,
    rounds: 6,
    gemReward: 75,
    firstClearXp: 35,
    lootGearId: null,
    lootGiftId: "gift-matcha"
  };

  function getStageById(id) {
    if (id === "stage-srs") return SRS_BOSS_STAGE;
    return (DATA.RPG_STAGES || []).find(function (s) { return s.id === id; }) || (DATA.RPG_STAGES || [])[0];
  }

  function getCompanionById(id) {
    return (DATA.RPG_COMPANIONS || []).find(function (c) { return c.id === id; }) || (DATA.RPG_COMPANIONS || [])[0];
  }

  function getCompanionPortrait(comp) {
    if (!comp) return "";
    if (comp.portrait) return comp.portrait;
    return (DATA.RPG_SPRITES && DATA.RPG_SPRITES["portrait-" + comp.id]) || "";
  }

  function getAffectionLevel(aff) {
    if (aff >= 120) return 5;
    if (aff >= 75) return 4;
    if (aff >= 45) return 3;
    if (aff >= 25) return 2;
    return 1;
  }

  function getHeroStats() {
    ensureRpgState(state);
    var rpg = state.rpg;
    var lv = 1 + Math.floor((state.xp || 0) / 50);
    var wpn = getGearById(rpg.equipped.weapon) || getGearById("wpn-wood-brush");
    var arm = getGearById(rpg.equipped.armor) || getGearById("arm-linen-robe");
    var tome = getGearById(rpg.equipped.tome) || getGearById("tome-basic-focus");
    var comp = getCompanionById(rpg.activeCompanion || "aria");
    var compAff = (rpg.affection && rpg.affection[comp.id]) || 0;
    var compLv = getAffectionLevel(compAff);

    var maxHp = 95 + (lv - 1) * 7 + (wpn ? wpn.hp : 0) + (arm ? arm.hp : 0) + (tome ? tome.hp : 0);
    var maxMp = 45 + (lv - 1) * 4 + (wpn ? wpn.mp : 0) + (arm ? arm.mp : 0) + (tome ? tome.mp : 0);
    var atk = 30 + (lv - 1) * 3 + (wpn ? wpn.atk : 0) + (arm ? arm.atk : 0) + (tome ? tome.atk : 0);
    var def = 2 + Math.floor(lv / 2) + (wpn ? wpn.def : 0) + (arm ? arm.def : 0) + (tome ? tome.def : 0);
    var crit = 10 + (wpn ? wpn.crit : 0) + (arm ? arm.crit : 0) + (tome ? tome.crit : 0);

    var skills = { hint: false, eliminate: false, shield: false, ult: false };
    [wpn, arm, tome].forEach(function (g) {
      if (g && g.skillId && skills.hasOwnProperty(g.skillId)) skills[g.skillId] = true;
    });
    // 赤片短剑或基础言灵书均提供透视能力
    if (rpg.ownedGear.indexOf("wpn-aka-dagger") !== -1) skills.hint = true;

    return {
      lv: lv, maxHp: maxHp, maxMp: maxMp, atk: atk, def: def, crit: Math.min(65, crit),
      weapon: wpn, armor: arm, tome: tome, skills: skills,
      companion: comp, compAff: compAff, compLv: compLv
    };
  }

  function getTotalRpgStars() {
    ensureRpgState(state);
    var sum = 0;
    (DATA.RPG_STAGES || []).forEach(function (s) {
      sum += (state.rpg.stageStars[s.id] || 0);
    });
    return sum;
  }

  // 根据关卡动态组装真实 N2 题库战斗卡组
  function buildStageBattleDeck(stage) {
    var deck = [];
    function pushQuiz(q) {
      if (!q || !q.options || q.options.length < 3 || q.cat === "star") return;
      deck.push({
        sourceQuizId: q.id,
        tag: q.tag || "N2 实战",
        passage: q.passage || "",
        audioText: q.audioText || "",
        prompt: q.prompt,
        options: q.options.slice(),
        answer: q.answer,
        explain: q.explain || "",
        hint: "考点标签：" + (q.tag || "N2核心") + "（提示：先看接续词/句末动词与固定搭配！）"
      });
    }

    if (stage.poolType === "stage1_vocab") {
      DATA.QUIZZES.filter(function (q) { return q.cat === "vocab"; }).forEach(pushQuiz);
      // 加入拼音转日语音读公式题
      ((DATA.EXAM_HACKS && DATA.EXAM_HACKS.phoneticHacks && DATA.EXAM_HACKS.phoneticHacks.miniChecks) || []).forEach(function (mc, idx) {
        deck.push({
          sourceQuizId: null, tag: "汉字音读公式", prompt: mc.q,
          options: mc.options.slice(), answer: mc.answer, explain: mc.explain,
          hint: "回忆口诀：前鼻音(-n)→拨音ん，后鼻音(-ng)/双元音→长音，入声→く・つ・促音！"
        });
      });
      // 动态抽取红宝书高频词生成词义实战题
      var rbPool = shuffleCopy((DATA.REDBOOK_VOCAB || []).concat(DATA.VOCAB.slice(0, 30)));
      for (var i = 0; i < Math.min(6, rbPool.length - 4); i++) {
        var target = rbPool[i];
        var wrongs = rbPool.filter(function (x) { return x.id !== target.id && x.meaning !== target.meaning; }).slice(0, 3);
        var opts = shuffleCopy([target.meaning, wrongs[0].meaning, wrongs[1].meaning, wrongs[2].meaning]);
        deck.push({
          sourceQuizId: null,
          tag: "红宝书核心词",
          prompt: "红宝书速杀：单词「" + target.word + "（" + target.kana + "）」的准确中文意思是？",
          options: opts,
          answer: opts.indexOf(target.meaning),
          explain: target.word + "（" + target.kana + "）＝ " + target.meaning + (target.collocation ? "｜搭配：" + target.collocation : ""),
          hint: target.collocation ? "高频搭配提示：「" + target.collocation + "」" : "读音提示：" + target.kana
        });
      }
    } else if (stage.poolType === "stage2_particles") {
      (DATA.SNIPER_TARGETS || []).forEach(function (sn) {
        deck.push({
          sourceQuizId: null,
          tag: "助词与固定搭配",
          prompt: "断桥助词狙击：「" + sn.left + "（　）" + sn.right + "」括号中应填？",
          options: sn.options.slice(),
          answer: sn.answer,
          explain: sn.note,
          hint: "先看后半句动词「" + sn.right + "」，锁定它的固定支配助词！"
        });
      });
      DATA.QUIZZES.filter(function (q) { return q.cat === "grammar"; }).forEach(pushQuiz);
    } else if (stage.poolType === "stage3_bluebook") {
      DATA.QUIZZES.filter(function (q) { return q.cat === "bluebook"; }).forEach(pushQuiz);
    } else if (stage.poolType === "stage4_cram") {
      // 优先抽取【西瓜日语邓老师】&【卡酷kaku】急救题 + 全部易混辨析卡迷你题 + 历史易混错题！
      var cramQs = DATA.QUIZZES.filter(function (q) { return q.cat === "cram"; });
      cramQs.forEach(pushQuiz);
      (DATA.CONFUSABLES || []).forEach(function (cf) {
        if (cf.miniQuiz) {
          deck.push({
            sourceQuizId: null,
            tag: cf.badge || "易混辨析",
            prompt: cf.miniQuiz.q,
            options: cf.miniQuiz.options.slice(),
            answer: cf.miniQuiz.answer,
            explain: cf.miniQuiz.explain,
            hint: cf.mantra || "注意比较选项的接续方式与情感褒贬色彩！"
          });
        }
      });
      DATA.QUIZZES.filter(function (q) { return q.cat === "history"; }).slice(0, 4).forEach(pushQuiz);
    } else if (stage.poolType === "stage5_listening") {
      DATA.QUIZZES.filter(function (q) { return q.cat === "listening"; }).forEach(pushQuiz);
      var irPool = shuffleCopy(DATA.INSTANT_RESPONSES || []);
      for (var k = 0; k < Math.min(4, irPool.length - 3); k++) {
        var cur = irPool[k];
        var others = irPool.filter(function (x) { return x.id !== cur.id; }).slice(0, 2);
        var iOpts = shuffleCopy([cur.reply, others[0].reply, others[1].reply]);
        deck.push({
          sourceQuizId: null,
          tag: "即時応答 · " + cur.tag,
          audioText: cur.prompt,
          prompt: "点击上方播放敌方语音，选择最自然的日语即时应答！",
          options: iOpts,
          answer: iOpts.indexOf(cur.reply),
          explain: cur.note,
          hint: "场景提示：「" + cur.tag + "」，注意敬语/口语语气与委婉信号！"
        });
      }
    } else {
      // 第 6 域终极魔王城：历史错题 + 西瓜/卡酷急救 + 蓝宝书 + 读解 + 听解全科混合！
      DATA.QUIZZES.filter(function (q) {
        return q.cat === "history" || q.cat === "cram" || q.cat === "bluebook" || q.cat === "reading" || q.cat === "listening";
      }).forEach(pushQuiz);
    }

    var shuffled = shuffleCopy(deck);
    // 保证至少有足够回合数（如不够循环补足）
    var targetCount = Math.max(stage.rounds + 4, 10);
    while (shuffled.length < targetCount && deck.length > 0) {
      shuffled = shuffled.concat(shuffleCopy(deck));
    }
    return shuffled;
  }

  function startStageBattle(stageId) {
    var stage = getStageById(stageId || ui.rpgSelectedStageId);
    if (!stage) return;
    var hs = getHeroStats();
    var deck = buildStageBattleDeck(stage);

    ui.rpgSelectedStageId = stage.id;
    ui.rpgSubTab = "battle";
    ui.rpgBattle = {
      stageId: stage.id,
      deck: deck,
      qIdx: 0,
      heroHp: hs.maxHp,
      heroMaxHp: hs.maxHp,
      heroMp: hs.maxMp,
      heroMaxMp: hs.maxMp,
      bossHp: stage.bossHp,
      bossMaxHp: stage.bossHp,
      combo: 0,
      maxCombo: 0,
      answeredCnt: 0,
      correctCnt: 0,
      turnAnswered: false,
      pickedOpt: null,
      eliminatedOpts: [],
      hintRevealed: false,
      scriptRevealed: false,
      shieldOn: false,
      ultOn: false,
      critBuffOn: false,
      lastEffect: null, // { side: 'boss'|'hero', text, cls, isHit }
      log: "⚔️ 遭遇「" + stage.bossName + "」！答对 N2 言灵题即可发动强力斩击！",
      finished: false,
      won: false,
      report: null
    };
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 启动「艾宾浩斯遗忘曲线 × RPG」抗遗忘幻影龙 Boss 突击战！
  function startSrsBossBattle() {
    if (!SRS) return;
    var deck = SRS.buildSrsBattleDeck(state);
    if (!deck.length) {
      showToast("当前曲线词池为空，请先引入一批高频词！");
      return;
    }
    var hs = getHeroStats();
    ui.activeTab = "adventure";
    ui.rpgSubTab = "battle";
    ui.rpgBattle = {
      stageId: "stage-srs",
      isSrsBoss: true,
      deck: deck,
      qIdx: 0,
      heroHp: hs.maxHp,
      heroMaxHp: hs.maxHp,
      heroMp: hs.maxMp,
      heroMaxMp: hs.maxMp,
      bossHp: SRS_BOSS_STAGE.bossHp,
      bossMaxHp: SRS_BOSS_STAGE.bossHp,
      combo: 0,
      maxCombo: 0,
      answeredCnt: 0,
      correctCnt: 0,
      turnAnswered: false,
      pickedOpt: null,
      eliminatedOpts: [],
      hintRevealed: false,
      scriptRevealed: false,
      shieldOn: false,
      ultOn: false,
      critBuffOn: false,
      lastEffect: null,
      log: "🧠 遭遇「忘却の幻影ドラゴン」！本战专抽你记忆留存率最低的高频 N2 词条，答对自动推进遗忘曲线！",
      finished: false,
      won: false,
      report: null
    };
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function finishStageBattle(won) {
    var b = ui.rpgBattle;
    var stage = getStageById(b.stageId);
    var hs = getHeroStats();
    b.finished = true;
    b.won = won;

    var acc = b.answeredCnt > 0 ? Math.round((b.correctCnt / b.answeredCnt) * 100) : 0;
    var stars = 0;
    var gemsGain = 0;
    var xpGain = 0;
    var newGear = null;
    var newGift = null;

    if (won) {
      stars = 1;
      if (acc >= 75) stars = 2;
      if (acc >= 85 && b.heroHp >= Math.round(b.heroMaxHp * 0.5)) stars = 3;

      var prevClears = state.rpg.stageClears[stage.id] || 0;
      var isFirstClear = prevClears === 0;
      state.rpg.stageClears[stage.id] = prevClears + 1;
      if (stars > (state.rpg.stageStars[stage.id] || 0)) {
        state.rpg.stageStars[stage.id] = stars;
      }

      var earBonus = state.rpg.equipped.armor === "arm-kotodama-earring" ? 1.15 : 1;
      gemsGain = Math.round((isFirstClear ? stage.gemReward : Math.round(stage.gemReward * 0.45)) * earBonus);
      state.rpg.gems = (state.rpg.gems || 0) + gemsGain;

      // 首通直接掉落专属装备！
      if (stage.lootGearId && state.rpg.ownedGear.indexOf(stage.lootGearId) === -1) {
        state.rpg.ownedGear.push(stage.lootGearId);
        newGear = getGearById(stage.lootGearId);
      }
      // 每次胜利掉落 1 份该区域羁绊礼物（鼓励去营地和修女/学姐互动！）
      if (stage.lootGiftId) {
        state.rpg.gifts[stage.lootGiftId] = (state.rpg.gifts[stage.lootGiftId] || 0) + 1;
        newGift = getGiftById(stage.lootGiftId);
      }

      if (isFirstClear) {
        xpGain = stage.firstClearXp;
        awardXpOnce("rpg-clear-" + stage.id, xpGain, "🏆 首通「" + stage.region + "」！+" + xpGain + " XP");
      } else {
        xpGain = 12;
        awardXp(12, "⚔️ 远征胜利！斩获 +" + gemsGain + " 💎 & +12 XP");
      }
      saveState();
    } else {
      // 战败鼓励保底 10 宝石（防挫败，鼓励复盘错题再战）
      gemsGain = 10;
      state.rpg.gems = (state.rpg.gems || 0) + gemsGain;
      saveState();
    }

    b.report = {
      won: won, stars: stars, acc: acc, gemsGain: gemsGain, xpGain: xpGain,
      newGear: newGear, newGift: newGift, atk: hs.atk
    };
  }

  function renderAdventure() {
    ensureRpgState(state);
    var rpg = state.rpg;
    var hs = getHeroStats();
    var totalStars = getTotalRpgStars();
    var maxStars = (DATA.RPG_STAGES || []).length * 3;
    var sub = ui.rpgSubTab || "map";

    // 1. 顶部 CodeCombat × 言葉遠征 勇者属性 HUD
    var hudHtml =
      '<div class="rpg-hud">' +
        '<div class="rpg-hero-id">' +
          '<div class="rpg-hero-avatar">⚔️</div>' +
          '<div>' +
            '<div class="rpg-hero-name-row">' +
              '<h2 class="rpg-hero-name">' + escapeHtml(rpg.heroName) + '</h2>' +
              '<span class="rpg-lv-badge">Lv.' + hs.lv + '</span>' +
              '<button type="button" class="btn btn-sm" id="btn-rpg-rename" style="background:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.28);color:#fff;padding:2px 8px;font-size:11px;">✏️ 改名</button>' +
            '</div>' +
            '<div style="font-size:12.5px;color:rgba(255,255,255,0.82);margin-top:3px;">' +
              '当前出战伙伴：<strong>' + escapeHtml(hs.companion.shortName) + '</strong> (好感 Lv.' + hs.compLv + ') ｜ 武器：' + escapeHtml(hs.weapon.icon + ' ' + hs.weapon.name) +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rpg-hud-stats">' +
          '<div class="rpg-stat-chip">❤️ HP ' + hs.maxHp + '</div>' +
          '<div class="rpg-stat-chip">💧 专注 ' + hs.maxMp + '</div>' +
          '<div class="rpg-stat-chip">⚔️ ATK ' + hs.atk + '</div>' +
          '<div class="rpg-stat-chip">⭐ ' + totalStars + ' / ' + maxStars + '</div>' +
          '<div class="rpg-stat-chip gems">💎 ' + (rpg.gems || 0) + ' 宝石</div>' +
        '</div>' +
      '</div>';

    // 2. 游戏内 4 大子模式切换栏
    var subNavHtml =
      '<div class="rpg-subnav">' +
        '<div class="rpg-subnav-tabs">' +
          '<button type="button" class="rpg-tab-btn ' + (sub === "map" ? "active" : "") + '" data-rpg-sub="map">🗺️ 世界远征地图</button>' +
          '<button type="button" class="rpg-tab-btn ' + (sub === "battle" ? "active" : "") + '" data-rpg-sub="battle">⚔️ 言灵对决战场</button>' +
          '<button type="button" class="rpg-tab-btn ' + (sub === "armory" ? "active" : "") + '" data-rpg-sub="armory">🛡️ 勇者装备与言灵库</button>' +
          '<button type="button" class="rpg-tab-btn gal-tab ' + (sub === "camp" ? "active" : "") + '" data-rpg-sub="camp">💖 营地伙伴 · Galgame</button>' +
        '</div>' +
        '<div class="toolbar-group">' +
          '<button type="button" class="btn btn-sm js-jump" data-tab="exams" data-target="">📜 去考全真卷</button>' +
          '<button type="button" class="btn btn-sm js-jump" data-tab="study" data-target="">📖 红蓝双书抽背</button>' +
        '</div>' +
      '</div>';

    var bodyHtml = "";

    // ==================== 子界面 A: CodeCombat 世界冒险地图 ====================
    if (sub === "map") {
      var stages = DATA.RPG_STAGES || [];
      var selStage = getStageById(ui.rpgSelectedStageId);
      var selStars = rpg.stageStars[selStage.id] || 0;
      var selLootGear = getGearById(selStage.lootGearId);
      var selLootGift = getGiftById(selStage.lootGiftId);

      // SVG 连接路径（依次连接 6 个地标）
      var pathLines = [];
      for (var pi = 0; pi < stages.length - 1; pi++) {
        var a = stages[pi];
        var c = stages[pi + 1];
        var clearedA = (rpg.stageClears[a.id] || 0) > 0;
        pathLines.push(
          '<line x1="' + a.x + '%" y1="' + a.y + '%" x2="' + c.x + '%" y2="' + c.y + '%" ' +
          'stroke="' + (clearedA ? "#ffe074" : "rgba(255,255,255,0.68)") + '" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round" />'
        );
      }

      var nodesHtml = stages.map(function (st) {
        var stStars = rpg.stageStars[st.id] || 0;
        var cleared = (rpg.stageClears[st.id] || 0) > 0;
        var isSel = st.id === selStage.id;
        var starsDisp = stStars > 0 ? ("★".repeat(stStars) + "☆".repeat(3 - stStars)) : "☆☆☆";
        return (
          '<button type="button" class="map-node ' + (cleared ? "cleared" : "") + ' ' + (st.isCastle ? "boss-castle" : "") + ' ' + (isSel ? "selected" : "") + '" ' +
            'style="left:' + st.x + '%;top:' + st.y + '%;" data-stage-id="' + st.id + '" title="' + escapeHtml(st.region + " · " + st.title) + '">' +
            '<span class="map-node-pin">' + st.icon + '</span>' +
            '<span class="map-node-label">' + escapeHtml(st.region) + '</span>' +
            '<span class="map-node-stars">' + starsDisp + '</span>' +
          '</button>'
        );
      }).join("");

      var comp = hs.companion;
      var compPortrait = getCompanionPortrait(comp);
      var srsAn = SRS ? SRS.getAnalytics(state) : null;
      var srsStripHtml = srsAn
        ? '<div class="rpg-srs-strip">' +
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<span class="badge ' + (srsAn.dueCount > 0 ? "badge-danger" : "badge-success") + '">🧠 艾宾浩斯抗遗忘引擎</span>' +
              '<span style="font-size:13.5px;font-weight:800;color:var(--ink-primary);">' +
                (srsAn.dueCount > 0
                  ? '此刻有 <strong style="color:var(--accent-red);">' + srsAn.dueCount + '</strong> 个高频词/语法到达遗忘临界点（平均留存率 ' + srsAn.avgRetention + '%）'
                  : '🎉 今日到期高频词已全部清空！（当前平均留存率 ' + srsAn.avgRetention + '%）') +
              '</span>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm btn-danger" id="btn-map-srs-boss">🐉 开启抗遗忘 Boss 突击战</button>' +
              '<button type="button" class="btn btn-sm btn-primary js-jump" data-tab="srs" data-target="">🧠 遗忘曲线翻卡复习 →</button>' +
            '</div>' +
          '</div>'
        : "";

      bodyHtml =
        srsStripHtml +
        '<div class="world-map-frame">' +
          '<img class="world-map-img" src="assets/world-map.jpg" alt="JLPT N2 京都奇幻远征世界地图" />' +
          '<div class="world-map-vignette"></div>' +
          '<svg class="world-map-paths" aria-hidden="true">' + pathLines.join("") + '</svg>' +
          nodesHtml +
        '</div>' +

        '<div class="map-stage-brief">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<span class="badge ' + (selStage.isCastle ? "badge-danger" : "badge-info") + '">' + escapeHtml(selStage.region) + '</span>' +
              '<span class="badge badge-warn">Boss HP: ' + selStage.bossHp + ' ｜ 约 ' + selStage.rounds + ' 回合</span>' +
              '<span class="badge badge-success">历史最高：' + (selStars ? "★".repeat(selStars) : "未通关") + '</span>' +
            '</div>' +
            '<h3 style="margin:4px 0;font-size:20px;font-weight:900;color:var(--ink-primary);">' + selStage.icon + ' ' + escapeHtml(selStage.title) + '</h3>' +
            '<p class="section-desc" style="color:var(--ink-body);">' + escapeHtml(selStage.subtitle) + '</p>' +
            '<div style="margin:10px 0;padding:9px 12px;border-radius:10px;background:var(--bg-indigo-tint);font-size:12.5px;font-weight:700;color:var(--ink-primary);">' +
              '🎯 <strong>N2 考点直击：</strong>' + escapeHtml(selStage.n2Focus) +
            '</div>' +
            '<div class="toolbar-group mb-12">' +
              '<span class="badge badge-warn">💎 首通 +' + selStage.gemReward + ' 宝石</span>' +
              '<span class="badge badge-info">⚡ 首通 +' + selStage.firstClearXp + ' XP</span>' +
              (selLootGear ? '<span class="badge badge-success">🎁 掉落神器：' + escapeHtml(selLootGear.icon + " " + selLootGear.name) + '</span>' : '') +
              (selLootGift ? '<span class="badge badge-danger">💝 掉落礼物：' + escapeHtml(selLootGift.icon + " " + selLootGift.name) + '</span>' : '') +
            '</div>' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-danger" id="btn-play-stage" data-stage-id="' + selStage.id + '" style="font-size:15px;padding:11px 22px;">⚔️ 出征言灵对决 · 挑战「' + escapeHtml(selStage.bossName) + '」</button>' +
              '<button type="button" class="btn" data-rpg-sub="armory">🛡️ 调整装备与魔法</button>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">' +
            '<div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#172442,#283e6e);color:#fff;">' +
              '<div style="width:74px;height:74px;flex-shrink:0;">' + (DATA.RPG_SPRITES[selStage.bossSprite] || "") + '</div>' +
              '<div>' +
                '<div style="font-size:11.5px;color:#ffd578;font-weight:800;">区域守关 Boss</div>' +
                '<div style="font-size:16px;font-weight:900;">' + escapeHtml(selStage.bossName) + '</div>' +
                '<div style="font-size:12px;opacity:.85;">攻击力 ' + selStage.bossAtk + ' ｜ 答错将发动反击并收录进错题本</div>' +
              '</div>' +
            '</div>' +
            '<div class="map-quick-camp-card">' +
              '<img class="camp-mini-portrait" src="' + escapeHtml(compPortrait) + '" alt="' + escapeHtml(comp.shortName) + '" />' +
              '<div style="flex:1;min-width:0;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                  '<strong style="font-size:14px;color:#7a1f47;">' + escapeHtml(comp.shortName) + ' · 营地候命中</strong>' +
                  '<span class="badge badge-danger">♥ 好感 ' + hs.compAff + '</span>' +
                '</div>' +
                '<p style="margin:4px 0 8px;font-size:12.5px;color:var(--ink-body);">「' + escapeHtml(comp.greetingJp) + '」</p>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                  '<button type="button" class="btn btn-sm btn-danger" data-rpg-sub="camp">💖 进入 Galgame 营地 →</button>' +
                  '<button type="button" class="tts-btn js-tts" data-text="' + escapeHtml(comp.greetingJp) + '">🔊 听语音</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    // ==================== 子界面 B: 言灵对决 RPG 战斗舞台 ====================
    else if (sub === "battle") {
      if (!ui.rpgBattle) {
        startStageBattle(ui.rpgSelectedStageId);
        return "";
      }
      var b = ui.rpgBattle;
      var stage = getStageById(b.stageId);
      var heroHpPct = Math.max(0, Math.round((b.heroHp / b.heroMaxHp) * 100));
      var heroMpPct = Math.max(0, Math.round((b.heroMp / b.heroMaxMp) * 100));
      var bossHpPct = Math.max(0, Math.round((b.bossHp / b.bossMaxHp) * 100));

      var heroCardCls = (b.lastEffect && b.lastEffect.side === "hero" && b.lastEffect.isHit) ? "hit-shake"
        : (b.lastEffect && b.lastEffect.side === "boss") ? "attack-lunge" : "";
      var bossCardCls = (b.lastEffect && b.lastEffect.side === "boss" && b.lastEffect.isHit) ? "hit-shake" : "";

      var stageArenaHtml =
        '<div class="battle-arena-stage">' +
          '<div class="battle-stage-floor"></div>' +
          '<div class="battle-topbar">' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<span class="badge badge-warn">' + escapeHtml(stage.region) + '</span>' +
              '<span class="badge badge-info">第 ' + (b.qIdx + 1) + ' 回合</span>' +
              (b.combo >= 2 ? '<span class="combo-pill">🔥 COMBO x' + b.combo + '</span>' : '') +
              (b.shieldOn ? '<span class="badge badge-info">🔮 时之泡护盾生效中</span>' : '') +
              (b.ultOn ? '<span class="badge badge-danger">🔥 合格奥义 2.2x 充能</span>' : '') +
              (b.critBuffOn ? '<span class="badge badge-warn">⚡ 学姐暴击 1.8x 充能</span>' : '') +
            '</div>' +
            '<button type="button" class="btn btn-sm" id="btn-battle-flee" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.28);">← 撤回世界地图</button>' +
          '</div>' +

          '<div class="battle-fighters">' +
            // 左：勇者
            '<div class="fighter-card ' + heroCardCls + '">' +
              '<div class="fighter-sprite-wrap">' +
                DATA.RPG_SPRITES.hero +
                (b.lastEffect && b.lastEffect.side === "hero" ? '<div class="dmg-popup ' + b.lastEffect.cls + '">' + escapeHtml(b.lastEffect.text) + '</div>' : '') +
              '</div>' +
              '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;">' +
                '<span>⚔️ ' + escapeHtml(rpg.heroName) + ' (Lv.' + hs.lv + ')</span>' +
                '<span>HP ' + b.heroHp + '/' + b.heroMaxHp + '</span>' +
              '</div>' +
              '<div class="hp-bar-track"><div class="hp-bar-fill" style="width:' + heroHpPct + '%;"></div></div>' +
              '<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:6px;opacity:.9;">' +
                '<span>💧 专注 MP ' + b.heroMp + '/' + b.heroMaxMp + '</span>' +
                '<span>ATK ' + hs.atk + ' · CRIT ' + hs.crit + '%</span>' +
              '</div>' +
              '<div class="hp-bar-track" style="height:7px;"><div class="hp-bar-fill mp" style="width:' + heroMpPct + '%;"></div></div>' +
            '</div>' +

            // 中：VS
            '<div class="battle-vs-center">' +
              '<div class="battle-vs-badge">VS</div>' +
              '<div style="font-size:11.5px;margin-top:6px;color:#ffe5a3;font-weight:800;">言灵对决</div>' +
            '</div>' +

            // 右：Boss
            '<div class="fighter-card ' + bossCardCls + '">' +
              '<div class="fighter-sprite-wrap">' +
                (DATA.RPG_SPRITES[stage.bossSprite] || DATA.RPG_SPRITES["boss-slime"]) +
                (b.lastEffect && b.lastEffect.side === "boss" ? '<div class="dmg-popup ' + b.lastEffect.cls + '">' + escapeHtml(b.lastEffect.text) + '</div>' : '') +
              '</div>' +
              '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;">' +
                '<span>👹 ' + escapeHtml(stage.bossName) + '</span>' +
                '<span>HP ' + b.bossHp + '/' + b.bossMaxHp + '</span>' +
              '</div>' +
              '<div class="hp-bar-track"><div class="hp-bar-fill boss" style="width:' + bossHpPct + '%;"></div></div>' +
              '<div style="font-size:11.5px;margin-top:7px;color:#ffb4ad;">⚡ 敌方意图：答错即发动 ' + Math.max(6, stage.bossAtk - hs.def) + ' 点反击！</div>' +
            '</div>' +
          '</div>' +

          '<div style="position:relative;z-index:2;margin-top:12px;padding:8px 12px;border-radius:10px;background:rgba(10,16,32,0.68);border:1px solid rgba(255,255,255,0.16);font-size:13px;font-weight:700;">' +
            escapeHtml(b.log) +
          '</div>' +
        '</div>';

      var lowerHtml = "";
      if (b.finished && b.report) {
        var rep = b.report;
        lowerHtml =
          '<div class="card" style="text-align:center;padding:28px 22px;border:2px solid ' + (rep.won ? "var(--accent-green)" : "var(--accent-red)") + ';">' +
            '<span class="badge ' + (rep.won ? "badge-success" : "badge-danger") + '" style="font-size:13px;padding:4px 12px;">' + (rep.won ? "🏆 远征战报 · 讨伐成功！" : "💀 远征战报 · 体力耗尽暂退营地") + '</span>' +
            (rep.won ? '<div style="font-size:34px;color:#e8a10c;margin:8px 0 2px;letter-spacing:4px;">' + "★".repeat(rep.stars) + "☆".repeat(3 - rep.stars) + '</div>' : '') +
            '<h2 style="margin:6px 0;color:var(--ink-primary);">' + (rep.won ? "成功击败「" + escapeHtml(stage.bossName) + "」！" : "差一点就能斩杀「" + escapeHtml(stage.bossName) + "」！") + '</h2>' +
            '<p class="section-desc">本场正确率：<strong>' + rep.acc + '%</strong>（' + b.correctCnt + '/' + b.answeredCnt + '）｜ 最高连击：<strong>🔥 x' + b.maxCombo + '</strong> ｜ 宝石收益：<strong>+' + rep.gemsGain + ' 💎</strong>' + (rep.xpGain ? ' ｜ 经验：<strong>+' + rep.xpGain + ' XP</strong>' : '') + '</p>' +
            (rep.newGear || rep.newGift
              ? '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:14px 0;">' +
                  (rep.newGear ? '<span class="badge badge-success" style="font-size:13px;padding:6px 12px;">⚔️ 解锁新神器：' + escapeHtml(rep.newGear.icon + " " + rep.newGear.name) + '（快去装备库穿戴！）</span>' : '') +
                  (rep.newGift ? '<span class="badge badge-danger" style="font-size:13px;padding:6px 12px;">🎁 获得羁绊礼物：' + escapeHtml(rep.newGift.icon + " " + rep.newGift.name) + ' ×1</span>' : '') +
                '</div>'
              : '') +
            '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">' +
              '<button type="button" class="btn btn-danger" data-rpg-sub="camp">💖 去营地送礼触发 Galgame 剧情 →</button>' +
              '<button type="button" class="btn btn-primary" id="btn-battle-replay">↻ 再战「' + escapeHtml(stage.region) + '」</button>' +
              '<button type="button" class="btn" data-rpg-sub="armory">🛡️ 去装备新神器</button>' +
              '<button type="button" class="btn" data-rpg-sub="map">🗺️ 返回世界地图</button>' +
            '</div>' +
          '</div>';
      } else {
        var q = b.deck[b.qIdx % b.deck.length];
        var canSkill = !b.turnAnswered;
        var skillDeckHtml =
          '<div class="skill-deck">' +
            '<span style="font-size:12.5px;font-weight:900;color:var(--ink-primary);">🪄 勇者言灵技能（由装备解锁）：</span>' +
            '<button type="button" class="skill-btn ' + (b.hintRevealed ? "active-buff" : "") + '" id="btn-sk-hint"' + (!canSkill || !hs.skills.hint || b.hintRevealed || b.heroMp < 10 ? " disabled" : "") + '>👁️ 赤シート透視 (10 MP)</button>' +
            '<button type="button" class="skill-btn" id="btn-sk-elim"' + (!canSkill || !hs.skills.eliminate || b.eliminatedOpts.length > 0 || b.heroMp < 15 || q.options.length < 4 ? " disabled" : "") + ' title="需装备「二択斬」或「合格聖剣」">✂️ 排除斬 50/50 (15 MP)</button>' +
            '<button type="button" class="skill-btn ' + (b.shieldOn ? "active-buff" : "") + '" id="btn-sk-shield"' + (!canSkill || !hs.skills.shield || b.shieldOn || b.heroMp < 15 ? " disabled" : "") + ' title="需装备「時之泡・停滞魔法書」">🔮 時之泡護盾 (15 MP)</button>' +
            '<button type="button" class="skill-btn ' + (b.ultOn ? "active-buff" : "") + '" id="btn-sk-ult"' + (!canSkill || !hs.skills.ult || b.ultOn || b.heroMp < 25 ? " disabled" : "") + ' title="需装备「必勝合格奥義書」">🔥 合格奥義 2.2x (25 MP)</button>' +
            '<button type="button" class="skill-btn" id="btn-sk-comp"' + (!canSkill || b.heroMp < 20 ? " disabled" : "") + '>' + escapeHtml(hs.companion.supportSkillName) + '</button>' +
          '</div>';

        var audioBox = q.audioText
          ? '<div class="quiz-audio-panel">' +
              '<div class="audio-controls">' +
                '<button type="button" class="btn btn-sm btn-primary js-tts" data-text="' + escapeHtml(q.audioText) + '">🔊 播放敌方言灵日语语音</button>' +
                '<button type="button" class="btn btn-sm" id="btn-battle-script">' + (b.scriptRevealed || b.turnAnswered ? "🙈 隐藏原文" : "👁️ 查看听力原文") + '</button>' +
              '</div>' +
              ((b.scriptRevealed || b.turnAnswered) ? '<div class="audio-script-box"><strong>🎧 语音原文：</strong>' + escapeHtml(q.audioText) + '</div>' : '') +
            '</div>'
          : "";

        var optsHtml = q.options.map(function (opt, oi) {
          var isElim = b.eliminatedOpts.indexOf(oi) !== -1;
          var cls = isElim ? "eliminated" : "";
          if (b.turnAnswered) {
            if (oi === q.answer) cls = "correct";
            else if (oi === b.pickedOpt) cls = "wrong";
          }
          return (
            '<button type="button" class="quiz-opt js-battle-opt ' + cls + '" data-oi="' + oi + '"' + (b.turnAnswered || isElim ? " disabled" : "") + '>' +
              '<span class="quiz-opt-letter">' + String.fromCharCode(65 + oi) + '</span>' +
              '<span>' + escapeHtml(opt) + '</span>' +
            '</button>'
          );
        }).join("");

        lowerHtml =
          '<div class="quiz-arena">' +
            skillDeckHtml +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
              '<span class="badge badge-info">📌 ' + escapeHtml(q.tag) + '</span>' +
              '<button type="button" class="tts-btn js-tts" data-text="' + escapeHtml(q.audioText || q.prompt.replace(/（　）/g, "、")) + '">🔊 朗读题目</button>' +
            '</div>' +
            (q.passage ? '<div class="quiz-passage">' + escapeHtml(q.passage) + '</div>' : '') +
            audioBox +
            (b.hintRevealed ? '<div class="mnemonic-hook mb-12">👁️ 赤シート透視线索：' + escapeHtml(q.hint) + '</div>' : '') +
            '<h3 class="quiz-question-text">' + escapeHtml(q.prompt) + '</h3>' +
            '<div class="quiz-options-list">' + optsHtml + '</div>' +
            (b.turnAnswered
              ? '<div class="quiz-feedback ' + (b.pickedOpt === q.answer ? "ok" : "err") + '">' +
                  '<strong>' + (b.pickedOpt === q.answer ? "✅ 命中要害！言灵斩击生效！" : "❌ 招式落空！正确答案：" + String.fromCharCode(65 + q.answer) + ". " + escapeHtml(q.options[q.answer])) + '</strong>' +
                  '<div style="margin-top:4px;">💡 ' + escapeHtml(q.explain) + '</div>' +
                '</div>' +
                '<div class="quiz-nav-foot">' +
                  '<span class="section-desc" style="margin:0;">选项已锁定，点击右侧进入下一回合</span>' +
                  '<button type="button" class="btn btn-primary" id="btn-battle-next">下一回合 →</button>' +
                '</div>'
              : '') +
          '</div>';
      }

      bodyHtml = stageArenaHtml + lowerHtml;
    }

    // ==================== 子界面 C: CodeCombat 勇者装备与言灵库 ====================
    else if (sub === "armory") {
      var slotsMeta = [
        { key: "weapon", label: "⚔️ 武器栏（提升 ATK/暴击 & 解锁排除斩）" },
        { key: "armor", label: "🛡️ 防具与饰品栏（提升 HP/减伤/MP）" },
        { key: "tome", label: "🔮 言灵魔法书（解锁时之泡护盾 / 合格奥义）" }
      ];

      var slotBlocks = slotsMeta.map(function (sm) {
        var items = (DATA.RPG_GEAR || []).filter(function (g) { return g.slot === sm.key; });
        var cards = items.map(function (g) {
          var owned = rpg.ownedGear.indexOf(g.id) !== -1;
          var equipped = rpg.equipped[sm.key] === g.id;
          var rarityBadge = g.rarity === "legend" ? '<span class="badge badge-warn">★ 传说</span>'
            : g.rarity === "epic" ? '<span class="badge badge-danger">◆ 史诗</span>'
            : g.rarity === "rare" ? '<span class="badge badge-info">● 稀有</span>'
            : '<span class="badge badge-neutral">基础</span>';
          var statTags = [];
          if (g.atk) statTags.push("ATK +" + g.atk);
          if (g.hp) statTags.push("HP +" + g.hp);
          if (g.mp) statTags.push("MP +" + g.mp);
          if (g.def) statTags.push("DEF +" + g.def);
          if (g.crit) statTags.push("暴击 +" + g.crit + "%");

          var actionBtn = equipped
            ? '<button type="button" class="btn btn-sm btn-success" disabled>✓ 已装备</button>'
            : owned
            ? '<button type="button" class="btn btn-sm btn-primary js-gear-equip" data-gid="' + g.id + '">装备此件</button>'
            : '<button type="button" class="btn btn-sm btn-danger js-gear-buy" data-gid="' + g.id + '"' + ((rpg.gems || 0) < g.price ? " disabled" : "") + '>💎 ' + g.price + ' 宝石购买</button>';

          return (
            '<div class="gear-card ' + (equipped ? "equipped" : "") + ' ' + (g.rarity === "legend" ? "rarity-legend" : "") + '">' +
              '<div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">' +
                  '<span style="font-size:24px;">' + g.icon + '</span>' +
                  rarityBadge +
                '</div>' +
                '<h4 style="margin:0 0 4px;font-size:15.5px;color:var(--ink-primary);">' + escapeHtml(g.name) + '</h4>' +
                '<div class="badge badge-info mb-12">' + escapeHtml(g.skillName) + '</div>' +
                '<p class="section-desc" style="color:var(--ink-body);font-size:12.5px;">' + escapeHtml(g.desc) + '</p>' +
              '</div>' +
              '<div>' +
                (statTags.length ? '<div style="font-size:12px;font-weight:800;color:var(--accent-indigo);margin-bottom:8px;">' + statTags.join(" · ") + '</div>' : '') +
                '<div style="display:flex;justify-content:flex-end;">' + actionBtn + '</div>' +
              '</div>' +
            '</div>'
          );
        }).join("");

        return (
          '<div class="card">' +
            '<h3 style="margin:0 0 12px;color:var(--ink-primary);font-size:16.5px;">' + sm.label + '</h3>' +
            '<div class="armory-grid">' + cards + '</div>' +
          '</div>'
        );
      }).join("");

      var giftShopHtml = (DATA.RPG_GIFTS || []).map(function (gf) {
        var cnt = (rpg.gifts && rpg.gifts[gf.id]) || 0;
        return (
          '<div class="gear-card">' +
            '<div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                '<span style="font-size:24px;">' + gf.icon + '</span>' +
                '<span class="badge badge-neutral">背包持有 ×' + cnt + '</span>' +
              '</div>' +
              '<h4 style="margin:4px 0;font-size:15px;color:var(--ink-primary);">' + escapeHtml(gf.name) + '</h4>' +
              '<p class="section-desc" style="font-size:12.5px;">' + escapeHtml(gf.desc) + '</p>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<span class="badge badge-danger">♥ +' + gf.baseAff + ' 好感</span>' +
              '<button type="button" class="btn btn-sm btn-primary js-gift-buy" data-gift-id="' + gf.id + '"' + ((rpg.gems || 0) < gf.price ? " disabled" : "") + '>💎 ' + gf.price + ' 购买</button>' +
            '</div>' +
          '</div>'
        );
      }).join("");

      bodyHtml =
        '<div class="conf-mantra" style="margin:0;">🛡️ CodeCombat 装备哲学：每一件武器与言灵书都能直接赋予你在战斗中可主动释放的 N2 破题技能！打通关卡可直接白嫖掉落，也能用宝石提前解锁！</div>' +
        slotBlocks +
        '<div class="card">' +
          '<div class="section-header" style="margin-bottom:10px;">' +
            '<div><h3 style="margin:0;color:var(--ink-primary);">🎁 羁绊礼物商店（送给营地修女 / 学姐解锁剧情与强化援护！）</h3></div>' +
            '<button type="button" class="btn btn-sm btn-danger" data-rpg-sub="camp">💖 去营地送礼 →</button>' +
          '</div>' +
          '<div class="armory-grid">' + giftShopHtml + '</div>' +
        '</div>';
    }

    // ==================== 子界面 D: 💖 Galgame 营地伙伴剧情与好感度 ====================
    else {
      var comp = getCompanionById(ui.galCompId || rpg.activeCompanion || "aria");
      var compAff = (rpg.affection && rpg.affection[comp.id]) || 0;
      var compLv = getAffectionLevel(compAff);
      var hearts = "♥".repeat(compLv) + "♡".repeat(5 - compLv);
      var isBattlePartner = rpg.activeCompanion === comp.id;
      var compPortrait = getCompanionPortrait(comp);

      var compSwitchBtns = (DATA.RPG_COMPANIONS || []).map(function (c) {
        var cAff = (rpg.affection && rpg.affection[c.id]) || 0;
        return '<button type="button" class="btn btn-sm ' + (c.id === comp.id ? "btn-danger" : "") + ' js-gal-comp" data-cid="' + c.id + '">' + escapeHtml(c.shortName) + ' (♥ ' + cAff + ')</button>';
      }).join("");

      var dialogueBoxHtml = "";
      var moodText = "😊 营地守候中";

      if (ui.galChapterId) {
        var ch = comp.chapters.find(function (x) { return x.id === ui.galChapterId; });
        if (ch && ch.steps[ui.galStepIdx]) {
          var step = ch.steps[ui.galStepIdx];
          var picked = ui.galStepPicked;
          var hasPicked = picked !== null;
          var chosenObj = hasPicked ? step.choices[picked] : null;
          moodText = hasPicked ? chosenObj.replyMood : step.mood;
          var curJp = hasPicked ? chosenObj.replyJp : step.jp;
          var curCn = hasPicked ? chosenObj.replyCn : step.cn;

          dialogueBoxHtml =
            '<div class="gal-dialogue-box">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<span class="gal-nameplate" style="background:' + comp.themeColor + ';">' + escapeHtml(comp.name) + ' · ' + escapeHtml(ch.title) + ' (' + (ui.galStepIdx + 1) + '/' + ch.steps.length + ')</span>' +
                '<div style="display:flex;gap:6px;">' +
                  '<button type="button" class="tts-btn js-tts" data-text="' + escapeHtml(curJp) + '">🔊 听日语语音</button>' +
                  '<button type="button" class="btn btn-sm" id="btn-gal-cn">' + (ui.galShowCn ? "🙈 关中字盲听" : "👁️ 开中文字幕") + '</button>' +
                  '<button type="button" class="btn btn-sm" id="btn-gal-exit-ch">← 返回营地</button>' +
                '</div>' +
              '</div>' +
              '<p class="gal-jp-line">「' + escapeHtml(curJp) + '」</p>' +
              (ui.galShowCn ? '<p class="gal-cn-line">' + escapeHtml(curCn) + '</p>' : '') +
              '<div class="gal-choices">' +
                step.choices.map(function (opt, ci) {
                  var cls = "";
                  if (hasPicked) {
                    if (opt.best) cls = "best";
                    else if (ci === picked) cls = "miss";
                  }
                  return (
                    '<button type="button" class="gal-choice-btn js-gal-choice ' + cls + '" data-ci="' + ci + '"' + (hasPicked ? " disabled" : "") + '>' +
                      '<div>' +
                        '<div>' + String.fromCharCode(65 + ci) + '. ' + escapeHtml(opt.jp) + '</div>' +
                        (ui.galShowCn ? '<div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">' + escapeHtml(opt.cn) + '</div>' : '') +
                      '</div>' +
                      (hasPicked ? '<span class="badge ' + (opt.best ? "badge-success" : "badge-neutral") + '">' + (opt.best ? "💖 最佳回应" : (ci === picked ? "已选" : "")) + '</span>' : '<span style="font-size:12px;color:#c24274;">选择 →</span>') +
                    '</button>'
                  );
                }).join("") +
              '</div>' +
              (hasPicked
                ? '<div class="quiz-feedback ' + (chosenObj.best ? "ok" : "err") + '" style="margin-top:12px;">' +
                    '<strong>💡 N2 对话要点：</strong>' + escapeHtml(chosenObj.note) +
                  '</div>' +
                  '<div style="display:flex;justify-content:flex-end;margin-top:12px;">' +
                    '<button type="button" class="btn btn-danger" id="btn-gal-next">' + (ui.galStepIdx < ch.steps.length - 1 ? "继续剧情对话 →" : "✨ 完成本章剧情 · 领取羁绊奖励 →") + '</button>' +
                  '</div>'
                : '') +
            '</div>';
        }
      }

      if (!dialogueBoxHtml) {
        var showJp = ui.galLastGiftReply ? ui.galLastGiftReply.jp : comp.greetingJp;
        var showCn = ui.galLastGiftReply ? ui.galLastGiftReply.cn : comp.greetingCn;
        if (ui.galLastGiftReply) moodText = "💗 收到礼物超开心！";

        var chaptersHtml = comp.chapters.map(function (ch) {
          var unlocked = compAff >= ch.reqAff;
          var cleared = !!rpg.galClearedChapters[ch.id];
          return (
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid #ead4dd;border-radius:11px;background:' + (unlocked ? "#fff" : "#f7f3f5") + ';">' +
              '<div>' +
                '<span class="badge ' + (cleared ? "badge-success" : unlocked ? "badge-danger" : "badge-neutral") + '">' + (cleared ? "✓ 已通关" : escapeHtml(ch.badge)) + '</span> ' +
                '<strong style="font-size:14px;color:var(--ink-primary);">' + escapeHtml(ch.title) + '</strong>' +
              '</div>' +
              '<button type="button" class="btn btn-sm ' + (unlocked ? "btn-danger" : "") + ' js-gal-start-ch" data-chid="' + ch.id + '"' + (unlocked ? "" : " disabled") + '>' + (unlocked ? (cleared ? "↻ 重温剧情" : "▶ 开启剧情互动") : "🔒 需好感 " + ch.reqAff) + '</button>' +
            '</div>'
          );
        }).join("");

        var ownedGifts = (DATA.RPG_GIFTS || []).filter(function (gf) { return (rpg.gifts[gf.id] || 0) > 0; });
        var giftsBarHtml = ownedGifts.length
          ? ownedGifts.map(function (gf) {
              var isFav = gf.favBy === comp.id || gf.favBy === "both";
              return '<button type="button" class="btn btn-sm js-gal-give-gift" data-gift-id="' + gf.id + '">' + gf.icon + ' ' + escapeHtml(gf.name) + ' ×' + rpg.gifts[gf.id] + (isFav ? ' 💖最爱' : '') + '</button>';
            }).join("")
          : '<span class="section-desc" style="margin:0;">背包暂无礼物，去打一局远征 Boss 就能白嫖掉落，或在装备库用宝石购买！</span>';

        dialogueBoxHtml =
          '<div class="gal-dialogue-box">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="gal-nameplate" style="background:' + comp.themeColor + ';">' + escapeHtml(comp.name) + '</span>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="tts-btn js-tts" data-text="' + escapeHtml(showJp) + '">🔊 听她说日语</button>' +
                '<button type="button" class="btn btn-sm ' + (isBattlePartner ? "btn-success" : "btn-primary") + '" id="btn-gal-set-partner"' + (isBattlePartner ? " disabled" : "") + '>' + (isBattlePartner ? "✓ 当前出战伙伴" : "⚔️ 设为出战援护") + '</button>' +
              '</div>' +
            '</div>' +
            '<p class="gal-jp-line">「' + escapeHtml(showJp) + '」</p>' +
            (ui.galShowCn ? '<p class="gal-cn-line">' + escapeHtml(showCn) + '</p>' : '') +
            '<div style="font-size:12.5px;padding:8px 11px;border-radius:10px;background:#fef2f6;color:#7a1f47;font-weight:700;margin-bottom:12px;">' +
              '🪄 <strong>战斗羁绊技能：</strong>' + escapeHtml(comp.supportSkillName) + ' — ' + escapeHtml(comp.supportSkillDesc) +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">' + chaptersHtml + '</div>' +
            '<div style="padding-top:10px;border-top:1px dashed #e6cfd8;">' +
              '<div style="font-size:12.5px;font-weight:800;color:var(--ink-primary);margin-bottom:7px;">🎁 赠送羁绊礼物（提升好感度解锁新剧情 &amp; 强化战斗技能）：</div>' +
              '<div class="toolbar-group">' + giftsBarHtml + '</div>' +
            '</div>' +
          '</div>';
      }

      bodyHtml =
        '<div class="gal-stage">' +
          '<div class="gal-topbar">' +
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<strong>🏕️ 冒险者营地 · Galgame 羁绊伴学</strong>' +
              '<span class="affection-hearts" title="好感度等级">' + hearts + '</span>' +
              '<span class="badge badge-warn">好感 Lv.' + compLv + '（' + compAff + ' 点）</span>' +
            '</div>' +
            '<div style="display:flex;gap:7px;flex-wrap:wrap;">' + compSwitchBtns + '</div>' +
          '</div>' +
          '<div class="gal-scene-body">' +
            '<div class="gal-portrait-card">' +
              '<img class="gal-portrait-img" src="' + escapeHtml(compPortrait) + '" alt="' + escapeHtml(comp.name) + '" />' +
              '<span class="gal-mood-tag">' + escapeHtml(moodText) + '</span>' +
            '</div>' +
            dialogueBoxHtml +
          '</div>' +
        '</div>';
    }

    return '<div class="rpg-shell">' + hudHtml + subNavHtml + bodyHtml + '</div>';
  }

  function bindAdventureEvents() {
    // 顶部改名 & 内部子标签切换
    var renameBtn = document.getElementById("btn-rpg-rename");
    if (renameBtn) {
      renameBtn.addEventListener("click", function () {
        var nextName = window.prompt("输入你的 N2 冒险者昵称（支持日语/中文）：", state.rpg.heroName);
        if (nextName && nextName.trim()) {
          state.rpg.heroName = nextName.trim().slice(0, 16);
          saveState();
          showToast("⚔️ 冒险者名号已更新为「" + state.rpg.heroName + "」！");
          render();
        }
      });
    }

    document.querySelectorAll("[data-rpg-sub]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-rpg-sub");
        if (target === "battle" && !ui.rpgBattle) {
          startStageBattle(ui.rpgSelectedStageId);
          return;
        }
        ui.rpgSubTab = target;
        ui.galLastGiftReply = null;
        render();
      });
    });

    document.querySelectorAll(".js-jump").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"), btn.getAttribute("data-target"));
      });
    });

    document.querySelectorAll(".js-tts").forEach(function (btn) {
      btn.addEventListener("click", function () {
        speakJa(btn.getAttribute("data-text"), state.ttsRate);
      });
    });

    // -------- 地图节点与开战 --------
    document.querySelectorAll(".map-node").forEach(function (node) {
      node.addEventListener("click", function () {
        ui.rpgSelectedStageId = node.getAttribute("data-stage-id");
        render();
      });
    });

    var playStageBtn = document.getElementById("btn-play-stage");
    if (playStageBtn) {
      playStageBtn.addEventListener("click", function () {
        startStageBattle(playStageBtn.getAttribute("data-stage-id"));
      });
    }

    var mapSrsBossBtn = document.getElementById("btn-map-srs-boss");
    if (mapSrsBossBtn) {
      mapSrsBossBtn.addEventListener("click", startSrsBossBattle);
    }

    // -------- 战斗阶段事件 --------
    var fleeBtn = document.getElementById("btn-battle-flee");
    if (fleeBtn) {
      fleeBtn.addEventListener("click", function () {
        ui.rpgBattle = null;
        ui.rpgSubTab = "map";
        render();
      });
    }

    var replayBtn = document.getElementById("btn-battle-replay");
    if (replayBtn && ui.rpgBattle) {
      replayBtn.addEventListener("click", function () {
        if (ui.rpgBattle.isSrsBoss) startSrsBossBattle();
        else startStageBattle(ui.rpgBattle.stageId);
      });
    }

    if (ui.rpgSubTab === "battle" && ui.rpgBattle && !ui.rpgBattle.finished) {
      var b = ui.rpgBattle;
      var hs = getHeroStats();
      var stage = getStageById(b.stageId);
      var curQ = b.deck[b.qIdx % b.deck.length];

      var skHint = document.getElementById("btn-sk-hint");
      if (skHint) {
        skHint.addEventListener("click", function () {
          if (b.turnAnswered || b.hintRevealed || b.heroMp < 10) return;
          b.heroMp -= 10;
          b.hintRevealed = true;
          b.log = "👁️ 发动「赤シート透視」！已揭晓本题考点线索！";
          render();
        });
      }

      var skElim = document.getElementById("btn-sk-elim");
      if (skElim) {
        skElim.addEventListener("click", function () {
          if (b.turnAnswered || b.eliminatedOpts.length > 0 || b.heroMp < 15) return;
          b.heroMp -= 15;
          var wrongIndices = [];
          curQ.options.forEach(function (_, idx) { if (idx !== curQ.answer) wrongIndices.push(idx); });
          b.eliminatedOpts = shuffleCopy(wrongIndices).slice(0, 2);
          b.log = "✂️ 发动 CodeCombat 武器技「排除斬」！斩掉了 2 个错误干扰项！";
          render();
        });
      }

      var skShield = document.getElementById("btn-sk-shield");
      if (skShield) {
        skShield.addEventListener("click", function () {
          if (b.turnAnswered || b.shieldOn || b.heroMp < 15) return;
          b.heroMp -= 15;
          b.shieldOn = true;
          b.log = "🔮 咏唱「時之泡護盾」！本回合即使答错也能 100% 免疫反击并保住连击！";
          render();
        });
      }

      var skUlt = document.getElementById("btn-sk-ult");
      if (skUlt) {
        skUlt.addEventListener("click", function () {
          if (b.turnAnswered || b.ultOn || b.heroMp < 25) return;
          b.heroMp -= 25;
          b.ultOn = true;
          b.log = "🔥 蓄力「必勝合格奥義」！本回合答对将造成 2.2 倍毁灭斩击并回复 HP！";
          render();
        });
      }

      var skComp = document.getElementById("btn-sk-comp");
      if (skComp) {
        skComp.addEventListener("click", function () {
          if (b.turnAnswered || b.heroMp < 20) return;
          b.heroMp -= 20;
          if (hs.companion.id === "aria") {
            var healAmt = 30 + hs.compLv * 6;
            var holyDmg = 22 + hs.compLv * 6;
            b.heroHp = Math.min(b.heroMaxHp, b.heroHp + healAmt);
            b.bossHp = Math.max(0, b.bossHp - holyDmg);
            b.lastEffect = { side: "boss", text: "-" + holyDmg + " ✨聖光", cls: "", isHit: true };
            b.log = "💖 修女艾莉亚发动「聖女の祈り」！为你回复 +" + healAmt + " HP 并造成 " + holyDmg + " 点神圣伤害！";
            speakJa("どうか、あなたに合格の祝福がありますように！");
            if (b.bossHp <= 0) finishStageBattle(true);
          } else {
            var wIdxs = [];
            curQ.options.forEach(function (_, idx) {
              if (idx !== curQ.answer && b.eliminatedOpts.indexOf(idx) === -1) wIdxs.push(idx);
            });
            if (wIdxs.length) b.eliminatedOpts.push(shuffleCopy(wIdxs)[0]);
            b.critBuffOn = true;
            b.log = "⚡ 樱井学姐发动「赤シート一閃」！斩除 1 个错项并赋予本回合 1.8x 暴击加成！";
            speakJa("よし、ここは私が援護するよ！一撃で決めちゃえ！");
          }
          render();
        });
      }

      var scrBtn = document.getElementById("btn-battle-script");
      if (scrBtn) {
        scrBtn.addEventListener("click", function () {
          b.scriptRevealed = !b.scriptRevealed;
          render();
        });
      }

      // 核心作答（严格单次锁定，绝不可改选刷分！）
      document.querySelectorAll(".js-battle-opt").forEach(function (optBtn) {
        optBtn.addEventListener("click", function () {
          if (b.turnAnswered) return;
          var oi = Number(optBtn.getAttribute("data-oi"));
          if (b.eliminatedOpts.indexOf(oi) !== -1) return;

          b.turnAnswered = true;
          b.pickedOpt = oi;
          b.answeredCnt++;

          var ok = oi === curQ.answer;
          if (ok) {
            b.correctCnt++;
            b.combo++;
            if (b.combo > b.maxCombo) b.maxCombo = b.combo;
            var isCrit = b.critBuffOn || (Math.random() * 100 < hs.crit);
            var dmg = hs.atk + Math.min(18, b.combo * 4);
            if (isCrit) dmg = Math.round(dmg * (b.critBuffOn ? 1.8 : 1.45));
            if (b.ultOn) {
              dmg = Math.round(dmg * 2.2);
              b.heroHp = Math.min(b.heroMaxHp, b.heroHp + 18);
            }
            if (state.rpg.equipped.weapon === "wpn-excalibur") {
              dmg = Math.round(dmg * 1.18);
            }
            b.bossHp = Math.max(0, b.bossHp - dmg);
            b.heroMp = Math.min(b.heroMaxMp, b.heroMp + 8);
            b.ultOn = false;
            b.critBuffOn = false;
            b.shieldOn = false;
            b.lastEffect = { side: "boss", text: "-" + dmg + (isCrit ? " CRIT!" : ""), cls: "", isHit: true };
            b.log = "⚔️ 言灵命中！「" + stage.bossName + "」受到 " + dmg + " 点伤害" + (isCrit ? "（暴击！）" : "") + "，专注 MP +8！";
            if (curQ.srsKey && SRS) {
              var srsResOk = SRS.rateCard(state, curQ.srsKey, "good");
              b.log += " ｜ 🧠 遗忘曲线升至 Lv." + srsResOk.rec.stage + "（" + srsResOk.plan.label + "复查）";
              saveState();
            }
            if (curQ.sourceQuizId) {
              state.quizHistory[curQ.sourceQuizId] = state.quizHistory[curQ.sourceQuizId] || { correct: 0, wrong: 0, lastAt: Date.now() };
              state.quizHistory[curQ.sourceQuizId].correct++;
              saveState();
            }
            if (b.bossHp <= 0) {
              finishStageBattle(true);
            }
          } else {
            b.ultOn = false;
            b.critBuffOn = false;
            if (b.shieldOn) {
              b.shieldOn = false;
              b.lastEffect = { side: "hero", text: "🛡️ 免疫反击!", cls: "heal", isHit: false };
              b.log = "🔮「時之泡護盾」触发！完美抵挡 Boss 反击并保住了你的连击！";
            } else {
              b.combo = 0;
              var enemyDmg = Math.max(6, stage.bossAtk - hs.def);
              b.heroHp = Math.max(0, b.heroHp - enemyDmg);
              b.lastEffect = { side: "hero", text: "-" + enemyDmg + " HP", cls: "enemy-hit", isHit: true };
              b.log = "💥 答错触发「" + stage.bossName + "」反击！受到 " + enemyDmg + " 点伤害！";
            }
            if (curQ.srsKey && SRS) {
              SRS.rateCard(state, curQ.srsKey, "again");
              b.log += " ｜ 🧠 已重置为 Lv.0，稍后继续高频回炉！";
              saveState();
            }
            // 若为题库原题，自动加入错题红黑榜
            if (curQ.sourceQuizId && state.wrongIds.indexOf(curQ.sourceQuizId) === -1) {
              state.wrongIds.unshift(curQ.sourceQuizId);
              saveState();
              showToast("错题已同步记入「错题红黑榜」");
            }
            if (b.heroHp <= 0) {
              finishStageBattle(false);
            }
          }
          render();
        });
      });

      var nextTurnBtn = document.getElementById("btn-battle-next");
      if (nextTurnBtn) {
        nextTurnBtn.addEventListener("click", function () {
          b.qIdx++;
          b.turnAnswered = false;
          b.pickedOpt = null;
          b.eliminatedOpts = [];
          b.hintRevealed = false;
          b.scriptRevealed = false;
          b.lastEffect = null;
          render();
        });
      }
    }

    // -------- 装备库购买与穿戴 --------
    document.querySelectorAll(".js-gear-buy").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var g = getGearById(btn.getAttribute("data-gid"));
        if (!g || (state.rpg.gems || 0) < g.price) return;
        state.rpg.gems -= g.price;
        if (state.rpg.ownedGear.indexOf(g.id) === -1) state.rpg.ownedGear.push(g.id);
        state.rpg.equipped[g.slot] = g.id;
        saveState();
        showToast("⚔️ 购买并装备了「" + g.name + "」！");
        render();
      });
    });

    document.querySelectorAll(".js-gear-equip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var g = getGearById(btn.getAttribute("data-gid"));
        if (!g) return;
        state.rpg.equipped[g.slot] = g.id;
        saveState();
        showToast("🛡️ 已切换装备「" + g.name + "」！");
        render();
      });
    });

    document.querySelectorAll(".js-gift-buy").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var gf = getGiftById(btn.getAttribute("data-gift-id"));
        if (!gf || (state.rpg.gems || 0) < gf.price) return;
        state.rpg.gems -= gf.price;
        state.rpg.gifts[gf.id] = (state.rpg.gifts[gf.id] || 0) + 1;
        saveState();
        showToast("🎁 已购买「" + gf.name + "」，快去营地送给伙伴吧！");
        render();
      });
    });

    // -------- Galgame 营地交互 --------
    document.querySelectorAll(".js-gal-comp").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.galCompId = btn.getAttribute("data-cid");
        ui.galChapterId = null;
        ui.galStepIdx = 0;
        ui.galStepPicked = null;
        ui.galLastGiftReply = null;
        render();
      });
    });

    var setPartnerBtn = document.getElementById("btn-gal-set-partner");
    if (setPartnerBtn) {
      setPartnerBtn.addEventListener("click", function () {
        var comp = getCompanionById(ui.galCompId);
        state.rpg.activeCompanion = comp.id;
        saveState();
        showToast("💖 已将「" + comp.shortName + "」设为战斗出战援护伙伴！");
        render();
      });
    }

    document.querySelectorAll(".js-gal-start-ch").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.galChapterId = btn.getAttribute("data-chid");
        ui.galStepIdx = 0;
        ui.galStepPicked = null;
        ui.galLastGiftReply = null;
        render();
      });
    });

    var exitChBtn = document.getElementById("btn-gal-exit-ch");
    if (exitChBtn) {
      exitChBtn.addEventListener("click", function () {
        ui.galChapterId = null;
        ui.galStepIdx = 0;
        ui.galStepPicked = null;
        render();
      });
    }

    var cnBtn = document.getElementById("btn-gal-cn");
    if (cnBtn) {
      cnBtn.addEventListener("click", function () {
        ui.galShowCn = !ui.galShowCn;
        render();
      });
    }

    document.querySelectorAll(".js-gal-choice").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (ui.galStepPicked !== null) return;
        var ci = Number(btn.getAttribute("data-ci"));
        var comp = getCompanionById(ui.galCompId);
        var ch = comp.chapters.find(function (x) { return x.id === ui.galChapterId; });
        if (!ch) return;
        var step = ch.steps[ui.galStepIdx];
        var chosen = step.choices[ci];
        ui.galStepPicked = ci;

        // 每步剧情首次选择才增加好感度与 XP（严格防重复刷分！）
        var choiceKey = ch.id + "-s" + ui.galStepIdx;
        if (state.rpg.galDoneChoices[choiceKey] === undefined) {
          state.rpg.galDoneChoices[choiceKey] = ci;
          state.rpg.affection[comp.id] = (state.rpg.affection[comp.id] || 0) + chosen.aff;
          awardXpOnce("gal-" + choiceKey, chosen.best ? 10 : 5, "💖 " + comp.shortName + " 好感度 +" + chosen.aff + "！");
        } else {
          saveState();
        }
        speakJa(chosen.replyJp, state.ttsRate);
        render();
      });
    });

    var galNextBtn = document.getElementById("btn-gal-next");
    if (galNextBtn) {
      galNextBtn.addEventListener("click", function () {
        var comp = getCompanionById(ui.galCompId);
        var ch = comp.chapters.find(function (x) { return x.id === ui.galChapterId; });
        if (ch && ui.galStepIdx < ch.steps.length - 1) {
          ui.galStepIdx++;
          ui.galStepPicked = null;
        } else if (ch) {
          if (!state.rpg.galClearedChapters[ch.id]) {
            state.rpg.galClearedChapters[ch.id] = true;
            state.rpg.gems = (state.rpg.gems || 0) + 35;
            awardXpOnce("gal-clear-" + ch.id, 20, "✨ 完成「" + ch.title + "」！奖励 +35 💎 & +20 XP");
          } else {
            showToast("✨ 已重温「" + ch.title + "」！");
          }
          ui.galChapterId = null;
          ui.galStepIdx = 0;
          ui.galStepPicked = null;
        }
        render();
      });
    }

    document.querySelectorAll(".js-gal-give-gift").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var gid = btn.getAttribute("data-gift-id");
        var gf = getGiftById(gid);
        var comp = getCompanionById(ui.galCompId);
        if (!gf || !comp || (state.rpg.gifts[gid] || 0) <= 0) return;

        state.rpg.gifts[gid]--;
        var isFav = gf.favBy === comp.id || gf.favBy === "both";
        var affGain = isFav ? Math.round(gf.baseAff * 1.25) : gf.baseAff;
        state.rpg.affection[comp.id] = (state.rpg.affection[comp.id] || 0) + affGain;
        saveState();

        var lineJp = isFav ? comp.giftThanksFavJp : comp.giftThanksNormalJp;
        var lineCn = isFav
          ? "（特别心动！）竟然送我这么喜欢的「" + gf.name + "」！好感度大幅提升 +" + affGain + "！"
          : "哇，好开心！谢谢你的「" + gf.name + "」！好感度 +" + affGain + "！";
        ui.galLastGiftReply = { jp: lineJp, cn: lineCn };
        showToast("🎁 送出「" + gf.name + "」，" + comp.shortName + " 好感度 +" + affGain + " 💖");
        speakJa(lineJp, state.ttsRate);
        render();
      });
    });
  }

  // ============================================================================
  // VIEW 0B: 🧠 艾宾浩斯遗忘曲线 · 高频 SRS 抗遗忘复习中心
  // ============================================================================
  function getActiveSrsEntry(an) {
    if (!SRS) return null;
    if (ui.srsPinnedKey) {
      var pinned = an.allTracked.find(function (x) { return x.key === ui.srsPinnedKey; });
      if (pinned) return pinned;
      ui.srsPinnedKey = null;
    }
    var queue = SRS.getFilteredQueue(state, ui.srsDeck, ui.srsIncludeUpcoming);
    if (queue.length > 0) return queue[0];
    // 若常规到期队列已空，检查本轮按过「忘了」的临时回炉队列
    while (ui.srsRequeue.length > 0) {
      var rk = ui.srsRequeue[0];
      var found = an.allTracked.find(function (x) { return x.key === rk; });
      if (found) return found;
      ui.srsRequeue.shift();
    }
    return null;
  }

  function handleSrsGrade(entry, rating) {
    if (!SRS || !entry || !ui.srsRevealed) return;
    var key = entry.key;
    var res = SRS.rateCard(state, key, rating);
    var today = SRS.getTodayKey();

    // 从临时插队池移除当前项；若按了「忘了」则排队稍后复测
    ui.srsRequeue = ui.srsRequeue.filter(function (k) { return k !== key; });
    if (rating === "again") {
      ui.srsRequeue.push(key);
    }

    // 防重复刷分：同一卡片同一天推进到同一阶段只发一次 XP & 宝石
    var claimKey = "srs-" + key + "-st" + res.rec.stage + "-" + today;
    var gemMap = { again: 0, hard: 1, good: 3, easy: 5 };
    var xpMap = { again: 0, hard: 2, good: 4, easy: 6 };
    if (xpMap[rating] > 0 && !(state.xpClaimed && state.xpClaimed[claimKey])) {
      state.rpg.gems = (state.rpg.gems || 0) + (gemMap[rating] || 0);
      awardXpOnce(claimKey, xpMap[rating], (rating === "easy" ? "⚡ 秒杀铭刻！" : rating === "good" ? "✅ 记忆巩固！" : "🟡 已加频巩固！") + " 下次复习：" + res.plan.label + " (+" + xpMap[rating] + " XP, +" + gemMap[rating] + " 💎)");
    } else if (rating === "again") {
      saveState();
      showToast("🔁 已打回 Lv.0 抢救区，" + res.plan.label + "立刻重测！");
    } else {
      saveState();
      showToast("✅ 已更新遗忘曲线，下次复习：" + res.plan.label);
    }

    // 达成今日抗遗忘目标每日首次大奖
    if ((res.todayLog.reviewed || 0) >= (state.srs.dailyGoal || 30)) {
      var goalKey = "srs-dailygoal-" + today;
      if (!(state.xpClaimed && state.xpClaimed[goalKey])) {
        state.rpg.gems = (state.rpg.gems || 0) + 25;
        awardXpOnce(goalKey, 20, "🏆 达成今日艾宾浩斯复习目标！奖励 +20 XP & +25 💎 宝石！");
      }
    }

    ui.srsPinnedKey = null;
    ui.srsRevealed = false;
    render();

    if (state.srs.autoSpeak) {
      var nextAn = SRS.getAnalytics(state);
      var nextEntry = getActiveSrsEntry(nextAn);
      if (nextEntry && nextEntry.card && nextEntry.card.tts) {
        speakJa(nextEntry.card.front, state.ttsRate);
      }
    }
  }

  function renderSrs() {
    if (!SRS) return '<div class="card">遗忘曲线引擎未加载。</div>';
    SRS.ensureSrsState(state);
    var an = SRS.getAnalytics(state);
    var srs = state.srs;
    var goalPct = Math.min(100, Math.round((an.todayReviewed / Math.max(1, an.dailyGoal)) * 100));
    var curveSvg = SRS.renderCurveSvg(an);

    // 24h & 多日复习预报柱状图
    var fItems = [
      { k: "now", label: "此刻到期", val: an.forecast.now, cls: "urgent" },
      { k: "h2", label: "2小时内", val: an.forecast.h2, cls: "soon" },
      { k: "todayRest", label: "今日余下", val: an.forecast.todayRest, cls: "soon" },
      { k: "tomorrow", label: "明天", val: an.forecast.tomorrow, cls: "" },
      { k: "later", label: "后天及以后", val: an.forecast.later, cls: "calm" }
    ];
    var fMax = Math.max(1, an.forecast.now, an.forecast.h2, an.forecast.todayRest, an.forecast.tomorrow, an.forecast.later);
    var forecastBarsHtml = fItems.map(function (fi) {
      var hPct = fi.val > 0 ? Math.max(12, Math.round((fi.val / fMax) * 100)) : 6;
      return (
        '<div class="srs-fbar-col">' +
          '<div class="srs-fbar-val">' + fi.val + '</div>' +
          '<div class="srs-fbar-fill ' + fi.cls + '" style="height:' + hPct + '%;"></div>' +
          '<div class="srs-fbar-lbl">' + fi.label + '</div>' +
        '</div>'
      );
    }).join("");

    // 当前复习卡片区
    var activeEntry = getActiveSrsEntry(an);
    var deckQueueCount = SRS.getFilteredQueue(state, ui.srsDeck, false).length;
    var reviewArenaHtml = "";

    if (activeEntry) {
      var c = activeEntry.card;
      var rec = activeEntry.rec;
      var ret = activeEntry.retention;
      var retCls = ret < 55 ? "low" : ret < 80 ? "mid" : "high";
      var previews = SRS.previewRatings(rec, srs.mode);
      var stageCount = an.curve.stages.length;
      var dotsHtml = "";
      for (var d = 0; d < stageCount; d++) {
        var dCls = d < rec.stage ? "lit" : d === rec.stage ? "cur" : "";
        dotsHtml += '<span class="srs-dot ' + dCls + '" title="Lv.' + d + '"></span>';
      }
      var isLongTitle = (c.front || "").length > 14;

      reviewArenaHtml =
        '<div class="srs-review-card">' +
          '<div class="srs-card-head">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="badge badge-info">' + escapeHtml(c.badge) + '</span>' +
              '<span class="ret-pill ' + retCls + '">🧠 当前留存率 ' + ret + '%' + (ret < 55 ? ' · 濒临遗忘!' : '') + '</span>' +
              '<span class="badge badge-neutral">记忆阶位 Lv.' + rec.stage + ' / ' + (stageCount - 1) + '</span>' +
              '<span class="srs-stage-dots">' + dotsHtml + '</span>' +
              (rec.lapses > 0 ? '<span class="badge badge-danger">易忘回炉 ×' + rec.lapses + '</span>' : '') +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="section-desc" style="margin:0;">队列到期：<strong>' + deckQueueCount + '</strong> 项' + (ui.srsRequeue.length ? '（含 <strong>' + ui.srsRequeue.length + '</strong> 项本轮重测）' : '') + '</span>' +
              '<button type="button" class="tts-btn js-tts" id="btn-srs-tts" data-text="' + escapeHtml(c.tts || c.front) + '">🔊 朗读 (R)</button>' +
            '</div>' +
          '</div>' +

          '<div class="srs-prompt-stage">' +
            '<div class="srs-front-word ' + (isLongTitle ? "long-title" : "") + '">' + escapeHtml(c.front) + '</div>' +
            (!ui.srsRevealed
              ? '<p class="section-desc mt-12">先在脑海里 2 秒内回忆「读音 / 中文意思 / 助词搭配」，切忌直接偷看！</p>' +
                '<div style="margin-top:18px;">' +
                  '<button type="button" class="btn btn-primary" id="btn-srs-reveal" style="font-size:15.5px;padding:12px 30px;">👁️ 显示答案与解析（Space 空格）</button>' +
                '</div>'
              : '<div class="srs-answer-panel">' +
                  (c.sub ? '<div style="font-size:15px;font-weight:800;color:var(--accent-indigo);">' + escapeHtml(c.sub) + '</div>' : '') +
                  '<div style="font-size:19px;font-weight:900;color:var(--accent-red-dark);">' + escapeHtml(c.meaning) + '</div>' +
                  (c.extra ? '<div class="vocab-colloc" style="font-size:13.5px;">' + escapeHtml(c.extra) + '</div>' : '') +
                  (c.example ? '<div class="vocab-example">例：' + escapeHtml(c.example) + (c.cn ? '<span class="cn">' + escapeHtml(c.cn) + '</span>' : '') + '</div>' : '') +
                  (c.tip ? '<div class="vocab-tip">💡 ' + escapeHtml(c.tip) + '</div>' : '') +
                '</div>' +
                '<div style="margin-top:14px;font-size:12.5px;font-weight:800;color:var(--ink-muted);">诚实自评记忆清晰度（快捷键 1 / 2 / 3 / 4），算法自动安排下一次黄金复习节点：</div>' +
                '<div class="srs-rate-grid">' +
                  '<button type="button" class="srs-rate-btn again js-srs-rate" data-rating="again">' +
                    '<span class="srs-rate-title">1 · 😵 忘了重来</span>' +
                    '<span class="srs-rate-next">打回 Lv.0 · ' + escapeHtml(previews.again.label) + '</span>' +
                  '</button>' +
                  '<button type="button" class="srs-rate-btn hard js-srs-rate" data-rating="hard">' +
                    '<span class="srs-rate-title">2 · 😬 模糊卡壳</span>' +
                    '<span class="srs-rate-next">加频巩固 · ' + escapeHtml(previews.hard.label) + '</span>' +
                  '</button>' +
                  '<button type="button" class="srs-rate-btn good js-srs-rate" data-rating="good">' +
                    '<span class="srs-rate-title">3 · 😊 记得清晰</span>' +
                    '<span class="srs-rate-next">升阶 Lv.' + previews.good.nextStage + ' · ' + escapeHtml(previews.good.label) + '</span>' +
                  '</button>' +
                  '<button type="button" class="srs-rate-btn easy js-srs-rate" data-rating="easy">' +
                    '<span class="srs-rate-title">4 · ⚡ 秒杀太简单</span>' +
                    '<span class="srs-rate-next">跳阶 Lv.' + previews.easy.nextStage + ' · ' + escapeHtml(previews.easy.label) + '</span>' +
                  '</button>' +
                '</div>'
            ) +
          '</div>' +
        '</div>';
    } else {
      reviewArenaHtml =
        '<div class="srs-review-card" style="text-align:center;padding:34px 22px;">' +
          '<span class="badge badge-success" style="font-size:13px;padding:4px 12px;">🎉 当前筛选下的到期高频词已全部清空！</span>' +
          '<h3 style="margin:12px 0 6px;font-size:21px;color:var(--ink-primary);">太稳了！你的高频记忆曲线目前保持在 ' + an.avgRetention + '% 健康水位</h3>' +
          '<p class="section-desc" style="max-width:560px;margin:0 auto 16px;">还可以再引入下一批高频红蓝宝书词条扩充抗遗忘池，或者提前抢刷留存率偏低的词，也可以直接打一局「忘却の幻影ドラゴン」Boss 战检验实战！</p>' +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
            (an.unenrolledHighFreq > 0 ? '<button type="button" class="btn btn-primary" id="btn-srs-enroll-batch">＋ 引入下一批 15 个 N2 高频词（剩 ' + an.unenrolledHighFreq + ' 高频待入库）</button>' : '') +
            '<button type="button" class="btn" id="btn-srs-upcoming">' + (ui.srsIncludeUpcoming ? "✓ 已开启提前预习模式" : "⚡ 提前抢刷最低留存词") + '</button>' +
            '<button type="button" class="btn btn-danger" id="btn-srs-boss-empty">🐉 开启抗遗忘 Boss 突击战</button>' +
          '</div>' +
        '</div>';
    }

    // 记忆留存热力雷达清单（按留存率从低到高排序）
    var radarItems = an.allTracked.filter(function (x) {
      if (ui.srsRadarFilter === "due") return x.isDue;
      if (ui.srsRadarFilter === "critical") return x.retention < 55 || (x.rec.lapses || 0) > 0;
      if (ui.srsRadarFilter === "mastered") return x.rec.stage >= an.curve.stages.length - 2;
      return true;
    });

    var radarRowsHtml = radarItems.slice(0, ui.srsRadarLimit).map(function (item) {
      var rCls = item.retention < 55 ? "low" : item.retention < 80 ? "mid" : "high";
      var dueStr = item.isDue ? '<span class="badge badge-danger">此刻到期</span>' : '<span class="badge badge-neutral">' + escapeHtml(SRS.formatIntervalMs(item.dueInMs)) + '</span>';
      return (
        '<tr>' +
          '<td>' + escapeHtml(item.card.front) + (item.card.sub && item.card.kind === "vocab" ? '<div style="font-size:11.5px;color:var(--accent-indigo);font-weight:600;">' + escapeHtml(item.card.sub) + '</div>' : '') + '</td>' +
          '<td><span class="badge badge-neutral">' + escapeHtml(item.card.badge) + '</span></td>' +
          '<td>Lv.' + item.rec.stage + ' · ' + escapeHtml(item.stageMeta.tag) + '</td>' +
          '<td><span class="ret-pill ' + rCls + '">' + item.retention + '%</span></td>' +
          '<td>' + dueStr + '</td>' +
          '<td><button type="button" class="btn btn-sm js-srs-pin" data-key="' + escapeHtml(item.key) + '">⚡ 立即抽查</button></td>' +
        '</tr>'
      );
    }).join("");

    return (
      '<section class="srs-banner">' +
        '<div>' +
          '<div class="badge badge-warn" style="margin-bottom:6px;">🧠 艾宾浩斯遗忘曲线 · 高频抗遗忘引擎（Anki SM-2 × 考前优化）</div>' +
          '<h2 style="margin:2px 0 6px;font-size:22px;font-weight:900;">在记忆掉到 55% 之前精准拦截，把高频 N2 词焊死进长期记忆！</h2>' +
          '<p style="margin:0;font-size:13.2px;opacity:.9;max-width:720px;">' + escapeHtml(an.curve.desc) + '（在红蓝双书标🔴红牌/🟡模糊，或在 RPG 打遗忘龙答错都会自动入队！）</p>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="hero-btn ' + (srs.mode === "crunch" ? "hero-btn-gold" : "") + ' js-srs-mode" data-mode="crunch">⚡ 考前冲刺曲线 (2分~3天)</button>' +
            '<button type="button" class="hero-btn ' + (srs.mode === "standard" ? "hero-btn-gold" : "") + ' js-srs-mode" data-mode="standard">📅 标准艾宾浩斯 (5分~15天)</button>' +
          '</div>' +
          '<button type="button" class="hero-btn hero-btn-accent" id="btn-srs-boss-top">🐉 用到期高频词打一局「忘却の幻影ドラゴン」Boss 战 →</button>' +
        '</div>' +
      '</section>' +

      '<div class="grid-4 mt-16">' +
        '<div class="stat-card">' +
          '<div class="stat-label">⏰ 此刻到期必刷</div>' +
          '<div class="stat-value" style="color:' + (an.dueCount > 0 ? "var(--accent-red)" : "var(--accent-green)") + ';">' + an.dueCount + ' <small style="font-size:13px;color:var(--ink-muted)">/ ' + an.trackedCount + ' 已纳管</small></div>' +
          '<div class="section-desc">濒临遗忘红灯 (&lt;55%)：' + an.criticalCount + ' 项</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">🔥 今日高频复习目标</div>' +
          '<div class="stat-value">' + an.todayReviewed + ' <small style="font-size:13px;color:var(--ink-muted)">/ ' + an.dailyGoal + ' 张</small></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + goalPct + '%;"></div></div>' +
          '<div class="section-desc">达标每日奖 +20 XP &amp; +25 💎（连刷 ' + an.streakDays + ' 天）</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">📈 平均记忆留存率</div>' +
          '<div class="stat-value" style="color:' + (an.avgRetention >= 75 ? "var(--accent-green)" : an.avgRetention >= 55 ? "var(--accent-amber)" : "var(--accent-red)") + ';">' + an.avgRetention + '%</div>' +
          '<div class="progress-track"><div class="progress-fill indigo" style="width:' + an.avgRetention + '%;"></div></div>' +
          '<div class="section-desc">稳固/铭刻高阶项：' + an.masteredCount + ' 项</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">📚 高频词库拓展池</div>' +
          '<div class="stat-value">' + an.trackedCount + ' <small style="font-size:13px;color:var(--ink-muted)">/ ' + an.totalCatalog + '</small></div>' +
          '<div style="margin-top:6px;"><button type="button" class="btn btn-sm btn-primary" id="btn-srs-add-15">＋ 引入下 15 个高频新词</button></div>' +
        '</div>' +
      '</div>' +

      '<div class="toolbar mt-16">' +
        '<div class="toolbar-group">' +
          '<span style="font-size:13px;font-weight:800;color:var(--ink-primary);">复习队列：</span>' +
          [
            { k: "all", label: "🔥 全部高频到期" },
            { k: "vocab", label: "📕 仅高频词汇" },
            { k: "grammar", label: "📘 仅语法与辨析" },
            { k: "urgent", label: "🚨 仅红灯/易忘项" }
          ].map(function (dk) {
            return '<button type="button" class="pill-filter js-srs-deck ' + (ui.srsDeck === dk.k ? "active" : "") + '" data-deck="' + dk.k + '">' + dk.label + '</button>';
          }).join("") +
        '</div>' +
        '<div class="toolbar-group">' +
          '<label style="font-size:12.5px;font-weight:700;color:var(--ink-muted);display:inline-flex;align-items:center;gap:5px;">日目标' +
            '<select id="sel-srs-goal" class="search-input" style="min-width:78px;padding:4px 8px;">' +
              [20, 30, 50, 80].map(function (g) { return '<option value="' + g + '"' + (an.dailyGoal === g ? " selected" : "") + '>' + g + ' 张</option>'; }).join("") +
            '</select>' +
          '</label>' +
          '<button type="button" class="toggle-chip ' + (srs.autoSpeak ? "active" : "") + '" id="btn-srs-autospeak">' + (srs.autoSpeak ? "🔊 自动朗读：开" : "🔇 自动朗读：关") + '</button>' +
          '<button type="button" class="toggle-chip ' + (ui.srsIncludeUpcoming ? "active" : "") + '" id="btn-srs-toggle-up">' + (ui.srsIncludeUpcoming ? "✓ 允许提前抢刷" : "仅刷已到期") + '</button>' +
        '</div>' +
      '</div>' +

      reviewArenaHtml +

      '<div class="srs-analytics-grid">' +
        '<div class="card">' +
          '<div class="section-header" style="margin-bottom:6px;">' +
            '<div><h3 style="margin:0;font-size:16px;color:var(--ink-primary);">📉 你的实时艾宾浩斯抗遗忘曲线（' + escapeHtml(an.curve.shortName) + '）</h3><p class="section-desc">在记忆跌破 55% 黄金临界线前精准点亮节点，圆点数字为当前停驻在该记忆阶位的高频条目数</p></div>' +
          '</div>' +
          curveSvg +
        '</div>' +
        '<div class="card">' +
          '<div class="section-header" style="margin-bottom:6px;">' +
            '<div><h3 style="margin:0;font-size:16px;color:var(--ink-primary);">🗓️ 未来复习负荷预报</h3><p class="section-desc">帮你提前看清今天剩余与明后天将到期的高频词量</p></div>' +
          '</div>' +
          '<div class="srs-forecast-bars">' + forecastBarsHtml + '</div>' +
          '<div class="trap-box" style="margin-bottom:0;">💡 高频使用黄金节奏：早上通勤清「此刻到期」→ 午休 5 分钟清「2小时内」回炉词 → 睡前打 1 局「忘却の幻影ドラゴン」Boss 战锁死当日记忆！</div>' +
        '</div>' +
      '</div>' +

      '<div class="card mt-16">' +
        '<div class="section-header" style="margin-bottom:10px;">' +
          '<div>' +
            '<h3 style="margin:0;font-size:16.5px;color:var(--ink-primary);">🎯 高频记忆留存热力清单（共 ' + radarItems.length + ' 项 · 按最易遗忘优先排序）</h3>' +
            '<p class="section-desc">随时查看每一条高频词/语法的实时记忆留存率与下次到期时间，点「⚡ 立即抽查」即可插队复习</p>' +
          '</div>' +
          '<div class="toolbar-group">' +
            [
              { k: "all", label: "全部 (" + an.trackedCount + ")" },
              { k: "due", label: "⏰ 仅到期 (" + an.dueCount + ")" },
              { k: "critical", label: "🔴 濒临遗忘 (" + an.criticalCount + ")" },
              { k: "mastered", label: "🟢 已稳固 (" + an.masteredCount + ")" }
            ].map(function (rf) {
              return '<button type="button" class="pill-filter js-srs-rfilter ' + (ui.srsRadarFilter === rf.k ? "active" : "") + '" data-rf="' + rf.k + '">' + rf.label + '</button>';
            }).join("") +
          '</div>' +
        '</div>' +
        (radarItems.length
          ? '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>高频词 / 语法 / 辨析</th><th>来源分类</th><th>遗忘曲线阶位</th><th>瞬时留存率</th><th>下次复习节点</th><th>操作</th></tr></thead><tbody>' + radarRowsHtml + '</tbody></table></div>' +
            (radarItems.length > ui.srsRadarLimit ? '<div style="text-align:center;margin-top:10px;"><button type="button" class="btn btn-sm" id="btn-srs-more">展开更多（剩余 ' + (radarItems.length - ui.srsRadarLimit) + ' 项）</button></div>' : '')
          : '<p class="section-desc" style="text-align:center;">当前筛选下暂无条目。</p>') +
      '</div>'
    );
  }

  function bindSrsEvents() {
    if (!SRS) return;
    var an = SRS.getAnalytics(state);
    var activeEntry = getActiveSrsEntry(an);

    document.querySelectorAll(".js-srs-mode").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.srs.mode = btn.getAttribute("data-mode");
        saveState();
        showToast("已切换为「" + SRS.CURVES[state.srs.mode].shortName + "」！");
        render();
      });
    });

    var bossTop = document.getElementById("btn-srs-boss-top");
    var bossEmpty = document.getElementById("btn-srs-boss-empty");
    if (bossTop) bossTop.addEventListener("click", startSrsBossBattle);
    if (bossEmpty) bossEmpty.addEventListener("click", startSrsBossBattle);

    function onAddBatch() {
      var added = SRS.enrollNextHighFreqBatch(state, 15, ui.srsDeck);
      if (added > 0) {
        saveState();
        ui.srsRevealed = false;
        showToast("📚 已按高频优先级新引入 " + added + " 个 N2 词条进入遗忘曲线！");
        render();
      } else {
        showToast("🎉 当前分类下所有高频词条都已加入遗忘曲线啦！");
      }
    }
    var add15 = document.getElementById("btn-srs-add-15");
    var addEmpty = document.getElementById("btn-srs-enroll-batch");
    if (add15) add15.addEventListener("click", onAddBatch);
    if (addEmpty) addEmpty.addEventListener("click", onAddBatch);

    document.querySelectorAll(".js-srs-deck").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.srsDeck = btn.getAttribute("data-deck");
        ui.srsPinnedKey = null;
        ui.srsRevealed = false;
        render();
      });
    });

    var goalSel = document.getElementById("sel-srs-goal");
    if (goalSel) {
      goalSel.addEventListener("change", function () {
        state.srs.dailyGoal = Number(goalSel.value) || 30;
        saveState();
        render();
      });
    }

    var autoBtn = document.getElementById("btn-srs-autospeak");
    if (autoBtn) {
      autoBtn.addEventListener("click", function () {
        state.srs.autoSpeak = !state.srs.autoSpeak;
        saveState();
        render();
      });
    }

    var upBtn = document.getElementById("btn-srs-toggle-up");
    var upEmpty = document.getElementById("btn-srs-upcoming");
    function toggleUp() {
      ui.srsIncludeUpcoming = !ui.srsIncludeUpcoming;
      ui.srsRevealed = false;
      render();
    }
    if (upBtn) upBtn.addEventListener("click", toggleUp);
    if (upEmpty) upEmpty.addEventListener("click", toggleUp);

    var revBtn = document.getElementById("btn-srs-reveal");
    if (revBtn) {
      revBtn.addEventListener("click", function () {
        ui.srsRevealed = true;
        if (state.srs.autoSpeak && activeEntry && activeEntry.card) {
          speakJa(activeEntry.card.tts || activeEntry.card.front, state.ttsRate);
        }
        render();
      });
    }

    document.querySelectorAll(".js-srs-rate").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!activeEntry) return;
        handleSrsGrade(activeEntry, btn.getAttribute("data-rating"));
      });
    });

    document.querySelectorAll(".js-srs-rfilter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.srsRadarFilter = btn.getAttribute("data-rf");
        ui.srsRadarLimit = 24;
        render();
      });
    });

    var moreBtn = document.getElementById("btn-srs-more");
    if (moreBtn) {
      moreBtn.addEventListener("click", function () {
        ui.srsRadarLimit += 30;
        render();
      });
    }

    document.querySelectorAll(".js-srs-pin").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.srsPinnedKey = btn.getAttribute("data-key");
        ui.srsRevealed = false;
        render();
        window.scrollTo({ top: 180, behavior: "smooth" });
      });
    });

    document.querySelectorAll(".js-tts").forEach(function (btn) {
      btn.addEventListener("click", function () {
        speakJa(btn.getAttribute("data-text"), state.ttsRate);
      });
    });
  }

  // ============================================================================
  // VIEW 1: 7天抢分总控台 & 个人诊断画像
  // ============================================================================
  function renderDashboard() {
    var m = computeMetrics();
    var selectedDayObj = DATA.SPRINT_DAYS.find(function (d) { return d.day === state.selectedDay; }) || DATA.SPRINT_DAYS[0];

    var rulesHtml = DATA.PROFILE.passRules.map(function (r) {
      return (
        '<div class="rule-row">' +
          '<span>' + escapeHtml(r.name) + '</span>' +
          '<span class="rule-score">≥ ' + r.score + '/' + r.total + ' <small style="opacity:.8;font-weight:500">(' + escapeHtml(r.target) + ')</small></span>' +
        '</div>'
      );
    }).join("");

    var weaknessHtml = DATA.PROFILE.weaknesses.map(function (w) {
      var isWarn = w.level.indexOf("黄牌") === 0;
      return (
        '<div class="weakness-card ' + (isWarn ? "warn" : "") + '">' +
          '<div>' +
            '<div class="weakness-top">' +
              '<span class="badge ' + (isWarn ? "badge-warn" : "badge-danger") + '">' + escapeHtml(w.level) + '</span>' +
              '<span class="badge badge-neutral">' + escapeHtml(w.stat) + '</span>' +
            '</div>' +
            '<h3 class="weakness-title">' + escapeHtml(w.title) + '</h3>' +
            '<p class="weakness-desc">' + escapeHtml(w.desc) + '</p>' +
          '</div>' +
          '<div>' +
            '<button class="btn btn-sm btn-primary js-jump" data-tab="' + w.actionTab + '" data-target="' + w.actionTarget + '">⚡ 立即定向抢分 →</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    var dayTabsHtml = DATA.SPRINT_DAYS.map(function (d) {
      var doneCnt = d.tasks.filter(function (t) { return !!state.sprintDone[t.id]; }).length;
      var isAllDone = doneCnt === d.tasks.length;
      var isActive = d.day === selectedDayObj.day;
      return (
        '<button class="day-pill ' + (isActive ? "active" : "") + ' ' + (isAllDone ? "done" : "") + '" data-day="' + d.day + '">' +
          '<span class="day-pill-date">' + escapeHtml(d.date) + ' · Day ' + d.day + '</span>' +
          '<span class="day-pill-meta">' + escapeHtml(d.phase) + ' (' + doneCnt + '/' + d.tasks.length + ')</span>' +
        '</button>'
      );
    }).join("");

    var dayTasksHtml = selectedDayObj.tasks.map(function (t) {
      var checked = !!state.sprintDone[t.id];
      return (
        '<label class="task-item ' + (checked ? "checked" : "") + '">' +
          '<input type="checkbox" class="js-task-check" data-task-id="' + t.id + '" ' + (checked ? "checked" : "") + ' />' +
          '<div>' +
            '<div class="task-meta">' +
              '<span class="badge badge-info">' + escapeHtml(t.cat) + '</span>' +
              '<span class="badge badge-neutral">' + t.mins + ' 分钟</span>' +
            '</div>' +
            '<div class="task-text">' + escapeHtml(t.text) + '</div>' +
          '</div>' +
        '</label>'
      );
    }).join("");

    return (
      '<section class="hero-banner">' +
        '<div class="hero-grid">' +
          '<div>' +
            '<div class="badge badge-warn" style="margin-bottom:8px;">🎯 为你量身定制 · 融合近期 100+ 轮个人刷题/查词记录</div>' +
            '<h2 class="hero-title">N2 最后 7 天：抓大放小，稳拿 90+ 及格线！</h2>' +
            '<p class="hero-sub">当前策略：跳过生僻冷门坑，优先消灭你的两大高频失分点（<strong>に応じて/につれて</strong>、<strong>助词に/を/で</strong>），稳吃★排序、信息检索与听解即时应答红利。</p>' +
            '<div class="hero-actions">' +
              '<button class="hero-btn hero-btn-gold js-jump" data-tab="srs" data-target="">🧠 艾宾浩斯遗忘曲线复习</button>' +
              '<button class="hero-btn hero-btn-accent js-jump" data-tab="adventure" data-target="map">🗺️ N2 远征 RPG</button>' +
              '<button class="hero-btn js-jump" data-tab="exams" data-target="">📜 做全真套卷</button>' +
              '<button class="hero-btn js-jump" data-tab="playbook" data-target="hacks">⚡ 考场蒙题技巧</button>' +
            '</div>' +
          '</div>' +
          '<div class="pass-rules-box">' +
            '<p class="pass-rules-title">🛡️ JLPT N2 90分保过防挂科红线（绝不能单科 &lt; 19）</p>' +
            rulesHtml +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="grid-4 mt-16">' +
        '<div class="stat-card">' +
          '<div class="stat-label">📖 专属词库掌握</div>' +
          '<div class="stat-value">' + m.vMastered + ' <small style="font-size:14px;color:var(--ink-muted)">/ ' + m.vTotal + '</small></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + m.vPct + '%"></div></div>' +
          '<div class="section-desc">红牌必重背：' + m.vRed + ' 词</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">📘 蓝宝书 &amp; 核心语法</div>' +
          '<div class="stat-value">' + m.gMastered + ' <small style="font-size:14px;color:var(--ink-muted)">/ ' + m.gTotal + '</small></div>' +
          '<div class="progress-track"><div class="progress-fill indigo" style="width:' + m.gPct + '%"></div></div>' +
          '<div class="section-desc">红牌待巩固：' + m.gRed + ' 条</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">⚔️ 实战题库通关</div>' +
          '<div class="stat-value">' + m.solvedQuizzes + ' <small style="font-size:14px;color:var(--ink-muted)">/ ' + m.qTotal + '</small></div>' +
          '<div class="progress-track"><div class="progress-fill amber" style="width:' + m.qPct + '%"></div></div>' +
          '<div class="section-desc">错题本待清零：' + m.wrongCount + ' 题</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">📅 7天冲刺打卡</div>' +
          '<div class="stat-value">' + m.doneTasks + ' <small style="font-size:14px;color:var(--ink-muted)">/ ' + m.totalTasks + '</small></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + m.tPct + '%"></div></div>' +
          '<div class="section-desc">每天 2 小时（30+20+35+35分）</div>' +
        '</div>' +
      '</div>' +

      '<div class="mt-20">' +
        '<div class="section-header">' +
          '<div>' +
            '<h2 class="section-title">🩺 你的个人失分诊断（优先消灭这 4 块）</h2>' +
            '<p class="section-desc">根据你近期在语法摸底、第1~4轮测试、助词专项与真题阅读（第54/57/58题）的真实表现提炼</p>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' + weaknessHtml + '</div>' +
      '</div>' +

      '<div class="card mt-20">' +
        '<div class="section-header">' +
          '<div>' +
            '<h2 class="section-title">📅 考前最后 7 天（11/29–12/05）每日 2 小时打卡表</h2>' +
            '<p class="section-desc">衔接你的 20 天冲刺计划 Day 14–20，每天四科不断电，防止单科低于 19 分</p>' +
          '</div>' +
          '<span class="badge badge-success">已完成 ' + m.doneTasks + ' / ' + m.totalTasks + ' 项</span>' +
        '</div>' +
        '<div class="day-tabs">' + dayTabsHtml + '</div>' +
        '<div class="mb-12"><span class="badge badge-info">当日主攻</span> <strong>' + escapeHtml(selectedDayObj.focus) + '</strong></div>' +
        '<div class="task-list">' + dayTasksHtml + '</div>' +
      '</div>'
    );
  }

  function bindDashboardEvents() {
    document.querySelectorAll(".js-jump").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"), btn.getAttribute("data-target"));
      });
    });
    document.querySelectorAll(".day-pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedDay = Number(btn.getAttribute("data-day"));
        saveState();
        render();
      });
    });
    document.querySelectorAll(".js-task-check").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var tid = cb.getAttribute("data-task-id");
        if (cb.checked) {
          state.sprintDone[tid] = true;
          awardXpOnce("task-" + tid, 15, "✅ 打卡完成！+15 XP");
        } else {
          delete state.sprintDone[tid];
          saveState();
        }
        render();
      });
    });
  }

  // ============================================================================
  // VIEW 2: 专属词库 & 32核心语法（赤シート遮罩抽背 + 翻卡 + 朗读）
  // ============================================================================
  function getFilteredVocab() {
    var list = getAllVocab();
    var q = (ui.vocabSearch || "").trim().toLowerCase();
    return list.filter(function (item) {
      if (ui.vocabCat === "redbook-all") {
        if (item.cat.indexOf("rb-") !== 0) return false;
      } else if (ui.vocabCat !== "all" && item.cat !== ui.vocabCat) {
        return false;
      }
      var st = state.vocabStatus[item.id] || "unseen";
      if (ui.vocabStatusFilter !== "all" && st !== ui.vocabStatusFilter) return false;
      if (q) {
        var hay = (item.word + " " + item.kana + " " + item.meaning + " " + item.collocation + " " + item.tip).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function getFilteredGrammar() {
    var list = getAllGrammar();
    var q = (ui.vocabSearch || "").trim().toLowerCase();
    return list.filter(function (item) {
      if (ui.grammarGroup === "bluebook-all") {
        if (item.group.indexOf("📘 蓝宝书") !== 0) return false;
      } else if (ui.grammarGroup === "core32") {
        if (item.group.indexOf("📘 蓝宝书") === 0 || item.group === "我的自定义语法") return false;
      } else if (ui.grammarGroup !== "all" && item.group !== ui.grammarGroup) {
        return false;
      }
      var st = state.grammarStatus[item.id] || "unseen";
      if (ui.vocabStatusFilter !== "all" && st !== ui.vocabStatusFilter) return false;
      if (q) {
        var hay = (item.pattern + " " + item.connection + " " + item.meaning + " " + item.formula + " " + item.example).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderStudy() {
    var isVocab = ui.studySubTab === "vocab";
    var allV = getAllVocab();
    var allG = getAllGrammar();

    var akasheetBar = (
      '<div class="akasheet-bar">' +
        '<div class="akasheet-label">🟥 日式赤シート遮罩自检（点红色遮罩块可偷看答案）</div>' +
        '<div class="toolbar-group">' +
          '<button class="toggle-chip ' + (ui.mask.meaning ? "active" : "") + '" data-mask="meaning">' + (ui.mask.meaning ? "✓ 已遮中文释义" : "遮住中文释义") + '</button>' +
          '<button class="toggle-chip ' + (ui.mask.kana ? "active" : "") + '" data-mask="kana">' + (ui.mask.kana ? "✓ 已遮假名/接续" : "遮住假名/接续") + '</button>' +
          '<button class="toggle-chip ' + (ui.mask.collocation ? "active" : "") + '" data-mask="collocation">' + (ui.mask.collocation ? "✓ 已遮搭配/口诀" : "遮住搭配/口诀") + '</button>' +
          '<button class="btn btn-sm btn-primary" id="btn-open-flashcards">🃏 翻卡逐词抽背</button>' +
        '</div>' +
      '</div>'
    );

    var bodyHtml = "";

    if (isVocab) {
      var filteredV = getFilteredVocab();
      var catCounts = {
        all: allV.length,
        redbookAll: allV.filter(function (x) { return x.cat.indexOf("rb-") === 0; }).length,
        rbNoun: allV.filter(function (x) { return x.cat === "rb-noun"; }).length,
        rbVerb: allV.filter(function (x) { return x.cat === "rb-verb"; }).length,
        rbAdj: allV.filter(function (x) { return x.cat === "rb-adj"; }).length,
        rbAdv: allV.filter(function (x) { return x.cat === "rb-adv"; }).length,
        rbKata: allV.filter(function (x) { return x.cat === "rb-katakana"; }).length,
        personal: allV.filter(function (x) { return x.cat === "personal"; }).length,
        sprint: allV.filter(function (x) { return x.cat === "sprint"; }).length,
        daily: allV.filter(function (x) { return x.cat === "daily"; }).length,
        reading: allV.filter(function (x) { return x.cat === "reading"; }).length,
        custom: allV.filter(function (x) { return x.cat === "custom"; }).length
      };

      var catLabels = [
        { k: "all", label: "全部 (" + catCounts.all + ")" },
        { k: "redbook-all", label: "📕 N2红宝书核心 (" + catCounts.redbookAll + ")" },
        { k: "rb-noun", label: "📕 名词 (" + catCounts.rbNoun + ")" },
        { k: "rb-verb", label: "📕 动词/复合 (" + catCounts.rbVerb + ")" },
        { k: "rb-adj", label: "📕 形容词 (" + catCounts.rbAdj + ")" },
        { k: "rb-adv", label: "📕 副词/拟声 (" + catCounts.rbAdv + ")" },
        { k: "rb-katakana", label: "📕 外来语 (" + catCounts.rbKata + ")" },
        { k: "personal", label: "🔥 个人亲查 (" + catCounts.personal + ")" },
        { k: "sprint", label: "⚡ 冲刺5天 (" + catCounts.sprint + ")" },
        { k: "daily", label: "📘 每日十词 (" + catCounts.daily + ")" },
        { k: "reading", label: "📄 真题阅读 (" + catCounts.reading + ")" },
        { k: "custom", label: "✏️ 自定义 (" + catCounts.custom + ")" }
      ];

      var cardsHtml = filteredV.length
        ? filteredV.map(function (v) {
            var st = state.vocabStatus[v.id] || "";
            var catBadge = v.cat === "rb-noun" ? '<span class="badge badge-danger">📕 红宝书·名词</span>'
              : v.cat === "rb-verb" ? '<span class="badge badge-danger">📕 红宝书·动词</span>'
              : v.cat === "rb-adj" ? '<span class="badge badge-danger">📕 红宝书·形容词</span>'
              : v.cat === "rb-adv" ? '<span class="badge badge-danger">📕 红宝书·副词</span>'
              : v.cat === "rb-katakana" ? '<span class="badge badge-danger">📕 红宝书·外来语</span>'
              : v.cat === "personal" ? '<span class="badge badge-warn">🔥 个人亲查</span>'
              : v.cat === "sprint" ? '<span class="badge badge-warn">近5日冲刺</span>'
              : v.cat === "reading" ? '<span class="badge badge-info">真题阅读</span>'
              : v.cat === "custom" ? '<span class="badge badge-success">自定义</span>'
              : '<span class="badge badge-neutral">每日十词</span>';

            return (
              '<article class="vocab-card ' + (st ? "status-" + st : "") + '">' +
                '<div class="vocab-head">' +
                  '<div class="vocab-word-row">' +
                    '<span class="vocab-word">' + escapeHtml(v.word) + '</span>' +
                    (v.kana ? '<span class="vocab-kana maskable ' + (ui.mask.kana ? "masked" : "") + '">' + escapeHtml(v.kana) + '</span>' : '') +
                  '</div>' +
                  '<div style="display:flex;gap:6px;align-items:center;">' +
                    catBadge +
                    '<button class="tts-btn js-tts" data-text="' + escapeHtml(v.word + (v.example ? "。" + v.example : "")) + '" title="朗读日语发音">🔊 读</button>' +
                  '</div>' +
                '</div>' +
                '<div class="vocab-meaning"><span class="maskable ' + (ui.mask.meaning ? "masked" : "") + '">' + escapeHtml(v.meaning) + '</span></div>' +
                (v.collocation ? '<div><span class="vocab-colloc maskable ' + (ui.mask.collocation ? "masked" : "") + '">搭配：' + escapeHtml(v.collocation) + '</span></div>' : '') +
                (v.example ? '<div class="vocab-example">' + escapeHtml(v.example) + (v.translation ? '<span class="cn maskable ' + (ui.mask.meaning ? "masked" : "") + '">' + escapeHtml(v.translation) + '</span>' : '') + '</div>' : '') +
                (v.tip ? '<div class="vocab-tip">💡 ' + escapeHtml(v.tip) + '</div>' : '') +
                '<div class="vocab-foot">' +
                  '<span class="section-desc" style="margin:0;">掌握标记：</span>' +
                  '<div class="rate-btns">' +
                    '<button class="rate-btn ' + (st === "red" ? "active-red" : "") + '" data-kind="vocab" data-id="' + v.id + '" data-val="red">🔴 红牌重背</button>' +
                    '<button class="rate-btn ' + (st === "shaky" ? "active-shaky" : "") + '" data-kind="vocab" data-id="' + v.id + '" data-val="shaky">🟡 模糊</button>' +
                    '<button class="rate-btn ' + (st === "mastered" ? "active-mastered" : "") + '" data-kind="vocab" data-id="' + v.id + '" data-val="mastered">🟢 已稳拿</button>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join("")
        : '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--ink-muted);">当前筛选下没有词条，切换上方标签或清空搜索词试试。</div>';

      bodyHtml =
        '<div class="toolbar">' +
          '<div class="toolbar-group">' +
            catLabels.map(function (c) {
              return '<button class="pill-filter js-vcat ' + (ui.vocabCat === c.k ? "active" : "") + '" data-cat="' + c.k + '">' + c.label + '</button>';
            }).join("") +
          '</div>' +
          '<div class="toolbar-group">' +
            '<input type="search" class="search-input" id="study-search" placeholder="搜索汉字 / 假名 / 中文..." value="' + escapeHtml(ui.vocabSearch) + '" />' +
            '<select id="study-status-filter" class="search-input" style="min-width:130px;">' +
              '<option value="all"' + (ui.vocabStatusFilter === "all" ? " selected" : "") + '>全部状态</option>' +
              '<option value="red"' + (ui.vocabStatusFilter === "red" ? " selected" : "") + '>🔴 只看红牌</option>' +
              '<option value="shaky"' + (ui.vocabStatusFilter === "shaky" ? " selected" : "") + '>🟡 只看模糊</option>' +
              '<option value="unseen"' + (ui.vocabStatusFilter === "unseen" ? " selected" : "") + '>⬜ 尚未标记</option>' +
              '<option value="mastered"' + (ui.vocabStatusFilter === "mastered" ? " selected" : "") + '>🟢 已稳拿</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="mb-12 section-desc">当前显示 <strong>' + filteredV.length + '</strong> 个单词（点击红色遮罩块可单独揭晓）</div>' +
        '<div class="vocab-grid">' + cardsHtml + '</div>';
    } else {
      var bbCount = allG.filter(function (g) { return g.group.indexOf("📘 蓝宝书") === 0; }).length;
      var coreCount = allG.filter(function (g) { return g.group.indexOf("📘 蓝宝书") !== 0 && g.group !== "我的自定义语法"; }).length;
      var groupFilters = [
        { k: "all", label: "全部 (" + allG.length + ")" },
        { k: "bluebook-all", label: "📘 N2蓝宝书核心 (" + bbCount + ")" },
        { k: "core32", label: "🔥 90分保过精华 (" + coreCount + ")" }
      ];
      allG.forEach(function (g) {
        if (!groupFilters.some(function (x) { return x.k === g.group; })) {
          var cnt = allG.filter(function (x) { return x.group === g.group; }).length;
          groupFilters.push({ k: g.group, label: g.group + " (" + cnt + ")" });
        }
      });
      var filteredG = getFilteredGrammar();

      var gCardsHtml = filteredG.length
        ? filteredG.map(function (g) {
            var st = state.grammarStatus[g.id] || "";
            return (
              '<article class="grammar-card ' + (st ? "status-" + st : "") + '">' +
                '<div class="vocab-head">' +
                  '<div>' +
                    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                      '<span class="grammar-pattern">' + escapeHtml(g.pattern) + '</span>' +
                      (g.hot ? '<span class="badge badge-danger">保过必考</span>' : '<span class="badge badge-info">高频</span>') +
                    '</div>' +
                    '<div style="margin-top:4px;"><span class="grammar-conn maskable ' + (ui.mask.kana ? "masked" : "") + '">接续：' + escapeHtml(g.connection) + '</span></div>' +
                  '</div>' +
                  '<button class="tts-btn js-tts" data-text="' + escapeHtml(g.example || g.pattern) + '">🔊 例句</button>' +
                '</div>' +
                '<div class="vocab-meaning"><span class="maskable ' + (ui.mask.meaning ? "masked" : "") + '">' + escapeHtml(g.meaning) + '</span></div>' +
                '<div class="grammar-formula"><span class="maskable ' + (ui.mask.collocation ? "masked" : "") + '">⚡ 口诀：' + escapeHtml(g.formula) + '</span></div>' +
                (g.example ? '<div class="vocab-example">' + escapeHtml(g.example) + (g.cn ? '<span class="cn maskable ' + (ui.mask.meaning ? "masked" : "") + '">' + escapeHtml(g.cn) + '</span>' : '') + '</div>' : '') +
                '<div class="vocab-foot">' +
                  '<span class="badge badge-neutral">' + escapeHtml(g.group) + '</span>' +
                  '<div class="rate-btns">' +
                    '<button class="rate-btn ' + (st === "red" ? "active-red" : "") + '" data-kind="grammar" data-id="' + g.id + '" data-val="red">🔴 红牌</button>' +
                    '<button class="rate-btn ' + (st === "shaky" ? "active-shaky" : "") + '" data-kind="grammar" data-id="' + g.id + '" data-val="shaky">🟡 模糊</button>' +
                    '<button class="rate-btn ' + (st === "mastered" ? "active-mastered" : "") + '" data-kind="grammar" data-id="' + g.id + '" data-val="mastered">🟢 稳拿</button>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join("")
        : '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--ink-muted);">当前筛选下没有语法条。</div>';

      bodyHtml =
        '<div class="toolbar">' +
          '<div class="toolbar-group">' +
            groupFilters.map(function (gr) {
              return '<button class="pill-filter js-ggroup ' + (ui.grammarGroup === gr.k ? "active" : "") + '" data-group="' + escapeHtml(gr.k) + '">' + escapeHtml(gr.label) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="toolbar-group">' +
            '<input type="search" class="search-input" id="study-search" placeholder="搜索句型 / 接续 / 中文 / 口诀..." value="' + escapeHtml(ui.vocabSearch) + '" />' +
            '<select id="study-status-filter" class="search-input" style="min-width:130px;">' +
              '<option value="all"' + (ui.vocabStatusFilter === "all" ? " selected" : "") + '>全部状态</option>' +
              '<option value="red"' + (ui.vocabStatusFilter === "red" ? " selected" : "") + '>🔴 只看红牌</option>' +
              '<option value="shaky"' + (ui.vocabStatusFilter === "shaky" ? " selected" : "") + '>🟡 只看模糊</option>' +
              '<option value="unseen"' + (ui.vocabStatusFilter === "unseen" ? " selected" : "") + '>⬜ 尚未标记</option>' +
              '<option value="mastered"' + (ui.vocabStatusFilter === "mastered" ? " selected" : "") + '>🟢 已稳拿</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="mb-12 section-desc">当前显示 <strong>' + filteredG.length + '</strong> 条 N2 蓝宝书 &amp; 保过核心语法（点红色遮罩块可单独揭晓）</div>' +
        '<div class="vocab-grid">' + gCardsHtml + '</div>';
    }

    return (
      '<div class="section-header">' +
        '<div>' +
          '<h2 class="section-title">📖 红宝书词库 &amp; 蓝宝书语法 · 赤シート抽背</h2>' +
          '<p class="section-desc">📕 红宝书核心 200 词 ＋ 个人 140 词（共 340 词）｜ 📘 蓝宝书核心 100 语法 ＋ 精华 32 条（共 132 语法）</p>' +
        '</div>' +
        '<div class="toolbar-group">' +
          '<button class="btn ' + (isVocab ? "btn-primary" : "") + '" id="subtab-vocab">📕 红宝书 &amp; 词库 (' + allV.length + ')</button>' +
          '<button class="btn ' + (!isVocab ? "btn-primary" : "") + '" id="subtab-grammar">📘 蓝宝书 &amp; 语法 (' + allG.length + ')</button>' +
        '</div>' +
      '</div>' +
      akasheetBar +
      bodyHtml
    );
  }

  function bindStudyEvents() {
    var bV = document.getElementById("subtab-vocab");
    var bG = document.getElementById("subtab-grammar");
    if (bV) bV.addEventListener("click", function () { ui.studySubTab = "vocab"; ui.vocabSearch = ""; render(); });
    if (bG) bG.addEventListener("click", function () { ui.studySubTab = "grammar"; ui.vocabSearch = ""; render(); });

    document.querySelectorAll("[data-mask]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-mask");
        ui.mask[key] = !ui.mask[key];
        render();
      });
    });

    document.querySelectorAll(".maskable").forEach(function (el) {
      el.addEventListener("click", function () {
        if (el.classList.contains("masked")) {
          el.classList.remove("masked");
          el.classList.add("revealed");
        } else if (el.classList.contains("revealed")) {
          el.classList.remove("revealed");
          el.classList.add("masked");
        }
      });
    });

    document.querySelectorAll(".js-vcat").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.vocabCat = btn.getAttribute("data-cat");
        render();
      });
    });

    document.querySelectorAll(".js-ggroup").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.grammarGroup = btn.getAttribute("data-group");
        render();
      });
    });

    var searchEl = document.getElementById("study-search");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        ui.vocabSearch = searchEl.value;
        var pos = searchEl.selectionStart;
        render();
        var nextEl = document.getElementById("study-search");
        if (nextEl) {
          nextEl.focus();
          try { nextEl.setSelectionRange(pos, pos); } catch (e) {}
        }
      });
    }

    var statusSel = document.getElementById("study-status-filter");
    if (statusSel) {
      statusSel.addEventListener("change", function () {
        ui.vocabStatusFilter = statusSel.value;
        render();
      });
    }

    document.querySelectorAll(".rate-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kind = btn.getAttribute("data-kind");
        var id = btn.getAttribute("data-id");
        var val = btn.getAttribute("data-val");
        var map = kind === "vocab" ? state.vocabStatus : state.grammarStatus;
        if (map[id] === val) {
          delete map[id];
          saveState();
        } else {
          map[id] = val;
          if (SRS && (val === "red" || val === "shaky")) {
            SRS.enrollItem(state, (kind === "vocab" ? "v:" : "g:") + id, val === "red");
          }
          if (val === "mastered") awardXpOnce("master-" + kind + "-" + id, 3);
          else saveState();
        }
        render();
      });
    });

    document.querySelectorAll(".js-tts").forEach(function (btn) {
      btn.addEventListener("click", function () {
        speakJa(btn.getAttribute("data-text"));
      });
    });

    var fcBtn = document.getElementById("btn-open-flashcards");
    if (fcBtn) {
      fcBtn.addEventListener("click", openFlashcardModal);
    }
  }

  // ==================== 翻卡逐词抽背弹窗 ====================
  function openFlashcardModal() {
    var list = ui.studySubTab === "vocab" ? getFilteredVocab() : getFilteredGrammar();
    if (!list.length) {
      showToast("当前列表为空，请先放宽筛选条件");
      return;
    }
    ui.flashcards = { open: true, list: list, index: 0, revealed: false, kind: ui.studySubTab };
    renderFlashcardModal();
  }

  function closeFlashcardModal() {
    ui.flashcards.open = false;
    var modal = document.getElementById("flashcard-modal");
    if (modal) modal.classList.add("hidden");
    render();
  }

  function renderFlashcardModal() {
    var modal = document.getElementById("flashcard-modal");
    var body = document.getElementById("flashcard-modal-body");
    if (!modal || !body) return;
    modal.classList.remove("hidden");

    var fc = ui.flashcards;
    var item = fc.list[fc.index];
    var isVocab = fc.kind === "vocab";
    var titleText = isVocab ? item.word : item.pattern;
    var subText = isVocab ? item.kana : item.connection;
    var meaningText = item.meaning;
    var extraText = isVocab ? (item.collocation ? "搭配：" + item.collocation : "") : ("口诀：" + item.formula);
    var exampleText = item.example || "";
    var ttsText = isVocab ? item.word : (item.example || item.pattern);

    body.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;">' +
        '<span class="badge badge-info">🃏 赤シート翻卡抽背 · ' + (fc.index + 1) + ' / ' + fc.list.length + '</span>' +
        '<div style="display:flex;gap:8px;">' +
          '<button class="tts-btn" id="fc-tts">🔊 朗读</button>' +
          '<button class="btn btn-sm" id="fc-close">✕ 关闭</button>' +
        '</div>' +
      '</div>' +
      '<div class="flash-face" id="fc-face">' +
        '<div class="flash-word">' + escapeHtml(titleText) + '</div>' +
        (!fc.revealed
          ? '<p class="section-desc mt-12">先在心里回想读音、中文意思和助词搭配，<strong>点击卡片或按空格键</strong>揭晓答案</p>'
          : '<div class="flash-answer-block">' +
              '<div style="font-size:16px;font-weight:800;color:var(--accent-indigo);">' + escapeHtml(subText) + '</div>' +
              '<div style="font-size:19px;font-weight:900;color:var(--accent-red-dark);margin:6px 0;">' + escapeHtml(meaningText) + '</div>' +
              (extraText ? '<div style="font-size:13.5px;color:var(--ink-primary);font-weight:700;">' + escapeHtml(extraText) + '</div>' : '') +
              (exampleText ? '<div style="font-size:13px;color:var(--ink-muted);margin-top:8px;">' + escapeHtml(exampleText) + '</div>' : '') +
            '</div>'
        ) +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm" id="fc-prev"' + (fc.index === 0 ? " disabled" : "") + '>← 上一张</button>' +
        '<div style="display:flex;gap:8px;">' +
          '<button class="btn btn-sm btn-danger js-fc-rate" data-val="red">🔴 红牌重背 (1)</button>' +
          '<button class="btn btn-sm js-fc-rate" style="border-color:var(--accent-amber);color:#9c5a00;" data-val="shaky">🟡 模糊 (2)</button>' +
          '<button class="btn btn-sm btn-success js-fc-rate" data-val="mastered">🟢 已稳拿 (3)</button>' +
        '</div>' +
        '<button class="btn btn-sm" id="fc-next"' + (fc.index >= fc.list.length - 1 ? " disabled" : "") + '>下一张 →</button>' +
      '</div>';

    document.getElementById("fc-close").addEventListener("click", closeFlashcardModal);
    document.getElementById("fc-tts").addEventListener("click", function () { speakJa(ttsText); });
    document.getElementById("fc-face").addEventListener("click", function () {
      ui.flashcards.revealed = !ui.flashcards.revealed;
      renderFlashcardModal();
    });
    document.getElementById("fc-prev").addEventListener("click", function () {
      if (ui.flashcards.index > 0) {
        ui.flashcards.index--;
        ui.flashcards.revealed = false;
        renderFlashcardModal();
      }
    });
    document.getElementById("fc-next").addEventListener("click", function () {
      if (ui.flashcards.index < ui.flashcards.list.length - 1) {
        ui.flashcards.index++;
        ui.flashcards.revealed = false;
        renderFlashcardModal();
      }
    });
    document.querySelectorAll(".js-fc-rate").forEach(function (b) {
      b.addEventListener("click", function () {
        var val = b.getAttribute("data-val");
        var map = isVocab ? state.vocabStatus : state.grammarStatus;
        map[item.id] = val;
        if (SRS && (val === "red" || val === "shaky")) {
          SRS.enrollItem(state, (isVocab ? "v:" : "g:") + item.id, val === "red");
        }
        if (val === "mastered") awardXpOnce("master-" + (isVocab ? "vocab" : "grammar") + "-" + item.id, 3);
        else saveState();
        if (ui.flashcards.index < ui.flashcards.list.length - 1) {
          ui.flashcards.index++;
          ui.flashcards.revealed = false;
          renderFlashcardModal();
        } else {
          showToast("🎉 本组翻卡抽背已全部完成！");
          closeFlashcardModal();
        }
      });
    });
  }

  // ============================================================================
  // VIEW 2B: 🎮 趣味闯关记忆馆（60秒消消乐 + 助词/蓝宝书神枪手 + 24脑洞谐音卡 + 番茄钟）
  // ============================================================================
  function stopMatchTimer() {
    if (ui.matchTimerId) {
      clearInterval(ui.matchTimerId);
      ui.matchTimerId = null;
    }
  }

  function stopPomoTimer() {
    if (ui.pomoTimerId) {
      clearInterval(ui.pomoTimerId);
      ui.pomoTimerId = null;
    }
    ui.pomoRunning = false;
  }

  function getMatchPoolItems(poolKey) {
    if (poolKey === "redbook") {
      return (DATA.REDBOOK_VOCAB || []).map(function (v) {
        return { id: v.id, jp: v.word, kana: v.kana, cn: v.meaning, kind: "vocab" };
      });
    }
    if (poolKey === "personal") {
      return DATA.VOCAB.filter(function (v) { return v.cat === "personal" || v.cat === "sprint"; }).map(function (v) {
        return { id: v.id, jp: v.word, kana: v.kana, cn: v.meaning, kind: "vocab" };
      });
    }
    if (poolKey === "bluebook") {
      return getAllGrammar().map(function (g) {
        return { id: g.id, jp: g.pattern.replace(/（[^）]*）/g, ""), kana: g.connection, cn: g.meaning, kind: "grammar" };
      });
    }
    // 红牌与模糊词专属，不够5个自动用高频词补齐
    var reds = getAllVocab().filter(function (v) {
      var st = state.vocabStatus[v.id];
      return st === "red" || st === "shaky";
    }).map(function (v) {
      return { id: v.id, jp: v.word, kana: v.kana, cn: v.meaning, kind: "vocab" };
    });
    if (reds.length < 5) {
      return getMatchPoolItems("personal");
    }
    return reds;
  }

  function dealMatchBoard() {
    var pool = shuffleCopy(getMatchPoolItems(ui.matchPool));
    ui.matchPairs = pool.slice(0, 5);
    ui.matchRightOrder = shuffleCopy([0, 1, 2, 3, 4].slice(0, ui.matchPairs.length));
    ui.matchMatchedIds = {};
    ui.matchSelLeft = null;
    ui.matchSelRight = null;
  }

  function startMatchBlitz() {
    stopMatchTimer();
    ui.matchRunning = true;
    ui.matchFinished = false;
    ui.matchTimeLeft = 60;
    ui.matchScore = 0;
    ui.matchCombo = 0;
    ui.matchMaxCombo = 0;
    ui.matchCleared = 0;
    dealMatchBoard();
    ui.matchTimerId = setInterval(function () {
      if (!ui.matchRunning || ui.activeTab !== "games") return;
      ui.matchTimeLeft--;
      var el = document.getElementById("match-time-val");
      if (el) el.textContent = ui.matchTimeLeft + "s";
      if (ui.matchTimeLeft <= 0) {
        finishMatchBlitz();
      }
    }, 1000);
    render();
  }

  function finishMatchBlitz() {
    stopMatchTimer();
    ui.matchRunning = false;
    ui.matchFinished = true;
    if (ui.matchScore > (state.matchBestScore || 0)) {
      state.matchBestScore = ui.matchScore;
    }
    var bonus = Math.max(10, Math.round(ui.matchCleared * 2));
    awardXp(bonus, "⚡ 60秒消消乐完成！斩获 +" + bonus + " XP");
    render();
  }

  function startSniperGame() {
    ui.sniperRunning = true;
    ui.sniperOver = false;
    ui.sniperHearts = 3;
    ui.sniperStreak = 0;
    ui.sniperQueue = shuffleCopy(DATA.SNIPER_TARGETS || []);
    ui.sniperIdx = 0;
    ui.sniperFeedback = null;
    render();
  }

  function renderGames() {
    var sub = ui.gameSubTab;
    var om = getOmamoriInfo(state.xp || 0);
    var nextText = om.next
      ? "再赚 " + (om.next.minXp - (state.xp || 0)) + " XP 升级「" + om.next.icon + " " + om.next.title + "」"
      : "已登顶最高段位！12/6 必胜合格！";

    var bannerHtml =
      '<div class="game-banner">' +
        '<div>' +
          '<span class="badge badge-warn" style="margin-bottom:6px;">⛩️ 合格御守养成系统</span>' +
          '<h2 style="margin:2px 0 4px;font-size:21px;font-weight:900;">' + om.current.icon + ' Lv.' + om.current.level + ' ' + escapeHtml(om.current.title) + '（' + (state.xp || 0) + ' XP）</h2>' +
          '<p style="margin:0;font-size:13px;opacity:0.88;">' + escapeHtml(om.current.desc) + ' · ' + escapeHtml(nextText) + '</p>' +
          '<div class="progress-track mt-12" style="max-width:360px;background:rgba(255,255,255,0.2);"><div class="progress-fill amber" style="width:' + om.pct + '%"></div></div>' +
        '</div>' +
        '<div class="pomo-box" style="min-width:290px;">' +
          '<div>' +
            '<div style="font-size:12px;font-weight:800;color:var(--accent-red-dark);">🍅 20分钟专心冲刺番茄钟（完成 +25 XP）</div>' +
            '<div class="pomo-clock" id="pomo-clock">' + formatTime(ui.pomoLeft) + '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;">' +
            '<div style="display:flex;gap:5px;">' +
              '<button class="btn btn-sm ' + (ui.pomoRunning ? "btn-danger" : "btn-primary") + '" id="btn-pomo-toggle">' + (ui.pomoRunning ? "⏸ 暂停" : "▶ 开始") + '</button>' +
              '<button class="btn btn-sm" id="btn-pomo-reset">↺ 重置</button>' +
            '</div>' +
            '<div style="display:flex;gap:4px;">' +
              [5, 15, 20, 25].map(function (m) {
                return '<button class="pill-filter js-pomo-min ' + (ui.pomoMins === m ? "active" : "") + '" style="padding:2px 8px;font-size:11px;" data-min="' + m + '">' + m + '分</button>';
              }).join("") +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var bodyHtml = "";

    // -------- 子模式 1: ⚡ 60秒闪电消消乐 --------
    if (sub === "match") {
      var pools = [
        { k: "redbook", label: "📕 红宝书核心词 (200)" },
        { k: "personal", label: "🔥 个人亲查+冲刺词" },
        { k: "bluebook", label: "📘 蓝宝书语法 (132)" },
        { k: "red", label: "🔴 我的红牌/模糊词" }
      ];

      var stageHtml = "";
      if (ui.matchFinished) {
        stageHtml =
          '<div class="card" style="text-align:center;padding:30px 20px;">' +
            '<span class="badge badge-success">⚡ 60秒极限冲刺结束！</span>' +
            '<h2 style="font-size:34px;margin:10px 0 4px;color:var(--ink-primary);">得分：' + ui.matchScore + ' 分</h2>' +
            '<p class="section-desc">消除对数：<strong>' + ui.matchCleared + '</strong> 组 ｜ 本局最高连击：<strong>🔥 x' + ui.matchMaxCombo + '</strong> ｜ 历史最高分：<strong>' + (state.matchBestScore || 0) + '</strong></p>' +
            '<div style="margin-top:16px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
              '<button class="btn btn-primary" id="btn-match-start">⚡ 再来一局 60 秒挑战！</button>' +
              '<button class="btn" id="btn-goto-sniper">🎯 切换：助词神枪手 →</button>' +
            '</div>' +
          '</div>';
      } else if (!ui.matchRunning) {
        stageHtml =
          '<div class="card" style="text-align:center;padding:32px 20px;">' +
            '<h3 style="margin:0 0 8px;font-size:20px;color:var(--ink-primary);">⚡ 60秒闪电消消乐 · 训练 1.5 秒条件反射！</h3>' +
            '<p class="section-desc" style="max-width:560px;margin:0 auto 16px;">左边点日语词/语法，右边点对应中文释义！配对成功自动发日语原音并累积连击 Combo，历史最高分：<strong>' + (state.matchBestScore || 0) + ' 分</strong>。</p>' +
            '<button class="btn btn-danger" id="btn-match-start" style="font-size:15px;padding:11px 22px;">🚀 开始 60 秒极限挑战</button>' +
          '</div>';
      } else {
        var leftHtml = ui.matchPairs.map(function (p, idx) {
          var isMatched = !!ui.matchMatchedIds[p.id];
          var isSel = ui.matchSelLeft === idx;
          return (
            '<button type="button" class="match-tile js-match-left ' + (isMatched ? "matched" : "") + ' ' + (isSel ? "selected" : "") + '" data-lidx="' + idx + '"' + (isMatched ? " disabled" : "") + '>' +
              '<span>' + escapeHtml(p.jp) + '</span>' +
              (ui.matchShowKana && p.kana ? '<small style="font-size:11.5px;color:var(--accent-indigo);font-weight:600;">' + escapeHtml(p.kana) + '</small>' : '') +
            '</button>'
          );
        }).join("");

        var rightHtml = ui.matchRightOrder.map(function (origIdx, rPos) {
          var p = ui.matchPairs[origIdx];
          var isMatched = !!ui.matchMatchedIds[p.id];
          var isSel = ui.matchSelRight === rPos;
          return (
            '<button type="button" class="match-tile js-match-right ' + (isMatched ? "matched" : "") + ' ' + (isSel ? "selected" : "") + '" data-rpos="' + rPos + '" data-orig="' + origIdx + '"' + (isMatched ? " disabled" : "") + '>' +
              '<span>' + escapeHtml(p.cn) + '</span>' +
            '</button>'
          );
        }).join("");

        stageHtml =
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid #ede6da;">' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
                '<span class="badge badge-danger" style="font-size:14px;padding:5px 12px;">⏱ <span id="match-time-val">' + ui.matchTimeLeft + 's</span></span>' +
                '<span class="badge badge-info" style="font-size:14px;padding:5px 12px;">得分：' + ui.matchScore + '</span>' +
                (ui.matchCombo >= 2 ? '<span class="combo-pill">🔥 COMBO x' + ui.matchCombo + '</span>' : '<span class="badge badge-neutral">连击 x' + ui.matchCombo + '</span>') +
              '</div>' +
              '<div style="display:flex;gap:8px;">' +
                '<button class="btn btn-sm" id="btn-match-kana">' + (ui.matchShowKana ? "🙈 隐藏假名提示" : "👁️ 显示假名提示") + '</button>' +
                '<button class="btn btn-sm" id="btn-match-stop">结束本局</button>' +
              '</div>' +
            '</div>' +
            '<div class="match-board">' +
              '<div class="match-col">' + leftHtml + '</div>' +
              '<div class="match-col">' + rightHtml + '</div>' +
            '</div>' +
          '</div>';
      }

      bodyHtml =
        '<div class="toolbar">' +
          '<div class="toolbar-group">' +
            '<span style="font-size:13px;font-weight:800;color:var(--ink-primary);">选择题库池：</span>' +
            pools.map(function (pl) {
              return '<button class="pill-filter js-match-pool ' + (ui.matchPool === pl.k ? "active" : "") + '" data-pool="' + pl.k + '">' + pl.label + '</button>';
            }).join("") +
          '</div>' +
        '</div>' +
        stageHtml;
    }

    // -------- 子模式 2: 🎯 助词 & 蓝宝书接续神枪手（三命生存） --------
    else if (sub === "sniper") {
      if (!ui.sniperRunning && !ui.sniperOver) {
        bodyHtml =
          '<div class="card" style="text-align:center;padding:34px 20px;">' +
            '<span class="badge badge-danger mb-12">直击你最易错的助词に/を/で ＋ 蓝宝书核心接续</span>' +
            '<h3 style="margin:6px 0 8px;font-size:21px;color:var(--ink-primary);">🎯 助词 &amp; 接续神枪手 · 三命生存挑战</h3>' +
            '<p class="section-desc" style="max-width:560px;margin:0 auto 18px;">开局 3 颗红心 ❤️❤️❤️，共 36 道高频靶题随机出枪！连对攒 XP，历史最高连击：<strong>' + (state.sniperBestStreak || 0) + ' 连击</strong>。</p>' +
            '<button class="btn btn-primary" id="btn-sniper-start" style="font-size:15px;padding:11px 22px;">🎯 装弹开火（开始挑战）</button>' +
          '</div>';
      } else if (ui.sniperOver) {
        var won = ui.sniperHearts > 0;
        bodyHtml =
          '<div class="card" style="text-align:center;padding:32px 20px;">' +
            '<span class="badge ' + (won ? "badge-success" : "badge-danger") + '">' + (won ? "🏆 全 36 靶大满贯通关！" : "💥 挑战结束！") + '</span>' +
            '<h2 style="font-size:32px;margin:10px 0 6px;color:var(--ink-primary);">本局连击：' + ui.sniperStreak + ' 靶</h2>' +
            '<p class="section-desc">历史最高连击记录：<strong>' + (state.sniperBestStreak || 0) + ' 靶</strong></p>' +
            '<button class="btn btn-primary mt-16" id="btn-sniper-start">↻ 再挑战一次！</button>' +
          '</div>';
      } else {
        var cur = ui.sniperQueue[ui.sniperIdx];
        var heartsStr = "";
        for (var h = 0; h < 3; h++) heartsStr += h < ui.sniperHearts ? "❤️" : "🖤";
        var fb = ui.sniperFeedback;

        bodyHtml =
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<div style="font-size:18px;letter-spacing:2px;">' + heartsStr + '</div>' +
              '<div style="display:flex;gap:8px;align-items:center;">' +
                (ui.sniperStreak >= 3 ? '<span class="combo-pill">🔥 ' + ui.sniperStreak + ' 连击</span>' : '<span class="badge badge-info">当前连击：' + ui.sniperStreak + '</span>') +
                '<span class="badge badge-neutral">第 ' + (ui.sniperIdx + 1) + ' / ' + ui.sniperQueue.length + ' 靶</span>' +
              '</div>' +
            '</div>' +
            '<div class="sniper-stage">' +
              '<div class="badge badge-neutral">1 秒锁定正确助词 / 接续</div>' +
              '<div class="sniper-phrase">' +
                escapeHtml(cur.left) +
                '<span class="sniper-blank">' + (fb ? escapeHtml(cur.options[cur.answer]) : "？") + '</span>' +
                escapeHtml(cur.right) +
              '</div>' +
              '<div class="sniper-grid">' +
                cur.options.map(function (opt, oi) {
                  var cls = "";
                  if (fb) {
                    if (oi === cur.answer) cls = "btn-success";
                    else if (oi === fb.picked) cls = "btn-danger";
                  }
                  return '<button type="button" class="btn ' + cls + ' js-sniper-opt" style="padding:13px;font-size:16px;" data-oi="' + oi + '"' + (fb ? " disabled" : "") + '>' + escapeHtml(opt) + '</button>';
                }).join("") +
              '</div>' +
              (fb
                ? '<div class="quiz-feedback ' + (fb.ok ? "ok" : "err") + '" style="max-width:520px;margin:16px auto 0;text-align:left;">' +
                    '<strong>' + (fb.ok ? "✅ 精准命中！+4 XP" : "❌ 偏靶扣一颗心！正确：" + escapeHtml(cur.options[cur.answer])) + '</strong>' +
                    '<div style="margin-top:4px;">💡 ' + escapeHtml(cur.note) + '</div>' +
                    '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;">' +
                      '<button class="tts-btn js-tts" data-text="' + escapeHtml(cur.left + cur.options[cur.answer] + cur.right) + '">🔊 听完整搭配</button>' +
                      '<button class="btn btn-sm btn-primary" id="btn-sniper-next">' + (ui.sniperHearts <= 0 ? "查看战绩 →" : "下一靶 →") + '</button>' +
                    '</div>' +
                  '</div>'
                : '') +
            '</div>' +
          '</div>';
      }
    }

    // -------- 子模式 3: 😂 24张脑洞谐音 & 画面速记卡 --------
    else {
      var list = DATA.MNEMONICS || [];
      var doneCnt = list.filter(function (x) { return !!(state.mnemonicDone && state.mnemonicDone[x.id]); }).length;
      bodyHtml =
        '<div class="section-header" style="margin-bottom:12px;">' +
          '<p class="section-desc" style="margin:0;">专门治“死背十遍还是忘”的 N2 硬骨头！用搞笑谐音 + 拆字画面 3 秒记住（已打卡 <strong>' + doneCnt + ' / ' + list.length + '</strong> 张）</p>' +
        '</div>' +
        '<div class="grid-2">' +
          list.map(function (mn) {
            var learned = !!(state.mnemonicDone && state.mnemonicDone[mn.id]);
            return (
              '<article class="mnemonic-card ' + (learned ? "learned" : "") + '">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                  '<span class="badge badge-info">' + escapeHtml(mn.tag) + '</span>' +
                  '<button class="tts-btn js-tts" data-text="' + escapeHtml(mn.word.split(" ")[0] + "。" + mn.example) + '">🔊 朗读</button>' +
                '</div>' +
                '<div class="vocab-word-row">' +
                  '<span class="vocab-word">' + escapeHtml(mn.word) + '</span>' +
                  '<span class="vocab-kana">' + escapeHtml(mn.kana) + '</span>' +
                '</div>' +
                '<div class="vocab-meaning">' + escapeHtml(mn.meaning) + '</div>' +
                '<div class="mnemonic-hook">' + escapeHtml(mn.hook) + '</div>' +
                '<div style="font-size:13px;color:var(--ink-body);">' + escapeHtml(mn.story) + '</div>' +
                '<div class="vocab-example" style="margin-top:2px;">例：' + escapeHtml(mn.example) + '</div>' +
                '<div style="display:flex;justify-content:flex-end;padding-top:4px;">' +
                  '<button class="btn btn-sm ' + (learned ? "btn-success" : "btn-primary") + ' js-mn-toggle" data-id="' + mn.id + '">' + (learned ? "✅ 已焊死在脑子里！" : "😂 记住了！打卡 +5 XP") + '</button>' +
                '</div>' +
              '</article>'
            );
          }).join("") +
        '</div>';
    }

    return (
      '<div class="section-header">' +
        '<div>' +
          '<h2 class="section-title">🎮 趣味闯关记忆馆 · 玩着把红蓝宝书刻进脑子</h2>' +
          '<p class="section-desc">告别枯燥死记硬背：60秒闪电消消乐 + 助词/蓝宝书神枪手 + 24张脑洞谐音卡 + 20分钟番茄冲刺</p>' +
        '</div>' +
        '<div class="toolbar-group">' +
          '<button class="btn ' + (sub === "match" ? "btn-danger" : "") + '" id="gm-tab-match">⚡ 60秒闪电消消乐</button>' +
          '<button class="btn ' + (sub === "sniper" ? "btn-primary" : "") + '" id="gm-tab-sniper">🎯 助词/接续神枪手</button>' +
          '<button class="btn ' + (sub === "mnemonics" ? "btn-success" : "") + '" id="gm-tab-mn">😂 24张脑洞谐音卡</button>' +
        '</div>' +
      '</div>' +
      bannerHtml +
      bodyHtml
    );
  }

  function bindGamesEvents() {
    var tm = document.getElementById("gm-tab-match");
    var ts = document.getElementById("gm-tab-sniper");
    var tmn = document.getElementById("gm-tab-mn");
    if (tm) tm.addEventListener("click", function () { ui.gameSubTab = "match"; render(); });
    if (ts) ts.addEventListener("click", function () { stopMatchTimer(); ui.matchRunning = false; ui.gameSubTab = "sniper"; render(); });
    if (tmn) tmn.addEventListener("click", function () { stopMatchTimer(); ui.matchRunning = false; ui.gameSubTab = "mnemonics"; render(); });

    // 番茄钟事件
    var pomoToggle = document.getElementById("btn-pomo-toggle");
    if (pomoToggle) {
      pomoToggle.addEventListener("click", function () {
        if (ui.pomoRunning) {
          stopPomoTimer();
        } else {
          ui.pomoRunning = true;
          ui.pomoTimerId = setInterval(function () {
            if (!ui.pomoRunning) return;
            ui.pomoLeft--;
            var ck = document.getElementById("pomo-clock");
            if (ck) ck.textContent = formatTime(Math.max(0, ui.pomoLeft));
            if (ui.pomoLeft <= 0) {
              stopPomoTimer();
              ui.pomoLeft = ui.pomoMins * 60;
              awardXp(25, "🍅 专注番茄冲刺完成！奖励 +25 XP，起来喝口水休息 3 分钟吧！");
              if (ui.activeTab === "games") render();
            }
          }, 1000);
        }
        render();
      });
    }
    var pomoReset = document.getElementById("btn-pomo-reset");
    if (pomoReset) {
      pomoReset.addEventListener("click", function () {
        stopPomoTimer();
        ui.pomoLeft = ui.pomoMins * 60;
        render();
      });
    }
    document.querySelectorAll(".js-pomo-min").forEach(function (b) {
      b.addEventListener("click", function () {
        stopPomoTimer();
        ui.pomoMins = Number(b.getAttribute("data-min"));
        ui.pomoLeft = ui.pomoMins * 60;
        render();
      });
    });

    // 消消乐事件
    document.querySelectorAll(".js-match-pool").forEach(function (b) {
      b.addEventListener("click", function () {
        stopMatchTimer();
        ui.matchRunning = false;
        ui.matchFinished = false;
        ui.matchPool = b.getAttribute("data-pool");
        render();
      });
    });
    var mStart = document.getElementById("btn-match-start");
    if (mStart) mStart.addEventListener("click", startMatchBlitz);
    var mStop = document.getElementById("btn-match-stop");
    if (mStop) mStop.addEventListener("click", finishMatchBlitz);
    var mKana = document.getElementById("btn-match-kana");
    if (mKana) mKana.addEventListener("click", function () { ui.matchShowKana = !ui.matchShowKana; render(); });
    var gotoSn = document.getElementById("btn-goto-sniper");
    if (gotoSn) gotoSn.addEventListener("click", function () { ui.gameSubTab = "sniper"; render(); });

    function tryCheckMatch() {
      if (ui.matchSelLeft === null || ui.matchSelRight === null) return;
      var lIdx = ui.matchSelLeft;
      var rOrig = ui.matchRightOrder[ui.matchSelRight];
      if (lIdx === rOrig) {
        var matchedItem = ui.matchPairs[lIdx];
        ui.matchMatchedIds[matchedItem.id] = true;
        ui.matchCombo++;
        if (ui.matchCombo > ui.matchMaxCombo) ui.matchMaxCombo = ui.matchCombo;
        ui.matchCleared++;
        ui.matchScore += 10 + ui.matchCombo * 2;
        ui.matchSelLeft = null;
        ui.matchSelRight = null;
        speakJa(matchedItem.jp);
        if (Object.keys(ui.matchMatchedIds).length >= ui.matchPairs.length) {
          dealMatchBoard();
        }
        render();
      } else {
        ui.matchCombo = 0;
        var lBtn = document.querySelector('.js-match-left[data-lidx="' + lIdx + '"]');
        var rBtn = document.querySelector('.js-match-right[data-rpos="' + ui.matchSelRight + '"]');
        if (lBtn) lBtn.classList.add("wrong-flash");
        if (rBtn) rBtn.classList.add("wrong-flash");
        ui.matchSelLeft = null;
        ui.matchSelRight = null;
        setTimeout(function () { if (ui.activeTab === "games" && ui.matchRunning) render(); }, 340);
      }
    }

    document.querySelectorAll(".js-match-left").forEach(function (b) {
      b.addEventListener("click", function () {
        ui.matchSelLeft = Number(b.getAttribute("data-lidx"));
        if (ui.matchSelRight !== null) tryCheckMatch();
        else render();
      });
    });
    document.querySelectorAll(".js-match-right").forEach(function (b) {
      b.addEventListener("click", function () {
        ui.matchSelRight = Number(b.getAttribute("data-rpos"));
        if (ui.matchSelLeft !== null) tryCheckMatch();
        else render();
      });
    });

    // 神枪手事件
    var snStart = document.getElementById("btn-sniper-start");
    if (snStart) snStart.addEventListener("click", startSniperGame);

    document.querySelectorAll(".js-sniper-opt").forEach(function (b) {
      b.addEventListener("click", function () {
        if (ui.sniperFeedback) return;
        var oi = Number(b.getAttribute("data-oi"));
        var cur = ui.sniperQueue[ui.sniperIdx];
        var ok = oi === cur.answer;
        if (ok) {
          ui.sniperStreak++;
          if (ui.sniperStreak > (state.sniperBestStreak || 0)) {
            state.sniperBestStreak = ui.sniperStreak;
          }
          awardXp(4);
        } else {
          ui.sniperHearts--;
          saveState();
        }
        ui.sniperFeedback = { ok: ok, note: cur.note, picked: oi };
        render();
      });
    });

    var snNext = document.getElementById("btn-sniper-next");
    if (snNext) {
      snNext.addEventListener("click", function () {
        if (ui.sniperHearts <= 0 || ui.sniperIdx >= ui.sniperQueue.length - 1) {
          ui.sniperRunning = false;
          ui.sniperOver = true;
          if (ui.sniperHearts > 0) awardXp(30, "🏆 36靶大满贯！奖励 +30 XP");
        } else {
          ui.sniperIdx++;
          ui.sniperFeedback = null;
        }
        render();
      });
    }

    // 谐音卡打卡 & 朗读
    document.querySelectorAll(".js-mn-toggle").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-id");
        state.mnemonicDone = state.mnemonicDone || {};
        if (state.mnemonicDone[id]) {
          delete state.mnemonicDone[id];
          saveState();
        } else {
          state.mnemonicDone[id] = true;
          awardXpOnce("mn-" + id, 5, "😂 脑洞记忆打卡成功！+5 XP");
        }
        render();
      });
    });

    document.querySelectorAll(".js-tts").forEach(function (b) {
      b.addEventListener("click", function () {
        speakJa(b.getAttribute("data-text"), state.ttsRate);
      });
    });
  }

  // ============================================================================
  // VIEW 3: 8 大易混辨析专题卡（每张卡带口诀 + 避坑 + 即时迷你自测）
  // ============================================================================
  function renderConfusables() {
    var cardsHtml = DATA.CONFUSABLES.map(function (c, idx) {
      var badgeClass = c.badgeType === "danger" ? "badge-danger" : c.badgeType === "warn" ? "badge-warn" : "badge-info";
      var rowsHtml = c.rows.map(function (r) {
        return (
          '<tr>' +
            '<td>' + escapeHtml(r.item) + '</td>' +
            '<td>' + escapeHtml(r.core) + '</td>' +
            '<td>' + escapeHtml(r.cue) + '</td>' +
            '<td>' + escapeHtml(r.ex) + ' <button class="tts-btn js-tts" style="padding:2px 6px;font-size:11px;" data-text="' + escapeHtml(r.ex) + '">🔊</button></td>' +
          '</tr>'
        );
      }).join("");

      var answered = ui.confAnswered[idx];
      var hasAns = answered !== undefined;
      var optsHtml = c.miniQuiz.options.map(function (opt, oi) {
        var cls = "";
        if (hasAns) {
          if (oi === c.miniQuiz.answer) cls = "correct";
          else if (oi === answered) cls = "wrong";
        }
        return '<button type="button" class="mini-opt-btn js-mini-opt ' + cls + '" data-cidx="' + idx + '" data-oidx="' + oi + '"' + (hasAns ? " disabled" : "") + '>' + String.fromCharCode(65 + oi) + '. ' + escapeHtml(opt) + '</button>';
      }).join("");

      var expStyle = hasAns
        ? 'display:block;border-left-color:' + (answered === c.miniQuiz.answer ? 'var(--accent-green)' : 'var(--accent-red)') + ';'
        : 'display:none;';
      var expContent = hasAns
        ? (answered === c.miniQuiz.answer ? "<strong>✅ 秒杀正确！</strong> " : "<strong>❌ 差点踩坑！</strong> ") + escapeHtml(c.miniQuiz.explain)
        : "";

      return (
        '<section class="conf-card" id="' + c.id + '">' +
          '<div class="conf-header">' +
            '<div>' +
              '<span class="badge ' + badgeClass + '">' + escapeHtml(c.badge) + '</span>' +
              '<h3 class="conf-title">' + escapeHtml(c.title) + '</h3>' +
              '<p class="section-desc">' + escapeHtml(c.subtitle) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="conf-mantra">⚡ ' + escapeHtml(c.mantra) + '</div>' +
          '<div class="data-table-wrap">' +
            '<table class="data-table">' +
              '<thead><tr><th>项目</th><th>核心区别</th><th>秒判信号 / 典型搭配</th><th>真题级例句</th></tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
          '<div class="trap-box">🚨 ' + escapeHtml(c.trap) + '</div>' +
          '<div class="mini-quiz-box">' +
            '<div class="badge badge-info mb-12">⚡ 10秒即时秒测' + (hasAns ? "（已作答锁定）" : "") + '</div>' +
            '<p class="mini-quiz-q">' + escapeHtml(c.miniQuiz.q) + '</p>' +
            '<div class="mini-options">' + optsHtml + '</div>' +
            '<div class="mini-explain" id="mini-exp-' + idx + '" style="' + expStyle + '">' + expContent + '</div>' +
          '</div>' +
        '</section>'
      );
    }).join("");

    return (
      '<div class="section-header">' +
        '<div>' +
          '<h2 class="section-title">⚖️ N2 保过 ' + DATA.CONFUSABLES.length + ' 大易混辨析 &amp; 抖音名师急救专题卡</h2>' +
          '<p class="section-desc">收录你的高频失分弱项 ＋ 抖音【西瓜日语邓老师】考前急救文法辨析 ＋【卡酷kaku】疑难固定搭配，每张卡配秒分口诀 + 锁定自测</p>' +
        '</div>' +
      '</div>' +
      cardsHtml
    );
  }

  function bindConfusablesEvents() {
    document.querySelectorAll(".js-tts").forEach(function (btn) {
      btn.addEventListener("click", function () {
        speakJa(btn.getAttribute("data-text"));
      });
    });

    document.querySelectorAll(".js-mini-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cidx = Number(btn.getAttribute("data-cidx"));
        if (ui.confAnswered[cidx] !== undefined) return;
        var oidx = Number(btn.getAttribute("data-oidx"));
        ui.confAnswered[cidx] = oidx;
        var mq = DATA.CONFUSABLES[cidx].miniQuiz;
        var siblings = btn.parentNode.querySelectorAll(".js-mini-opt");
        siblings.forEach(function (s, si) {
          s.disabled = true;
          s.classList.remove("correct", "wrong");
          if (si === mq.answer) s.classList.add("correct");
          else if (si === oidx) s.classList.add("wrong");
        });
        var expEl = document.getElementById("mini-exp-" + cidx);
        if (expEl) {
          var isOk = oidx === mq.answer;
          expEl.style.display = "block";
          expEl.style.borderLeftColor = isOk ? "var(--accent-green)" : "var(--accent-red)";
          expEl.innerHTML = (isOk ? "<strong>✅ 秒杀正确！</strong> " : "<strong>❌ 差点踩坑！</strong> ") + escapeHtml(mq.explain);
          if (isOk) awardXpOnce("conf-" + cidx, 3);
        }
      });
    });
  }

  // ============================================================================
  // VIEW 4: 刷题抢分实战 & ★星号句子排序可视化特训 & 语音听解
  // ============================================================================
  function shuffleCopy(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function buildQuizListForMode(mode) {
    if (mode === "wrongbook") {
      return state.wrongIds.map(getQuizById).filter(Boolean);
    }
    if (mode === "mock20") {
      return shuffleCopy(DATA.QUIZZES).slice(0, 20);
    }
    return DATA.QUIZZES.filter(function (q) { return q.cat === mode; });
  }

  function initQuizListOnly(mode) {
    ui.quizMode = mode;
    ui.quizList = buildQuizListForMode(mode);
    ui.quizIndex = 0;
    ui.quizAnswered = false;
    ui.quizSelectedOpt = null;
    ui.quizStarSlots = [null, null, null, null];
    ui.quizScore = 0;
    ui.quizSessionWrongs = [];
    ui.quizShowScript = false;
    ui.quizFinished = false;
    ui.quizSeconds = 0;
  }

  function startQuizSession(mode) {
    stopQuizTimer();
    ui.activeTab = "quiz";
    initQuizListOnly(mode);
    if (ui.quizList.length > 0) {
      startQuizTimer();
    }
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startQuizTimer() {
    stopQuizTimer();
    ui.quizTimerId = setInterval(function () {
      if (ui.activeTab !== "quiz" || ui.quizFinished) return;
      ui.quizSeconds++;
      var el = document.getElementById("quiz-timer-val");
      if (el) el.textContent = formatTime(ui.quizSeconds);
    }, 1000);
  }

  function stopQuizTimer() {
    if (ui.quizTimerId) {
      clearInterval(ui.quizTimerId);
      ui.quizTimerId = null;
    }
  }

  function formatTime(sec) {
    var mm = String(Math.floor(sec / 60)).padStart(2, "0");
    var ss = String(sec % 60).padStart(2, "0");
    return mm + ":" + ss;
  }

  function recordQuizAttempt(q, isCorrect) {
    if (!state.quizHistory[q.id]) {
      state.quizHistory[q.id] = { correct: 0, wrong: 0, lastAt: Date.now() };
    }
    if (isCorrect) {
      state.quizHistory[q.id].correct++;
      ui.quizScore++;
      awardXpOnce("quiz-" + q.id, 5);
    } else {
      state.quizHistory[q.id].wrong++;
      if (ui.quizSessionWrongs.indexOf(q.id) === -1) ui.quizSessionWrongs.push(q.id);
      if (state.wrongIds.indexOf(q.id) === -1) {
        state.wrongIds.unshift(q.id);
        showToast("已自动收录进「错题红黑榜」");
      }
    }
    state.quizHistory[q.id].lastAt = Date.now();
    saveState();
  }

  function renderQuiz() {
    var counts = {
      history: DATA.QUIZZES.filter(function (q) { return q.cat === "history"; }).length,
      cram: DATA.QUIZZES.filter(function (q) { return q.cat === "cram"; }).length,
      grammar: DATA.QUIZZES.filter(function (q) { return q.cat === "grammar"; }).length,
      bluebook: DATA.QUIZZES.filter(function (q) { return q.cat === "bluebook"; }).length,
      star: DATA.QUIZZES.filter(function (q) { return q.cat === "star"; }).length,
      vocab: DATA.QUIZZES.filter(function (q) { return q.cat === "vocab"; }).length,
      reading: DATA.QUIZZES.filter(function (q) { return q.cat === "reading"; }).length,
      listening: DATA.QUIZZES.filter(function (q) { return q.cat === "listening"; }).length,
      wrongbook: state.wrongIds.length
    };

    var modes = [
      { id: "cram", title: "🔥 西瓜＆卡酷急救文法", sub: counts.cram + " 题 · 辨析＋疑难固定搭配" },
      { id: "history", title: "🚨 历史错题回炉", sub: counts.history + " 题 · 你的真实失分点" },
      { id: "bluebook", title: "📘 蓝宝书语法秒杀", sub: counts.bluebook + " 题 · 100条核心句型" },
      { id: "grammar", title: "🎯 助词与核心句型", sub: counts.grammar + " 题 · 含助词第2轮" },
      { id: "star", title: "⭐ ★星号排序特训", sub: counts.star + " 题 · 可视化拼句" },
      { id: "vocab", title: "🔤 词汇读音与搭配", sub: counts.vocab + " 题 · 高频易错词" },
      { id: "reading", title: "📄 阅读与信息检索", sub: counts.reading + " 题 · 含白送分检索" },
      { id: "listening", title: "🎧 听力语音实战", sub: counts.listening + " 题 · 真人感日语朗读" },
      { id: "wrongbook", title: "📕 错题本二刷", sub: counts.wrongbook + " 题待清零" },
      { id: "mock20", title: "🎲 随机20题混合考", sub: "全板块综合抢分" }
    ];

    var modeCardsHtml = modes.map(function (md) {
      return (
        '<button class="mode-card ' + (ui.quizMode === md.id ? "active" : "") + '" data-mode="' + md.id + '">' +
          '<div class="mode-card-title">' + md.title + '</div>' +
          '<div class="mode-card-sub">' + md.sub + '</div>' +
        '</button>'
      );
    }).join("");

    var arenaHtml = "";

    if (!ui.quizList.length) {
      arenaHtml =
        '<div class="quiz-arena" style="text-align:center;padding:36px 20px;">' +
          '<h3>🎉 错题本目前已经清零啦！</h3>' +
          '<p class="section-desc">太稳了！请选择上方任意专题继续保持做题手感，或点击「随机20题混合考」检验实力。</p>' +
          '<button class="btn btn-primary mt-12 js-start-mode" data-mode="mock20">🎲 开启随机20题混合考</button>' +
        '</div>';
    } else if (ui.quizFinished) {
      var total = ui.quizList.length;
      var pct = Math.round((ui.quizScore / total) * 100);
      var advice = pct >= 80
        ? "稳妥过线水准！这一板块已具备 90 分保过硬实力，可以把精力投向更弱的模块。"
        : pct >= 60
        ? "基本接近安全线！重点把本轮错题立刻二刷一遍，把正确率拉到 80% 以上就非常稳。"
        : "发现高价值提分点！别焦虑，考前暴露出来的错题都是考场白捡的分，立刻重刷本轮错题！";

      arenaHtml =
        '<div class="quiz-arena">' +
          '<div style="text-align:center;padding:12px 0 20px;">' +
            '<span class="badge ' + (pct >= 80 ? "badge-success" : pct >= 60 ? "badge-warn" : "badge-danger") + '">本轮实战完成</span>' +
            '<h2 style="font-size:34px;margin:10px 0 4px;color:var(--ink-primary);">' + ui.quizScore + ' / ' + total + ' <span style="font-size:20px;color:var(--accent-green);">(' + pct + '%)</span></h2>' +
            '<p class="section-desc">总用时：' + formatTime(ui.quizSeconds) + ' ｜ 本轮新增/保留错题：' + ui.quizSessionWrongs.length + ' 题</p>' +
            '<p style="max-width:560px;margin:12px auto;font-size:14px;color:var(--ink-body);">' + advice + '</p>' +
            '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">' +
              (ui.quizSessionWrongs.length ? '<button class="btn btn-danger" id="btn-retry-wrongs">🔥 立刻重刷本轮 ' + ui.quizSessionWrongs.length + ' 道错题</button>' : '') +
              '<button class="btn btn-primary" id="btn-restart-mode">↻ 再刷一遍本专题</button>' +
              '<button class="btn js-start-mode" data-mode="mock20">🎲 来一组随机20题</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    } else {
      var q = ui.quizList[ui.quizIndex];
      var inWrongBook = state.wrongIds.indexOf(q.id) !== -1;
      var progPct = Math.round(((ui.quizIndex + (ui.quizAnswered ? 1 : 0)) / ui.quizList.length) * 100);

      var passageHtml = q.passage ? '<div class="quiz-passage">' + escapeHtml(q.passage) + '</div>' : "";

      var audioHtml = "";
      if (q.audioText) {
        audioHtml =
          '<div class="quiz-audio-panel">' +
            '<div class="audio-controls">' +
              '<button class="btn btn-primary" id="btn-play-audio">🔊 播放日语原音</button>' +
              '<select id="tts-rate-sel" class="search-input" style="min-width:118px;padding:6px 8px;">' +
                '<option value="0.8"' + (state.ttsRate === 0.8 ? " selected" : "") + '>0.8x 慢速精听</option>' +
                '<option value="0.95"' + (state.ttsRate === 0.95 ? " selected" : "") + '>0.95x 考场原速</option>' +
                '<option value="1.15"' + (state.ttsRate === 1.15 ? " selected" : "") + '>1.15x 提速挑战</option>' +
              '</select>' +
              '<button class="btn btn-sm" id="btn-toggle-script">' + (ui.quizShowScript || ui.quizAnswered ? "🙈 隐藏原文" : "👁️ 偷看听力原文") + '</button>' +
            '</div>' +
            ((ui.quizShowScript || ui.quizAnswered)
              ? '<div class="audio-script-box"><strong>🎧 听力原文：</strong><br/>' + escapeHtml(q.audioText) + '</div>'
              : '<div class="section-desc mt-12">💡 建议先点「播放日语原音」盲听选答案，答完后会自动展开原文与套路解析！</div>') +
          '</div>';
      }

      var interactionHtml = "";
      if (q.cat === "star") {
        // 可视化 4 槽位拼句交互 + 支持直接选★
        var slotsHtml = [0, 1, 2, 3].map(function (si) {
          var partIdx = ui.quizStarSlots[si];
          var filled = partIdx !== null;
          var label = filled ? escapeHtml(q.parts[partIdx]) : (si === 2 ? "★ 第3格" : "第" + (si + 1) + "格");
          return (
            '<button type="button" class="star-slot ' + (si === 2 ? "is-star" : "") + ' ' + (filled ? "filled" : "") + '" data-slot="' + si + '"' + (ui.quizAnswered ? " disabled" : "") + '>' +
              (filled ? label : '<span class="star-slot-placeholder">' + label + '</span>') +
            '</button>'
          );
        }).join("");

        var poolHtml = q.parts.map(function (p, pi) {
          var used = ui.quizStarSlots.indexOf(pi) !== -1;
          return (
            '<button type="button" class="star-chip" data-part="' + pi + '"' + (used || ui.quizAnswered ? " disabled" : "") + '>' +
              '<span class="badge badge-neutral">' + String.fromCharCode(65 + pi) + '</span> ' + escapeHtml(p) +
            '</button>'
          );
        }).join("");

        var allFilled = ui.quizStarSlots.every(function (v) { return v !== null; });

        interactionHtml =
          '<div class="star-sentence-box">' +
            escapeHtml(q.prefix) +
            '<span class="star-slots">' + slotsHtml + '</span>' +
            escapeHtml(q.suffix) +
          '</div>' +
          '<p class="section-desc mb-12">👆 依次点击下方 4 个片段拼成完整句子（点已填入的格子可退回重排），系统自动检查<strong>第 3 格（★）</strong>及完整语序！</p>' +
          '<div class="star-pool">' + poolHtml + '</div>' +
          (!ui.quizAnswered
            ? '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
                '<button class="btn btn-primary" id="btn-submit-star"' + (allFilled ? "" : " disabled") + '>✓ 确认提交排序</button>' +
                '<button class="btn" id="btn-clear-star">↺ 清空重排</button>' +
              '</div>'
            : '');
      } else {
        interactionHtml =
          '<div class="quiz-options-list">' +
            q.options.map(function (opt, oi) {
              var cls = "";
              if (ui.quizAnswered) {
                if (oi === q.answer) cls = "correct";
                else if (oi === ui.quizSelectedOpt) cls = "wrong";
              }
              return (
                '<button class="quiz-opt ' + cls + '" data-opt="' + oi + '"' + (ui.quizAnswered ? " disabled" : "") + '>' +
                  '<span class="quiz-opt-letter">' + String.fromCharCode(65 + oi) + '</span>' +
                  '<span>' + escapeHtml(opt) + '</span>' +
                '</button>'
              );
            }).join("") +
          '</div>';
      }

      var feedbackHtml = "";
      if (ui.quizAnswered) {
        var isRight = q.cat === "star"
          ? (ui.quizStarSlots[2] === q.answer && ui.quizStarSlots.join(",") === q.order.join(","))
          : (ui.quizSelectedOpt === q.answer);
        var starPartial = q.cat === "star" && !isRight && ui.quizStarSlots[2] === q.answer;
        var correctLabel = String.fromCharCode(65 + q.answer) + ". " + q.options[q.answer];

        feedbackHtml =
          '<div class="quiz-feedback ' + (isRight ? "ok" : "err") + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<strong>' +
                (isRight ? "✅ 回答正确！" : starPartial ? "⚠️ 你蒙对了 ★ 位置，但完整语序有误！" : "❌ 答错了！正确答案：" + escapeHtml(correctLabel)) +
              '</strong>' +
              (inWrongBook && isRight
                ? '<button class="btn btn-sm btn-success" id="btn-remove-wrong">✓ 已吃透，移出错题本</button>'
                : '') +
            '</div>' +
            '<div>💡 <strong>保过精讲：</strong>' + escapeHtml(q.explain) + '</div>' +
          '</div>';
      }

      arenaHtml =
        '<div class="quiz-arena">' +
          '<div class="quiz-top-bar">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="badge badge-info">第 ' + (ui.quizIndex + 1) + ' / ' + ui.quizList.length + ' 题</span>' +
              '<span class="badge badge-neutral">' + escapeHtml(q.tag) + '</span>' +
              (inWrongBook ? '<span class="badge badge-danger">错题本重点</span>' : '') +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:12px;font-size:13px;font-weight:700;color:var(--ink-muted);">' +
              '<span>⏱ <span id="quiz-timer-val">' + formatTime(ui.quizSeconds) + '</span></span>' +
              '<span>已对：' + ui.quizScore + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="progress-track mb-16"><div class="progress-fill indigo" style="width:' + progPct + '%"></div></div>' +
          passageHtml +
          audioHtml +
          (q.cat !== "star" ? '<h3 class="quiz-question-text">' + escapeHtml(q.prompt) + '</h3>' : '<h3 class="quiz-question-text" style="font-size:15.5px;margin-bottom:10px;">⭐ 句子排序题（把 4 个片段排成自然日语，并锁定第 3 位 ★）：</h3>') +
          interactionHtml +
          feedbackHtml +
          '<div class="quiz-nav-foot">' +
            '<button class="btn btn-sm" id="btn-tts-q">🔊 朗读题目</button>' +
            (ui.quizAnswered
              ? '<button class="btn btn-primary" id="btn-next-q">' + (ui.quizIndex < ui.quizList.length - 1 ? "下一题 →" : "查看本轮成绩单 →") + '</button>'
              : '<span class="section-desc" style="margin:0;">选出答案后立刻显示保过精讲</span>') +
          '</div>' +
        '</div>';
    }

    return (
      '<div class="section-header">' +
        '<div>' +
          '<h2 class="section-title">⚔️ 刷题抢分实战 &amp; ★星号排序特训</h2>' +
          '<p class="section-desc">共内置 ' + DATA.QUIZZES.length + ' 道严格核对的 N2 专项精选题（含 12 道个人历史错题、20 道蓝宝书语法秒杀、助词第2轮、★可视化拼句与语音听解），答错自动入错题本</p>' +
        '</div>' +
      '</div>' +
      '<div class="quiz-mode-grid">' + modeCardsHtml + '</div>' +
      arenaHtml
    );
  }

  function bindQuizEvents() {
    document.querySelectorAll(".mode-card, .js-start-mode").forEach(function (btn) {
      btn.addEventListener("click", function () {
        startQuizSession(btn.getAttribute("data-mode"));
      });
    });

    if (ui.quizFinished) {
      var retryW = document.getElementById("btn-retry-wrongs");
      if (retryW) {
        retryW.addEventListener("click", function () {
          var ids = ui.quizSessionWrongs.slice();
          ui.quizList = ids.map(getQuizById).filter(Boolean);
          ui.quizIndex = 0;
          ui.quizAnswered = false;
          ui.quizSelectedOpt = null;
          ui.quizStarSlots = [null, null, null, null];
          ui.quizScore = 0;
          ui.quizSessionWrongs = [];
          ui.quizFinished = false;
          ui.quizSeconds = 0;
          startQuizTimer();
          render();
        });
      }
      var restartB = document.getElementById("btn-restart-mode");
      if (restartB) {
        restartB.addEventListener("click", function () {
          startQuizSession(ui.quizMode);
        });
      }
      return;
    }

    if (!ui.quizList.length) return;
    var q = ui.quizList[ui.quizIndex];

    // 普通选择题点击
    document.querySelectorAll(".quiz-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (ui.quizAnswered) return;
        var idx = Number(btn.getAttribute("data-opt"));
        ui.quizSelectedOpt = idx;
        ui.quizAnswered = true;
        recordQuizAttempt(q, idx === q.answer);
        render();
      });
    });

    // ★排序题点击片段
    document.querySelectorAll(".star-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (ui.quizAnswered) return;
        var pi = Number(btn.getAttribute("data-part"));
        var emptySlot = ui.quizStarSlots.indexOf(null);
        if (emptySlot !== -1) {
          ui.quizStarSlots[emptySlot] = pi;
          render();
        }
      });
    });

    // ★排序题点击槽位撤回
    document.querySelectorAll(".star-slot").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (ui.quizAnswered) return;
        var si = Number(btn.getAttribute("data-slot"));
        if (ui.quizStarSlots[si] !== null) {
          ui.quizStarSlots[si] = null;
          render();
        }
      });
    });

    var clearStar = document.getElementById("btn-clear-star");
    if (clearStar) {
      clearStar.addEventListener("click", function () {
        ui.quizStarSlots = [null, null, null, null];
        render();
      });
    }

    var submitStar = document.getElementById("btn-submit-star");
    if (submitStar) {
      submitStar.addEventListener("click", function () {
        if (ui.quizAnswered) return;
        ui.quizAnswered = true;
        var isExact = ui.quizStarSlots.join(",") === q.order.join(",");
        recordQuizAttempt(q, isExact);
        render();
      });
    }

    // 音频控制
    var playBtn = document.getElementById("btn-play-audio");
    if (playBtn && q.audioText) {
      playBtn.addEventListener("click", function () {
        speakJa(q.audioText, state.ttsRate);
      });
    }
    var rateSel = document.getElementById("tts-rate-sel");
    if (rateSel) {
      rateSel.addEventListener("change", function () {
        state.ttsRate = Number(rateSel.value);
        saveState();
        showToast("朗读语速已切换为 " + state.ttsRate + "x");
      });
    }
    var toggleScript = document.getElementById("btn-toggle-script");
    if (toggleScript) {
      toggleScript.addEventListener("click", function () {
        ui.quizShowScript = !ui.quizShowScript;
        render();
      });
    }

    // 朗读题目
    var ttsQ = document.getElementById("btn-tts-q");
    if (ttsQ) {
      ttsQ.addEventListener("click", function () {
        if (q.audioText) speakJa(q.audioText, state.ttsRate);
        else if (q.cat === "star") {
          var full = q.prefix + q.order.map(function (i) { return q.parts[i]; }).join("") + q.suffix;
          speakJa(ui.quizAnswered ? full : q.prefix + "、" + q.suffix);
        } else {
          speakJa(q.prompt.replace(/（　）/g, "、"));
        }
      });
    }

    // 移出错题本
    var remWrong = document.getElementById("btn-remove-wrong");
    if (remWrong) {
      remWrong.addEventListener("click", function () {
        state.wrongIds = state.wrongIds.filter(function (id) { return id !== q.id; });
        saveState();
        showToast("✅ 已从错题本移出，干得漂亮！");
        render();
      });
    }

    // 下一题
    var nextBtn = document.getElementById("btn-next-q");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (ui.quizIndex < ui.quizList.length - 1) {
          ui.quizIndex++;
          ui.quizAnswered = false;
          ui.quizSelectedOpt = null;
          ui.quizStarSlots = [null, null, null, null];
          ui.quizShowScript = false;
          render();
        } else {
          ui.quizFinished = true;
          stopQuizTimer();
          render();
        }
      });
    }
  }

  // ============================================================================
  // VIEW 4B: JLPT N2 全真套卷模考（2套完整14大题型+聴解1-5 + 答题卡 + 180分估分判合格）
  // ============================================================================
  function getActiveExam() {
    if (!ui.examActiveId || !DATA.EXAMS) return null;
    return DATA.EXAMS.find(function (ex) { return ex.id === ui.examActiveId; }) || null;
  }

  function getExamQuestionsForScope(exam, scope) {
    if (!exam) return [];
    if (scope === "all") return exam.questions;
    return exam.questions.filter(function (q) { return q.sec === scope; });
  }

  function startExamTimer() {
    stopExamTimer();
    ui.examTimerId = setInterval(function () {
      if (ui.activeTab !== "exams" || !ui.examActiveId || ui.examSubmitted) return;
      ui.examSeconds++;
      var el = document.getElementById("exam-timer-val");
      if (el) el.textContent = formatTime(ui.examSeconds);
    }, 1000);
  }

  function stopExamTimer() {
    if (ui.examTimerId) {
      clearInterval(ui.examTimerId);
      ui.examTimerId = null;
    }
  }

  function startExamPaper(examId, scope) {
    stopExamTimer();
    ui.activeTab = "exams";
    ui.examActiveId = examId;
    ui.examScope = scope || "all";
    ui.examAnswers = {};
    ui.examSubmitted = false;
    ui.examResult = null;
    ui.examShowOnlyWrong = false;
    ui.examScriptShown = {};
    ui.examSeconds = 0;
    startExamTimer();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function gradeActiveExam() {
    var exam = getActiveExam();
    if (!exam) return;
    stopExamTimer();
    var qList = getExamQuestionsForScope(exam, ui.examScope);

    var stats = {
      lang: { correct: 0, total: 0, score: 0 },
      read: { correct: 0, total: 0, score: 0 },
      listen: { correct: 0, total: 0, score: 0 }
    };
    var totalCorrect = 0;

    qList.forEach(function (q) {
      var s = stats[q.sec];
      if (s) s.total++;
      var picked = ui.examAnswers[q.id];
      if (picked === q.answer) {
        totalCorrect++;
        if (s) s.correct++;
      }
    });

    ["lang", "read", "listen"].forEach(function (k) {
      stats[k].score = stats[k].total > 0 ? Math.round((stats[k].correct / stats[k].total) * 60) : null;
    });

    var totalScore = null;
    var passed = false;
    var failReasons = [];

    if (ui.examScope === "all") {
      totalScore = (stats.lang.score || 0) + (stats.read.score || 0) + (stats.listen.score || 0);
      if (totalScore < 90) failReasons.push("总分估分 " + totalScore + "/180（需 ≥ 90 分）");
      if (stats.lang.score < 19) failReasons.push("言語知識估分 " + stats.lang.score + "/60（低于 19 分红线）");
      if (stats.read.score < 19) failReasons.push("読解估分 " + stats.read.score + "/60（低于 19 分红线）");
      if (stats.listen.score < 19) failReasons.push("聴解估分 " + stats.listen.score + "/60（低于 19 分红线）");
      passed = failReasons.length === 0;
    } else {
      var sc = stats[ui.examScope].score || 0;
      totalScore = sc;
      passed = sc >= 19;
      if (!passed) failReasons.push("该单项估分 " + sc + "/60（低于 19 分单科及格线）");
    }

    var scopeName = { all: "全卷三科", lang: "言語知識", read: "読解", listen: "聴解" }[ui.examScope];
    var record = {
      id: "rec-" + Date.now(),
      examId: exam.id,
      title: exam.title,
      scope: ui.examScope,
      scopeName: scopeName,
      date: new Date().toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }),
      totalCorrect: totalCorrect,
      totalQuestions: qList.length,
      stats: stats,
      totalScore: totalScore,
      passed: passed,
      failReasons: failReasons,
      durationSec: ui.examSeconds
    };

    ui.examSubmitted = true;
    ui.examResult = record;
    state.examRecords = state.examRecords || [];
    state.examRecords.unshift(record);
    if (state.examRecords.length > 20) state.examRecords.length = 20;
    saveState();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderExams() {
    var exams = DATA.EXAMS || [];
    var official = DATA.OFFICIAL_RESOURCES || [];
    var activeExam = getActiveExam();

    // -------- 1. 试卷大厅视图 --------
    if (!activeExam) {
      var examCardsHtml = exams.map(function (ex) {
        var langCnt = ex.questions.filter(function (q) { return q.sec === "lang"; }).length;
        var readCnt = ex.questions.filter(function (q) { return q.sec === "read"; }).length;
        var listenCnt = ex.questions.filter(function (q) { return q.sec === "listen"; }).length;
        return (
          '<article class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">' +
            '<div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<span class="badge badge-danger">' + escapeHtml(ex.badge) + '</span>' +
                '<span class="badge badge-info">共 ' + ex.questions.length + ' 题 · 全14大题型 + 聴解1-5</span>' +
              '</div>' +
              '<h3 style="margin:4px 0;font-size:18px;color:var(--ink-primary);">' + escapeHtml(ex.title) + '</h3>' +
              '<p class="section-desc">' + escapeHtml(ex.subtitle) + '</p>' +
              '<div class="toolbar-group mt-12">' +
                '<span class="badge badge-neutral">📘 言語知識 ' + langCnt + ' 题（問題1〜9）</span>' +
                '<span class="badge badge-neutral">📄 読解 ' + readCnt + ' 题（問題10〜14）</span>' +
                '<span class="badge badge-neutral">🎧 聴解 ' + listenCnt + ' 题（問題1〜5）</span>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px dashed #ece6da;">' +
              '<button class="btn btn-primary js-start-exam" data-exam="' + ex.id + '" data-scope="all">📝 开始整卷全真模考（57题 · 自动估分判合格）</button>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button class="btn btn-sm js-start-exam" data-exam="' + ex.id + '" data-scope="lang">仅考 言語知識 (' + langCnt + ')</button>' +
                '<button class="btn btn-sm js-start-exam" data-exam="' + ex.id + '" data-scope="read">仅考 読解 (' + readCnt + ')</button>' +
                '<button class="btn btn-sm js-start-exam" data-exam="' + ex.id + '" data-scope="listen">仅考 聴解 (' + listenCnt + ')</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("");

      var officialHtml = official.map(function (o) {
        return (
          '<div class="official-link-card">' +
            '<div>' +
              '<strong style="color:var(--ink-primary);font-size:14.5px;">' + escapeHtml(o.title) + '</strong>' +
              '<div class="section-desc">' + escapeHtml(o.desc) + '</div>' +
            '</div>' +
            '<a class="btn btn-sm btn-primary" href="' + escapeHtml(o.url) + '" target="_blank" rel="noopener noreferrer">官网直达 ↗</a>' +
          '</div>'
        );
      }).join("");

      var records = state.examRecords || [];
      var recordsHtml = records.length
        ? '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>时间</th><th>试卷与范围</th><th>答对题数</th><th>言語/60</th><th>読解/60</th><th>聴解/60</th><th>估分与判定</th></tr></thead><tbody>' +
            records.map(function (r) {
              var sL = r.stats.lang.score !== null ? r.stats.lang.score : "—";
              var sR = r.stats.read.score !== null ? r.stats.read.score : "—";
              var sH = r.stats.listen.score !== null ? r.stats.listen.score : "—";
              var maxSc = r.scope === "all" ? 180 : 60;
              return (
                '<tr>' +
                  '<td>' + escapeHtml(r.date) + '</td>' +
                  '<td><strong>' + escapeHtml(r.title.split("·")[0]) + '</strong> · ' + escapeHtml(r.scopeName) + '</td>' +
                  '<td>' + r.totalCorrect + ' / ' + r.totalQuestions + '</td>' +
                  '<td>' + sL + '</td>' +
                  '<td>' + sR + '</td>' +
                  '<td>' + sH + '</td>' +
                  '<td><span class="badge ' + (r.passed ? "badge-success" : "badge-danger") + '">' + r.totalScore + '/' + maxSc + ' · ' + (r.passed ? "合格达标" : "未过线") + '</span></td>' +
                '</tr>'
              );
            }).join("") +
          '</tbody></table></div>'
        : '<p class="section-desc">还没有模考记录。考前最后 7 天建议至少完整做完这 2 套全真模拟卷，提前验证总分 ≥ 90 且三科均 ≥ 19！</p>';

      return (
        '<div class="section-header">' +
          '<div>' +
            '<h2 class="section-title">📜 JLPT N2 全真套卷模考中心（問題1〜14 ＋ 聴解1〜5）</h2>' +
            '<p class="section-desc">补齐官方 N2 全题型（含 語形成 / 言い換え類義 / 用法 / 文章の文法完形 / A·B双篇对比 / 情報検索 / 聴解1〜5），支持整卷交卷估分与 90 分合格判定</p>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2 mb-16">' + examCardsHtml + '</div>' +
        '<div class="card mb-16">' +
          '<h3 style="margin:0 0 8px;color:var(--ink-primary);">🏛️ JLPT 官方免费原版真题 / 样题直达入口（含官方 PDF 与原声 MP3）</h3>' +
          '<p class="section-desc mb-12">说明：JLPT 官方出于版权保护不公开每年考场纸质原卷，但官方免费公开了 2012 &amp; 2018 两套完整原卷级《公式問題集》与在线样题。建议「先刷本站 2 套全真卷自动估分」＋「去官网再刷 1 套原版 MP3 真题」！</p>' +
          officialHtml +
        '</div>' +
        '<div class="card">' +
          '<h3 style="margin:0 0 8px;color:var(--ink-primary);">📊 我的全真模考成绩档案（本地自动保存）</h3>' +
          recordsHtml +
        '</div>'
      );
    }

    // -------- 2. 考场作答 / 交卷批改视图 --------
    var qList = getExamQuestionsForScope(activeExam, ui.examScope);
    var answeredCount = qList.filter(function (q) { return ui.examAnswers[q.id] !== undefined; }).length;
    var scopeLabel = { all: "全卷三科（57题）", lang: "言語知識（問題1〜9）", read: "読解（問題10〜14）", listen: "聴解（問題1〜5）" }[ui.examScope];

    var sheetHtml = qList.map(function (q, idx) {
      var cls = "";
      if (ui.examSubmitted) {
        cls = ui.examAnswers[q.id] === q.answer ? "correct" : "wrong";
      } else if (ui.examAnswers[q.id] !== undefined) {
        cls = "answered";
      }
      return '<button type="button" class="sheet-num ' + cls + '" data-scroll-q="exam-q-' + q.id + '" data-sheet-id="' + q.id + '">' + (idx + 1) + '</button>';
    }).join("");

    var reportHtml = "";
    if (ui.examSubmitted && ui.examResult) {
      var r = ui.examResult;
      var maxTotal = r.scope === "all" ? 180 : 60;
      var secBoxes = [];
      if (r.stats.lang.total > 0) {
        secBoxes.push(
          '<div class="stat-card">' +
            '<div class="stat-label">📘 言語知識（及格线 ≥19）</div>' +
            '<div class="stat-value" style="color:' + (r.stats.lang.score >= 19 ? "var(--accent-green)" : "var(--accent-red)") + '">' + r.stats.lang.score + ' <small style="font-size:14px;color:var(--ink-muted)">/ 60</small></div>' +
            '<div class="section-desc">答对 ' + r.stats.lang.correct + ' / ' + r.stats.lang.total + ' 题</div>' +
          '</div>'
        );
      }
      if (r.stats.read.total > 0) {
        secBoxes.push(
          '<div class="stat-card">' +
            '<div class="stat-label">📄 読解（及格线 ≥19）</div>' +
            '<div class="stat-value" style="color:' + (r.stats.read.score >= 19 ? "var(--accent-green)" : "var(--accent-red)") + '">' + r.stats.read.score + ' <small style="font-size:14px;color:var(--ink-muted)">/ 60</small></div>' +
            '<div class="section-desc">答对 ' + r.stats.read.correct + ' / ' + r.stats.read.total + ' 题</div>' +
          '</div>'
        );
      }
      if (r.stats.listen.total > 0) {
        secBoxes.push(
          '<div class="stat-card">' +
            '<div class="stat-label">🎧 聴解（及格线 ≥19）</div>' +
            '<div class="stat-value" style="color:' + (r.stats.listen.score >= 19 ? "var(--accent-green)" : "var(--accent-red)") + '">' + r.stats.listen.score + ' <small style="font-size:14px;color:var(--ink-muted)">/ 60</small></div>' +
            '<div class="section-desc">答对 ' + r.stats.listen.correct + ' / ' + r.stats.listen.total + ' 题</div>' +
          '</div>'
        );
      }

      reportHtml =
        '<div class="exam-score-report ' + (r.passed ? "" : "failed") + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">' +
            '<div>' +
              '<span class="badge ' + (r.passed ? "badge-success" : "badge-danger") + '">' + (r.passed ? "🎉 模考判定：合格达标！" : "⚠️ 模考判定：暂未过线") + '</span>' +
              '<h2 style="margin:8px 0 4px;font-size:28px;color:var(--ink-primary);">估算得分：' + r.totalScore + ' / ' + maxTotal + ' 分 <small style="font-size:15px;font-weight:600;color:var(--ink-muted);">（答对 ' + r.totalCorrect + '/' + r.totalQuestions + ' 题 · 用时 ' + formatTime(r.durationSec) + '）</small></h2>' +
              (r.failReasons.length
                ? '<p style="margin:6px 0 0;color:var(--accent-red-dark);font-weight:700;font-size:13.5px;">未达标项：' + escapeHtml(r.failReasons.join("；")) + '</p>'
                : '<p style="margin:6px 0 0;color:var(--accent-green);font-weight:700;font-size:13.5px;">太稳了！已达到 90 分总分线与单科 ≥ 19 分红线，继续保持并吃透下面错题！</p>') +
              '<p class="section-desc">注：正式 JLPT 采用 IRT 尺度计分，此处按各科正确率等比估算 /60 参考分。</p>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button class="btn btn-sm ' + (ui.examShowOnlyWrong ? "btn-danger" : "") + '" id="btn-exam-only-wrong">' + (ui.examShowOnlyWrong ? "✓ 当前只看错题（点看全卷）" : "🔍 只看本卷错题") + '</button>' +
              '<button class="btn btn-sm btn-primary" id="btn-exam-retake">↻ 重考本卷</button>' +
              '<button class="btn btn-sm" id="btn-exam-back">← 返回试卷大厅</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-3 mt-16">' + secBoxes.join("") + '</div>' +
        '</div>';
    }

    var lastPart = "";
    var questionsHtml = qList.map(function (q, idx) {
      var picked = ui.examAnswers[q.id];
      var isRight = picked === q.answer;
      if (ui.examSubmitted && ui.examShowOnlyWrong && isRight) return "";

      var partBanner = "";
      if (q.part !== lastPart) {
        lastPart = q.part;
        partBanner = '<div class="exam-part-banner">📌 ' + escapeHtml(q.part) + '</div>';
      }

      var passageHtml = q.passage ? '<div class="quiz-passage">' + escapeHtml(q.passage) + '</div>' : "";
      var audioHtml = "";
      if (q.audioText) {
        var showScr = !!ui.examScriptShown[q.id] || ui.examSubmitted;
        audioHtml =
          '<div class="quiz-audio-panel">' +
            '<div class="audio-controls">' +
              '<button type="button" class="btn btn-sm btn-primary js-exam-tts" data-text="' + escapeHtml(q.audioText) + '">🔊 播放本题听力原音</button>' +
              '<button type="button" class="btn btn-sm js-exam-script" data-qid="' + q.id + '">' + (showScr ? "🙈 隐藏原文" : "👁️ 查看听力原文") + '</button>' +
            '</div>' +
            (showScr ? '<div class="audio-script-box"><strong>🎧 听力原文：</strong><br/>' + escapeHtml(q.audioText) + '</div>' : '') +
          '</div>';
      }

      var optsHtml = q.options.map(function (opt, oi) {
        var cls = "";
        if (ui.examSubmitted) {
          if (oi === q.answer) cls = "correct";
          else if (oi === picked) cls = "wrong";
        } else if (oi === picked) {
          cls = "correct"; // 考场选中态用边框高亮（下面加行内样式区分选中vs判对）
        }
        var selectedStyle = (!ui.examSubmitted && oi === picked)
          ? ' style="background:var(--bg-indigo-tint);border-color:var(--ink-primary);color:var(--ink-primary);"'
          : '';
        return (
          '<button type="button" class="quiz-opt js-exam-opt ' + (ui.examSubmitted ? cls : "") + '"' + selectedStyle + ' data-qid="' + q.id + '" data-oi="' + oi + '"' + (ui.examSubmitted ? " disabled" : "") + '>' +
            '<span class="quiz-opt-letter"' + (!ui.examSubmitted && oi === picked ? ' style="background:var(--ink-primary);color:#fff;"' : '') + '>' + String.fromCharCode(65 + oi) + '</span>' +
            '<span>' + escapeHtml(opt) + '</span>' +
          '</button>'
        );
      }).join("");

      var expHtml = "";
      if (ui.examSubmitted) {
        expHtml =
          '<div class="quiz-feedback ' + (isRight ? "ok" : "err") + '">' +
            '<strong>' + (isRight ? "✅ 答对！" : "❌ 答错（" + (picked === undefined ? "未作答" : "你选了 " + String.fromCharCode(65 + picked)) + "，正确答案：" + String.fromCharCode(65 + q.answer) + "）") + '</strong>' +
            '<div style="margin-top:4px;">💡 ' + escapeHtml(q.explain) + '</div>' +
          '</div>';
      }

      return (
        partBanner +
        '<div class="exam-q-card ' + (ui.examSubmitted ? (isRight ? "res-correct" : "res-wrong") : "") + '" id="exam-q-' + q.id + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
            '<span class="badge badge-info">第 ' + (idx + 1) + ' 题 · ' + escapeHtml(q.part) + '</span>' +
            (q.isStar ? '<span class="badge badge-warn">排好4段后选第3位 ★</span>' : '') +
          '</div>' +
          passageHtml +
          audioHtml +
          '<h4 class="quiz-question-text" style="font-size:16px;margin-bottom:12px;">' + escapeHtml(q.prompt) + '</h4>' +
          '<div class="quiz-options-list">' + optsHtml + '</div>' +
          expHtml +
        '</div>'
      );
    }).join("");

    return (
      '<div class="exam-bar">' +
        '<div>' +
          '<strong style="color:var(--ink-primary);font-size:15px;">' + escapeHtml(activeExam.title) + '</strong>' +
          '<div class="section-desc" style="margin:2px 0 0;">范围：' + scopeLabel + ' ｜ 已答 <strong id="exam-answered-cnt">' + answeredCount + '</strong> / ' + qList.length + ' 题 ｜ 用时 ⏱ <strong id="exam-timer-val">' + formatTime(ui.examSeconds) + '</strong></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          (!ui.examSubmitted ? '<button class="btn btn-danger" id="btn-submit-exam">📮 立即交卷并估算 N2 成绩</button>' : '') +
          '<button class="btn btn-sm" id="btn-exit-exam">← 退出返回大厅</button>' +
        '</div>' +
      '</div>' +
      reportHtml +
      '<div class="card mb-16">' +
        '<div style="font-size:13px;font-weight:800;color:var(--ink-primary);">📋 答题卡导航（点击题号秒跳；深蓝=已答，交卷后绿=对/红=错）</div>' +
        '<div class="sheet-grid">' + sheetHtml + '</div>' +
      '</div>' +
      questionsHtml +
      (!ui.examSubmitted
        ? '<div class="card" style="text-align:center;margin-top:16px;">' +
            '<p class="section-desc mb-12">JLPT 答错不倒扣分！交卷前确认答题卡上没有空白格子哦～</p>' +
            '<button class="btn btn-danger" id="btn-submit-exam-bottom">📮 交卷并查看三科估分成绩单</button>' +
          '</div>'
        : '')
    );
  }

  function bindExamsEvents() {
    document.querySelectorAll(".js-start-exam").forEach(function (btn) {
      btn.addEventListener("click", function () {
        startExamPaper(btn.getAttribute("data-exam"), btn.getAttribute("data-scope"));
      });
    });

    var exitBtn = document.getElementById("btn-exit-exam");
    if (exitBtn) {
      exitBtn.addEventListener("click", function () {
        stopExamTimer();
        ui.examActiveId = null;
        render();
      });
    }

    var backBtn = document.getElementById("btn-exam-back");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        stopExamTimer();
        ui.examActiveId = null;
        render();
      });
    }

    var retakeBtn = document.getElementById("btn-exam-retake");
    if (retakeBtn) {
      retakeBtn.addEventListener("click", function () {
        startExamPaper(ui.examActiveId, ui.examScope);
      });
    }

    var onlyWrongBtn = document.getElementById("btn-exam-only-wrong");
    if (onlyWrongBtn) {
      onlyWrongBtn.addEventListener("click", function () {
        ui.examShowOnlyWrong = !ui.examShowOnlyWrong;
        render();
      });
    }

    // 答题卡秒跳
    document.querySelectorAll(".sheet-num").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-scroll-q");
        var el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // 原地高效选答案（不整页重绘，零滚动跳动！）
    document.querySelectorAll(".js-exam-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (ui.examSubmitted) return;
        var qid = btn.getAttribute("data-qid");
        var oi = Number(btn.getAttribute("data-oi"));
        ui.examAnswers[qid] = oi;

        // 更新本题所有选项视觉状态
        var siblings = btn.parentNode.querySelectorAll(".js-exam-opt");
        siblings.forEach(function (s, idx) {
          var letter = s.querySelector(".quiz-opt-letter");
          if (idx === oi) {
            s.style.background = "var(--bg-indigo-tint)";
            s.style.borderColor = "var(--ink-primary)";
            s.style.color = "var(--ink-primary)";
            if (letter) { letter.style.background = "var(--ink-primary)"; letter.style.color = "#fff"; }
          } else {
            s.style.background = "";
            s.style.borderColor = "";
            s.style.color = "";
            if (letter) { letter.style.background = ""; letter.style.color = ""; }
          }
        });

        // 更新答题卡格子与计数
        var sheetCell = document.querySelector('.sheet-num[data-sheet-id="' + qid + '"]');
        if (sheetCell) sheetCell.classList.add("answered");
        var cntEl = document.getElementById("exam-answered-cnt");
        if (cntEl) cntEl.textContent = String(Object.keys(ui.examAnswers).length);
      });
    });

    document.querySelectorAll(".js-exam-tts").forEach(function (btn) {
      btn.addEventListener("click", function () {
        speakJa(btn.getAttribute("data-text"), state.ttsRate);
      });
    });

    document.querySelectorAll(".js-exam-script").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var qid = btn.getAttribute("data-qid");
        ui.examScriptShown[qid] = !ui.examScriptShown[qid];
        render();
      });
    });

    function onSubmitClick() {
      var activeExam = getActiveExam();
      if (!activeExam) return;
      var qList = getExamQuestionsForScope(activeExam, ui.examScope);
      var unanswered = qList.length - Object.keys(ui.examAnswers).length;
      if (unanswered > 0) {
        if (!window.confirm("还有 " + unanswered + " 题未作答，确定现在交卷并估算分数吗？")) return;
      }
      gradeActiveExam();
    }

    var subTop = document.getElementById("btn-submit-exam");
    var subBot = document.getElementById("btn-submit-exam-bottom");
    if (subTop) subTop.addEventListener("click", onSubmitClick);
    if (subBot) subBot.addEventListener("click", onSubmitClick);
  }

  // ============================================================================
  // VIEW 5: 读解 & 听解保底抢分锦囊 & 考场答题蒙题技巧（含 20 组即时应答语音抽背）
  // ============================================================================
  function renderPlaybook() {
    var sub = ui.playbookSubTab; // 'reading' | 'listening' | 'hacks'
    var pb = DATA.PLAYBOOK;

    var contentHtml = "";
    if (sub === "hacks") {
      var eh = DATA.EXAM_HACKS;
      var ph = eh.phoneticHacks;
      var phRowsHtml = ph.rules.map(function (r) {
        return (
          '<tr>' +
            '<td>' + escapeHtml(r.rule) + '</td>' +
            '<td><span class="vocab-colloc" style="font-size:12px;line-height:1.45;">' + escapeHtml(r.pattern) + '</span></td>' +
            '<td><strong>' + escapeHtml(r.target) + '</strong></td>' +
            '<td>' + escapeHtml(r.examples) + '</td>' +
          '</tr>'
        );
      }).join("");

      var phChecksHtml = ph.miniChecks.map(function (mc, mi) {
        var ans = ui.phAnswered[mi];
        var hasAns = ans !== undefined;
        var expStyle = hasAns
          ? 'display:block;border-left-color:' + (ans === mc.answer ? 'var(--accent-green)' : 'var(--accent-red)') + ';'
          : 'display:none;';
        var expTxt = hasAns
          ? (ans === mc.answer ? "<strong>✅ 1秒公式秒杀！</strong> " : "<strong>❌ 再套一次公式看看：</strong> ") + escapeHtml(mc.explain)
          : "";
        return (
          '<div class="mini-quiz-box" style="margin-top:10px;">' +
            '<p class="mini-quiz-q">' + escapeHtml(mc.q) + (hasAns ? ' <span class="badge badge-neutral">已锁定</span>' : '') + '</p>' +
            '<div class="mini-options">' +
              mc.options.map(function (opt, oi) {
                var cls = "";
                if (hasAns) {
                  if (oi === mc.answer) cls = "correct";
                  else if (oi === ans) cls = "wrong";
                }
                return '<button type="button" class="mini-opt-btn js-ph-opt ' + cls + '" data-midx="' + mi + '" data-oidx="' + oi + '"' + (hasAns ? " disabled" : "") + '>' + String.fromCharCode(65 + oi) + '. ' + escapeHtml(opt) + '</button>';
              }).join("") +
            '</div>' +
            '<div class="mini-explain" id="ph-exp-' + mi + '" style="' + expStyle + '">' + expTxt + '</div>' +
          '</div>'
        );
      }).join("");

      var p3 = eh.douyinPart3;
      var p3BlocksHtml = p3.blocks.map(function (b) {
        var bCls = b.badgeType === "danger" ? "badge-danger" : b.badgeType === "warn" ? "badge-warn" : b.badgeType === "info" ? "badge-info" : "badge-neutral";
        return (
          '<div class="card">' +
            '<span class="badge ' + bCls + ' mb-12">' + escapeHtml(b.badge) + '</span>' +
            '<ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px;display:flex;flex-direction:column;gap:8px;color:var(--ink-body);">' +
              b.points.map(function (pt) { return '<li>' + escapeHtml(pt) + '</li>'; }).join("") +
            '</ul>' +
          '</div>'
        );
      }).join("");

      var fourSecHtml = eh.fourSections.map(function (sec) {
        var rows = sec.rules.map(function (r) {
          return '<tr><td style="width:28%;">' + escapeHtml(r.k) + '</td><td>' + escapeHtml(r.v) + '</td></tr>';
        }).join("");
        return (
          '<section class="conf-card" id="' + sec.id + '">' +
            '<div class="conf-header">' +
              '<div>' +
                '<span class="badge badge-info">' + escapeHtml(sec.badge) + '</span>' +
                '<h3 class="conf-title">' + escapeHtml(sec.title) + '</h3>' +
              '</div>' +
            '</div>' +
            '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>抢分法则</th><th>考场实操打法</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '</section>'
        );
      }).join("");

      contentHtml =
        '<div class="conf-mantra" style="margin-top:0;">🎯 ' + escapeHtml(eh.intro) + '</div>' +
        '<section class="conf-card" style="border:2px solid #c3d6f0;background:linear-gradient(180deg,#f5f9ff 0%,#fff 100%);">' +
          '<div class="conf-header">' +
            '<div>' +
              '<span class="badge badge-info">🔥 中文母语降维打击 · 汉字读音速推公式</span>' +
              '<h3 class="conf-title">' + escapeHtml(ph.title) + '</h3>' +
              '<p class="section-desc">' + escapeHtml(ph.subtitle) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="conf-mantra">⚡ ' + escapeHtml(ph.mantra) + '</div>' +
          '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>转换规律</th><th>中文拼音特征</th><th>日语音读规律</th><th>N2 高频例证</th></tr></thead><tbody>' + phRowsHtml + '</tbody></table></div>' +
          '<div class="trap-box">' + escapeHtml(ph.exceptions) + '</div>' +
          '<h4 style="margin:14px 0 4px;color:var(--ink-primary);">⚡ 立刻体验：不背生词，用拼音公式 1 秒盲推 3 题！</h4>' +
          phChecksHtml +
        '</section>' +
        '<section class="conf-card" style="border:2px solid #f0b8b3;background:#fffdfb;">' +
          '<div class="conf-header">' +
            '<div>' +
              '<span class="badge badge-danger">🔥 完整收录 · 听力 Part 1～4 全系列秘籍</span>' +
              '<h3 class="conf-title">' + escapeHtml(p3.title) + '</h3>' +
              '<p class="section-desc">' + escapeHtml(p3.sourceNote) + '</p>' +
            '</div>' +
            '<button class="btn btn-sm btn-primary js-jump" data-tab="quiz" data-target="listening">🎧 去刷听力语音实战 →</button>' +
          '</div>' +
          '<div class="trap-box">🚨 ' + escapeHtml(p3.goldenRule) + '</div>' +
          '<div class="grid-2">' + p3BlocksHtml + '</div>' +
        '</section>' +
        '<h3 class="section-title mb-12 mt-20">📚 JLPT N2 全四科考场答题 &amp; 排除法总决</h3>' +
        fourSecHtml;
    } else if (sub === "reading") {
      var timeRows = pb.reading.timePlan.map(function (t) {
        return (
          '<tr>' +
            '<td>' + escapeHtml(t.order) + '</td>' +
            '<td><strong>' + escapeHtml(t.section) + '</strong></td>' +
            '<td><span class="badge badge-info">' + escapeHtml(t.mins) + '</span></td>' +
            '<td>' + escapeHtml(t.strategy) + '</td>' +
          '</tr>'
        );
      }).join("");

      var casesHtml = pb.reading.caseReviews.map(function (c) {
        return (
          '<div class="card">' +
            '<h3 style="margin:0 0 6px;font-size:15.5px;color:var(--ink-primary);">' + escapeHtml(c.title) + '</h3>' +
            '<div class="trap-box" style="margin:8px 0;">⚡ ' + escapeHtml(c.rule) + '</div>' +
            '<p class="section-desc" style="color:var(--ink-body);">' + escapeHtml(c.detail) + '</p>' +
          '</div>'
        );
      }).join("");

      contentHtml =
        '<div class="card mb-16">' +
          '<div class="section-header" style="margin-bottom:8px;">' +
            '<div>' +
              '<h3 style="margin:0;color:var(--ink-primary);">⏱ 读解保过答题顺序与时间分配（总计约 65~70 分钟）</h3>' +
              '<p class="section-desc">' + escapeHtml(pb.reading.target) + ' · 核心原则：绝不被长篇卡死，先把白送的信息检索与短篇稳稳揣兜里！</p>' +
            '</div>' +
            '<button class="btn btn-sm btn-primary js-jump" data-tab="quiz" data-target="reading">📄 立刻做 6 道阅读/检索实战 →</button>' +
          '</div>' +
          '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>建议顺位</th><th>题型</th><th>限时</th><th>90分保过抢分打法</th></tr></thead><tbody>' + timeRows + '</tbody></table></div>' +
        '</div>' +
        '<h3 class="section-title mb-12">🔍 你的 4 篇真题阅读深度复盘</h3>' +
        '<div class="grid-2">' + casesHtml + '</div>';
    } else {
      var secCards = pb.listening.sections.map(function (s) {
        return (
          '<div class="card">' +
            '<h4 style="margin:0 0 6px;color:var(--ink-primary);">' + escapeHtml(s.name) + '</h4>' +
            '<p class="section-desc" style="color:var(--ink-body);">' + escapeHtml(s.tip) + '</p>' +
          '</div>'
        );
      }).join("");

      var sigRows = pb.listening.signals.map(function (s) {
        return '<tr><td>' + escapeHtml(s.jp) + ' <button class="tts-btn js-tts" style="padding:2px 6px;font-size:11px;" data-text="' + escapeHtml(s.jp.split("/")[0]) + '">🔊</button></td><td>' + escapeHtml(s.meaning) + '</td></tr>';
      }).join("");

      var irCards = DATA.INSTANT_RESPONSES.map(function (ir) {
        return (
          '<div class="ir-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<span class="badge badge-info">' + escapeHtml(ir.tag) + '</span>' +
              '<div style="display:flex;gap:5px;">' +
                '<button class="tts-btn js-tts" data-text="' + escapeHtml(ir.prompt) + '">🔊 听问句</button>' +
                '<button class="tts-btn js-tts" data-text="' + escapeHtml(ir.prompt + "。" + ir.reply) + '">🔊 完整对话</button>' +
              '</div>' +
            '</div>' +
            '<div class="ir-prompt">🗣️ ' + escapeHtml(ir.prompt) + '</div>' +
            '<div class="ir-reply">↳ <span class="maskable ' + (ui.irMaskReply ? "masked" : "") + '">' + escapeHtml(ir.reply) + '</span></div>' +
            '<div class="ir-note">💡 ' + escapeHtml(ir.note) + '</div>' +
          '</div>'
        );
      }).join("");

      contentHtml =
        '<div class="grid-2 mb-16">' +
          '<div class="card">' +
            '<div class="section-header" style="margin-bottom:8px;">' +
              '<div><h3 style="margin:0;color:var(--ink-primary);">🚨 听力 6 大必听转折/拍板信号词</h3><p class="section-desc">' + escapeHtml(pb.listening.target) + '</p></div>' +
            '</div>' +
            '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>听到这些词立刻竖起耳朵</th><th>代表什么考场信号</th></tr></thead><tbody>' + sigRows + '</tbody></table></div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:10px;">' + secCards + '</div>' +
        '</div>' +
        '<div class="akasheet-bar">' +
          '<div class="akasheet-label">🎧 问题4「即时应答」必背 20 组固定套路（短期提分最快！）</div>' +
          '<div class="toolbar-group">' +
            '<button class="toggle-chip ' + (ui.irMaskReply ? "active" : "") + '" id="btn-ir-mask">' + (ui.irMaskReply ? "✓ 已遮住回应句（点红色偷看）" : "遮住回应句自测") + '</button>' +
            '<button class="btn btn-sm btn-primary js-jump" data-tab="quiz" data-target="listening">⚔️ 去做 12 道盲听实战 →</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' + irCards + '</div>';
    }

    return (
      '<div class="section-header">' +
        '<div>' +
          '<h2 class="section-title">🧭 读解 / 听解锦囊 &amp; 考场蒙题抢分秘籍</h2>' +
          '<p class="section-desc">含听力 Part 3 高命中答题法则、四科排除法与蒙题兜底规律、读解保过顺序与 20 组即时应答朗读卡</p>' +
        '</div>' +
        '<div class="toolbar-group">' +
          '<button class="btn ' + (sub === "hacks" ? "btn-danger" : "") + '" id="pb-tab-hacks">⚡ 考场答题＆蒙题技巧</button>' +
          '<button class="btn ' + (sub === "reading" ? "btn-primary" : "") + '" id="pb-tab-read">📄 读解保过攻略</button>' +
          '<button class="btn ' + (sub === "listening" ? "btn-primary" : "") + '" id="pb-tab-listen">🎧 听解攻略 &amp; 20连击</button>' +
        '</div>' +
      '</div>' +
      contentHtml
    );
  }

  function bindPlaybookEvents() {
    var hBtn = document.getElementById("pb-tab-hacks");
    var rBtn = document.getElementById("pb-tab-read");
    var lBtn = document.getElementById("pb-tab-listen");
    if (hBtn) hBtn.addEventListener("click", function () { ui.playbookSubTab = "hacks"; render(); });
    if (rBtn) rBtn.addEventListener("click", function () { ui.playbookSubTab = "reading"; render(); });
    if (lBtn) lBtn.addEventListener("click", function () { ui.playbookSubTab = "listening"; render(); });

    document.querySelectorAll(".js-ph-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var midx = Number(btn.getAttribute("data-midx"));
        if (ui.phAnswered[midx] !== undefined) return;
        var oidx = Number(btn.getAttribute("data-oidx"));
        ui.phAnswered[midx] = oidx;
        var mc = DATA.EXAM_HACKS.phoneticHacks.miniChecks[midx];
        var siblings = btn.parentNode.querySelectorAll(".js-ph-opt");
        siblings.forEach(function (s, si) {
          s.disabled = true;
          s.classList.remove("correct", "wrong");
          if (si === mc.answer) s.classList.add("correct");
          else if (si === oidx) s.classList.add("wrong");
        });
        var expEl = document.getElementById("ph-exp-" + midx);
        if (expEl) {
          var ok = oidx === mc.answer;
          expEl.style.display = "block";
          expEl.style.borderLeftColor = ok ? "var(--accent-green)" : "var(--accent-red)";
          expEl.innerHTML = (ok ? "<strong>✅ 1秒公式秒杀！</strong> " : "<strong>❌ 再套一次公式看看：</strong> ") + escapeHtml(mc.explain);
          if (ok) awardXpOnce("ph-" + midx, 3);
        }
      });
    });

    document.querySelectorAll(".js-jump").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"), btn.getAttribute("data-target"));
      });
    });

    document.querySelectorAll(".js-tts").forEach(function (btn) {
      btn.addEventListener("click", function () {
        speakJa(btn.getAttribute("data-text"), state.ttsRate);
      });
    });

    var irMaskBtn = document.getElementById("btn-ir-mask");
    if (irMaskBtn) {
      irMaskBtn.addEventListener("click", function () {
        ui.irMaskReply = !ui.irMaskReply;
        render();
      });
    }

    document.querySelectorAll(".maskable").forEach(function (el) {
      el.addEventListener("click", function () {
        if (el.classList.contains("masked")) {
          el.classList.remove("masked");
          el.classList.add("revealed");
        } else if (el.classList.contains("revealed")) {
          el.classList.remove("revealed");
          el.classList.add("masked");
        }
      });
    });
  }

  // ============================================================================
  // VIEW 6: 错题红黑榜 & 自定义手记 / 批量导入 / JSON 备份
  // ============================================================================
  function renderCustom() {
    var wrongItems = state.wrongIds.map(getQuizById).filter(Boolean).filter(function (q) {
      if (ui.wrongFilter === "all") return true;
      return q.cat === ui.wrongFilter;
    });

    var wrongListHtml = wrongItems.length
      ? wrongItems.map(function (q) {
          var correctText = q.cat === "star"
            ? q.prefix + "【" + q.order.map(function (i, pos) { return (pos === 2 ? "★" : "") + q.parts[i]; }).join(" / ") + "】" + q.suffix
            : String.fromCharCode(65 + q.answer) + ". " + q.options[q.answer];
          return (
            '<div class="card mb-12" style="border-left:4px solid var(--accent-red);">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<span class="badge badge-danger">' + escapeHtml(q.tag) + '</span>' +
                '<button class="btn btn-sm btn-success js-clear-one-wrong" data-id="' + q.id + '">✓ 已吃透移出</button>' +
              '</div>' +
              '<div style="font-size:15px;font-weight:800;color:var(--ink-primary);margin-bottom:6px;">' + escapeHtml(q.prompt) + '</div>' +
              '<div style="font-size:13.5px;color:var(--accent-green);font-weight:700;margin-bottom:4px;">✅ 正确答案：' + escapeHtml(correctText) + '</div>' +
              '<div style="font-size:13px;color:var(--ink-muted);">💡 ' + escapeHtml(q.explain) + '</div>' +
            '</div>'
          );
        }).join("")
      : '<div class="card" style="text-align:center;color:var(--ink-muted);">🎉 当前筛选下没有待清零错题！</div>';

    var customListHtml = state.customItems.length
      ? state.customItems.map(function (item) {
          return (
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:#faf9f6;margin-bottom:8px;">' +
              '<div>' +
                '<span class="badge ' + (item.type === "grammar" ? "badge-info" : "badge-success") + '">' + (item.type === "grammar" ? "自定义语法" : "自定义词汇") + '</span> ' +
                '<strong style="color:var(--ink-primary);font-size:15px;">' + escapeHtml(item.word) + '</strong>' +
                (item.kana ? ' <span style="color:var(--accent-indigo);font-size:13px;">（' + escapeHtml(item.kana) + '）</span>' : '') +
                '<div style="font-size:13.5px;margin-top:3px;">' + escapeHtml(item.meaning) + '</div>' +
                (item.collocation ? '<div style="font-size:12px;color:var(--ink-muted);">搭配/例句：' + escapeHtml(item.collocation) + '</div>' : '') +
                (item.tip ? '<div style="font-size:12px;color:#8c4810;">备注：' + escapeHtml(item.tip) + '</div>' : '') +
              '</div>' +
              '<div style="display:flex;gap:6px;flex-shrink:0;">' +
                '<button class="tts-btn js-tts" data-text="' + escapeHtml(item.word) + '">🔊</button>' +
                '<button class="btn btn-sm js-del-custom" data-id="' + item.id + '">删除</button>' +
              '</div>' +
            '</div>'
          );
        }).join("")
      : '<p class="section-desc">你还没有手动录入词条。平时做模考遇到生词或错题，随时记在这里，会自动同步到「词库/语法遮罩抽背」！</p>';

    return (
      '<div class="grid-2">' +
        // 左列：错题红黑榜
        '<div>' +
          '<div class="section-header">' +
            '<div>' +
              '<h2 class="section-title">🚨 错题红黑榜（' + state.wrongIds.length + ' 题）</h2>' +
              '<p class="section-desc">已预置你在 ChatGPT 刷题中的 12 道真实错题；在本站做错的新题也会自动汇入这里</p>' +
            '</div>' +
            (state.wrongIds.length ? '<button class="btn btn-danger btn-sm" id="btn-drill-wrongs">⚔️ 一键二刷错题</button>' : '') +
          '</div>' +
          '<div class="toolbar-group mb-12">' +
            ['all', 'cram', 'history', 'bluebook', 'grammar', 'star', 'vocab', 'reading', 'listening'].map(function (f) {
              var names = { all: "全部", cram: "西瓜&卡酷急救", history: "历史错题", bluebook: "蓝宝书语法", grammar: "助词句型", star: "★排序", vocab: "词汇", reading: "阅读", listening: "听力" };
              return '<button class="pill-filter js-wfilter ' + (ui.wrongFilter === f ? "active" : "") + '" data-wf="' + f + '">' + names[f] + '</button>';
            }).join("") +
          '</div>' +
          wrongListHtml +
        '</div>' +

        // 右列：自定义手记录入 + 批量粘贴 + 备份恢复
        '<div>' +
          '<div class="card mb-16">' +
            '<h3 style="margin:0 0 10px;color:var(--ink-primary);">✏️ 手动录入生词 / 语法 / 错题手记</h3>' +
            '<form id="custom-add-form">' +
              '<div class="form-row">' +
                '<div class="form-field"><label>类型</label><select id="c-type"><option value="vocab">词汇 / 汉字</option><option value="grammar">语法句型</option></select></div>' +
                '<div class="form-field"><label>日语词条 / 句型 *</label><input id="c-word" required placeholder="例：踏まえる 或 ～かねない" /></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="form-field"><label>假名读音 / 接续</label><input id="c-kana" placeholder="例：ふまえる 或 动ます形＋かねない" /></div>' +
                '<div class="form-field"><label>中文意思 *</label><input id="c-meaning" required placeholder="例：以……为依据、考虑到" /></div>' +
              '</div>' +
              '<div class="form-field mb-12"><label>常用搭配 / 例句</label><input id="c-colloc" placeholder="例：調査結果を踏まえて判断する" /></div>' +
              '<div class="form-field mb-12"><label>易错提醒 / 记忆口诀</label><input id="c-tip" placeholder="例：助词搭配を，阅读观点定位高频" /></div>' +
              '<button type="submit" class="btn btn-primary">＋ 加入专属词库（同步支持赤シート抽背）</button>' +
            '</form>' +
          '</div>' +

          '<div class="card mb-16">' +
            '<h3 style="margin:0 0 6px;color:var(--ink-primary);">📋 批量粘贴导入（支持从笔记直接复制）</h3>' +
            '<p class="section-desc mb-12">每行一条，用竖线 <code>|</code> 分隔：<code>日语 | 假名 | 中文意思 | 搭配或备注</code></p>' +
            '<div class="form-field mb-12">' +
              '<textarea id="bulk-textarea" rows="4" placeholder="見落とす | みおとす | 看漏、忽略 | 重要な点を見落とす&#10;妨げる | さまたげる | 妨碍、阻碍 | 集中を妨げる"></textarea>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button class="btn btn-primary btn-sm" id="btn-bulk-import">📥 一键批量导入词汇</button>' +
              '<button class="btn btn-sm" id="btn-bulk-sample">填入示例格式</button>' +
            '</div>' +
          '</div>' +

          '<div class="card mb-16">' +
            '<h3 style="margin:0 0 10px;color:var(--ink-primary);">📚 我录入的自定义条目（' + state.customItems.length + '）</h3>' +
            customListHtml +
          '</div>' +

          '<div class="card">' +
            '<h3 style="margin:0 0 6px;color:var(--ink-primary);">💾 数据备份与跨设备迁移</h3>' +
            '<p class="section-desc mb-12">在电脑上打卡/记的错题，导出 JSON 后发到手机浏览器导入即可无缝同步！</p>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<button class="btn btn-sm btn-primary" id="btn-export-json">⬇ 导出 JSON 备份</button>' +
              '<label class="btn btn-sm" style="cursor:pointer;">⬆ 导入 JSON 恢复<input type="file" id="input-import-json" accept=".json" style="display:none;" /></label>' +
              '<button class="btn btn-sm" id="btn-reset-all" style="color:var(--accent-red);border-color:#f2c3be;">↺ 重置全部进度</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function bindCustomEvents() {
    var drillBtn = document.getElementById("btn-drill-wrongs");
    if (drillBtn) {
      drillBtn.addEventListener("click", function () {
        startQuizSession("wrongbook");
      });
    }

    document.querySelectorAll(".js-wfilter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.wrongFilter = btn.getAttribute("data-wf");
        render();
      });
    });

    document.querySelectorAll(".js-clear-one-wrong").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id");
        state.wrongIds = state.wrongIds.filter(function (x) { return x !== id; });
        saveState();
        showToast("✅ 已移出错题红黑榜！");
        render();
      });
    });

    var form = document.getElementById("custom-add-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var word = document.getElementById("c-word").value.trim();
        var meaning = document.getElementById("c-meaning").value.trim();
        if (!word || !meaning) return;
        state.customItems.unshift({
          id: "cust-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
          type: document.getElementById("c-type").value,
          word: word,
          kana: document.getElementById("c-kana").value.trim(),
          meaning: meaning,
          collocation: document.getElementById("c-colloc").value.trim(),
          tip: document.getElementById("c-tip").value.trim(),
          createdAt: Date.now()
        });
        saveState();
        showToast("✅ 已收录进个人专属库，可立即去遮罩抽背！");
        render();
      });
    }

    var sampleBtn = document.getElementById("btn-bulk-sample");
    if (sampleBtn) {
      sampleBtn.addEventListener("click", function () {
        var ta = document.getElementById("bulk-textarea");
        if (ta) {
          ta.value = "見直す | みなおす | 重新审视、重新考虑 | 計画を見直す\n怠る | おこたる | 疏忽、懈怠 | 確認を怠る\n兼ねる | かねる | 兼任；难以… | 答えかねる";
        }
      });
    }

    var bulkBtn = document.getElementById("btn-bulk-import");
    if (bulkBtn) {
      bulkBtn.addEventListener("click", function () {
        var ta = document.getElementById("bulk-textarea");
        if (!ta || !ta.value.trim()) {
          showToast("请先粘贴要导入的内容");
          return;
        }
        var lines = ta.value.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
        var added = 0;
        lines.forEach(function (line, idx) {
          var parts = line.split(/[|｜\t]/).map(function (s) { return s.trim(); });
          if (parts[0] && (parts[1] || parts[2])) {
            state.customItems.unshift({
              id: "cust-bulk-" + Date.now() + "-" + idx,
              type: "vocab",
              word: parts[0],
              kana: parts.length >= 3 ? parts[1] : "",
              meaning: parts.length >= 3 ? parts[2] : parts[1],
              collocation: parts[3] || "",
              tip: parts[4] || "批量导入",
              createdAt: Date.now()
            });
            added++;
          }
        });
        if (added > 0) {
          saveState();
          showToast("✅ 成功批量导入 " + added + " 个词条！");
          render();
        } else {
          showToast("格式未识别，请用 | 分隔（例：単語 | たんご | 意思）");
        }
      });
    }

    document.querySelectorAll(".js-del-custom").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id");
        state.customItems = state.customItems.filter(function (x) { return x.id !== id; });
        delete state.vocabStatus[id];
        delete state.grammarStatus[id];
        saveState();
        showToast("已删除该自定义条目");
        render();
      });
    });

    document.querySelectorAll(".js-tts").forEach(function (btn) {
      btn.addEventListener("click", function () {
        speakJa(btn.getAttribute("data-text"));
      });
    });

    var exportBtn = document.getElementById("btn-export-json");
    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "jlpt-n2-sprint-backup-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("💾 备份文件已导出！");
      });
    }

    var importInput = document.getElementById("input-import-json");
    if (importInput) {
      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var imported = JSON.parse(String(reader.result));
            state = ensureRpgState(Object.assign(createDefaultState(), imported));
            saveState();
            showToast("✅ 学习进度与错题本已成功恢复！");
            render();
          } catch (err) {
            showToast("JSON 文件格式有误，导入失败");
          }
        };
        reader.readAsText(file, "utf-8");
      });
    }

    var resetBtn = document.getElementById("btn-reset-all");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (window.confirm("确定要重置所有学习进度、打卡和自定义词条吗？（建议先导出 JSON 备份）")) {
          stopExamTimer();
          stopMatchTimer();
          ui.examActiveId = null;
          ui.examSubmitted = false;
          ui.examResult = null;
          ui.confAnswered = {};
          ui.phAnswered = {};
          ui.rpgSubTab = "map";
          ui.rpgBattle = null;
          ui.galChapterId = null;
          ui.galStepIdx = 0;
          ui.galStepPicked = null;
          ui.galLastGiftReply = null;
          ui.srsDeck = "all";
          ui.srsIncludeUpcoming = false;
          ui.srsRevealed = false;
          ui.srsPinnedKey = null;
          ui.srsRequeue = [];
          ui.srsRadarFilter = "all";
          state = ensureRpgState(createDefaultState());
          saveState();
          showToast("已重置为初始状态");
          render();
        }
      });
    }
  }

  // ==================== 全局事件初始化 ====================
  function bootstrap() {
    // 顶部导航点击
    document.querySelectorAll("#main-nav .nav-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tab = btn.getAttribute("data-tab");
        if (tab === "quiz") {
          startQuizSession(ui.quizMode || "history");
        } else {
          switchTab(tab);
        }
      });
    });

    var brand = document.getElementById("brand-home");
    if (brand) {
      brand.addEventListener("click", function () { switchTab("adventure", "map"); });
    }
    var omPill = document.getElementById("omamori-pill");
    if (omPill) {
      omPill.addEventListener("click", function () { switchTab("adventure", "armory"); });
    }
    var srsPill = document.getElementById("srs-due-pill");
    if (srsPill) {
      srsPill.addEventListener("click", function () { switchTab("srs"); });
    }

    // 翻卡快捷键 & 艾宾浩斯遗忘曲线快捷键支持（Space 翻面、1/2/3/4 评分、R 朗读、Escape 关闭）
    document.addEventListener("keydown", function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (ui.activeTab === "srs" && !ui.flashcards.open && SRS) {
        var srsAn = SRS.getAnalytics(state);
        var entry = getActiveSrsEntry(srsAn);
        if (!entry) return;
        if (e.code === "Space") {
          e.preventDefault();
          if (!ui.srsRevealed) {
            ui.srsRevealed = true;
            if (state.srs.autoSpeak && entry.card) speakJa(entry.card.tts || entry.card.front, state.ttsRate);
            render();
          }
        } else if (e.key === "r" || e.key === "R") {
          speakJa(entry.card.tts || entry.card.front, state.ttsRate);
        } else if (ui.srsRevealed && (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4")) {
          var rMap = { "1": "again", "2": "hard", "3": "good", "4": "easy" };
          handleSrsGrade(entry, rMap[e.key]);
        }
        return;
      }

      if (!ui.flashcards.open) return;
      if (e.key === "Escape") {
        closeFlashcardModal();
      } else if (e.code === "Space") {
        e.preventDefault();
        ui.flashcards.revealed = !ui.flashcards.revealed;
        renderFlashcardModal();
      } else if (e.key === "1" || e.key === "2" || e.key === "3") {
        var mapVal = { "1": "red", "2": "shaky", "3": "mastered" }[e.key];
        var item = ui.flashcards.list[ui.flashcards.index];
        if (item) {
          var store = ui.flashcards.kind === "vocab" ? state.vocabStatus : state.grammarStatus;
          store[item.id] = mapVal;
          if (mapVal === "mastered") awardXpOnce("master-" + ui.flashcards.kind + "-" + item.id, 3);
          else saveState();
          if (ui.flashcards.index < ui.flashcards.list.length - 1) {
            ui.flashcards.index++;
            ui.flashcards.revealed = false;
            renderFlashcardModal();
          } else {
            showToast("🎉 本组翻卡抽背已全部完成！");
            closeFlashcardModal();
          }
        }
      }
    });

    // 预加载语音列表（部分浏览器需触发一次 getVoices）
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    render();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
