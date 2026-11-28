// ============================================================================
// JLPT N2 90分保过抢分台 · 核心应用逻辑（状态持久化 + 赤シート + 刷题 + 语音 + 导入导出）
// ============================================================================

(function () {
  "use strict";

  var STORAGE_KEY = "jlpt_n2_pass90_sprint_v1";
  var DATA = window.N2_DATA;

  // 默认持久化状态
  function createDefaultState() {
    return {
      vocabStatus: {},        // id -> 'mastered' | 'shaky' | 'red'
      grammarStatus: {},      // id -> 'mastered' | 'shaky' | 'red'
      sprintDone: {},         // taskId -> true
      wrongIds: DATA.INITIAL_WRONG_IDS.slice(), // 首次进入预置你的真实历史错题
      quizHistory: {},        // qId -> { correct: 0, wrong: 0, lastAt: ts }
      customItems: [],        // { id, type: 'vocab'|'grammar', word, kana, meaning, collocation, tip, createdAt }
      examRecords: [],        // 历次全真模考成绩单
      ttsRate: 0.95,
      selectedDay: 14         // 默认定位 11/29 第14天（距考7天）
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      var parsed = JSON.parse(raw);
      return Object.assign(createDefaultState(), parsed);
    } catch (e) {
      return createDefaultState();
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
    activeTab: "dashboard",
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
    examTimerId: null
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

  // 获取全部语法（内置 + 用户自定义语法）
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
    return customs.concat(DATA.GRAMMAR);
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
  }

  // ==================== 导航切换 ====================
  function switchTab(tab, subTarget) {
    stopQuizTimer();
    stopExamTimer();
    ui.activeTab = tab;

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

    if (ui.activeTab === "dashboard") {
      main.innerHTML = renderDashboard();
      bindDashboardEvents();
    } else if (ui.activeTab === "study") {
      main.innerHTML = renderStudy();
      bindStudyEvents();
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
              '<button class="hero-btn hero-btn-accent js-jump" data-tab="exams" data-target="">📜 做一套 N2 全真套卷（估分）</button>' +
              '<button class="hero-btn js-jump" data-tab="quiz" data-target="history">🔥 12道个人历史错题</button>' +
              '<button class="hero-btn js-jump" data-tab="playbook" data-target="hacks">⚡ 考场答题＆蒙题技巧</button>' +
              '<button class="hero-btn js-jump" data-tab="study" data-target="personal">📖 赤シート抽背亲查词</button>' +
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
          '<div class="stat-label">📘 32核心语法掌握</div>' +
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
        if (cb.checked) state.sprintDone[tid] = true;
        else delete state.sprintDone[tid];
        saveState();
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
      if (ui.grammarGroup !== "all" && item.group !== ui.grammarGroup) return false;
      var st = state.grammarStatus[item.id] || "unseen";
      if (ui.vocabStatusFilter !== "all" && st !== ui.vocabStatusFilter) return false;
      if (q) {
        var hay = (item.pattern + " " + item.meaning + " " + item.formula + " " + item.example).toLowerCase();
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
      var groups = ["all"];
      allG.forEach(function (g) {
        if (groups.indexOf(g.group) === -1) groups.push(g.group);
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
            groups.map(function (gr) {
              return '<button class="pill-filter js-ggroup ' + (ui.grammarGroup === gr ? "active" : "") + '" data-group="' + escapeHtml(gr) + '">' + (gr === "all" ? "全部逻辑组 (" + allG.length + ")" : escapeHtml(gr)) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="toolbar-group">' +
            '<input type="search" class="search-input" id="study-search" placeholder="搜索句型 / 中文 / 口诀..." value="' + escapeHtml(ui.vocabSearch) + '" />' +
            '<select id="study-status-filter" class="search-input" style="min-width:130px;">' +
              '<option value="all"' + (ui.vocabStatusFilter === "all" ? " selected" : "") + '>全部状态</option>' +
              '<option value="red"' + (ui.vocabStatusFilter === "red" ? " selected" : "") + '>🔴 只看红牌</option>' +
              '<option value="shaky"' + (ui.vocabStatusFilter === "shaky" ? " selected" : "") + '>🟡 只看模糊</option>' +
              '<option value="unseen"' + (ui.vocabStatusFilter === "unseen" ? " selected" : "") + '>⬜ 尚未标记</option>' +
              '<option value="mastered"' + (ui.vocabStatusFilter === "mastered" ? " selected" : "") + '>🟢 已稳拿</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="mb-12 section-desc">当前显示 <strong>' + filteredG.length + '</strong> 条保过核心语法</div>' +
        '<div class="vocab-grid">' + gCardsHtml + '</div>';
    }

    return (
      '<div class="section-header">' +
        '<div>' +
          '<h2 class="section-title">📖 N2 红宝书核心词库 &amp; 个人词库 · 遮罩抽背</h2>' +
          '<p class="section-desc">收录 200 词 N2 红宝书 5 大考纲核心词（名词/动词复合动词/形容词/副词拟声词/外来语）＋ 140 词个人亲查/冲刺词，共 340 词 + 32 核心语法</p>' +
        '</div>' +
        '<div class="toolbar-group">' +
          '<button class="btn ' + (isVocab ? "btn-primary" : "") + '" id="subtab-vocab">📖 专属词库 (' + allV.length + ')</button>' +
          '<button class="btn ' + (!isVocab ? "btn-primary" : "") + '" id="subtab-grammar">📘 32核心语法 (' + allG.length + ')</button>' +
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
        if (map[id] === val) delete map[id];
        else map[id] = val;
        saveState();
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
        saveState();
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

      var optsHtml = c.miniQuiz.options.map(function (opt, oi) {
        return '<button class="mini-opt-btn js-mini-opt" data-cidx="' + idx + '" data-oidx="' + oi + '">' + String.fromCharCode(65 + oi) + '. ' + escapeHtml(opt) + '</button>';
      }).join("");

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
            '<div class="badge badge-info mb-12">⚡ 10秒即时秒测</div>' +
            '<p class="mini-quiz-q">' + escapeHtml(c.miniQuiz.q) + '</p>' +
            '<div class="mini-options">' + optsHtml + '</div>' +
            '<div class="mini-explain" id="mini-exp-' + idx + '" style="display:none;"></div>' +
          '</div>' +
        '</section>'
      );
    }).join("");

    return (
      '<div class="section-header">' +
        '<div>' +
          '<h2 class="section-title">⚖️ N2 保过 8 大易混辨析专题卡</h2>' +
          '<p class="section-desc">专门针对你做题时最容易混淆的语法、助词、自他动词与副词，每张卡配一句话秒分口诀 + 即时自测</p>' +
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
        var oidx = Number(btn.getAttribute("data-oidx"));
        var mq = DATA.CONFUSABLES[cidx].miniQuiz;
        var siblings = btn.parentNode.querySelectorAll(".js-mini-opt");
        siblings.forEach(function (s, si) {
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
      grammar: DATA.QUIZZES.filter(function (q) { return q.cat === "grammar"; }).length,
      star: DATA.QUIZZES.filter(function (q) { return q.cat === "star"; }).length,
      vocab: DATA.QUIZZES.filter(function (q) { return q.cat === "vocab"; }).length,
      reading: DATA.QUIZZES.filter(function (q) { return q.cat === "reading"; }).length,
      listening: DATA.QUIZZES.filter(function (q) { return q.cat === "listening"; }).length,
      wrongbook: state.wrongIds.length
    };

    var modes = [
      { id: "history", title: "🔥 历史错题回炉", sub: counts.history + " 题 · 你的真实失分点" },
      { id: "grammar", title: "📘 语法与助词专杀", sub: counts.grammar + " 题 · 含助词第2轮" },
      { id: "star", title: "⭐ ★星号排序特训", sub: counts.star + " 题 · 可视化拼句" },
      { id: "vocab", title: "🔤 词汇读音与搭配", sub: counts.vocab + " 题 · 高频易错词" },
      { id: "reading", title: "📄 阅读与信息检索", sub: counts.reading + " 题 · 含白送分检索" },
      { id: "listening", title: "🎧 听力语音实战", sub: counts.listening + " 题 · 真人感日语朗读" },
      { id: "wrongbook", title: "🚨 错题本二刷", sub: counts.wrongbook + " 题待清零" },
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
          '<p class="section-desc">共内置 77 道严格核对的 N2 精选题（含你的 12 道真实历史错题、助词第2轮、★可视化拼句与语音听解），答错自动入错题本</p>' +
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
        '<section class="conf-card" style="border:2px solid #f0b8b3;background:#fffdfb;">' +
          '<div class="conf-header">' +
            '<div>' +
              '<span class="badge badge-danger">🔥 特别收录 · 听力 Part 3 抢分秘籍</span>' +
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
            ['all', 'history', 'grammar', 'star', 'vocab', 'reading', 'listening'].map(function (f) {
              var names = { all: "全部", history: "历史错题", grammar: "语法助词", star: "★排序", vocab: "词汇", reading: "阅读", listening: "听力" };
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
            state = Object.assign(createDefaultState(), imported);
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
          ui.examActiveId = null;
          ui.examSubmitted = false;
          ui.examResult = null;
          state = createDefaultState();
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
      brand.addEventListener("click", function () { switchTab("dashboard"); });
    }

    // 翻卡快捷键支持（Space 翻面、1/2/3 标记、Escape 关闭）
    document.addEventListener("keydown", function (e) {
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
          saveState();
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
