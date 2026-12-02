// ============================================================================
// JLPT N2 艾宾浩斯遗忘曲线 · 高频间隔重复引擎 (Ebbinghaus SRS Engine)
// 支持双曲线模式：
//   1. crunch   : ⚡ 考前冲刺极限抗遗忘曲线（2分 → 15分 → 2时 → 8时 → 1天 → 2天 → 3天）
//   2. standard : 📅 标准艾宾浩斯 7 阶长效曲线（5分 → 30分 → 12时 → 1天 → 2天 → 4天 → 7天 → 15天）
// 数学留存率：R(t) = e^(-λ·t)，到期临界点精确校准在 55% 黄金复习线
// ============================================================================

(function () {
  "use strict";

  var MINUTE_MS = 60 * 1000;
  var HOUR_MS = 60 * MINUTE_MS;

  var CURVES = {
    crunch: {
      id: "crunch",
      name: "⚡ 考前冲刺极限抗遗忘曲线",
      shortName: "考前冲刺曲线",
      desc: "专为 12/6 考前最后冲刺压缩周期：2分 → 15分 → 2时 → 8时 → 1天 → 2天 → 3天，高密度拉满考场留存率！",
      stages: [
        { stage: 0, hours: 2 / 60,  label: "2分钟",  tag: "立刻抢救" },
        { stage: 1, hours: 15 / 60, label: "15分钟", tag: "短期初识" },
        { stage: 2, hours: 2,       label: "2小时",  tag: "当日二刷" },
        { stage: 3, hours: 8,       label: "8小时",  tag: "睡前巩固" },
        { stage: 4, hours: 24,      label: "1天",    tag: "隔日回炉" },
        { stage: 5, hours: 48,      label: "2天",    tag: "考前稳固" },
        { stage: 6, hours: 72,      label: "3天",    tag: "考场稳拿" }
      ]
    },
    standard: {
      id: "standard",
      name: "📅 标准艾宾浩斯 7 阶长效曲线",
      shortName: "标准艾宾浩斯",
      desc: "经典高频长期记忆曲线：5分 → 30分 → 12时 → 1天 → 2天 → 4天 → 7天 → 15天，适合日常高频稳步巩固。",
      stages: [
        { stage: 0, hours: 5 / 60,  label: "5分钟",  tag: "初次抢救" },
        { stage: 1, hours: 0.5,     label: "30分钟", tag: "半时回溯" },
        { stage: 2, hours: 12,      label: "12小时", tag: "半日巩固" },
        { stage: 3, hours: 24,      label: "1天",    tag: "1日抗遗忘" },
        { stage: 4, hours: 48,      label: "2天",    tag: "2日巩固" },
        { stage: 5, hours: 96,      label: "4天",    tag: "4日稳固" },
        { stage: 6, hours: 168,     label: "7天",    tag: "周度长记" },
        { stage: 7, hours: 360,     label: "15天",   tag: "永久铭刻" }
      ]
    }
  };

  // 首次初始化自动入队的 18 个最高频 N2 必杀条目（直击个人弱项 + 西瓜/卡酷急救 + 红蓝高频）
  var STARTER_HIGH_FREQ_KEYS = [
    "g:g01", "g:g02", "g:g03", "g:g06", "g:g14", "g:g15",
    "v:v-s14", "v:v-s09", "v:v-s39", "v:v-s11", "v:v-s12", "v:v-s13",
    "v:v-p08", "v:v-p11", "v:v-p14", "v:v-s24",
    "c:conf-xigua-ep4-a", "c:conf-kaku-part1"
  ];

  function getTodayKey(ts) {
    var d = new Date(ts || Date.now());
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function formatIntervalMs(ms) {
    if (ms <= 0) return "此刻到期";
    var mins = Math.round(ms / MINUTE_MS);
    if (mins < 1) return "< 1分钟";
    if (mins < 60) return mins + "分钟后";
    var hrs = ms / HOUR_MS;
    if (hrs < 24) {
      var hRounded = Math.round(hrs * 10) / 10;
      return (hRounded % 1 === 0 ? String(Math.round(hRounded)) : String(hRounded)) + "小时后";
    }
    var days = Math.round((hrs / 24) * 10) / 10;
    return (days % 1 === 0 ? String(Math.round(days)) : String(days)) + "天后";
  }

  function getCurve(mode) {
    return CURVES[mode] || CURVES.crunch;
  }

  function createDefaultSrsState() {
    var now = Date.now();
    var items = {};
    // 预置 18 个高频弱项处于「待复习」临界状态，首次进入即刻体验科学复习
    STARTER_HIGH_FREQ_KEYS.forEach(function (key, idx) {
      var ageHours = 1.5 + (idx % 6) * 1.2;
      items[key] = {
        stage: idx < 6 ? 0 : 1,
        ease: 2.3,
        intervalHours: idx < 6 ? 1 : 2,
        reps: 0,
        lapses: 0,
        lastReviewedAt: now - Math.round(ageHours * HOUR_MS),
        dueAt: now - (STARTER_HIGH_FREQ_KEYS.length - idx) * 60000,
        seeded: true
      };
    });
    return {
      mode: "crunch",       // 'crunch' | 'standard'
      dailyGoal: 30,        // 每日目标复习卡片数
      autoSpeak: false,     // 切卡/翻面自动朗读日语
      items: items,         // cardKey -> { stage, ease, intervalHours, reps, lapses, lastReviewedAt, dueAt }
      dailyLog: {},         // "YYYY-MM-DD" -> { reviewed: 0, again: 0, good: 0, easy: 0 }
      streakDays: 0,
      lastStudyDate: null
    };
  }

  function ensureSrsState(state) {
    if (!state.srs || !state.srs.items) {
      state.srs = createDefaultSrsState();
    } else {
      var def = createDefaultSrsState();
      state.srs.mode = CURVES[state.srs.mode] ? state.srs.mode : def.mode;
      state.srs.dailyGoal = Number(state.srs.dailyGoal) || 30;
      state.srs.dailyLog = state.srs.dailyLog || {};
      state.srs.items = state.srs.items || {};
      if (typeof state.srs.autoSpeak !== "boolean") state.srs.autoSpeak = false;
    }

    // 自动把用户已标为「🔴 红牌」或「🟡 模糊」的词条同步纳管进遗忘曲线（不覆盖已有进度）
    var now = Date.now();
    Object.keys(state.vocabStatus || {}).forEach(function (vid) {
      var st = state.vocabStatus[vid];
      var key = "v:" + vid;
      if ((st === "red" || st === "shaky") && !state.srs.items[key]) {
        state.srs.items[key] = {
          stage: st === "red" ? 0 : 1,
          ease: st === "red" ? 2.0 : 2.2,
          intervalHours: st === "red" ? 0.5 : 2,
          reps: 0,
          lapses: st === "red" ? 1 : 0,
          lastReviewedAt: now - 3 * HOUR_MS,
          dueAt: now
        };
      }
    });
    Object.keys(state.grammarStatus || {}).forEach(function (gid) {
      var st = state.grammarStatus[gid];
      var key = "g:" + gid;
      if ((st === "red" || st === "shaky") && !state.srs.items[key]) {
        state.srs.items[key] = {
          stage: st === "red" ? 0 : 1,
          ease: st === "red" ? 2.0 : 2.2,
          intervalHours: st === "red" ? 0.5 : 2,
          reps: 0,
          lapses: st === "red" ? 1 : 0,
          lastReviewedAt: now - 3 * HOUR_MS,
          dueAt: now
        };
      }
    });
    return state.srs;
  }

  // 构建全站统一的高频 SRS 知识卡目录（自动按考试频率分级 freqRank: 1=最高频 2=核心高频 3=拓展）
  function buildCatalog(state) {
    var DATA = window.N2_DATA || {};
    var list = [];
    var byKey = {};

    function addCard(card) {
      if (byKey[card.key]) return;
      byKey[card.key] = card;
      list.push(card);
    }

    // 1. 用户自定义词条/语法（最高频优先）
    (state.customItems || []).forEach(function (c) {
      var isG = c.type === "grammar";
      addCard({
        key: (isG ? "g:" : "v:") + c.id,
        rawId: c.id,
        kind: isG ? "grammar" : "vocab",
        freqRank: 1,
        badge: isG ? "✏️ 自定义语法" : "✏️ 自定义词条",
        front: c.word,
        sub: c.kana || (isG ? "自定义接续" : ""),
        meaning: c.meaning || "",
        extra: c.collocation ? "搭配：" + c.collocation : "",
        example: c.example || "",
        cn: "",
        tip: c.tip || "个人手动收录高频项",
        tts: c.word
      });
    });

    // 2. 个人亲查/冲刺/阅读/每日词 + 红宝书核心 200 词
    var allVocab = (DATA.VOCAB || []).concat(DATA.REDBOOK_VOCAB || []);
    allVocab.forEach(function (v) {
      var rank = 3;
      if (v.cat === "personal" || v.cat === "sprint") rank = 1;
      else if (v.priority === "high") rank = 2;
      var badgeMap = {
        personal: "🔥 个人亲查",
        sprint: "⚡ 冲刺高频",
        reading: "📄 真题阅读",
        daily: "📘 每日十词",
        "rb-noun": "📕 红宝书·名词",
        "rb-verb": "📕 红宝书·动词",
        "rb-adj": "📕 红宝书·形容词",
        "rb-adv": "📕 红宝书·副词",
        "rb-katakana": "📕 红宝书·外来语"
      };
      addCard({
        key: "v:" + v.id,
        rawId: v.id,
        kind: "vocab",
        freqRank: rank,
        badge: badgeMap[v.cat] || "📕 N2 词汇",
        front: v.word,
        sub: v.kana || "",
        meaning: v.meaning || "",
        extra: v.collocation ? "高频搭配：" + v.collocation : "",
        example: v.example || "",
        cn: v.translation || "",
        tip: v.tip || "",
        tts: v.word + (v.example ? "。" + v.example : "")
      });
    });

    // 3. 32 保过核心语法 + 100 蓝宝书核心语法
    var allGrammar = (DATA.GRAMMAR || []).concat(DATA.BLUEBOOK_GRAMMAR || []);
    allGrammar.forEach(function (g) {
      var isCore32 = g.id && g.id.indexOf("g") === 0 && g.id.indexOf("bb-") !== 0;
      var rank = (isCore32 && g.hot) ? 1 : g.hot ? 2 : 3;
      addCard({
        key: "g:" + g.id,
        rawId: g.id,
        kind: "grammar",
        freqRank: rank,
        badge: isCore32 ? "🔥 保过核心语法" : (g.group || "📘 蓝宝书语法"),
        front: g.pattern,
        sub: "接续：" + (g.connection || ""),
        meaning: g.meaning || "",
        extra: g.formula ? "秒分口诀：" + g.formula : "",
        example: g.example || "",
        cn: g.cn || "",
        tip: g.group || "",
        tts: g.example || g.pattern
      });
    });

    // 4. 13 张易混辨析 & 西瓜/卡酷名师急救卡（全部列为 freqRank 1！）
    (DATA.CONFUSABLES || []).forEach(function (cf) {
      var firstEx = (cf.rows && cf.rows[0] && cf.rows[0].ex) || "";
      var summary = (cf.rows || []).slice(0, 3).map(function (r) {
        return r.item + "（" + r.core + "）";
      }).join(" ｜ ");
      addCard({
        key: "c:" + cf.id,
        rawId: cf.id,
        kind: "confusable",
        freqRank: 1,
        badge: cf.badge || "⚖️ 易混辨析",
        front: cf.title,
        sub: cf.subtitle || "",
        meaning: cf.mantra || "",
        extra: summary,
        example: firstEx,
        cn: "",
        tip: cf.trap || "",
        tts: firstEx || cf.title
      });
    });

    return { list: list, byKey: byKey };
  }

  // 根据艾宾浩斯指数衰减模型计算当前瞬时记忆留存率（10% ~ 100%）
  function computeRetention(rec, mode, now) {
    if (!rec) return 0;
    var ts = now || Date.now();
    var curve = getCurve(mode);
    var stIdx = Math.max(0, Math.min(curve.stages.length - 1, rec.stage || 0));
    var intervalHours = rec.intervalHours || curve.stages[stIdx].hours || 1;
    var elapsedHours = Math.max(0, (ts - (rec.lastReviewedAt || ts)) / HOUR_MS);
    // 校准：当经过时间 = 计划复习间隔时，留存率刚好降到 ~55%（艾宾浩斯黄金复习阈值）
    var lambda = 0.5978 / Math.max(0.03, intervalHours);
    var r = Math.round(100 * Math.exp(-lambda * elapsedHours));
    return Math.max(10, Math.min(100, r));
  }

  function computeNextSchedule(rec, rating, mode) {
    var curve = getCurve(mode);
    var maxStage = curve.stages.length - 1;
    var curStage = rec ? (rec.stage || 0) : 0;
    var curEase = rec ? (rec.ease || 2.3) : 2.3;
    var nextStage = curStage;
    var nextEase = curEase;
    var mult = 1;

    if (rating === "again") {
      nextStage = 0;
      nextEase = Math.max(1.3, curEase - 0.25);
      mult = 1;
    } else if (rating === "hard") {
      nextStage = Math.min(maxStage, curStage === 0 ? 1 : curStage);
      nextEase = Math.max(1.4, curEase - 0.12);
      mult = 0.72;
    } else if (rating === "good") {
      nextStage = Math.min(maxStage, curStage + 1);
      nextEase = Math.min(2.8, curEase + 0.05);
      // 满阶后再“记得”，按 ease 倍增延长
      mult = curStage >= maxStage ? Math.min(2.2, curEase * 0.75) : 1;
    } else if (rating === "easy") {
      nextStage = Math.min(maxStage, curStage + 2);
      nextEase = Math.min(2.9, curEase + 0.15);
      mult = curStage >= maxStage - 1 ? 1.45 : 1.15;
    }

    var baseHours = curve.stages[nextStage].hours;
    var intervalHours = Math.max(2 / 60, baseHours * mult);
    var intervalMs = Math.round(intervalHours * HOUR_MS);

    return {
      nextStage: nextStage,
      nextEase: Math.round(nextEase * 100) / 100,
      intervalHours: intervalHours,
      intervalMs: intervalMs,
      label: formatIntervalMs(intervalMs)
    };
  }

  function previewRatings(rec, mode) {
    return {
      again: computeNextSchedule(rec, "again", mode),
      hard: computeNextSchedule(rec, "hard", mode),
      good: computeNextSchedule(rec, "good", mode),
      easy: computeNextSchedule(rec, "easy", mode)
    };
  }

  // 注册某条项目进入遗忘曲线（如做错题、标红牌或点“立即加入复习”）
  function enrollItem(state, key, urgent) {
    ensureSrsState(state);
    var now = Date.now();
    var existing = state.srs.items[key];
    if (!existing) {
      state.srs.items[key] = {
        stage: 0,
        ease: urgent ? 2.0 : 2.3,
        intervalHours: urgent ? 0.25 : 1,
        reps: 0,
        lapses: urgent ? 1 : 0,
        lastReviewedAt: now - 2 * HOUR_MS,
        dueAt: now
      };
      return true;
    }
    if (urgent) {
      existing.stage = 0;
      existing.lapses = (existing.lapses || 0) + 1;
      existing.ease = Math.max(1.3, (existing.ease || 2.3) - 0.2);
      existing.intervalHours = 0.25;
      existing.dueAt = now;
    }
    return false;
  }

  // 批量引入下一批高频新项进入遗忘曲线（按 freqRank 1 -> 2 -> 3 优先）
  function enrollNextHighFreqBatch(state, count, kindFilter) {
    ensureSrsState(state);
    var catalog = buildCatalog(state);
    var candidates = catalog.list.filter(function (c) {
      if (state.srs.items[c.key]) return false;
      if (kindFilter && kindFilter !== "all" && kindFilter !== "urgent") {
        if (kindFilter === "grammar" && c.kind !== "grammar" && c.kind !== "confusable") return false;
        if (kindFilter === "vocab" && c.kind !== "vocab") return false;
      }
      return true;
    });
    candidates.sort(function (a, b) {
      return a.freqRank - b.freqRank;
    });
    var picked = candidates.slice(0, count || 15);
    var now = Date.now();
    picked.forEach(function (c, i) {
      state.srs.items[c.key] = {
        stage: 0,
        ease: 2.3,
        intervalHours: 0.5,
        reps: 0,
        lapses: 0,
        lastReviewedAt: now - HOUR_MS,
        dueAt: now - (picked.length - i) * 1000
      };
    });
    return picked.length;
  }

  // 对一张卡片评分，更新遗忘曲线节点并双向同步红蓝书状态
  function rateCard(state, key, rating, nowTs) {
    ensureSrsState(state);
    var now = nowTs || Date.now();
    var mode = state.srs.mode || "crunch";
    var rec = state.srs.items[key] || { stage: 0, ease: 2.3, reps: 0, lapses: 0 };
    var plan = computeNextSchedule(rec, rating, mode);

    rec.stage = plan.nextStage;
    rec.ease = plan.nextEase;
    rec.intervalHours = plan.intervalHours;
    rec.reps = (rec.reps || 0) + 1;
    if (rating === "again") rec.lapses = (rec.lapses || 0) + 1;
    rec.lastReviewedAt = now;
    rec.dueAt = now + plan.intervalMs;
    state.srs.items[key] = rec;

    // 每日打卡日志 & 连续复习天数
    var today = getTodayKey(now);
    var log = state.srs.dailyLog[today] || { reviewed: 0, again: 0, hard: 0, good: 0, easy: 0 };
    log.reviewed++;
    log[rating] = (log[rating] || 0) + 1;
    state.srs.dailyLog[today] = log;

    if (state.srs.lastStudyDate !== today) {
      var yestKey = getTodayKey(now - 24 * HOUR_MS);
      state.srs.streakDays = state.srs.lastStudyDate === yestKey ? (state.srs.streakDays || 0) + 1 : 1;
      state.srs.lastStudyDate = today;
    }

    // 双向同步到红蓝书掌握状态
    if (key.indexOf("v:") === 0) {
      var vid = key.slice(2);
      if (rating === "again") state.vocabStatus[vid] = "red";
      else if (rating === "hard") state.vocabStatus[vid] = "shaky";
      else if (rating === "easy" || rec.stage >= 3) state.vocabStatus[vid] = "mastered";
    } else if (key.indexOf("g:") === 0) {
      var gid = key.slice(2);
      if (rating === "again") state.grammarStatus[gid] = "red";
      else if (rating === "hard") state.grammarStatus[gid] = "shaky";
      else if (rating === "easy" || rec.stage >= 3) state.grammarStatus[gid] = "mastered";
    }

    return { rec: rec, plan: plan, todayLog: log };
  }

  // 计算全局遗忘曲线统计、阶段分布与未来 24h/多日复习预报
  function getAnalytics(state, nowTs) {
    ensureSrsState(state);
    var now = nowTs || Date.now();
    var mode = state.srs.mode || "crunch";
    var curve = getCurve(mode);
    var catalog = buildCatalog(state);
    var keys = Object.keys(state.srs.items).filter(function (k) { return !!catalog.byKey[k]; });

    var dueList = [];
    var allTracked = [];
    var stageCounts = curve.stages.map(function () { return 0; });
    var retSum = 0;

    // 复习时间预报桶
    var forecast = { now: 0, h2: 0, todayRest: 0, tomorrow: 0, later: 0 };
    var endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    var endOfTomorrow = endOfToday.getTime() + 24 * HOUR_MS;

    keys.forEach(function (k) {
      var rec = state.srs.items[k];
      var card = catalog.byKey[k];
      var ret = computeRetention(rec, mode, now);
      var stIdx = Math.max(0, Math.min(curve.stages.length - 1, rec.stage || 0));
      stageCounts[stIdx]++;
      retSum += ret;

      var isDue = (rec.dueAt || 0) <= now;
      var entry = {
        key: k, card: card, rec: rec, retention: ret, isDue: isDue,
        dueInMs: Math.max(0, (rec.dueAt || 0) - now),
        stageMeta: curve.stages[stIdx]
      };
      allTracked.push(entry);
      if (isDue) {
        dueList.push(entry);
        forecast.now++;
      } else if (rec.dueAt <= now + 2 * HOUR_MS) {
        forecast.h2++;
      } else if (rec.dueAt <= endOfToday.getTime()) {
        forecast.todayRest++;
      } else if (rec.dueAt <= endOfTomorrow) {
        forecast.tomorrow++;
      } else {
        forecast.later++;
      }
    });

    // 最容易遗忘（留存率最低、到期最早）排最前面！
    dueList.sort(function (a, b) {
      if (a.retention !== b.retention) return a.retention - b.retention;
      return (a.rec.dueAt || 0) - (b.rec.dueAt || 0);
    });
    allTracked.sort(function (a, b) {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      return a.retention - b.retention;
    });

    var todayLog = state.srs.dailyLog[getTodayKey(now)] || { reviewed: 0, again: 0, hard: 0, good: 0, easy: 0 };
    var avgRetention = allTracked.length ? Math.round(retSum / allTracked.length) : 100;
    var masteredCount = allTracked.filter(function (x) { return x.rec.stage >= curve.stages.length - 2; }).length;
    var criticalCount = allTracked.filter(function (x) { return x.retention < 55; }).length;
    var unenrolledHighFreq = catalog.list.filter(function (c) { return !state.srs.items[c.key] && c.freqRank <= 2; }).length;

    return {
      mode: mode,
      curve: curve,
      totalCatalog: catalog.list.length,
      trackedCount: allTracked.length,
      dueCount: dueList.length,
      criticalCount: criticalCount,
      masteredCount: masteredCount,
      avgRetention: avgRetention,
      todayReviewed: todayLog.reviewed || 0,
      dailyGoal: state.srs.dailyGoal || 30,
      streakDays: state.srs.streakDays || 0,
      stageCounts: stageCounts,
      forecast: forecast,
      dueList: dueList,
      allTracked: allTracked,
      unenrolledHighFreq: unenrolledHighFreq
    };
  }

  // 按筛选条件获取当前复习队列（优先到期词；若全部清空可选择提前预习最低留存词）
  function getFilteredQueue(state, deckFilter, includeUpcoming) {
    var an = getAnalytics(state);
    var src = includeUpcoming ? an.allTracked : an.dueList;
    return src.filter(function (item) {
      if (deckFilter === "all") return true;
      if (deckFilter === "vocab") return item.card.kind === "vocab";
      if (deckFilter === "grammar") return item.card.kind === "grammar" || item.card.kind === "confusable";
      if (deckFilter === "urgent") return item.retention < 60 || (item.rec.lapses || 0) > 0 || item.rec.stage === 0;
      return true;
    });
  }

  // 生成高颜值交互式艾宾浩斯遗忘曲线 SVG 可视化图
  function renderCurveSvg(analytics) {
    var stages = analytics.curve.stages;
    var n = stages.length;
    var W = 620, H = 228;
    var padL = 58, padR = 24, padT = 26, padB = 48;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    function xAt(idx) {
      return padL + Math.round((idx / (n - 1)) * plotW);
    }
    function yAt(pct) {
      return padT + Math.round(((100 - pct) / 100) * plotH);
    }

    // 1. 红色虚线：无复习自然遗忘曲线（典型艾宾浩斯衰退：100% -> 58% -> 44% -> 36% -> 31% -> 25% -> 21%）
    var naturalPcts = [100, 62, 46, 36, 29, 24, 21, 18];
    var natPts = [];
    for (var i = 0; i < n; i++) {
      natPts.push(xAt(i) + "," + yAt(naturalPcts[Math.min(i, naturalPcts.length - 1)]));
    }

    // 2. 翠绿/靛蓝锯齿波：艾宾浩斯科学复习抗遗忘曲线（每次到达阈值立即拉回 100%，且衰减逐阶变缓）
    var srsPath = "M " + xAt(0) + " " + yAt(100);
    for (var j = 1; j < n; j++) {
      var prevX = xAt(j - 1);
      var curX = xAt(j);
      var dipPct = Math.min(86, 54 + j * 5.2);
      var midX = Math.round(prevX + (curX - prevX) * 0.55);
      var midY = yAt(dipPct + 14);
      srsPath += " Q " + midX + " " + midY + " " + (curX - 2) + " " + yAt(dipPct);
      srsPath += " L " + curX + " " + yAt(98);
    }

    // 3. 节点气泡（显示当前每个复习阶段停驻的词条数量！）
    var nodesSvg = stages.map(function (st, idx) {
      var cx = xAt(idx);
      var cnt = analytics.stageCounts[idx] || 0;
      var cy = yAt(idx === 0 ? 55 : Math.min(94, 62 + idx * 5));
      var fill = idx <= 1 ? "#d44237" : idx <= 3 ? "#d48008" : "#1e7a54";
      return (
        '<g>' +
          '<line x1="' + cx + '" y1="' + padT + '" x2="' + cx + '" y2="' + (H - padB) + '" stroke="rgba(23,37,66,0.08)" stroke-dasharray="3 3" />' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + (cnt > 0 ? 11 : 6) + '" fill="' + (cnt > 0 ? fill : "#cbd5e1") + '" stroke="#fff" stroke-width="2" />' +
          (cnt > 0 ? '<text x="' + cx + '" y="' + (cy + 3.5) + '" text-anchor="middle" font-size="10" font-weight="900" fill="#fff">' + cnt + '</text>' : '') +
          '<text x="' + cx + '" y="' + (H - padB + 15) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#172542">' + st.label + '</text>' +
          '<text x="' + cx + '" y="' + (H - padB + 29) + '" text-anchor="middle" font-size="9.5" fill="#616d82">Lv.' + idx + '</text>' +
        '</g>'
      );
    }).join("");

    return (
      '<svg class="srs-curve-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="艾宾浩斯遗忘曲线与抗遗忘复习分布">' +
        '<defs>' +
          '<linearGradient id="srsFill" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#1e7a54" stop-opacity="0.22"/>' +
            '<stop offset="100%" stop-color="#1e7a54" stop-opacity="0.02"/>' +
          '</linearGradient>' +
        '</defs>' +
        // 水平参考线
        '<line x1="' + padL + '" y1="' + yAt(100) + '" x2="' + (W - padR) + '" y2="' + yAt(100) + '" stroke="rgba(23,37,66,0.1)" />' +
        '<line x1="' + padL + '" y1="' + yAt(55) + '" x2="' + (W - padR) + '" y2="' + yAt(55) + '" stroke="#d48008" stroke-width="1.3" stroke-dasharray="5 4" />' +
        '<line x1="' + padL + '" y1="' + yAt(25) + '" x2="' + (W - padR) + '" y2="' + yAt(25) + '" stroke="rgba(23,37,66,0.08)" />' +
        '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="#cbd5e1" stroke-width="1.5" />' +
        '<text x="6" y="' + (yAt(100) + 4) + '" font-size="10" fill="#616d82" font-weight="700">100%</text>' +
        '<text x="6" y="' + (yAt(55) + 4) + '" font-size="10" fill="#b86b00" font-weight="800">55%线</text>' +
        '<text x="6" y="' + (yAt(25) + 4) + '" font-size="10" fill="#616d82" font-weight="700">25%</text>' +
        // 无复习红色虚线
        '<polyline fill="none" stroke="#d44237" stroke-width="2.2" stroke-dasharray="6 4" points="' + natPts.join(" ") + '" />' +
        // 科学复习锯齿曲线
        '<path d="' + srsPath + '" fill="none" stroke="#1e7a54" stroke-width="2.8" stroke-linejoin="round" />' +
        nodesSvg +
        // 图例
        '<g transform="translate(' + (padL + 8) + ', 4)">' +
          '<rect x="0" y="0" width="14" height="3" rx="1.5" fill="#1e7a54"/>' +
          '<text x="19" y="5" font-size="10.5" font-weight="800" fill="#172542">艾宾浩斯复习留存（圆点数字=当前该阶段词数）</text>' +
          '<line x1="278" y1="2" x2="294" y2="2" stroke="#d44237" stroke-width="2" stroke-dasharray="4 3"/>' +
          '<text x="299" y="5" font-size="10.5" font-weight="700" fill="#ae2b22">不复习自然遗忘</text>' +
        '</g>' +
      '</svg>'
    );
  }

  // 把当前最紧急的遗忘曲线卡片直接组装成 RPG 抗遗忘 Boss 突击战卡组！
  function buildSrsBattleDeck(state) {
    var an = getAnalytics(state);
    var catalog = buildCatalog(state);
    var pool = an.dueList.length >= 4 ? an.dueList : an.allTracked;
    if (!pool.length) return [];

    var vocabAll = catalog.list.filter(function (c) { return c.kind === "vocab"; });
    var grammarAll = catalog.list.filter(function (c) { return c.kind === "grammar"; });

    function pickDistractors(targetCard) {
      var src = targetCard.kind === "vocab" ? vocabAll : grammarAll;
      if (src.length < 4) src = catalog.list;
      var wrongs = [];
      for (var i = 0; i < src.length && wrongs.length < 20; i++) {
        var cand = src[i];
        if (cand.key !== targetCard.key && cand.meaning && cand.meaning !== targetCard.meaning) {
          wrongs.push(cand.meaning);
        }
      }
      // 简单打乱取 3 个
      for (var k = wrongs.length - 1; k > 0; k--) {
        var r = Math.floor(Math.random() * (k + 1));
        var tmp = wrongs[k]; wrongs[k] = wrongs[r]; wrongs[r] = tmp;
      }
      return wrongs.slice(0, 3);
    }

    var deck = [];
    pool.slice(0, 10).forEach(function (item) {
      var c = item.card;
      if (c.kind === "confusable") {
        // 易混卡直接调用其内置真题迷你自测！
        var cf = (window.N2_DATA.CONFUSABLES || []).find(function (x) { return x.id === c.rawId; });
        if (cf && cf.miniQuiz) {
          deck.push({
            sourceQuizId: null,
            srsKey: item.key,
            tag: "🧠 遗忘曲线抢救 · 留存率 " + item.retention + "%",
            prompt: cf.miniQuiz.q,
            options: cf.miniQuiz.options.slice(),
            answer: cf.miniQuiz.answer,
            explain: cf.miniQuiz.explain,
            hint: cf.mantra || c.meaning
          });
          return;
        }
      }
      var distractors = pickDistractors(c);
      if (distractors.length < 3) return;
      var opts = [c.meaning].concat(distractors);
      for (var s = opts.length - 1; s > 0; s--) {
        var j = Math.floor(Math.random() * (s + 1));
        var t = opts[s]; opts[s] = opts[j]; opts[j] = t;
      }
      deck.push({
        sourceQuizId: null,
        srsKey: item.key,
        tag: "🧠 遗忘曲线抢救 · " + c.badge + "（留存 " + item.retention + "%）",
        prompt: (c.kind === "vocab" ? "【抗遗忘突击】词汇「" + c.front + (c.sub ? "（" + c.sub + "）" : "") + "」的准确意思是？"
          : "【抗遗忘突击】N2 语法「" + c.front + "」的核心含义是？"),
        options: opts,
        answer: opts.indexOf(c.meaning),
        explain: c.front + " ＝ " + c.meaning + (c.extra ? " ｜ " + c.extra : "") + (c.example ? " ｜ 例：" + c.example : ""),
        hint: c.extra || c.sub || c.tip || "回想一下它的经典搭配或例句！"
      });
    });

    return deck;
  }

  window.N2_SRS = {
    CURVES: CURVES,
    getTodayKey: getTodayKey,
    formatIntervalMs: formatIntervalMs,
    createDefaultSrsState: createDefaultSrsState,
    ensureSrsState: ensureSrsState,
    buildCatalog: buildCatalog,
    computeRetention: computeRetention,
    previewRatings: previewRatings,
    enrollItem: enrollItem,
    enrollNextHighFreqBatch: enrollNextHighFreqBatch,
    rateCard: rateCard,
    getAnalytics: getAnalytics,
    getFilteredQueue: getFilteredQueue,
    renderCurveSvg: renderCurveSvg,
    buildSrsBattleDeck: buildSrsBattleDeck
  };
})();
