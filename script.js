/* ==========================================================================
   成語星圖 — 原生 JavaScript（無框架、無外部依賴）
   主要區塊：資料、儲存、音效、計時、翻牌邏輯、結算、鍵盤可及性
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "idiomStarMap.v1";
  const WRONG_REVEAL_MS = 800;
  const WRONG_SETTLE_MS = 430;
  const HINT_HIGHLIGHT_MS = 1700;
  const WIN_SETTLE_MS = 700;
  const HINTS_PER_GAME = 3;
  const COMBO_BONUS_PER_MATCH = 20;
  const MAX_COMBO_BONUS = 60;
  const HINT_COST = 30;

  /* 每張成語卡的短線索不超過 8 字；完整釋義不超過 25 字。 */
  const IDIOMS = [
    {
      idiom: "守株待兔",
      clue: "妄想不勞而獲",
      meaning: "比喻不主動努力，只妄想靠僥倖得到好處。",
      example: "與其守株待兔，不如主動爭取機會。"
    },
    {
      idiom: "畫蛇添足",
      clue: "多此一舉反壞事",
      meaning: "比喻做了多餘的事，反而把事情弄糟。",
      example: "文章已很完整，再加這段反而畫蛇添足。"
    },
    {
      idiom: "亡羊補牢",
      clue: "出事後及時補救",
      meaning: "比喻出了問題後及時補救，防止繼續受損。",
      example: "發現錯題後立即改正，可謂亡羊補牢。"
    },
    {
      idiom: "井底之蛙",
      clue: "見識狹窄的人",
      meaning: "比喻見識狹窄、目光短淺的人。",
      example: "多閱讀和旅行，才不會成為井底之蛙。"
    },
    {
      idiom: "一舉兩得",
      clue: "做一事得兩好處",
      meaning: "比喻做一件事，同時得到兩方面的好處。",
      example: "步行上學既健康又環保，真是一舉兩得。"
    },
    {
      idiom: "半途而廢",
      clue: "事情做一半放棄",
      meaning: "比喻事情做到一半就放棄，不夠堅持。",
      example: "學樂器要持之以恒，不可半途而廢。"
    },
    {
      idiom: "循序漸進",
      clue: "按步驟逐步深入",
      meaning: "比喻按照一定步驟，逐漸深入或提高。",
      example: "學習數學要循序漸進，先把基礎打好。"
    },
    {
      idiom: "精益求精",
      clue: "好還要追求更好",
      meaning: "比喻已經很好，仍然不斷追求更好。",
      example: "她反覆修改作品，力求精益求精。"
    },
    {
      idiom: "刻舟求劍",
      clue: "拘泥舊法不知變",
      meaning: "比喻拘泥於舊辦法，不懂得隨情況變通。",
      example: "環境已經改變，再刻舟求劍只會錯失良機。"
    },
    {
      idiom: "濫竽充數",
      clue: "無真本領混在內",
      meaning: "比喻沒有真才實學的人混在行家裏充數。",
      example: "合唱團選拔嚴格，誰也不能濫竽充數。"
    },
    {
      idiom: "對症下藥",
      clue: "針對問題找辦法",
      meaning: "比喻針對問題的原因，採取有效措施。",
      example: "先找出成績退步的原因，再對症下藥。"
    },
    {
      idiom: "未雨綢繆",
      clue: "事前做好準備",
      meaning: "比喻事先做好準備，以防止問題發生。",
      example: "出門前查看天氣、帶備雨具，正是未雨綢繆。"
    }
  ];

  const MODES = {
    casual: {
      name: "休閒模式",
      pairs: 8,
      seconds: 120,
      short: "休閒 · 8 對"
    },
    challenge: {
      name: "挑戰模式",
      pairs: 10,
      seconds: 90,
      short: "挑戰 · 10 對"
    }
  };

  const dom = {
    siteHeader: document.querySelector(".site-header"),
    siteFooter: document.querySelector(".site-footer"),
    mainContent: document.getElementById("main-content"),
    homeScreen: document.getElementById("home-screen"),
    homeTitle: document.getElementById("home-title"),
    gameScreen: document.getElementById("game-screen"),
    resultOverlay: document.getElementById("result-overlay"),
    resultDialog: document.getElementById("result-dialog"),
    liveRegion: document.getElementById("live-region"),
    brandLink: document.getElementById("brand-link"),
    themeToggle: document.getElementById("theme-toggle"),
    themeLabel: document.getElementById("theme-label"),
    soundToggle: document.getElementById("sound-toggle"),
    soundLabel: document.getElementById("sound-label"),
    modeCards: Array.from(document.querySelectorAll(".mode-card")),
    modeLabels: {
      casual: document.getElementById("best-casual"),
      challenge: document.getElementById("best-challenge")
    },
    gameTitle: document.getElementById("game-title"),
    gameModeMeta: document.getElementById("game-mode-meta"),
    gameBack: document.getElementById("game-back"),
    hintButton: document.getElementById("hint-btn"),
    hintCount: document.getElementById("hint-count"),
    restartButton: document.getElementById("restart-btn"),
    timeStat: document.getElementById("time-stat"),
    timeValue: document.getElementById("time-value"),
    timeProgress: document.getElementById("time-progress"),
    timeWarning: document.getElementById("time-warning"),
    scoreValue: document.getElementById("score-value"),
    bestValue: document.getElementById("best-value"),
    pairsValue: document.getElementById("pairs-value"),
    comboValue: document.getElementById("combo-value"),
    board: document.getElementById("game-board"),
    constellationLines: document.getElementById("constellation-lines"),
    boardModeLabel: document.getElementById("board-mode-label"),
    idiomCard: document.getElementById("idiom-card"),
    idiomPlaceholder: document.getElementById("idiom-placeholder"),
    idiomDetail: document.getElementById("idiom-detail"),
    idiomClue: document.getElementById("idiom-clue"),
    idiomTerm: document.getElementById("idiom-term"),
    idiomMeaning: document.getElementById("idiom-meaning"),
    idiomExampleText: document.getElementById("idiom-example-text"),
    resultKicker: document.getElementById("result-kicker"),
    resultTitle: document.getElementById("result-title"),
    resultSubtitle: document.getElementById("result-subtitle"),
    resultStars: document.getElementById("result-stars"),
    resultStarText: document.getElementById("result-star-text"),
    resultScore: document.getElementById("result-score"),
    resultTime: document.getElementById("result-time"),
    resultFlips: document.getElementById("result-flips"),
    resultCombo: document.getElementById("result-combo"),
    resultRecord: document.getElementById("result-record"),
    resultRetry: document.getElementById("result-retry"),
    resultHome: document.getElementById("result-home"),
    resultNote: document.getElementById("result-note")
  };

  function safeScore(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
  }

  function readSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  const saved = readSaved();

  const state = {
    theme: document.documentElement.dataset.theme === "light" ? "light" : "dark",
    sound: saved.sound === true,
    bests: {
      casual: safeScore(saved.best && saved.best.casual),
      challenge: safeScore(saved.best && saved.best.challenge)
    },
    mode: "casual",
    totalPairs: 8,
    totalTime: 120,
    score: 0,
    matchedPairs: 0,
    combo: 0,
    maxCombo: 0,
    comboBonus: 0,
    flips: 0,
    hintsLeft: HINTS_PER_GAME,
    hintsUsed: 0,
    timeLeft: 120,
    endAt: 0,
    winTime: null,
    timerId: null,
    roundId: 0,
    active: false,
    lockBoard: false,
    firstCard: null,
    hintActive: false,
    warnedTen: false
  };

  let audioContext = null;

  /* ------------------------------------------------------------------------
     本機儲存：theme、sound、每個難度的最高分。失敗時仍可正常遊玩。
     ------------------------------------------------------------------------ */

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme: state.theme,
          sound: state.sound,
          best: state.bests
        })
      );
    } catch (error) {
      /* 私密視窗、停用儲存或 file:// 限制：保留本次工作階段的設定。 */
    }
  }

  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    const isDark = state.theme === "dark";
    const nextLabel = isDark ? "淺色" : "深色";
    const description = isDark ? "切換至淺色主題" : "切換至深色主題";
    dom.themeLabel.textContent = nextLabel;
    dom.themeToggle.setAttribute("aria-label", description);
    dom.themeToggle.title = description;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", isDark ? "#071326" : "#f3ecdf");
    }
  }

  function applySound() {
    dom.soundToggle.classList.toggle("is-on", state.sound);
    dom.soundToggle.setAttribute("aria-pressed", String(state.sound));
    dom.soundLabel.textContent = state.sound ? "音效：開" : "音效：關";
    const description = state.sound ? "關閉音效" : "開啟音效";
    dom.soundToggle.setAttribute("aria-label", description);
    dom.soundToggle.title = description;
  }

  function updateModeBestLabels() {
    Object.keys(MODES).forEach(function (modeKey) {
      const target = dom.modeLabels[modeKey];
      const best = state.bests[modeKey];
      if (target) {
        target.textContent = best > 0 ? best + " 分" : "尚未挑戰";
      }
    });
  }

  function updateBestHud() {
    const best = state.bests[state.mode];
    dom.bestValue.textContent = best > 0 ? String(best) : "--";
  }

  /* ------------------------------------------------------------------------
     音效：Web Audio 即時合成；預設關閉，只在開啟及玩家操作後播放。
     ------------------------------------------------------------------------ */

  function getAudioContext() {
    if (!state.sound) {
      return null;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) {
        return null;
      }
      if (!audioContext) {
        audioContext = new AudioCtor();
      }
      if (audioContext.state === "suspended") {
        audioContext.resume().catch(function () {});
      }
      return audioContext;
    } catch (error) {
      return null;
    }
  }

  function playSequence(notes) {
    const context = getAudioContext();
    if (!context) {
      return;
    }
    try {
      const startAt = context.currentTime + 0.015;
      notes.forEach(function (note) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const begin = startAt + (note.start || 0);
        const duration = note.duration || 0.2;
        const volume = note.volume || 0.032;

        oscillator.type = note.type || "sine";
        oscillator.frequency.setValueAtTime(note.frequency, begin);
        gain.gain.setValueAtTime(0.0001, begin);
        gain.gain.exponentialRampToValueAtTime(volume, begin + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, begin + duration);

        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(begin);
        oscillator.stop(begin + duration + 0.035);
      });
    } catch (error) {
      /* 音效只作點綴，失敗不影響遊戲。 */
    }
  }

  function playFlipSound() {
    playSequence([{ frequency: 430, duration: 0.065, volume: 0.016 }]);
  }

  function playMatchSound() {
    playSequence([
      { frequency: 523.25, duration: 0.19, volume: 0.035 },
      { frequency: 659.25, start: 0.085, duration: 0.21, volume: 0.032 },
      { frequency: 783.99, start: 0.17, duration: 0.28, volume: 0.028 }
    ]);
  }

  function playWrongSound() {
    playSequence([
      { frequency: 220, duration: 0.15, volume: 0.026, type: "triangle" },
      { frequency: 164.81, start: 0.105, duration: 0.22, volume: 0.025, type: "triangle" }
    ]);
  }

  function playHintSound() {
    playSequence([
      { frequency: 880, duration: 0.11, volume: 0.025 },
      { frequency: 1174.66, start: 0.085, duration: 0.2, volume: 0.022 }
    ]);
  }

  function playWinSound() {
    playSequence([
      { frequency: 523.25, duration: 0.2, volume: 0.035 },
      { frequency: 659.25, start: 0.12, duration: 0.22, volume: 0.034 },
      { frequency: 783.99, start: 0.24, duration: 0.24, volume: 0.032 },
      { frequency: 1046.5, start: 0.37, duration: 0.42, volume: 0.03 }
    ]);
  }

  function playLoseSound() {
    playSequence([
      { frequency: 392, duration: 0.22, volume: 0.03, type: "triangle" },
      { frequency: 329.63, start: 0.17, duration: 0.25, volume: 0.027, type: "triangle" },
      { frequency: 261.63, start: 0.35, duration: 0.35, volume: 0.024, type: "triangle" }
    ]);
  }

  function playToggleSound() {
    playSequence([{ frequency: 660, duration: 0.12, volume: 0.022 }]);
  }

  /* ------------------------------------------------------------------------
     輔助
     ------------------------------------------------------------------------ */

  function formatTime(seconds) {
    const total = Math.max(0, Math.ceil(Number(seconds) || 0));
    const minutes = Math.floor(total / 60);
    const remainder = total % 60;
    return String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
  }

  function shuffle(list) {
    const array = list.slice();
    for (let index = array.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      const temporary = array[index];
      array[index] = array[swapIndex];
      array[swapIndex] = temporary;
    }
    return array;
  }

  function announce(message) {
    if (!dom.liveRegion) {
      return;
    }
    dom.liveRegion.textContent = "";
    window.setTimeout(function () {
      dom.liveRegion.textContent = message;
    }, 40);
  }

  function clearTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function getTimeLeft() {
    if (!state.endAt) {
      return state.timeLeft;
    }
    return Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
  }

  function documentTitle() {
    if (dom.gameScreen.hidden) {
      document.title = "成語星圖｜成語配對記憶小遊戲";
    } else {
      document.title = MODES[state.mode].name + "｜成語星圖";
    }
  }

  /* ------------------------------------------------------------------------
     畫面與 HUD
     ------------------------------------------------------------------------ */

  function updateStats() {
    dom.scoreValue.textContent = String(state.score);
    dom.pairsValue.textContent = state.matchedPairs + " / " + state.totalPairs;
    dom.comboValue.textContent = "×" + state.combo;
    const best = state.bests[state.mode];
    dom.bestValue.textContent = best > 0 ? String(best) : "--";
  }

  function updateTimerUI() {
    dom.timeValue.textContent = formatTime(state.timeLeft);
    const ratio = state.totalTime > 0 ? state.timeLeft / state.totalTime : 0;
    dom.timeProgress.style.width = Math.max(0, Math.min(100, ratio * 100)) + "%";
    const urgent = state.active && state.timeLeft <= 10 && state.timeLeft > 0;
    dom.timeStat.classList.toggle("is-urgent", urgent);
    dom.timeWarning.hidden = !urgent;
  }

  function updateHintButton() {
    dom.hintCount.textContent = state.hintsLeft + "/" + HINTS_PER_GAME;
    const unavailable =
      !state.active ||
      state.hintsLeft <= 0 ||
      state.hintActive ||
      state.lockBoard;
    dom.hintButton.classList.toggle("is-unavailable", unavailable);
    dom.hintButton.setAttribute("aria-disabled", String(unavailable));
    dom.hintButton.setAttribute(
      "aria-label",
      "使用提示，剩餘 " + state.hintsLeft + " 次，每次扣 " + HINT_COST + " 分"
    );
  }

  function resetIdiomCard() {
    dom.idiomPlaceholder.hidden = false;
    dom.idiomDetail.hidden = true;
    dom.idiomClue.hidden = true;
    dom.idiomClue.textContent = "";
    dom.idiomTerm.textContent = "";
    dom.idiomMeaning.textContent = "";
    dom.idiomExampleText.textContent = "";
    dom.idiomCard.classList.remove("is-updated");
  }

  function showIdiomCard(idiom) {
    dom.idiomPlaceholder.hidden = true;
    dom.idiomDetail.hidden = false;
    dom.idiomClue.hidden = false;
    dom.idiomClue.textContent = "短線索 · " + idiom.clue;
    dom.idiomTerm.textContent = idiom.idiom;
    dom.idiomMeaning.textContent = idiom.meaning;
    dom.idiomExampleText.textContent = idiom.example;
    dom.idiomCard.classList.remove("is-updated");
    // 重新播放一次小卡亮起的動畫。
    void dom.idiomCard.offsetWidth;
    dom.idiomCard.classList.add("is-updated");
  }

  /* ------------------------------------------------------------------------
     建立牌組與卡牌
     ------------------------------------------------------------------------ */

  function buildDeck(pairCount) {
    const chosenIdioms = shuffle(
      IDIOMS.map(function (_, index) {
        return index;
      })
    ).slice(0, pairCount);

    const deck = [];
    chosenIdioms.forEach(function (idiomIndex, pairIndex) {
      deck.push({ pairId: pairIndex, idiomIndex: idiomIndex, kind: "term" });
      deck.push({ pairId: pairIndex, idiomIndex: idiomIndex, kind: "clue" });
    });
    return shuffle(deck);
  }

  function createCard(cardData) {
    const idiom = IDIOMS[cardData.idiomIndex];
    const isTerm = cardData.kind === "term";
    const faceText = isTerm ? idiom.idiom : idiom.clue;
    const faceTag = isTerm ? "成語" : "線索";
    const faceClass = isTerm ? "card__front--term" : "card__front--clue";
    const accessibleCardName = isTerm
      ? "成語卡：" + idiom.idiom
      : "短線索卡：" + idiom.clue;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "card";
    button.dataset.pairId = String(cardData.pairId);
    button.dataset.kind = cardData.kind;
    button.dataset.idiomId = String(cardData.idiomIndex);
    button.setAttribute("aria-label", accessibleCardName + "，未翻開");
    button.setAttribute("aria-disabled", "false");
    button.innerHTML =
      '<span class="card__inner">' +
      '<span class="card__face card__back" aria-hidden="true">' +
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-star"></use></svg>' +
      "</span>" +
      '<span class="card__face card__front ' + faceClass + '" aria-hidden="true">' +
      '<span class="card__tag">' + faceTag + "</span>" +
      '<span class="card__text">' + faceText + "</span>" +
      "</span>" +
      "</span>" +
      '<span class="card__badge" aria-hidden="true"></span>';
    return button;
  }

  function renderBoard(deck) {
    const fragment = document.createDocumentFragment();
    deck.forEach(function (cardData) {
      fragment.appendChild(createCard(cardData));
    });
    dom.board.replaceChildren(fragment, dom.constellationLines);
    drawConstellationLines();
  }

  /* 配對成功後，在棋盤上以星軌線把兩張卡的中心連起來。
     線條使用 pointer-events:none，不影響滑鼠、觸控或鍵盤操作。 */
  function drawConstellationLines(newPairId) {
    if (!dom.constellationLines) {
      return;
    }
    const overlay = dom.constellationLines;
    overlay.replaceChildren();
    const width = dom.board.clientWidth;
    const height = dom.board.clientHeight;
    if (!width || !height) {
      return;
    }
    overlay.setAttribute("viewBox", "0 0 " + width + " " + height);
    const boardRect = dom.board.getBoundingClientRect();

    const groups = new Map();
    dom.board.querySelectorAll(".card.is-matched").forEach(function (card) {
      const pairId = card.dataset.pairId;
      if (!groups.has(pairId)) {
        groups.set(pairId, []);
      }
      groups.get(pairId).push(card);
    });

    groups.forEach(function (cards, pairId) {
      if (cards.length !== 2) {
        return;
      }
      const centers = cards.map(function (card) {
        const rect = card.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2 - boardRect.left,
          y: rect.top + rect.height / 2 - boardRect.top
        };
      });
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(centers[0].x));
      line.setAttribute("y1", String(centers[0].y));
      line.setAttribute("x2", String(centers[1].x));
      line.setAttribute("y2", String(centers[1].y));
      if (newPairId !== undefined && String(newPairId) === pairId) {
        line.classList.add("is-new");
      }
      overlay.appendChild(line);
    });
  }

  /* ------------------------------------------------------------------------
     計時
     ------------------------------------------------------------------------ */

  function tickTimer() {
    if (!state.active) {
      return;
    }
    const remaining = getTimeLeft();
    if (remaining !== state.timeLeft) {
      state.timeLeft = remaining;
      updateTimerUI();
      if (remaining > 0 && remaining <= 10 && !state.warnedTen) {
        state.warnedTen = true;
        announce("時間不足，還剩 " + remaining + " 秒。");
      }
      if (remaining <= 0) {
        finishGame(false);
      }
    }
  }

  function startTimer() {
    clearTimer();
    state.endAt = Date.now() + state.totalTime * 1000;
    state.timeLeft = state.totalTime;
    updateTimerUI();
    state.timerId = window.setInterval(tickTimer, 200);
  }

  /* ------------------------------------------------------------------------
     開始、重新開始、返回主頁
     ------------------------------------------------------------------------ */

  function startGame(modeKey) {
    const mode = MODES[modeKey] || MODES.casual;

    if (!dom.resultOverlay.hidden) {
      releaseModal();
    } else {
      clearTimer();
    }
    state.roundId += 1;

    state.mode = MODES[modeKey] ? modeKey : "casual";
    state.totalPairs = mode.pairs;
    state.totalTime = mode.seconds;
    state.score = 0;
    state.matchedPairs = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.comboBonus = 0;
    state.flips = 0;
    state.hintsLeft = HINTS_PER_GAME;
    state.hintsUsed = 0;
    state.timeLeft = mode.seconds;
    state.endAt = 0;
    state.winTime = null;
    state.active = true;
    state.lockBoard = false;
    state.firstCard = null;
    state.hintActive = false;
    state.warnedTen = false;

    dom.gameTitle.textContent = mode.name;
    dom.gameModeMeta.textContent = mode.pairs + " 對 · " + mode.seconds + " 秒";
    dom.boardModeLabel.textContent = mode.short;
    dom.board.dataset.cols = mode.pairs * 2 === 20 ? "5" : "4";
    dom.board.setAttribute(
      "aria-label",
      mode.name + "，共 " + mode.pairs + " 對成語卡牌"
    );

    resetIdiomCard();
    renderBoard(buildDeck(mode.pairs));
    updateStats();
    updateTimerUI();
    updateHintButton();
    updateBestHud();

    dom.gameScreen.hidden = false;
    dom.homeScreen.hidden = true;
    window.scrollTo(0, 0);
    documentTitle();

    window.requestAnimationFrame(function () {
      dom.gameTitle.focus({ preventScroll: true });
    });

    startTimer();
    announce(
      mode.name +
        "開始，共 " +
        mode.pairs +
        " 對卡牌，限時 " +
        mode.seconds +
        " 秒。"
    );
  }

  function goHome(options) {
    const focusMode = options && options.focusMode;
    clearTimer();
    state.roundId += 1;
    state.active = false;
    state.lockBoard = true;
    state.firstCard = null;
    state.hintActive = false;
    state.timerId = null;

    dom.gameScreen.hidden = true;
    dom.homeScreen.hidden = false;
    updateModeBestLabels();
    documentTitle();

    if (focusMode) {
      dom.gameScreen.hidden = true;
      dom.homeScreen.hidden = false;
      updateModeBestLabels();
      const targetCard = dom.modeCards.find(function (card) {
        return card.dataset.mode === state.mode;
      });
      if (targetCard) {
        targetCard.scrollIntoView({ block: "start" });
        targetCard.focus({ preventScroll: true });
      } else {
        window.scrollTo(0, 0);
        dom.homeTitle.focus({ preventScroll: true });
      }
    } else {
      window.scrollTo(0, 0);
      dom.homeTitle.focus({ preventScroll: true });
    }
    announce("已返回成語星圖主頁。");
  }

  /* ------------------------------------------------------------------------
     結算對話框
     ------------------------------------------------------------------------ */

  function computeStars(timeLeft, totalTime, hintsUsed) {
    const ratio = totalTime > 0 ? timeLeft / totalTime : 0;
    if (hintsUsed === 0 && ratio >= 0.35) {
      return 3;
    }
    if (hintsUsed <= 1 && ratio >= 0.15) {
      return 2;
    }
    return 1;
  }

  function populateResult(win, stars, newRecord, timeLeft) {
    const mode = MODES[state.mode];
    dom.resultKicker.textContent = win ? "星河已亮" : "差一點點";
    dom.resultTitle.textContent = win ? "星圖完成！" : "時間到了";

    if (win) {
      dom.resultSubtitle.textContent =
        stars === 3
          ? "零提示、從容完成，你把整幅星圖點亮了。"
          : "每一對都找到了，星空因你而亮。";
    } else {
      dom.resultSubtitle.textContent =
        "已經點亮 " +
        state.matchedPairs +
        " / " +
        state.totalPairs +
        " 對，下一次會更接近完整星圖。";
    }

    dom.resultStars.replaceChildren();
    for (let index = 0; index < 3; index += 1) {
      const star = document.createElement("span");
      star.className = "result-star" + (index < stars ? " is-earned" : "");
      star.innerHTML =
        '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-star"></use></svg>';
      dom.resultStars.appendChild(star);
    }
    dom.resultStars.setAttribute("aria-hidden", "true");
    dom.resultStarText.textContent =
      stars > 0 ? "獲得 " + stars + " 星，滿分 3 星。" : "本次未獲得星星。";

    dom.resultScore.textContent = String(state.score);
    dom.resultTime.textContent = formatTime(timeLeft);
    dom.resultFlips.textContent = String(state.flips);
    dom.resultCombo.textContent = "×" + state.maxCombo;
    dom.resultRecord.hidden = !newRecord;
    dom.resultRetry.textContent = win ? "再玩一次" : "再試一次";
    dom.resultNote.textContent = win
      ? "換一個節奏，再挑戰一次自己的最佳紀錄。"
      : "小提示：先記住成語的大意，再找最接近的線索卡。";

    dom.resultDialog.setAttribute(
      "aria-label",
      (win ? "遊戲成功：" : "遊戲結束：") + mode.name
    );
  }

  function openResult() {
    dom.resultOverlay.hidden = false;
    document.body.classList.add("modal-open");
    [dom.siteHeader, dom.mainContent, dom.siteFooter].forEach(function (element) {
      if (!element) {
        return;
      }
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });
    window.requestAnimationFrame(function () {
      dom.resultDialog.focus({ preventScroll: true });
    });
  }

  function releaseModal() {
    dom.resultOverlay.hidden = true;
    document.body.classList.remove("modal-open");
    [dom.siteHeader, dom.mainContent, dom.siteFooter].forEach(function (element) {
      if (!element) {
        return;
      }
      element.inert = false;
      element.removeAttribute("aria-hidden");
    });
  }

  function closeResult(action) {
    releaseModal();
    if (action === "home") {
      goHome({ focusMode: true });
    } else {
      startGame(state.mode);
    }
  }

  function finishGame(win) {
    if (!state.active) {
      return;
    }
    state.active = false;
    clearTimer();
    state.lockBoard = true;
    state.firstCard = null;

    const timeLeft = win
      ? Math.max(0, state.winTime !== null ? state.winTime : getTimeLeft())
      : 0;
    state.winTime = null;
    state.timeLeft = timeLeft;
    updateTimerUI();
    updateHintButton();

    const stars = win
      ? computeStars(timeLeft, state.totalTime, state.hintsUsed)
      : 0;
    const previousBest = state.bests[state.mode];
    let newRecord = false;

    if (win && state.score > previousBest) {
      state.bests[state.mode] = state.score;
      newRecord = true;
      persist();
      updateModeBestLabels();
    }
    updateBestHud();

    populateResult(win, stars, newRecord, timeLeft);
    openResult();
    if (win) {
      playWinSound();
    } else {
      playLoseSound();
    }
    announce(
      win
        ? "星圖完成！獲得 " + stars + " 星，得分 " + state.score + "。"
        : "時間到，已配對 " +
            state.matchedPairs +
            " 對，共 " +
            state.totalPairs +
            " 對。"
    );
  }

  /* ------------------------------------------------------------------------
     翻牌、配對、提示
     ------------------------------------------------------------------------ */

  function onCardClick(card) {
    if (
      !card ||
      !state.active ||
      state.lockBoard ||
      card.classList.contains("is-matched") ||
      card.classList.contains("is-flipped")
    ) {
      return;
    }

    const idiom = IDIOMS[Number(card.dataset.idiomId)];
    if (!idiom) {
      return;
    }

    state.flips += 1;
    card.classList.add("is-flipped");
    card.setAttribute(
      "aria-label",
      (card.dataset.kind === "term"
        ? "成語卡：" + idiom.idiom
        : "短線索卡：" + idiom.clue) + "，已翻開"
    );
    playFlipSound();

    if (!state.firstCard) {
      state.firstCard = card;
      return;
    }

    const firstCard = state.firstCard;
    state.firstCard = null;
    state.lockBoard = true;
    updateHintButton();

    const samePair =
      firstCard.dataset.pairId === card.dataset.pairId &&
      firstCard.dataset.kind !== card.dataset.kind;
    if (samePair) {
      resolveMatch(firstCard, card);
    } else {
      resolveMismatch(firstCard, card);
    }
  }

  function resolveMatch(firstCard, secondCard) {
    const idiom = IDIOMS[Number(firstCard.dataset.idiomId)];
    const cards = [firstCard, secondCard];

    cards.forEach(function (card) {
      card.classList.add("is-matched");
      card.classList.remove("is-hint");
      card.setAttribute("aria-disabled", "true");
      card.tabIndex = -1;
      const badge = card.querySelector(".card__badge");
      if (badge) {
        badge.textContent = "✦";
      }
      card.setAttribute(
        "aria-label",
        card.dataset.kind === "term"
          ? "已配對的成語卡：" + idiom.idiom
          : "已配對的短線索卡：" + idiom.clue
      );
    });

    state.matchedPairs += 1;
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);

    let comboBonus = 0;
    if (state.combo >= 2) {
      const remainingBonus = Math.max(0, MAX_COMBO_BONUS - state.comboBonus);
      comboBonus = Math.min(COMBO_BONUS_PER_MATCH, remainingBonus);
      state.comboBonus += comboBonus;
    }
    const points = 100 + comboBonus;
    state.score += points;

    showIdiomCard(idiom);
    updateStats();
    playMatchSound();
    window.requestAnimationFrame(function () {
      drawConstellationLines(firstCard.dataset.pairId);
    });

    let message =
      "配對成功：" + idiom.idiom + "，" + idiom.clue + "。加 " + points + " 分";
    if (comboBonus > 0) {
      message += "，其中連擊獎勵 " + comboBonus + " 分";
    }
    message += "。";

    if (state.matchedPairs === state.totalPairs) {
      message += "整幅星圖完成了。";
      announce(message);
      state.winTime = getTimeLeft();
      state.timeLeft = state.winTime;
      clearTimer();
      state.lockBoard = true;
      updateTimerUI();
      updateHintButton();
      const roundId = state.roundId;
      window.setTimeout(function () {
        if (roundId === state.roundId && state.active) {
          finishGame(true);
        }
      }, WIN_SETTLE_MS);
    } else {
      announce(message);
      state.lockBoard = false;
      updateHintButton();
    }
  }

  function resolveMismatch(firstCard, secondCard) {
    const cards = [firstCard, secondCard];
    const roundId = state.roundId;

    state.combo = 0;
    cards.forEach(function (card) {
      card.classList.add("is-wrong");
      const badge = card.querySelector(".card__badge");
      if (badge) {
        badge.textContent = "×";
      }
    });
    updateStats();
    playWrongSound();
    announce("這兩張卡不是一對，連擊歸零。");

    window.setTimeout(function () {
      if (roundId !== state.roundId || !state.active) {
        return;
      }
      cards.forEach(function (card) {
        card.classList.remove("is-wrong");
        card.classList.remove("is-flipped");
        const badge = card.querySelector(".card__badge");
        if (badge) {
          badge.textContent = "";
        }
        const idiom = IDIOMS[Number(card.dataset.idiomId)];
        card.setAttribute(
          "aria-label",
          (card.dataset.kind === "term"
            ? "成語卡：" + idiom.idiom
            : "短線索卡：" + idiom.clue) + "，未翻開"
        );
      });

      window.setTimeout(function () {
        if (roundId !== state.roundId || !state.active) {
          return;
        }
        state.lockBoard = false;
        updateHintButton();
      }, WRONG_SETTLE_MS);
    }, WRONG_REVEAL_MS);
  }

  function useHint() {
    if (
      !state.active ||
      state.hintsLeft <= 0 ||
      state.hintActive ||
      state.lockBoard
    ) {
      return;
    }

    const groups = new Map();
    Array.from(dom.board.querySelectorAll(".card")).forEach(function (card) {
      if (card.classList.contains("is-matched")) {
        return;
      }
      const key = card.dataset.pairId;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(card);
    });

    const availablePairs = Array.from(groups.values()).filter(function (cards) {
      return cards.length === 2;
    });
    if (availablePairs.length === 0) {
      return;
    }

    const chosenPair =
      availablePairs[Math.floor(Math.random() * availablePairs.length)];

    state.hintsLeft -= 1;
    state.hintsUsed += 1;
    state.score = Math.max(0, state.score - HINT_COST);
    state.hintActive = true;

    chosenPair.forEach(function (card) {
      card.classList.add("is-hint");
    });
    updateStats();
    updateHintButton();
    playHintSound();
    announce(
      "提示已使用，扣除 " +
        HINT_COST +
        " 分，剩餘 " +
        state.hintsLeft +
        " 次。留意被高亮的兩張卡。"
    );

    const roundId = state.roundId;
    window.setTimeout(function () {
      if (roundId !== state.roundId) {
        return;
      }
      chosenPair.forEach(function (card) {
        card.classList.remove("is-hint");
      });
      state.hintActive = false;
      if (state.active) {
        updateHintButton();
        announce("提示高亮已結束。");
      }
    }, HINT_HIGHLIGHT_MS);
  }

  /* ------------------------------------------------------------------------
     事件
     ------------------------------------------------------------------------ */

  dom.modeCards.forEach(function (card) {
    card.addEventListener("click", function () {
      startGame(card.dataset.mode);
    });
  });

  dom.themeToggle.addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme();
    persist();
  });

  dom.soundToggle.addEventListener("click", function () {
    state.sound = !state.sound;
    applySound();
    persist();
    if (state.sound) {
      playToggleSound();
    }
  });

  dom.brandLink.addEventListener("click", function (event) {
    event.preventDefault();
    if (!dom.resultOverlay.hidden) {
      return;
    }
    if (dom.gameScreen.hidden) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      dom.homeTitle.focus({ preventScroll: true });
    } else {
      goHome();
    }
  });

  dom.gameBack.addEventListener("click", function () {
    goHome();
  });

  dom.restartButton.addEventListener("click", function () {
    startGame(state.mode);
  });

  dom.hintButton.addEventListener("click", function () {
    useHint();
  });

  dom.board.addEventListener("click", function (event) {
    const card =
      event.target instanceof Element ? event.target.closest(".card") : null;
    if (card && dom.board.contains(card)) {
      onCardClick(card);
    }
  });

  dom.resultRetry.addEventListener("click", function () {
    closeResult("retry");
  });

  dom.resultHome.addEventListener("click", function () {
    closeResult("home");
  });

  window.addEventListener("resize", function () {
    window.requestAnimationFrame(function () {
      drawConstellationLines();
    });
  });

  document.addEventListener("keydown", function (event) {
    if (dom.resultOverlay.hidden) {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeResult("home");
      return;
    }
    if (event.key !== "Tab") {
      return;
    }

    const focusable = Array.from(
      dom.resultOverlay.querySelectorAll("button, a[href], [tabindex]")
    ).filter(function (element) {
      return (
        !element.disabled &&
        element.getAttribute("aria-hidden") !== "true" &&
        element.tabIndex !== -1 &&
        element.offsetParent !== null
      );
    });
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dom.resultDialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ------------------------------------------------------------------------
     初始化
     ------------------------------------------------------------------------ */

  applyTheme();
  applySound();
  updateModeBestLabels();
  resetIdiomCard();
  documentTitle();
})();
