document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("surpriseBtn");
    const message = document.getElementById("message");
    const welcome = document.getElementById("welcomeScreen");
    const screenTwo = document.getElementById("screenTwo");

    const nextBtn = document.getElementById("nextBtn");
    const backToMenuBtn = document.getElementById("backToMenuBtn");
    const screenThree = document.getElementById("screenThree");
    const worldStage = screenThree ? screenThree.querySelector(".world-stage") : null;
    const kittyHouseBackdrop = document.getElementById("kittyHouseBackdrop");
    const gameKittyContainer = document.getElementById("gameKittyContainer");
    const gameKittyImg = document.getElementById("gameKittyImg");
    const dialogueBox = document.getElementById("dialogueBox");
    const speakerName = dialogueBox ? dialogueBox.querySelector(".speaker-name") : null;
    const dialogueText = document.getElementById("dialogueText");
    const choicesContainer = document.getElementById("choicesContainer");
    const skipBtn = document.getElementById("skipBtn");

    const friendKittyContainer = document.getElementById("friendKittyContainer");
    const friendKittyImg = document.getElementById("friendKittyImg");

    const cakeSurpriseStage = document.getElementById("cakeSurpriseStage");
    const giftMachine = document.getElementById("giftMachine");

    const mailNotif = document.getElementById("mailNotif");
    const letterOverlay = document.getElementById("letterOverlay");
    const closeLetterBtn = document.getElementById("closeLetterBtn");
    const letterPicks = document.getElementById("letterPicks");
    const replayBtn = document.getElementById("replayBtn");

    const joujouAnswers = {};

    // === تحميل مسبق كامل للصور قبل السماح بالاستخدام ===
    const preloaderOverlay = document.getElementById("preloaderOverlay");
    const preloaderPercent = document.getElementById("preloaderPercent");

    const EXTRA_PRELOAD_IMAGES = [
        "images/logo.png",
        "images/kitty.png",
        "images/kitty-happy.png",
        "images/kitty-walk.png",
        "images/kitty-happy-full.png",
        "images/kitty-mad.png",
        "images/kitty-sad.png",
        "images/kitty-friend.png",
        "images/kitty-house.jpg",
        "images/birthday-table.png",
        "images/birthday-cake.png",
        "images/memory/card-back.webp"
    ];

    function preloadAllAssets() {
        const domImgs = Array.from(document.images).map((img) => img.getAttribute("src")).filter(Boolean);
        const allSources = Array.from(new Set([...domImgs, ...EXTRA_PRELOAD_IMAGES]));

        let loadedCount = 0;
        const total = Math.max(1, allSources.length);

        const updateProgress = () => {
            const pct = Math.min(100, Math.round((loadedCount / total) * 100));
            if (preloaderPercent) preloaderPercent.textContent = `${pct}%`;
        };

        const finishPreloader = () => {
            if (preloaderPercent) preloaderPercent.textContent = "100%";
            if (!preloaderOverlay) return;
            preloaderOverlay.classList.add("is-done");
            setTimeout(() => {
                preloaderOverlay.remove();
            }, 500);
        };

        const imagePromises = allSources.map((src) => new Promise((resolve) => {
            const img = new Image();
            const done = () => {
                loadedCount++;
                updateProgress();
                resolve();
            };
            img.onload = done;
            img.onerror = done;
            img.src = src;
        }));

        const windowLoadPromise = new Promise((resolve) => {
            if (document.readyState === "complete") {
                resolve();
            } else {
                window.addEventListener("load", resolve, { once: true });
            }
        });

        const safetyTimeout = new Promise((resolve) => setTimeout(resolve, 12000));

        updateProgress();
        Promise.race([
            Promise.all([...imagePromises, windowLoadPromise]),
            safetyTimeout
        ]).then(finishPreloader);
    }

    preloadAllAssets();

    // === المؤثرات الصوتية (Web Audio API) ===
    let audioCtx = null;
    let isSoundMuted = false;

    function getAudioCtx() {
        if (isSoundMuted) return null;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        return audioCtx;
    }

    function playTone(freq, duration = 0.14, type = "sine", gainVal = 0.08, delay = 0) {
        const ctx = getAudioCtx();
        if (!ctx) return;

        const safeGain = Math.max(0.0001, Math.min(0.22, gainVal));
        const startTime = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(safeGain, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.02);
    }

    const SFX = {
        click: () => playTone(620, 0.07, "triangle", 0.06),
        kuromiEnter: () => {
            playTone(440, 0.12, "sine", 0.07, 0);
            playTone(370, 0.16, "triangle", 0.07, 0.11);
        },
        houseChime: () => {
            playTone(523.25, 0.14, "sine", 0.07, 0);
            playTone(659.25, 0.14, "sine", 0.07, 0.1);
            playTone(783.99, 0.24, "sine", 0.08, 0.2);
        },
        tableDrop: () => playTone(135, 0.18, "sine", 0.15, 0),
        cakeDrop: () => {
            playTone(320, 0.09, "triangle", 0.09, 0);
            playTone(587.33, 0.18, "sine", 0.08, 0.07);
        },
        letterOpen: () => {
            playTone(587.33, 0.12, "sine", 0.07, 0);
            playTone(880, 0.22, "sine", 0.07, 0.1);
        }
    };

    // === الواجهة الرئيسية اليسارية + استمرار الموسيقى والشريط العائم ===
    const launcherPanel = document.getElementById("launcherPanel");
    const closePanelBtn = document.getElementById("closePanelBtn");
    const musicMenuBtn = document.getElementById("musicMenuBtn");
    const guideMenuBtn = document.getElementById("guideMenuBtn");
    const miniGamesMenuBtn = document.getElementById("miniGamesMenuBtn");
    const musicPanel = document.getElementById("musicPanel");
    const guidePanel = document.getElementById("guidePanel");
    const miniGamesPanel = document.getElementById("miniGamesPanel");
    const miniGamesScreen = document.getElementById("miniGamesScreen");
    const exitArcadeBtn = document.getElementById("exitArcadeBtn");
    const miniGameHost = document.getElementById("miniGameHost");
    const arcadeWelcomeScreen = document.getElementById("arcadeWelcomeScreen");
    const gamesLibrary = document.getElementById("gamesLibrary");
    const enterArcadeBtn = document.getElementById("enterArcadeBtn");
    const backToArcadeBtn = document.getElementById("backToArcadeBtn");
    const giftMachineGameCard = document.getElementById("giftMachineGameCard");
    const playGiftMachineBtn = document.getElementById("playGiftMachineBtn");
    const playMemoryMatchBtn = document.getElementById("playMemoryMatchBtn");
    const playCutePuzzleBtn = document.getElementById("playCutePuzzleBtn");
    const playWouldYouRatherBtn = document.getElementById("playWouldYouRatherBtn");
    const toggleMuteBtn = document.getElementById("toggleMuteBtn");
    const playPauseSongBtn = document.getElementById("playPauseSongBtn");
    const musicVolumeSlider = document.getElementById("musicVolumeSlider");
    const nowPlayingLabel = document.getElementById("nowPlayingLabel");
    const songItems = Array.from(document.querySelectorAll(".song-item"));

    const floatingAudioBar = document.getElementById("floatingAudioBar");
    const miniPlayPauseBtn = document.getElementById("miniPlayPauseBtn");
    const miniMuteBtn = document.getElementById("miniMuteBtn");
    const miniTrackLabel = document.getElementById("miniTrackLabel");

    const TRACKS = [
        { title: "Strawberry Tea Party", notes: [523.25, 659.25, 783.99, 659.25], src: "audio/track1.mp3" },
        { title: "Kuromi Midnight Waltz", notes: [440, 523.25, 659.25, 587.33], src: "audio/track2.mp3" },
        { title: "Joujou's 15th Chime", notes: [587.33, 739.99, 880, 739.99], src: "audio/track3.mp3" }
    ];

    let activeLauncherTab = null;
    let currentTrackIdx = 0;
    let isSongPlaying = false;
    let bgmTimer = null;
    let noteStep = 0;
    let bgmGainLevel = 1.0;

    const bgmAudio = new Audio();
    bgmAudio.loop = true;
    bgmAudio.volume = bgmGainLevel;

    function syncAudioStatusUI(playing, trackTitle = "") {
        const statusEl = document.getElementById("audioStatus");
        const textEl = document.getElementById("audioStatusText");
        if (!statusEl || !textEl) return;

        statusEl.dataset.state = playing ? "playing" : "paused";
        textEl.textContent = playing
            ? (trackTitle ? `Playing: ${trackTitle}` : "Music Playing")
            : "Music Paused";
    }

    function syncAudioUI() {
        const track = TRACKS[currentTrackIdx] || TRACKS[0];
        const statusText = isSoundMuted
            ? `Muted: ${track.title}`
            : isSongPlaying
                ? `Playing: ${track.title}`
                : `Paused: ${track.title}`;

        if (nowPlayingLabel) nowPlayingLabel.textContent = statusText;
        if (miniTrackLabel) miniTrackLabel.textContent = track.title;

        if (playPauseSongBtn) {
            playPauseSongBtn.textContent = isSongPlaying ? "Pause Song" : "Play Song";
        }
        if (miniPlayPauseBtn) {
            miniPlayPauseBtn.textContent = isSongPlaying ? "⏸" : "▶";
        }
        if (toggleMuteBtn) {
            toggleMuteBtn.textContent = isSoundMuted ? "Mute: ON" : "Mute: OFF";
        }
        if (miniMuteBtn) {
            miniMuteBtn.textContent = isSoundMuted ? "🔇" : "🔊";
        }

        syncAudioStatusUI(isSongPlaying && !isSoundMuted, track.title);
    }

    function closeLauncherPanel(playSound = true) {
        if (playSound) SFX.click();
        activeLauncherTab = null;
        if (launcherPanel) launcherPanel.classList.remove("is-open");
        if (musicPanel) musicPanel.classList.remove("active");
        if (guidePanel) guidePanel.classList.remove("active");
        if (miniGamesPanel) miniGamesPanel.classList.remove("active");
        if (musicMenuBtn) {
            musicMenuBtn.classList.remove("is-selected");
            musicMenuBtn.setAttribute("aria-expanded", "false");
        }
        if (guideMenuBtn) {
            guideMenuBtn.classList.remove("is-selected");
            guideMenuBtn.setAttribute("aria-expanded", "false");
        }
        if (miniGamesMenuBtn) {
            miniGamesMenuBtn.classList.remove("is-selected");
            miniGamesMenuBtn.setAttribute("aria-expanded", "false");
        }
    }

    function switchLauncherTab(tab) {
        if (tab === "miniGames") {
            SFX.click();
            closeLauncherPanel(false);
            if (miniGamesScreen) miniGamesScreen.hidden = false;
            if (arcadeWelcomeScreen) arcadeWelcomeScreen.hidden = false;
            if (gamesLibrary) gamesLibrary.hidden = true;
            if (miniGameHost) { miniGameHost.hidden = true; miniGameHost.innerHTML = ""; }
            return;
        }
        if (activeLauncherTab === tab && launcherPanel && launcherPanel.classList.contains("is-open")) {
            closeLauncherPanel(true);
            return;
        }

        SFX.click();
        activeLauncherTab = tab;
        if (launcherPanel) launcherPanel.classList.add("is-open");
        if (musicPanel) musicPanel.classList.toggle("active", tab === "music");
        if (guidePanel) guidePanel.classList.toggle("active", tab === "guide");
        if (musicMenuBtn) {
            musicMenuBtn.classList.toggle("is-selected", tab === "music");
            musicMenuBtn.setAttribute("aria-expanded", String(tab === "music"));
        }
        if (guideMenuBtn) {
            guideMenuBtn.classList.toggle("is-selected", tab === "guide");
            guideMenuBtn.setAttribute("aria-expanded", String(tab === "guide"));
        }
        if (miniGamesMenuBtn) {
            miniGamesMenuBtn.classList.toggle("is-selected", tab === "miniGames");
            miniGamesMenuBtn.setAttribute("aria-expanded", String(tab === "miniGames"));
        }
    }

    function stopBgmLoop() {
        clearInterval(bgmTimer);
        bgmTimer = null;
        bgmAudio.pause();
    }

    function startBgmLoop() {
        stopBgmLoop();
        const track = TRACKS[currentTrackIdx] || TRACKS[0];
        isSongPlaying = true;
        syncAudioUI();

        bgmAudio.src = track.src;
        bgmAudio.volume = bgmGainLevel;
        bgmAudio.muted = isSoundMuted;
        bgmAudio.play().catch(() => {
            noteStep = 0;
            bgmTimer = setInterval(() => {
                if (isSoundMuted || !isSongPlaying) return;
                const freq = track.notes[noteStep % track.notes.length];
                const synthGain = Math.min(0.16, 0.11 * bgmGainLevel);
                playTone(freq, 0.28, "sine", synthGain, 0);
                noteStep++;
            }, 460);
        });
    }

    function togglePlayPauseMusic() {
        SFX.click();
        if (isSongPlaying) {
            isSongPlaying = false;
            stopBgmLoop();
            syncAudioUI();
        } else {
            startBgmLoop();
        }
    }

    function toggleMuteMusic() {
        isSoundMuted = !isSoundMuted;
        bgmAudio.muted = isSoundMuted;
        if (!isSoundMuted) SFX.click();
        syncAudioUI();
    }

    songItems.forEach((item) => {
        item.addEventListener("click", () => {
            SFX.click();
            currentTrackIdx = Number(item.dataset.track) || 0;
            songItems.forEach((el) => el.classList.toggle("active", el === item));
            startBgmLoop();
        });
    });

    if (musicMenuBtn) musicMenuBtn.addEventListener("click", () => switchLauncherTab("music"));
    if (guideMenuBtn) guideMenuBtn.addEventListener("click", () => switchLauncherTab("guide"));
    if (miniGamesMenuBtn) miniGamesMenuBtn.addEventListener("click", () => switchLauncherTab("miniGames"));
    if (exitArcadeBtn) exitArcadeBtn.addEventListener("click", () => {
        SFX.click();
        if (miniGamesScreen) miniGamesScreen.hidden = true;
    });
    if (enterArcadeBtn) enterArcadeBtn.addEventListener("click", () => {
        SFX.click();
        if (arcadeWelcomeScreen) arcadeWelcomeScreen.hidden = true;
        if (gamesLibrary) gamesLibrary.hidden = false;
    });
    if (backToArcadeBtn) backToArcadeBtn.addEventListener("click", () => {
        SFX.click();
        if (gamesLibrary) gamesLibrary.hidden = true;
        if (arcadeWelcomeScreen) arcadeWelcomeScreen.hidden = false;
    });

    function openMemoryMatch(host, onBack) {
        if (!host) return;

        const ALL_CARDS = [
            { id: "ribbon", src: "images/memory/card-1.png", alt: "Ribbon" },
            { id: "heart", src: "images/memory/card-2.png", alt: "Heart" },
            { id: "strawberry", src: "images/memory/card-3.png", alt: "Strawberry" },
            { id: "moon", src: "images/memory/card-4.png", alt: "Moon" },
            { id: "cake", src: "images/memory/card-5.png", alt: "Cake" },
            { id: "kuromi", src: "images/memory/card-6.png", alt: "Kuromi" },
            { id: "star", src: "images/memory/card-7.png", alt: "Star" },
            { id: "cherry", src: "images/memory/card-8.png", alt: "Cherry" },
            { id: "bag", src: "images/memory/card-9.png", alt: "Kitty Bag" },
            { id: "balloons", src: "images/memory/card-10.png", alt: "Balloons" }
        ];

        const LEVELS = {
            easy: { label: "Easy", pairs: 6, cols: 4 },
            normal: { label: "Normal", pairs: 8, cols: 4 },
            hard: { label: "Hard", pairs: 10, cols: 5 }
        };

        const BEST_KEY = "joujou_memory_best_v1";

        const loadBestMap = () => {
            try {
                const parsed = JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
                return parsed && typeof parsed === "object" ? parsed : {};
            } catch {
                return {};
            }
        };

        const saveBestForLevel = (levelKey, moves, seconds) => {
            const map = loadBestMap();
            const prev = map[levelKey];
            const isBetter =
                !prev ||
                moves < prev.moves ||
                (moves === prev.moves && seconds < prev.seconds);

            if (isBetter) {
                map[levelKey] = { moves, seconds };
                try {
                    localStorage.setItem(BEST_KEY, JSON.stringify(map));
                } catch {
                    // تجاهل أخطاء التخزين
                }
            }
            return isBetter;
        };

        const formatTime = (totalSec) => {
            const mins = Math.floor(totalSec / 60);
            const secs = totalSec % 60;
            return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
        };

        const buildPairsForLevel = (levelKey) => {
            const cfg = LEVELS[levelKey] || LEVELS.normal;
            const list = [];
            for (let i = 0; i < cfg.pairs; i++) {
                const base = ALL_CARDS[i % ALL_CARDS.length];
                list.push({
                    id: `${base.id}_${i}`,
                    src: base.src,
                    alt: base.alt
                });
            }
            return list;
        };

        let currentLevel = "normal";
        let timerId = null;
        let streakToastTimer = null;

        const stopTimer = () => {
            if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
        };

        const renderLevel = (levelKey) => {
            stopTimer();
            clearTimeout(streakToastTimer);
            currentLevel = LEVELS[levelKey] ? levelKey : "normal";

            const cfg = LEVELS[currentLevel];
            const pairs = buildPairsForLevel(currentLevel);
            const deck = [...pairs, ...pairs];

            for (let i = deck.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [deck[i], deck[j]] = [deck[j], deck[i]];
            }

            let firstCard = null;
            let secondCard = null;
            let lockBoard = false;
            let moves = 0;
            let matchedPairs = 0;
            let streak = 0;
            let bestStreak = 0;
            let elapsedSeconds = 0;
            let timerStarted = false;

            const bestMap = loadBestMap();
            const savedBest = bestMap[currentLevel];
            const bestText = savedBest
                ? `Best: ${savedBest.moves} moves · ${formatTime(savedBest.seconds)}`
                : "Best: --";

            host.innerHTML = `
                <div class="gift-machine-card memory-game-card">
                    <button type="button" class="mini-game-back-btn" id="memoryBackBtn">← Back to games</button>
                    <div class="gift-machine-heading">
                        <span>🃏 Memory Match</span>
                        <small id="memoryBestLabel">${bestText}</small>
                    </div>
                    <div class="memory-level-bar" role="group" aria-label="Difficulty levels">
                        ${Object.entries(LEVELS).map(([key, item]) => `
                            <button
                                type="button"
                                class="memory-level-btn ${key === currentLevel ? "is-active" : ""}"
                                data-level="${key}"
                            >${item.label} (${item.pairs})</button>
                        `).join("")}
                    </div>
                    <div class="memory-meta-row">
                        <span id="memoryStats">Moves: 0 · 0 / ${pairs.length}</span>
                        <span id="memoryTimer">⏱ 00:00</span>
                        <span id="memoryStreak">Streak: 0</span>
                    </div>
                    <div class="memory-streak-toast" id="memoryStreakToast" aria-live="polite"></div>
                    <p class="gift-machine-hint">Flip two cards and match all pairs Joujou!</p>
                    <div class="memory-grid" id="memoryGrid" style="grid-template-columns: repeat(${cfg.cols}, minmax(0, 1fr));"></div>
                    <div class="memory-actions">
                        <button type="button" class="gift-action-btn" id="memoryRestartBtn">Restart ↻</button>
                    </div>
                    <div class="gift-message-card" id="memoryWinCard" hidden></div>
                </div>
            `;

            const grid = host.querySelector("#memoryGrid");
            const stats = host.querySelector("#memoryStats");
            const timerEl = host.querySelector("#memoryTimer");
            const streakEl = host.querySelector("#memoryStreak");
            const toastEl = host.querySelector("#memoryStreakToast");
            const bestLabel = host.querySelector("#memoryBestLabel");
            const winCard = host.querySelector("#memoryWinCard");
            const backBtn = host.querySelector("#memoryBackBtn");
            const restartBtn = host.querySelector("#memoryRestartBtn");

            const startTimerIfNeeded = () => {
                if (timerStarted) return;
                timerStarted = true;
                timerId = setInterval(() => {
                    elapsedSeconds++;
                    if (timerEl) timerEl.textContent = `⏱ ${formatTime(elapsedSeconds)}`;
                }, 1000);
            };

            const showStreakMessage = (currentStreak) => {
                if (!toastEl) return;
                let msg = "Great! ✨";
                if (currentStreak >= 4) msg = `Perfect! 🔥 x${currentStreak}`;
                else if (currentStreak === 3) msg = "Awesome! 💜 x3";
                else if (currentStreak === 2) msg = "Great! 💗 x2";

                toastEl.textContent = msg;
                toastEl.classList.remove("is-visible");
                void toastEl.offsetWidth;
                toastEl.classList.add("is-visible");

                clearTimeout(streakToastTimer);
                streakToastTimer = setTimeout(() => {
                    toastEl.classList.remove("is-visible");
                }, 1100);
            };

            const updateStats = () => {
                stats.textContent = `Moves: ${moves} · ${matchedPairs} / ${pairs.length}`;
                streakEl.textContent = streak > 1 ? `Streak: ${streak} 🔥` : `Streak: ${streak}`;
            };

            

                           
deck.forEach((item) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "memory-card";
    card.dataset.cardId = item.id;
    card.setAttribute("aria-label", "Hidden card");

    card.innerHTML = `
        <span class="memory-card-face memory-card-back">
            <img
                src="images/memory/card-back.webp"
                alt=""
                class="memory-card-back-img"
                draggable="false"
                onerror="this.parentElement.textContent='✦';"
            >
        </span>

        <span class="memory-card-face memory-card-front">
            <img src="${item.src}" alt="${item.alt}" class="memory-card-img" draggable="false">
        </span>
    `;

    card.addEventListener("click", () => {
        if (
            lockBoard ||
            card.classList.contains("is-flipped") ||
            card.classList.contains("is-matched")
        ) return;

        startTimerIfNeeded();

        card.classList.add("is-flipped");
        card.setAttribute("aria-label", item.alt);

        if (!firstCard) {
            firstCard = card;
            return;
        }

        secondCard = card;
        moves++;
        lockBoard = true;

        const isMatch =
            firstCard.dataset.cardId === secondCard.dataset.cardId;

        if (isMatch) {
            firstCard.classList.add("is-matched");
            secondCard.classList.add("is-matched");

            matchedPairs++;
            streak++;

            if (streak > bestStreak) bestStreak = streak;

            updateStats();

            if (streak >= 2) {
                showStreakMessage(streak);
            }

            spawnHearts(streak >= 3 ? 10 : 6);

            firstCard = null;
            secondCard = null;
            lockBoard = false;

            if (matchedPairs === pairs.length) {
                stopTimer();

                const isNewRecord = saveBestForLevel(
                    currentLevel,
                    moves,
                    elapsedSeconds
                );

                const updatedBest = loadBestMap()[currentLevel];

                if (updatedBest && bestLabel) {
                    bestLabel.textContent =
                        `Best: ${updatedBest.moves} moves · ${formatTime(updatedBest.seconds)}`;
                }

                SFX.letterOpen();
                spawnHearts(14);

                winCard.hidden = false;
                winCard.innerHTML = `
                    <strong>${isNewRecord ? "New Record! 🏆💗" : "Perfect Match! 💗"}</strong>
                    <p>Level: ${cfg.label} · Moves: ${moves} · Time: ${formatTime(elapsedSeconds)} · Best Streak: x${Math.max(1, bestStreak)}</p>
                `;
            }
        } else {
            streak = 0;
            updateStats();

            const first = firstCard;
            const second = secondCard;

            setTimeout(() => {
                first.classList.remove("is-flipped");
                second.classList.remove("is-flipped");

                first.setAttribute("aria-label", "Hidden card");
                second.setAttribute("aria-label", "Hidden card");

                firstCard = null;
                secondCard = null;
                lockBoard = false;
            }, 650);
        }
    });

    grid.appendChild(card);
});



            host.querySelectorAll(".memory-level-btn").forEach((btn) => {
                btn.addEventListener("click", () => {
                    const nextLevel = btn.dataset.level;
                    if (!nextLevel || nextLevel === currentLevel) return;
                    SFX.click();
                    renderLevel(nextLevel);
                });
            });

            restartBtn.addEventListener("click", () => {
                SFX.click();
                renderLevel(currentLevel);
            });

            backBtn.addEventListener("click", () => {
                stopTimer();
                clearTimeout(streakToastTimer);
                SFX.click();
                if (onBack) onBack();
            });
        };

        renderLevel(currentLevel);
    }

    // === Blocks Puzzle (8x8 مطوّر: حفظ Best، تدوير، شكل 3x3، كومبو، أنميشن مسح، شاشة نهاية) ===
    function openCutePuzzle(host, onBack) {
        if (!host) return;

        const GRID_SIZE = 8;
        const BEST_STORAGE_KEY = "joujou_blocks_best_v1";

        const SHAPES = [
            { name: "dot", color: "pink", cells: [[0, 0]] },
            { name: "h2", color: "purple", cells: [[0, 0], [0, 1]] },
            { name: "h3", color: "blue", cells: [[0, 0], [0, 1], [0, 2]] },
            { name: "h4", color: "mint", cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
            { name: "sq2", color: "yellow", cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
            { name: "sq3", color: "pink", cells: [
                [0, 0], [0, 1], [0, 2],
                [1, 0], [1, 1], [1, 2],
                [2, 0], [2, 1], [2, 2]
            ] },
            { name: "L", color: "mint", cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
            { name: "J", color: "purple", cells: [[0, 1], [1, 1], [2, 1], [2, 0]] },
            { name: "T", color: "blue", cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
            { name: "Z", color: "yellow", cells: [[0, 0], [0, 1], [1, 1], [1, 2]] }
        ];

        const loadBestScore = () => {
            try {
                const raw = localStorage.getItem(BEST_STORAGE_KEY);
                const parsed = Number(raw);
                return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
            } catch {
                return 0;
            }
        };

        const saveBestScore = (val) => {
            try {
                localStorage.setItem(BEST_STORAGE_KEY, String(val));
            } catch {
                // تجاهل أخطاء التخزين
            }
        };

        const rotateCells = (cells, times = 1) => {
            let current = cells.map(([r, c]) => [r, c]);
            const steps = ((times % 4) + 4) % 4;
            for (let s = 0; s < steps; s++) {
                const rotated = current.map(([r, c]) => [c, -r]);
                const minR = Math.min(...rotated.map(([r]) => r));
                const minC = Math.min(...rotated.map(([, c]) => c));
                current = rotated.map(([r, c]) => [r - minR, c - minC]);
            }
            return current;
        };

        const createPiece = () => {
            const base = SHAPES[Math.floor(Math.random() * SHAPES.length)];
            const rot = Math.floor(Math.random() * 4);
            return {
                name: base.name,
                color: base.color,
                rotation: rot,
                cells: rotateCells(base.cells, rot)
            };
        };

        let board = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
        let tray = [null, null, null];
        let selectedTrayIdx = 0;
        let score = 0;
        let bestScore = loadBestScore();
        let combo = 0;
        let maxCombo = 0;
        let linesClearedTotal = 0;
        let isGameOver = false;
        let isClearingAnim = false;
        let dragState = null;

        const refillTrayIfNeeded = () => {
            if (tray.every((item) => item === null)) {
                tray = [createPiece(), createPiece(), createPiece()];
                const firstIdx = tray.findIndex(Boolean);
                selectedTrayIdx = firstIdx >= 0 ? firstIdx : 0;
            }
        };

        const canPlaceCells = (cells, startR, startC) => {
            if (!cells || !cells.length) return false;
            return cells.every(([dr, dc]) => {
                const r = startR + dr;
                const c = startC + dc;
                return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE && board[r][c] === null;
            });
        };

        const hasAnyValidMove = () => {
            const activePieces = tray.filter(Boolean);
            if (!activePieces.length) return true;
            for (const piece of activePieces) {
                for (let rot = 0; rot < 4; rot++) {
                    const testCells = rotateCells(piece.cells, rot);
                    for (let r = 0; r < GRID_SIZE; r++) {
                        for (let c = 0; c < GRID_SIZE; c++) {
                            if (canPlaceCells(testCells, r, c)) return true;
                        }
                    }
                }
            }
            return false;
        };

        host.innerHTML = `
            <div class="gift-machine-card blocks-game-card">
                <button type="button" class="mini-game-back-btn" id="blocksBackBtn">← Back to games</button>
                <div class="gift-machine-heading">
                    <span>🧩 Blocks Puzzle</span>
                    <small id="blocksScore">Score: 0 · Best: ${bestScore}</small>
                </div>
                <div class="blocks-meta-row">
                    <span class="blocks-combo-badge" id="blocksCombo">Combo: x1</span>
                    <button type="button" class="mini-game-back-btn blocks-rotate-btn" id="blocksRotateBtn">Rotate ↻ (R)</button>
                </div>
                <p class="gift-machine-hint" id="blocksHint">Drag a block onto the 8×8 board. Rotate anytime!</p>
                <div class="blocks-board" id="blocksBoard" role="grid" aria-label="8 by 8 blocks board"></div>
                <div class="blocks-tray" id="blocksTray" aria-label="Available blocks"></div>
                <div class="blocks-actions">
                    <button type="button" class="gift-action-btn" id="blocksRestartBtn">New Board ↻</button>
                </div>
                <div class="blocks-gameover-card" id="blocksGameOverCard" hidden></div>
            </div>
        `;

        const cardEl = host.querySelector(".blocks-game-card");
        const boardEl = host.querySelector("#blocksBoard");
        const trayEl = host.querySelector("#blocksTray");
        const scoreEl = host.querySelector("#blocksScore");
        const comboEl = host.querySelector("#blocksCombo");
        const hintEl = host.querySelector("#blocksHint");
        const gameOverCard = host.querySelector("#blocksGameOverCard");
        const backBtn = host.querySelector("#blocksBackBtn");
        const rotateBtn = host.querySelector("#blocksRotateBtn");
        const restartBtn = host.querySelector("#blocksRestartBtn");

        refillTrayIfNeeded();

        const clearPreview = () => {
            boardEl.querySelectorAll(".blocks-cell.is-preview, .blocks-cell.is-invalid").forEach((cell) => {
                cell.classList.remove("is-preview", "is-invalid");
            });
        };

        const getTouchLiftOffset = (pointerType, maxR, cellSize) => {
            if (pointerType === "touch" || pointerType === "pen") {
                return Math.max(48, maxR * cellSize * 0.85);
            }
            return maxR * cellSize * 0.45;
        };

        const getDropCoords = (clientX, clientY, piece, pointerType = "mouse") => {
            const rect = boardEl.getBoundingClientRect();
            if (!rect.width || !rect.height || !piece) return null;

            const cellSize = rect.width / GRID_SIZE;
            const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
            const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;

            const lift = getTouchLiftOffset(pointerType, maxR, cellSize);
            const targetY = clientY - lift;
            const relX = clientX - rect.left;
            const relY = targetY - rect.top;

            const startC = Math.round((relX / cellSize) - (maxC / 2));
            const startR = Math.round((relY / cellSize) - (maxR / 2));

            if (
                relX < -cellSize * 1.2 ||
                relX > rect.width + cellSize * 1.2 ||
                relY < -cellSize * 1.2 ||
                relY > rect.height + cellSize * 1.2
            ) {
                return null;
            }

            return { r: startR, c: startC };
        };

        const showPreview = (piece, startR, startC) => {
            clearPreview();
            if (isGameOver || isClearingAnim || !piece) return;
            const valid = canPlaceCells(piece.cells, startR, startC);

            piece.cells.forEach(([dr, dc]) => {
                const r = startR + dr;
                const c = startC + dc;
                if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
                    const cell = boardEl.querySelector(`.blocks-cell[data-r="${r}"][data-c="${c}"]`);
                    if (cell) cell.classList.add(valid ? "is-preview" : "is-invalid");
                }
            });
        };

        const rotatePieceAtIndex = (idx) => {
            if (isGameOver || isClearingAnim) return;
            const piece = tray[idx];
            if (!piece) return;
            SFX.click();
            piece.rotation = (piece.rotation + 1) % 4;
            piece.cells = rotateCells(piece.cells, 1);
            selectedTrayIdx = idx;
            renderTray();
        };

        const showGameOverOverlay = () => {
            isGameOver = true;
            SFX.letterOpen();
            gameOverCard.hidden = false;
            gameOverCard.innerHTML = `
                <div class="blocks-gameover-inner">
                    <h3>Game Over 💗</h3>
                    <p class="blocks-gameover-stats">
                        <span>Score: <strong>${score}</strong></span>
                        <span>Best: <strong>${bestScore}</strong></span>
                        <span>Max Combo: <strong>x${Math.max(1, maxCombo)}</strong></span>
                        <span>Lines: <strong>${linesClearedTotal}</strong></span>
                    </p>
                    <button type="button" class="gift-action-btn" id="blocksRetryBtn">Play Again ↻</button>
                </div>
            `;
            gameOverCard.querySelector("#blocksRetryBtn")?.addEventListener("click", () => {
                SFX.click();
                openCutePuzzle(host, onBack);
            });
        };

        const placeAt = (trayIdx, startR, startC) => {
            const piece = tray[trayIdx];
            if (isGameOver || isClearingAnim || !piece || !canPlaceCells(piece.cells, startR, startC)) {
                playTone(220, 0.12, "sawtooth", 0.05);
                return;
            }

            SFX.click();
            piece.cells.forEach(([dr, dc]) => {
                board[startR + dr][startC + dc] = piece.color;
            });

            score += piece.cells.length * 10;
            tray[trayIdx] = null;

            const fullRows = [];
            const fullCols = [];
            for (let r = 0; r < GRID_SIZE; r++) {
                if (board[r].every((v) => v !== null)) fullRows.push(r);
            }
            for (let c = 0; c < GRID_SIZE; c++) {
                let full = true;
                for (let r = 0; r < GRID_SIZE; r++) {
                    if (board[r][c] === null) {
                        full = false;
                        break;
                    }
                }
                if (full) fullCols.push(c);
            }

            const clearedCount = fullRows.length + fullCols.length;
            const finishTurn = () => {
                if (score > bestScore && score > 0) {
                    bestScore = score;
                    saveBestScore(bestScore);
                    SFX.letterOpen();
                    spawnHearts(12);
                    scoreEl.classList.remove("is-new-best");
                    cardEl?.classList.remove("is-best-celebrate");
                    void scoreEl.offsetWidth;
                    scoreEl.classList.add("is-new-best");
                    cardEl?.classList.add("is-best-celebrate");
                    hintEl.textContent = `New Best Score: ${bestScore}! ✨`;
                    setTimeout(() => {
                        scoreEl.classList.remove("is-new-best");
                        cardEl?.classList.remove("is-best-celebrate");
                    }, 950);
                }

                refillTrayIfNeeded();
                renderAll();

                if (!hasAnyValidMove()) {
                    showGameOverOverlay();
                }
            };

            if (clearedCount > 0) {
                combo += 1;
                if (combo > maxCombo) maxCombo = combo;
                const multiplier = combo;
                const clearPoints = clearedCount * 100 * multiplier;
                score += clearPoints;
                linesClearedTotal += clearedCount;

                isClearingAnim = true;
                renderBoard();

                const toClear = new Set();
                fullRows.forEach((r) => {
                    for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${r},${c}`);
                });
                fullCols.forEach((c) => {
                    for (let r = 0; r < GRID_SIZE; r++) toClear.add(`${r},${c}`);
                });
                toClear.forEach((key) => {
                    const [r, c] = key.split(",");
                    const cell = boardEl.querySelector(`.blocks-cell[data-r="${r}"][data-c="${c}"]`);
                    if (cell) cell.classList.add("is-clearing");
                });

                SFX.houseChime();
                spawnHearts(Math.min(18, clearedCount * 6));
                hintEl.textContent = combo > 1
                    ? `Combo x${combo}! Cleared ${clearedCount} line${clearedCount > 1 ? "s" : ""} (+${clearPoints} pts)`
                    : `Cleared ${clearedCount} line${clearedCount > 1 ? "s" : ""}! +${clearPoints} pts`;

                setTimeout(() => {
                    fullRows.forEach((r) => {
                        for (let c = 0; c < GRID_SIZE; c++) board[r][c] = null;
                    });
                    fullCols.forEach((c) => {
                        for (let r = 0; r < GRID_SIZE; r++) board[r][c] = null;
                    });
                    isClearingAnim = false;
                    finishTurn();
                }, 320);
            } else {
                combo = 0;
                hintEl.textContent = "Nice! Drag another block to keep clearing.";
                finishTurn();
            }
        };

        const cleanupDrag = () => {
            if (!dragState) return;
            if (dragState.ghost) dragState.ghost.remove();
            if (dragState.slot) dragState.slot.classList.remove("is-dragging");
            clearPreview();
            dragState = null;
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerup", onPointerUp);
            window.removeEventListener("pointercancel", onPointerUp);
        };

        const updateGhostPosition = (clientX, clientY, piece, pointerType, ghost) => {
            const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
            const rect = boardEl.getBoundingClientRect();
            const cellSize = rect.width ? rect.width / GRID_SIZE : 30;
            const lift = getTouchLiftOffset(pointerType, maxR, cellSize);
            ghost.style.left = `${clientX}px`;
            ghost.style.top = `${clientY - lift}px`;
        };

        const onPointerMove = (e) => {
            if (!dragState) return;
            e.preventDefault();
            updateGhostPosition(e.clientX, e.clientY, dragState.piece, dragState.pointerType, dragState.ghost);

            const coords = getDropCoords(e.clientX, e.clientY, dragState.piece, dragState.pointerType);
            if (coords) {
                dragState.lastCoords = coords;
                showPreview(dragState.piece, coords.r, coords.c);
            } else {
                dragState.lastCoords = null;
                clearPreview();
            }
        };

        const onPointerUp = (e) => {
            if (!dragState) return;
            const { trayIdx, piece, lastCoords, pointerType } = dragState;
            cleanupDrag();

            const finalCoords = lastCoords || getDropCoords(e.clientX, e.clientY, piece, pointerType);
            if (finalCoords && canPlaceCells(piece.cells, finalCoords.r, finalCoords.c)) {
                placeAt(trayIdx, finalCoords.r, finalCoords.c);
            }
        };

        const startDrag = (e, trayIdx, piece, slot) => {
            if (isGameOver || isClearingAnim || !piece) return;
            e.preventDefault();
            cleanupDrag();
            selectedTrayIdx = trayIdx;
            SFX.click();
            playTone(740, 0.06, "sine", 0.05, 0);
            playTone(920, 0.08, "triangle", 0.04, 0.04);

            const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
            const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
            const cellSet = new Set(piece.cells.map(([r, c]) => `${r},${c}`));

            const ghost = document.createElement("div");
            ghost.className = "blocks-drag-ghost";
            ghost.style.gridTemplateColumns = `repeat(${maxC}, 30px)`;
            ghost.style.gridTemplateRows = `repeat(${maxR}, 30px)`;

            for (let r = 0; r < maxR; r++) {
                for (let c = 0; c < maxC; c++) {
                    const dot = document.createElement("span");
                    dot.className = cellSet.has(`${r},${c}`)
                        ? `blocks-mini-cell is-on block-${piece.color}`
                        : "blocks-mini-cell";
                    ghost.appendChild(dot);
                }
            }

            const pointerType = e.pointerType || "mouse";
            updateGhostPosition(e.clientX, e.clientY, piece, pointerType, ghost);

            document.body.appendChild(ghost);
            slot.classList.add("is-dragging");

            dragState = { trayIdx, piece, slot, ghost, pointerType, lastCoords: null };

            window.addEventListener("pointermove", onPointerMove, { passive: false });
            window.addEventListener("pointerup", onPointerUp);
            window.addEventListener("pointercancel", onPointerUp);
        };

        const renderBoard = () => {
            boardEl.innerHTML = "";
            for (let r = 0; r < GRID_SIZE; r++) {
                for (let c = 0; c < GRID_SIZE; c++) {
                    const cell = document.createElement("div");
                    cell.className = "blocks-cell";
                    cell.dataset.r = String(r);
                    cell.dataset.c = String(c);
                    const color = board[r][c];
                    if (color) {
                        cell.classList.add("is-filled", `block-${color}`);
                    }
                    boardEl.appendChild(cell);
                }
            }
        };

        const renderTray = () => {
            trayEl.innerHTML = "";
            tray.forEach((piece, idx) => {
                const slot = document.createElement("div");
                slot.className = "blocks-piece-slot";
                if (!piece) {
                    slot.classList.add("is-empty");
                    trayEl.appendChild(slot);
                    return;
                }

                if (idx === selectedTrayIdx) {
                    slot.classList.add("is-selected");
                }

                const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
                const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
                const cellPx = Math.max(11, Math.min(16, Math.floor(54 / Math.max(maxR, maxC))));

                const miniGrid = document.createElement("div");
                miniGrid.className = "blocks-mini-grid";
                miniGrid.style.gridTemplateColumns = `repeat(${maxC}, ${cellPx}px)`;
                miniGrid.style.gridTemplateRows = `repeat(${maxR}, ${cellPx}px)`;

                const cellSet = new Set(piece.cells.map(([r, c]) => `${r},${c}`));
                for (let r = 0; r < maxR; r++) {
                    for (let c = 0; c < maxC; c++) {
                        const dot = document.createElement("span");
                        dot.className = cellSet.has(`${r},${c}`)
                            ? `blocks-mini-cell is-on block-${piece.color}`
                            : "blocks-mini-cell";
                        miniGrid.appendChild(dot);
                    }
                }

                slot.appendChild(miniGrid);
                slot.addEventListener("pointerdown", (e) => startDrag(e, idx, piece, slot));
                trayEl.appendChild(slot);
            });
        };

        const renderAll = () => {
            scoreEl.textContent = `Score: ${score} · Best: ${bestScore}`;
            comboEl.textContent = combo > 1 ? `Combo: x${combo} 🔥` : "Combo: x1";
            comboEl.classList.toggle("is-hot", combo > 1);
            renderBoard();
            renderTray();
        };

        const onKeyDown = (e) => {
            if (!host.contains(rotateBtn)) return;
            if (e.key === "r" || e.key === "R" || e.key === "ر") {
                rotatePieceAtIndex(selectedTrayIdx);
            }
        };
        window.addEventListener("keydown", onKeyDown);

        renderAll();

        rotateBtn.addEventListener("click", () => {
            const targetIdx = tray[selectedTrayIdx] ? selectedTrayIdx : tray.findIndex(Boolean);
            if (targetIdx >= 0) rotatePieceAtIndex(targetIdx);
        });

        restartBtn.addEventListener("click", () => {
            cleanupDrag();
            window.removeEventListener("keydown", onKeyDown);
            SFX.click();
            openCutePuzzle(host, onBack);
        });

        backBtn.addEventListener("click", () => {
            cleanupDrag();
            window.removeEventListener("keydown", onKeyDown);
            SFX.click();
            if (onBack) onBack();
        });
    }
    // === Would You Rather (لو خيروك) ===
   
    // === Would You Rather (لو خيروك) ===
   
    function openWouldYouRather(host, onBack) {
        if (!host) return;

        const questions = [
            { q: "لو خيروك بين حضن طويل أو كلام حلو طول اليوم؟", a: { label: "حضن طويل 🤗", note: "دفء يغني عن ألف كلمة." }, b: { label: "كلام حلو طول اليوم 💌", note: "كلمات ترفع المعنويات طول اليوم." } },
            { q: "لو خيروك تعيش معي في الماضي أو المستقبل؟", a: { label: "الماضي 🕰️", note: "ذكريات لها نكهة خاصة." }, b: { label: "المستقبل ✨", note: "أحلام ومفاجآت لسه جاية." } },
            { q: "لو خيروك تسمع صوتي كل يوم أو تشوفني كل يوم؟", a: { label: "تسمع صوتي 🎧", note: "نبرة تطمئن القلب." }, b: { label: "تشوفني 👀", note: "حضور ونظرة تكفي." } },
            { q: "لو خيروك رسالة حب طويلة أو مفاجأة بدون مناسبة؟", a: { label: "رسالة حب طويلة 📝", note: "سطور تبقى للأبد." }, b: { label: "مفاجأة بدون مناسبة 🎁", note: "لحظة غير متوقعة تفرح القلب." } },
            { q: "لو خيروك نسافر وحدنا أو نقضي يوم كامل في البيت؟", a: { label: "نسافر وحدنا ✈️", note: "طريق ومغامرة جديدة." }, b: { label: "يوم كامل في البيت 🛋️", note: "راحة وهدوء بلا حدود." } },
            { q: "لو خيروك أول لقاء يتكرر أو أول محادثة تتكرر؟", a: { label: "أول لقاء يتكرر 🌷", note: "رهبة البداية الجميلة." }, b: { label: "أول محادثة تتكرر 💬", note: "الفضول الأول اللي بدأ كل شيء." } },
            { q: "لو خيروك تعرف كل أفكاري أو كل أحلامي؟", a: { label: "كل أفكاري 🧠", note: "تفاصيل اللحظة الحالية." }, b: { label: "كل أحلامي 🌙", note: "اللي أتمناه في السر." } },
            { q: "لو خيروك أكون أول شخص تكلمه صباحاً أو آخر شخص تكلمه ليلاً؟", a: { label: "أول شخص صباحاً ☀️", note: "بداية يوم مشرقة." }, b: { label: "آخر شخص ليلاً 🌌", note: "ختام هادئ قبل النوم." } },
            { q: "لو خيروك نعيش قصة حب في فيلم أو في رواية؟", a: { label: "في فيلم 🎬", note: "مشاهد وصور وموسيقى." }, b: { label: "في رواية 📖", note: "عمق وتفاصيل لا تنتهي." } },
            { q: "لو خيروك تحتفظ برسالة مني أو بصورة لنا؟", a: { label: "رسالة مني ✉️", note: "حروف محفوظة على الورق." }, b: { label: "صورة لنا 📸", note: "لقطة تجمد الزمن." } },
            { q: "لو خيروك تعرف مين معجب فيني أو مين أنا معجب فيه؟", a: { label: "مين معجب فيني 👀", note: "حماس وفضول من زاوية ثانية." }, b: { label: "مين أنا معجب فيه 💗", note: "كشف السر المباشر." } },
            { q: "لو خيروك تشوف محادثاتي أو تسمع مكالماتي؟", a: { label: "تشوف محادثاتي 📱", note: "كل كلمة مكتوبة." }, b: { label: "تسمع مكالماتي 📞", note: "نبرة الصوت وردود الفعل." } },
            { q: "لو خيروك أمنعك من الغيرة أو أمنعك من العناد؟", a: { label: "أمنعك من الغيرة 🌸", note: "قلب أهدأ وأقل قلقاً." }, b: { label: "أمنعك من العناد 🙃", note: "نقاشات أسهل بكثير." } },
            { q: "لو خيروك أقولك كل أسراري أو أسألك عن كل أسرارك؟", a: { label: "أقولك كل أسراري 🤫", note: "صندوق مفتوح بالكامل." }, b: { label: "أسألك عن كل أسرارك 🔎", note: "دورك في الاعتراف." } },
            { q: "لو خيروك تشوفني أتكلم مع شخص يغار عليك أو تسمع شخص يمدحني؟", a: { label: "شخص يغار عليك 😏", note: "اختبار أعصاب حقيقي." }, b: { label: "شخص يمدحني 🌟", note: "كلام لطيف يرفع الرأس." } },
            { q: "لو خيروك تعترف بالغيرة أو تتظاهر أنك عادي؟", a: { label: "تعترف بالغيرة ❤️", note: "صراحة فورية بدون لف." }, b: { label: "تتظاهر أنك عادي 😌", note: "ثبات وبرود أعصاب." } },
            { q: "لو خيروك تعرف ماضيّ بالكامل أو مستقبلي معك؟", a: { label: "ماضيّ بالكامل 🗂️", note: "فهم الجذور والبدايات." }, b: { label: "مستقبلي معك 🔮", note: "نظرة على الطريق القادم." } },
            { q: "لو خيروك أنا أختار ملابسك أو أنت تختار ملابسي؟", a: { label: "أنا أختار ملابسك 👗", note: "ذوقي عليك." }, b: { label: "أنت تختار ملابسي 🧥", note: "إطلالة بذوقك." } },
            { q: "لو خيروك تعترف بإعجابك أولاً أو تنتظر الطرف الثاني؟", a: { label: "تعترف أولاً ⚡", note: "جرأة تحسم الموقف." }, b: { label: "تنتظر الطرف الثاني ⏳", note: "صبر وترقب." } },
            { q: "لو خيروك تسألني سؤال ممنوع أو تجاوب على سؤال محرج؟", a: { label: "تسأل سؤال ممنوع 🔥", note: "الكرة في ملعبك." }, b: { label: "تجاوب على سؤال محرج 😅", note: "شجاعة تحت الضغط." } },
            { q: "لو خيروك نبدل هواتفنا يوم كامل أو نبدل حساباتنا؟", a: { label: "نبدل هواتفنا 📲", note: "يوم كامل بكل التفاصيل." }, b: { label: "نبدل حساباتنا 🌐", note: "المتابعات والرسائل." } },
            { q: "لو خيروك نعيش في جزيرة أو في غابة؟", a: { label: "في جزيرة 🏝️", note: "بحر وأفق مفتوح." }, b: { label: "في غابة 🌲", note: "ظلال وطبيعة هادئة." } },
            { q: "لو خيروك تضحك في موقف جدي أو تبكي في موقف مضحك؟", a: { label: "تضحك في موقف جدي 😂", note: "إحراج لا يُنسى." }, b: { label: "تبكي في موقف مضحك 😭", note: "دموع من كثر الضحك." } },
            { q: "لو خيروك أطبخ لك أكلة غريبة أو تطبخ لي أنت؟", a: { label: "أطبخ لك أكلة غريبة 🍳", note: "مغامرة ذوق." }, b: { label: "تطبخ لي أنت 👨‍🍳", note: "تحدي المطبخ عليك." } },
            { q: "لو خيروك تقرأ أفكاري لمدة ساعة أو أقرأ أفكارك؟", a: { label: "تقرأ أفكاري 🔮", note: "ساعة كاملة من كشف الأوراق." }, b: { label: "أقرأ أفكارك 🪄", note: "ما في شيء راح يتخبى." } },
            { q: "لو خيروك تتكلم بصوت طفل يوم كامل أو تغني كل كلامك؟", a: { label: "صوت طفل 🧸", note: "براءة ولطافة طول اليوم." }, b: { label: "تغني كل كلامك 🎶", note: "حوار موسيقي متواصل." } },
            { q: "لو خيروك نضيع في مدينة غريبة أو نعلق في مصعد؟", a: { label: "نضيع في مدينة غريبة 🗺️", note: "اكتشاف بالصدفة." }, b: { label: "نعلق في مصعد 🛗", note: "وقت إجباري للسوالف." } },
            { q: "لو خيروك تعيش بلا إنترنت أسبوع أو بلا موسيقى شهر؟", a: { label: "بلا إنترنت أسبوع 📵", note: "انفصال رقمي مؤقت." }, b: { label: "بلا موسيقى شهر 🔇", note: "هدوء تام بدون ألحان." } },
            { q: "لو خيروك أختار لك اسم جديد أو تختار لي اسم جديد؟", a: { label: "أختار لك اسم 🏷️", note: "لقب خاص من عندي." }, b: { label: "تختار لي اسم ✨", note: "اسم جديد بذوقك." } },
            { q: "لو خيروك نشارك في تحدي مضحك أو نصور فيلم كوميدي؟", a: { label: "تحدي مضحك 🎯", note: "حماس سريع ولقطات عفوية." }, b: { label: "فيلم كوميدي 🎥", note: "سيناريو كامل من الضحك." } },
            { q: "لو خيروك تعرف الحقيقة حتى لو كانت مؤلمة أو تعيش مرتاح بدون معرفتها؟", a: { label: "الحقيقة المؤلمة ⚖️", note: "وضوح مهما كان الثمن." }, b: { label: "راحة البال ☁️", note: "سكينة بعيداً عن الألم." } },
            { q: "لو خيروك ترجع تصلح أكبر غلطة أو تعرف أكبر سر؟", a: { label: "تصلح أكبر غلطة 🔁", note: "فرصة لتعديل المسار." }, b: { label: "تعرف أكبر سر 🔐", note: "معلومة تغيّر الصورة." } },
            { q: "لو خيروك تنسى شخصاً أو تنسى موقفاً؟", a: { label: "تنسى شخصاً 🍃", note: "طي صفحة كاملة." }, b: { label: "تنسى موقفاً 🌫️", note: "محو ذكرى بعينها." } },
            { q: "لو خيروك تكون محبوباً من الجميع أو مفهوماً من شخص واحد؟", a: { label: "محبوباً من الجميع 🌍", note: "حضور واسع وقبول عام." }, b: { label: "مفهوماً من شخص واحد 🫶", note: "عمق يفهمك بلا شرح." } },
            { q: "لو خيروك تعيش حياة هادئة أو حياة مليئة بالمغامرات؟", a: { label: "حياة هادئة 🫖", note: "ثبات وطمأنينة." }, b: { label: "حياة مليئة بالمغامرات 🎢", note: "تجارب لا تتوقف." } },
            { q: "لو خيروك تسامح شخصاً جرحك أو تواجهه بالحقيقة؟", a: { label: "تسامحه 🕊️", note: "تحرير للقلب." }, b: { label: "تواجهه بالحقيقة 💬", note: "إغلاق الحساب بوضوح." } },
            { q: "لو خيروك تعرف كيف يراك الناس أو كيف يصفك أقرب شخص لك؟", a: { label: "كيف يراك الناس 👥", note: "المرآة العامة." }, b: { label: "كيف يصفك أقرب شخص 💞", note: "النظرة الأقرب والأصدق." } },
            { q: "لو خيروك تحقق حلمك أو تحقق حلم شخص تحبه؟", a: { label: "تحقق حلمك 🚀", note: "إنجازك الشخصي." }, b: { label: "تحقق حلم شخص تحبه 🌟", note: "فرحة مضاعفة لمن تحب." } },
            { q: "لو خيروك تسمع رأيي الحقيقي فيك أو أسمع رأيك الحقيقي فيني؟", a: { label: "رأيي الحقيقي فيك 🪞", note: "صراحة مباشرة لك." }, b: { label: "رأيك الحقيقي فيني 🎭", note: "مصارحة من جهتك." } },
            { q: "لو خيروك فرصة ثانية أو بداية جديدة؟", a: { label: "فرصة ثانية 🔄", note: "إصلاح ما سبق." }, b: { label: "بداية جديدة 🌱", note: "صفحة بيضاء بالكامل." } },
            { q: "لو خيروك تعترف بمشاعرك برسالة أو وجهاً لوجه؟", a: { label: "برسالة 💌", note: "كلمات منتقاة بعناية." }, b: { label: "وجهاً لوجه 🤝", note: "صدق اللحظة المباشرة." } },
            { q: "لو خيروك تعرف متى بدأت أحبك أو لماذا أحببتك؟", a: { label: "متى بدأت 🕰️", note: "اللحظة الأولى." }, b: { label: "لماذا أحببتك 💝", note: "السبب الأعمق." } },
            { q: "لو خيروك تسمع مني كلمة أحبك أو تشوفها في تصرفاتي؟", a: { label: "تسمعها 🗣️", note: "تصريح واضح وصريح." }, b: { label: "تشوفها في تصرفاتي 🌷", note: "أفعال تثبت نفسها." } },
            { q: "لو خيروك نعيش يومنا الأول مع بعض أو يومنا الأجمل؟", a: { label: "يومنا الأول 🎈", note: "بداية الحكاية." }, b: { label: "يومنا الأجمل ✨", note: "ذروة الفرح." } },
            { q: "لو خيروك تعرف أكثر شيء أحبه فيك أو أكثر شيء أخاف أخسره؟", a: { label: "أكثر شيء أحبه فيك 💖", note: "نقطة الجذب الأبرز." }, b: { label: "أكثر شيء أخاف أخسره 🛡️", note: "أغلى ما نتمسك به." } },
            { q: "لو خيروك أكون صريحاً معك دائماً أو أكون لطيفاً حتى في أصعب المواقف؟", a: { label: "صريحاً دائماً 🧭", note: "وضوح بلا مجاملة." }, b: { label: "لطيفاً دائماً 🎀", note: "رفق واحتواء." } },
            { q: "لو خيروك نختلف ونحل المشكلة أو نتجنب الخلاف تماماً؟", a: { label: "نختلف ونحلها 🧩", note: "نضج وتفاهم أعمق." }, b: { label: "نتجنب الخلاف ☁️", note: "هدوء مستمر." } },
            { q: "لو خيروك أكتب لك قصيدة أو أهديك أغنية؟", a: { label: "أكتب لك قصيدة 🖋️", note: "أبيات مكتوبة خصيصاً." }, b: { label: "أهديك أغنية 🎵", note: "لحن يذكّرك بي." } },
            { q: "لو خيروك تعرف وش أفكر فيك الآن أو وش كنت أفكر فيك أول مرة؟", a: { label: "أفكر فيك الآن 💭", note: "حاضر اللحظة." }, b: { label: "أول مرة 🕰️", note: "الانطباع الأول." } },
            { q: "لو خيروك تعيد كل لحظة حلوة بيننا أو تصنع لحظات جديدة ما عشناها؟", a: { label: "تعيد اللحظات الحلوة 🎞️", note: "حنين دافئ." }, b: { label: "تصنع لحظات جديدة 🚀", note: "مستقبل لم يُكتب بعد." } }
        ];

        let idx = 0;
        const picks = [];

        const render = () => {
            if (idx >= questions.length) {
                const recentPicks = picks.slice(-10);

                const buildShareText = () => {
                    const lines = [
                        `🤔 لو خيروك — أجوبة جوجو (${picks.length}/${questions.length})`,
                        ""
                    ];
                    picks.forEach((item) => {
                        lines.push(`${item.num}. ${item.q}`);
                        lines.push(`   ➔ ${item.choice}`);
                    });
                    return lines.join("\n");
                };

                host.innerHTML = `
                    <div class="gift-machine-card wyr-card">
                        <button type="button" class="mini-game-back-btn" id="wyrBackBtn">← Back to games</button>
                        <div class="gift-machine-heading">
                            <span>🤔 Would You Rather</span>
                            <small>${picks.length} / ${questions.length} answered</small>
                        </div>
                        <p class="gift-machine-hint">Here is a snapshot of your choices 💗</p>
                        <div class="wyr-summary">
                            ${recentPicks.map((item) => `
                                <div class="wyr-summary-item">
                                    <span>${item.num}. ${item.q}</span>
                                    <strong>${item.choice}</strong>
                                </div>
                            `).join("")}
                        </div>
                        <div class="memory-actions wyr-actions">
                            <button type="button" class="gift-action-btn" id="wyrShareBtn">Share 📤</button>
                            <button type="button" class="gift-action-btn wyr-secondary-btn" id="wyrRestartBtn">Play Again ↻</button>
                        </div>
                        <div class="gift-message-card" id="wyrShareStatus" hidden></div>
                    </div>
                `;

                const shareStatus = host.querySelector("#wyrShareStatus");
                const showShareFeedback = (title, desc) => {
                    if (!shareStatus) return;
                    shareStatus.hidden = false;
                    shareStatus.innerHTML = `<strong>${title}</strong><p>${desc}</p>`;
                };

                host.querySelector("#wyrShareBtn")?.addEventListener("click", async () => {
                    if (!picks.length) {
                        SFX.click();
                        showShareFeedback("لا توجد أجوبة بعد", "جاوب على سؤال واحد على الأقل قبل المشاركة.");
                        return;
                    }

                    const shareText = buildShareText();
                    SFX.letterOpen();

                    if (navigator.share) {
                        try {
                            await navigator.share({
                                title: "لو خيروك — أجوبتي",
                                text: shareText
                            });
                            showShareFeedback("تمت المشاركة 💗", "تم إرسال أجوبتك إلى قائمة المشاركة.");
                            return;
                        } catch (err) {
                            if (err && err.name === "AbortError") return;
                        }
                    }

                    try {
                        await navigator.clipboard.writeText(shareText);
                        showShareFeedback("تم النسخ 📋", "تم نسخ جميع الأجوبة التي أجبتها للمشاركة.");
                    } catch {
                        const textarea = document.createElement("textarea");
                        textarea.value = shareText;
                        textarea.style.position = "fixed";
                        textarea.style.opacity = "0";
                        document.body.appendChild(textarea);
                        textarea.select();
                        document.execCommand("copy");
                        textarea.remove();
                        showShareFeedback("تم النسخ 📋", "تم نسخ جميع الأجوبة التي أجبتها للمشاركة.");
                    }
                });

                host.querySelector("#wyrRestartBtn")?.addEventListener("click", () => {
                    SFX.click();
                    openWouldYouRather(host, onBack);
                });
                host.querySelector("#wyrBackBtn")?.addEventListener("click", () => {
                    SFX.click();
                    if (onBack) onBack();
                });
                return;
            }

            const item = questions[idx];
            host.innerHTML = `
                <div class="gift-machine-card wyr-card">
                    <button type="button" class="mini-game-back-btn" id="wyrBackBtn">← Back to games</button>
                    <div class="gift-machine-heading">
                        <span>🤔 لو خيروك</span>
                        <small>${idx + 1} / ${questions.length}</small>
                    </div>
                    <p class="wyr-question">${item.q}</p>
                    <div class="wyr-options">
                        <button type="button" class="wyr-option-btn is-a" id="wyrChoiceA">
                            <span>${item.a.label}</span>
                        </button>
                        <div class="wyr-or">OR</div>
                        <button type="button" class="wyr-option-btn is-b" id="wyrChoiceB">
                            <span>${item.b.label}</span>
                        </button>
                    </div>
                    <div class="memory-actions">
                        <button type="button" class="mini-game-back-btn" id="wyrSkipBtn">Skip ➔</button>
                    </div>
                    <div class="gift-message-card" id="wyrFeedback" hidden></div>
                </div>
            `;

            const feedback = host.querySelector("#wyrFeedback");
            const choose = (side) => {
                SFX.letterOpen();
                spawnHearts(6);
                const chosen = side === "a" ? item.a : item.b;
                picks.push({ num: idx + 1, q: item.q, choice: chosen.label });
                joujouAnswers[`wyr_${idx + 1}`] = chosen.label;

                host.querySelectorAll(".wyr-option-btn, #wyrSkipBtn").forEach((b) => (b.disabled = true));
                if (feedback) {
                    feedback.hidden = false;
                    feedback.innerHTML = `<strong>${chosen.label}</strong><p>${chosen.note}</p>`;
                }

                setTimeout(() => {
                    idx++;
                    render();
                }, 650);
            };

            host.querySelector("#wyrChoiceA")?.addEventListener("click", () => choose("a"));
            host.querySelector("#wyrChoiceB")?.addEventListener("click", () => choose("b"));
            host.querySelector("#wyrSkipBtn")?.addEventListener("click", () => {
                SFX.click();
                idx++;
                render();
            });
            host.querySelector("#wyrBackBtn")?.addEventListener("click", () => {
                SFX.click();
                if (onBack) onBack();
            });
        };

        const showTutorial = () => {
    host.innerHTML = `
        <div class="gift-machine-card wyr-card">
            <button type="button" class="mini-game-back-btn" id="wyrTutorialBackBtn">
                ← Back to games
            </button>

            <div class="gift-machine-heading">
                <span>🤔 قبل ما نبدأ!</span>
                <small>لو خيروك 💗</small>
            </div>

            <div dir="rtl">
                <p class="wyr-question">
                    اللعبة سهلة! جاوبي على الأسئلة واختاري الإجابة اللي تمثّلك أكثر 🎀
                </p>

                <p>1️⃣ في كل سؤال اختاري إجابة واحدة من الخيارين.</p>
                <p>2️⃣ تقدري تتخطي السؤال إذا ما حبيتي تجاوبين.</p>
                <p>3️⃣ بعد ما تكمّلين الأسئلة، بتظهر لك إجاباتك.</p>

                <p>
                    💗 **مهم جداً:** في النهاية اضغطي زر
                    <strong>Share 📤</strong> وشاركي إجاباتك!
                </p>

                <p>إذا ما ظهرت قائمة المشاركة، راح تننسخ إجاباتك وتقدري تلصقيها وترسليها.</p>
            </div>

            <button type="button" class="gift-action-btn" id="wyrStartBtn">
                يلا نبدأ! 💗
            </button>
        </div>
    `;

    host.querySelector("#wyrStartBtn")?.addEventListener("click", () => {
        SFX.click();
        render();
    });

    host.querySelector("#wyrTutorialBackBtn")?.addEventListener("click", () => {
        SFX.click();
        if (onBack) onBack();
    });
};

showTutorial();
    }
    if (playGiftMachineBtn) {
        playGiftMachineBtn.addEventListener("click", () => {
            SFX.click();
            if (gamesLibrary) gamesLibrary.hidden = true;
            if (miniGameHost) miniGameHost.hidden = false;
            showGiftMachine(() => {
                if (miniGameHost) {
                    miniGameHost.innerHTML = "";
                    miniGameHost.hidden = true;
                }
                if (gamesLibrary) gamesLibrary.hidden = false;
            }, miniGameHost, true);
        });
    }

    if (playMemoryMatchBtn) {
        playMemoryMatchBtn.addEventListener("click", () => {
            SFX.click();
            if (gamesLibrary) gamesLibrary.hidden = true;
            if (miniGameHost) miniGameHost.hidden = false;
            openMemoryMatch(miniGameHost, () => {
                if (miniGameHost) {
                    miniGameHost.innerHTML = "";
                    miniGameHost.hidden = true;
                }
                if (gamesLibrary) gamesLibrary.hidden = false;
            });
        });
    }

    if (playCutePuzzleBtn) {
        playCutePuzzleBtn.addEventListener("click", () => {
            SFX.click();
            if (gamesLibrary) gamesLibrary.hidden = true;
            if (miniGameHost) miniGameHost.hidden = false;
            openCutePuzzle(miniGameHost, () => {
                if (miniGameHost) {
                    miniGameHost.innerHTML = "";
                    miniGameHost.hidden = true;
                }
                if (gamesLibrary) gamesLibrary.hidden = false;
            });
        });
    }

    if (playWouldYouRatherBtn) {
        playWouldYouRatherBtn.addEventListener("click", () => {
            SFX.click();
            if (gamesLibrary) gamesLibrary.hidden = true;
            if (miniGameHost) miniGameHost.hidden = false;
            openWouldYouRather(miniGameHost, () => {
                if (miniGameHost) {
                    miniGameHost.innerHTML = "";
                    miniGameHost.hidden = true;
                }
                if (gamesLibrary) gamesLibrary.hidden = false;
            });
        });
    }

    if (closePanelBtn) closePanelBtn.addEventListener("click", () => closeLauncherPanel(true));

    if (playPauseSongBtn) playPauseSongBtn.addEventListener("click", togglePlayPauseMusic);
    if (miniPlayPauseBtn) miniPlayPauseBtn.addEventListener("click", togglePlayPauseMusic);

    if (toggleMuteBtn) toggleMuteBtn.addEventListener("click", toggleMuteMusic);
    if (miniMuteBtn) miniMuteBtn.addEventListener("click", toggleMuteMusic);

    if (musicVolumeSlider) {
        musicVolumeSlider.addEventListener("input", () => {
            bgmGainLevel = Math.max(0, Math.min(1, Number(musicVolumeSlider.value) / 100));
            bgmAudio.volume = bgmGainLevel;
        });
    }

    syncAudioUI();

    const MOOD_IMAGES = {
        normal: "images/kitty-walk.png",
        happy: "images/kitty-happy-full.png",
        mad: "images/kitty-mad.png",
        sad: "images/kitty-sad.png",
        surprised: "images/kitty-walk.png"
    };

    let typingTimer = null;
    let jumpTimer = null;
    let friendPoseTimer = null;
    let reactionTimer = null;
    let cakeSurpriseTimer = null;
    let finalLetterTimer = null;
    let houseTransitionTimer = null;
    let finishTypingFn = null;
    let onAdvanceFn = null;
    let isChoiceLocked = false;

    function attachFallback(imgEl, fallbackSrc = "images/kitty.png") {
        if (!imgEl) return;
        imgEl.onerror = () => {
            imgEl.onerror = null;
            imgEl.src = fallbackSrc;
        };
    }

    if (kittyHouseBackdrop) {
        kittyHouseBackdrop.onerror = () => {
            kittyHouseBackdrop.onerror = null;
            kittyHouseBackdrop.style.display = "none";
        };
    }

    function resetSkipButton() {
        onAdvanceFn = null;
        if (!skipBtn) return;
        skipBtn.textContent = "Skip";
        skipBtn.classList.remove("next-mode");
        skipBtn.style.display = "none";
    }

    function setKittyMood(mood, animate = true) {
        if (gameKittyImg) {
            const nextSrc = MOOD_IMAGES[mood] || MOOD_IMAGES.normal;
            attachFallback(gameKittyImg, "images/kitty.png");
            gameKittyImg.src = nextSrc;
        }

        if (!gameKittyContainer) return;

        clearTimeout(jumpTimer);
        gameKittyContainer.classList.remove(
            "walking",
            "surprised",
            "excited-jump",
            "pout-mode",
            "sad-mode"
        );

        if (!animate) {
            gameKittyContainer.classList.add("arrived");
            return;
        }

        const moodClasses = {
            happy: { cls: "excited-jump", duration: 1200 },
            mad: { cls: "pout-mode", duration: 1100 },
            sad: { cls: "sad-mode", duration: 1400 },
            surprised: { cls: "surprised", duration: 900 }
        };

        const config = moodClasses[mood];
        if (!config) {
            gameKittyContainer.classList.add("arrived");
            return;
        }

        gameKittyContainer.classList.remove("arrived");
        void gameKittyContainer.offsetWidth;
        gameKittyContainer.classList.add(config.cls);

        jumpTimer = setTimeout(() => {
            gameKittyContainer.classList.remove(config.cls);
            gameKittyContainer.classList.add("arrived");
        }, config.duration);
    }

    function setFriendPose(pose) {
        if (!friendKittyContainer) return;

        clearTimeout(friendPoseTimer);

        if (friendKittyImg) {
            attachFallback(friendKittyImg, "images/kitty.png");
            friendKittyImg.src = "images/kitty-friend.png";
        }

        friendKittyContainer.classList.remove("entering", "whispering", "standing", "leaving");

        if (pose === "enter") {
            SFX.kuromiEnter();
            void friendKittyContainer.offsetWidth;
            friendKittyContainer.classList.add("entering");
            friendPoseTimer = setTimeout(() => {
                if (!friendKittyContainer.classList.contains("leaving")) {
                    friendKittyContainer.classList.remove("entering");
                    friendKittyContainer.classList.add("whispering");
                    setKittyMood("surprised", true);
                }
            }, 900);
        } else if (pose === "stand") {
            friendKittyContainer.classList.add("standing");
        } else if (pose === "leave") {
            friendKittyContainer.classList.add("leaving");
            friendPoseTimer = setTimeout(() => {
                friendKittyContainer.classList.remove("leaving");
            }, 950);
        }
    }

    function resetKittyHouse() {
        clearTimeout(houseTransitionTimer);
        if (worldStage) {
            worldStage.classList.remove("at-kitty-house", "house-transition");
        }
        if (kittyHouseBackdrop && kittyHouseBackdrop.getAttribute("src")) {
            kittyHouseBackdrop.style.display = "";
        }
    }

    function enterKittyHouse(onArrived) {
        clearTimeout(houseTransitionTimer);
        SFX.houseChime();
        if (worldStage) {
            worldStage.classList.add("at-kitty-house", "house-transition");
        }
        spawnHearts(22);

        houseTransitionTimer = setTimeout(() => {
            if (worldStage) worldStage.classList.remove("house-transition");
            if (onArrived) onArrived();
        }, 750);
    }

    function resetCakeSurprise() {
        clearTimeout(cakeSurpriseTimer);
        clearTimeout(finalLetterTimer);
        if (!cakeSurpriseStage) return;
        cakeSurpriseStage.classList.remove("active", "table-drop", "cake-drop");
    }

    function playTableThenCakeSurprise(onComplete) {
        if (!cakeSurpriseStage) {
            if (onComplete) onComplete();
            return;
        }

        clearTimeout(cakeSurpriseTimer);
        cakeSurpriseStage.classList.remove("active", "table-drop", "cake-drop");
        void cakeSurpriseStage.offsetWidth;
        cakeSurpriseStage.classList.add("active", "table-drop");
        SFX.tableDrop();

        cakeSurpriseTimer = setTimeout(() => {
            cakeSurpriseStage.classList.add("cake-drop");
            SFX.cakeDrop();
            spawnHearts(14);
            if (onComplete) onComplete();
        }, 750);
    }

    // === آلة كرات المفاجآت ===
    const surpriseBallMessages = [
        { color: "pink", emoji: "🫀", title: "A little reminder", message: "لَوْ مَالَ قَلْبِي عَنْ هَوَاكَ نَزَعْتُهُ وَاشْتَرَيْتُ قَلْبًا فِي هَوَاكَ يَذُوبُ." },
        { color: "purple", emoji: "🌟", title: "A wish for you", message: "فَلَيْتَكَ تَحْلُو وَالْحَيَاةُ مَرِيرَةٌ، وَلَيْتَكَ تَرْضَى وَالْأَنَامُ غِضَابُ." },
        { color: "yellow", emoji: "👀", title: "Lost in Your Eyes", message: "عَيْنَاكَ بَحْرٌ تَاهَتْ بِهِ سُفُنِي، وَتَزَعْزَعَتْ بِهِ نَبَضَاتُ قَلْبِي وَأَنْفَاسِي." },
        { color: "blue", emoji: "🦋", title: "Secret mission", message: "باحَ الفُؤادُ بِسرّ كُنت أخفيه فَكيف يُخفَى الهَوى والشٌوقُ يبديهِ." },
        { color: "mint", emoji: "🌑", title: "One more thing", message: "إِلَى مُحَيَّاكِ ضَوْءُ الْبَدْرِ يَعْتَذِرُ، وَفِي مَحَبَّتِكِ الْعُشَّاقُ قَدْ عُذِرُوا" }
    ];

    function showGiftMachine(onComplete, targetContainer = giftMachine, standalone = false) {
        const machine = targetContainer;
        if (!machine) {
            if (onComplete) onComplete();
            return;
        }

        machine.hidden = false;
        machine.classList.add("is-visible");
        machine.innerHTML = `
            <div class="gift-machine-card">
                ${standalone ? '<button type="button" class="mini-game-back-btn" id="backToMiniGamesBtn">← Back to games</button>' : ''}
                <div class="gift-machine-heading">
                    <span>🎀 Kitty's Surprise Machine 🎀</span>
                    <small id="giftBallCount">0 / ${surpriseBallMessages.length} opened</small>
                </div>
                <p class="gift-machine-hint">Move the claw, line it up with a ball, then press DROP!</p>
                <div class="claw-machine-art">
                    <div class="gift-machine-window" id="giftMachineWindow">
                        <div class="claw-rail"></div>
                        <div class="gift-claw" id="giftClaw" style="left:50%"><span class="claw-cable"></span><span class="claw-hook"><i></i><b></b></span></div>
                        <div class="gift-ball-pile" id="giftBallPile">
                            ${Array.from({length: 15}, (_, i) => {
                                const prize = i < surpriseBallMessages.length ? surpriseBallMessages[i] : null;
                                const colors = ["pink", "purple", "yellow", "blue", "mint"];
                                const color = prize ? prize.color : colors[(i * 3 + 1) % colors.length];
                                return `<span class="machine-ball ball-${color}${prize ? ' prize-ball' : ' decoy-ball'}" ${prize ? `data-prize-index="${i}" data-ball-color="${color}"` : 'aria-hidden="true"'}><img class="machine-ball-image" src="images/balls/ball-${color}.png" alt="" draggable="false"></span>`;
                            }).join("")}
                        </div>
                    </div>
                    <img class="claw-machine-body-image" src="images/claw-machine-body.png" alt="Pink claw machine filled with surprise balls" draggable="false">
                </div>
                <div class="claw-controls" aria-label="Claw controls">
                    <button type="button" class="claw-move-btn" id="moveClawLeft" aria-label="Move claw left">◀</button>
                    <span>MOVE</span>
                    <button type="button" class="claw-move-btn" id="moveClawRight" aria-label="Move claw right">▶</button>
                    <button type="button" class="gift-action-btn claw-drop-btn" id="dropClawBtn">DROP! ✨</button>
                </div>
                <p class="claw-tip">You can also drag the claw left and right!</p>
                <div class="gift-ball-result" id="giftBallResult" aria-live="polite"></div>
                <div class="gift-message-card" id="giftMessageCard" hidden></div>
            </div>`;

        const dropBtn = machine.querySelector("#dropClawBtn");
        const claw = machine.querySelector("#giftClaw");
        const windowEl = machine.querySelector("#giftMachineWindow");
        const pile = machine.querySelector("#giftBallPile");
        const result = machine.querySelector("#giftBallResult");
        const messageCard = machine.querySelector("#giftMessageCard");
        const countLabel = machine.querySelector("#giftBallCount");
        const leftBtn = machine.querySelector("#moveClawLeft");
        const rightBtn = machine.querySelector("#moveClawRight");
        const backToMiniGamesBtn = machine.querySelector("#backToMiniGamesBtn");

        const physicsBalls = [];
        const ballArea = () => ({ width: pile.clientWidth, height: pile.clientHeight });
        const placeBalls = () => {
            const { width, height } = ballArea();
            if (!width || !height) return;
            physicsBalls.length = 0;
            const nodes = [...pile.querySelectorAll(".machine-ball")];
            nodes.forEach((node) => {
                const size = node.classList.contains("decoy-ball") ? 25 + Math.random() * 7 : 29 + Math.random() * 8;
                node.style.position = "absolute";
                node.style.width = `${size}px`;
                node.style.height = `${size}px`;
                node.style.fontSize = `${Math.max(13, size * 0.48)}px`;
                const radius = size / 2;
                let x = radius + Math.random() * Math.max(1, width - size);
                let y = height * (0.30 + Math.random() * 0.52);
                for (let attempt = 0; attempt < 100; attempt++) {
                    const overlaps = physicsBalls.some(other => Math.hypot(x - other.x, y - other.y) < radius + other.radius + 3);
                    if (!overlaps) break;
                    x = radius + Math.random() * Math.max(1, width - size);
                    y = height * (0.28 + Math.random() * 0.55);
                }
                physicsBalls.push({ node, x, y, radius, vx:(Math.random()-.5)*.65, vy:(Math.random()-.5)*.35, phase:Math.random()*Math.PI*2 });
                node.style.left = `${x-radius}px`;
                node.style.top = `${y-radius}px`;
            });
        };
        placeBalls();
        let lastPhysicsTime = 0;
        const animateBalls = (time) => {
            if (!pile.isConnected || machine.hidden) return;
            const { width, height } = ballArea();
            const dt = Math.min(1.8, (time - (lastPhysicsTime || time)) / 16.67);
            lastPhysicsTime = time;
            physicsBalls.forEach(ball => {
                ball.vy += 0.105 * dt;
                ball.vx += Math.sin(time / 850 + ball.phase) * 0.003 * dt;
                ball.x += ball.vx * dt;
                ball.y += ball.vy * dt;
                const floor = height - ball.radius - 5;
                if (ball.y > floor) {
                    ball.y = floor; ball.vy *= -0.34; ball.vx *= 0.985;
                    if (Math.abs(ball.vy) < 0.16) ball.vy = 0;
                }
                if (ball.x < ball.radius + 4) { ball.x = ball.radius + 4; ball.vx = Math.abs(ball.vx)*.55; }
                else if (ball.x > width - ball.radius - 4) { ball.x = width - ball.radius - 4; ball.vx = -Math.abs(ball.vx)*.55; }
            });
            for (let i=0; i<physicsBalls.length; i++) for (let j=i+1; j<physicsBalls.length; j++) {
                const a=physicsBalls[i], b=physicsBalls[j], dx=b.x-a.x, dy=b.y-a.y;
                const distance=Math.hypot(dx,dy)||.001, minDistance=a.radius+b.radius;
                if (distance < minDistance) {
                    const nx=dx/distance, ny=dy/distance, overlap=(minDistance-distance)*.5;
                    a.x-=nx*overlap; a.y-=ny*overlap; b.x+=nx*overlap; b.y+=ny*overlap;
                    const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
                    if (relative < 0) { const impulse=-relative*.32; a.vx-=impulse*nx; a.vy-=impulse*ny; b.vx+=impulse*nx; b.vy+=impulse*ny; }
                }
            }
            physicsBalls.forEach(ball => { ball.node.style.left=`${ball.x-ball.radius}px`; ball.node.style.top=`${ball.y-ball.radius}px`; });
            requestAnimationFrame(animateBalls);
        };
        requestAnimationFrame(animateBalls);

        if (backToMiniGamesBtn) {
            backToMiniGamesBtn.addEventListener("click", () => {
                machine.classList.remove("is-visible");
                machine.hidden = true;
                if (onComplete) onComplete();
            });
        }

        let remaining = [...surpriseBallMessages];
        let opened = 0;
        let busy = false;
        let clawPosition = 50;
        let currentBall = null;
        const setClawPosition = (value) => {
            clawPosition = Math.max(8, Math.min(92, value));
            claw.style.left = `${clawPosition}%`;
        };
        const moveClaw = (direction) => {
            if (busy) return;
            SFX.click();
            setClawPosition(clawPosition + direction * 9);
        };
        leftBtn.addEventListener("click", () => moveClaw(-1));
        rightBtn.addEventListener("click", () => moveClaw(1));

        let dragging = false;
        const updateFromPointer = (event) => {
            const rect = windowEl.getBoundingClientRect();
            setClawPosition(((event.clientX - rect.left) / rect.width) * 100);
        };
        claw.addEventListener("pointerdown", (event) => {
            if (busy) return;
            dragging = true;
            claw.setPointerCapture(event.pointerId);
            updateFromPointer(event);
            event.preventDefault();
        });
        claw.addEventListener("pointermove", (event) => {
            if (dragging && !busy) updateFromPointer(event);
        });
        const stopDragging = () => { dragging = false; };
        claw.addEventListener("pointerup", stopDragging);
        claw.addEventListener("pointercancel", stopDragging);

        const updateCount = () => {
            countLabel.textContent = `${opened} / ${surpriseBallMessages.length} opened`;
        };

        const animateBallToExit = async (target) => {
            if (!target) return;
            const art = machine.querySelector(".claw-machine-art");
            const startRect = target.getBoundingClientRect();
            const artRect = art.getBoundingClientRect();
            const clawRect = claw.getBoundingClientRect();
            const ballSize = Math.max(startRect.width, startRect.height, 34);
            const visual = document.createElement("div");
            visual.className = "ball-exit-visual";
            const image = target.querySelector("img")?.cloneNode(true);
            if (image) visual.appendChild(image);
            visual.style.width = `${ballSize}px`;
            visual.style.height = `${ballSize}px`;
            visual.style.left = `${startRect.left + (startRect.width-ballSize)/2}px`;
            visual.style.top = `${startRect.top + (startRect.height-ballSize)/2}px`;
            document.body.appendChild(visual);

            const physicsIndex = physicsBalls.findIndex(ball => ball.node === target);
            if (physicsIndex >= 0) physicsBalls.splice(physicsIndex, 1);
            target.remove();

            let startX = startRect.left + startRect.width/2;
            let startY = startRect.top + startRect.height/2;
            const baseX = startX;
            const baseY = startY;
            const hookX = clawRect.left + clawRect.width/2;
            const hookY = clawRect.top + clawRect.height*0.82;
            const chuteX = artRect.left + artRect.width*0.235;
            const chuteY = artRect.top + artRect.height*0.885;
            const exitY = artRect.bottom + Math.max(48, ballSize*1.25);
            const move = async (x, y, duration, rotate=0, easing="ease-in-out") => {
                const fromX=startX-baseX, fromY=startY-baseY;
                const toX=x-baseX, toY=y-baseY;
                const animation=visual.animate([
                    { transform:`translate3d(${fromX}px,${fromY}px,0) rotate(0deg)` },
                    { transform:`translate3d(${toX}px,${toY}px,0) rotate(${rotate}deg)` }
                ], { duration, easing, fill:"forwards" });
                await animation.finished;
                startX=x; startY=y;
            };
            try {
                await move(hookX, hookY+ballSize*.22, 480, 0, "cubic-bezier(.2,.8,.3,1)");
                claw.classList.remove("claw-lowering");
                claw.classList.add("claw-lifting");
                await move(chuteX, chuteY, 620, 150, "cubic-bezier(.35,.05,.55,1)");
                await move(chuteX-ballSize*.18, exitY, 720, 760, "cubic-bezier(.4,0,.8,1)");
            } finally {
                visual.remove();
                claw.classList.remove("claw-lifting", "claw-lowering");
                claw.style.top = "3px";
            }
        };

        dropBtn.addEventListener("click", async () => {
            if (busy || !remaining.length) return;
            SFX.click();
            busy = true;
            dropBtn.disabled = true;
            leftBtn.disabled = true;
            rightBtn.disabled = true;
            claw.classList.add("claw-lowering");
            result.textContent = "The claw is reaching for a surprise...";

            const prizes = [...pile.querySelectorAll(".prize-ball")];
            let target = prizes[0];
            let nearestDistance = Infinity;
            prizes.forEach((ball) => {
                const ballCenter = ball.offsetLeft + ball.offsetWidth / 2;
                const distance = Math.abs((ballCenter / pile.clientWidth) * 100 - clawPosition);
                if (distance < nearestDistance) { nearestDistance = distance; target = ball; }
            });
            const selected = remaining.find((ball) => ball.color === target?.dataset.ballColor) || remaining[0];
            const chosen = selected;

            await new Promise(resolve => setTimeout(resolve, 520));
            if (target) {
                const windowRect = windowEl.getBoundingClientRect();
                const targetRect = target.getBoundingClientRect();
                const grabTop = Math.max(8, targetRect.top + targetRect.height/2 - windowRect.top - 72);
                claw.style.top = `${grabTop}px`;
                claw.classList.remove("claw-lowering");
                await new Promise(resolve => setTimeout(resolve, 220));
                await animateBallToExit(target);
            }
            remaining = remaining.filter((ball) => ball !== chosen);
            currentBall = chosen;
            claw.classList.remove("claw-lifting", "claw-lowering");
            const ballImage = `<img class="picked-ball-image" src="images/balls/ball-${currentBall.color}.png" alt="${currentBall.color} surprise ball">`;
            result.innerHTML = `<button type="button" class="picked-ball ball-${currentBall.color}" id="openPickedBall" aria-label="Open surprise ball">${ballImage}</button><span>Your ball rolled out! Tap it to open!</span>`;
            result.querySelector("#openPickedBall").addEventListener("click", () => {
                if (!currentBall || !busy) return;
                SFX.letterOpen();
                opened++;
                updateCount();
                result.classList.add("ball-opening");
                setTimeout(() => {
                    result.innerHTML = `<span class="opened-sparkle">✨ ${currentBall.emoji} ✨</span>`;
                    messageCard.hidden = false;
                    messageCard.innerHTML = `<strong>${currentBall.title}</strong><p>${currentBall.message}</p>`;
                    spawnHearts(8);
                    currentBall = null;
                    result.classList.remove("ball-opening");
                    if (remaining.length) {
                        dropBtn.disabled = false;
                        leftBtn.disabled = false;
                        rightBtn.disabled = false;
                        dropBtn.textContent = "DROP ANOTHER! 💝";
                        result.insertAdjacentText("beforeend", "  Move the claw for your next surprise!");
                        busy = false;
                    } else {
                        dropBtn.textContent = "ALL PRIZES FOUND! 💗";
                        const finishBtn = document.createElement("button");
                        finishBtn.type = "button";
                        finishBtn.className = "gift-action-btn gift-finish-btn";
                        finishBtn.textContent = standalone ? "Back to Mini Games 🎮" : "Continue to birthday letter 💌";
                        finishBtn.addEventListener("click", () => {
                            machine.classList.remove("is-visible");
                            machine.hidden = true;
                            if (onComplete) onComplete();
                        });
                        machine.querySelector(".gift-machine-card").appendChild(finishBtn);
                    }
                }, 420);
            });
        });
    }
    const surpriseTableImg = document.getElementById("surpriseTableImg");
    const surpriseCakeImg = document.getElementById("surpriseCakeImg");

    if (cakeSurpriseStage && surpriseTableImg) {
        surpriseTableImg.addEventListener("load", () => {
            cakeSurpriseStage.classList.add("has-table-img");
        });
        surpriseTableImg.addEventListener("error", () => {
            cakeSurpriseStage.classList.remove("has-table-img");
        });
    }

    if (cakeSurpriseStage && surpriseCakeImg) {
        surpriseCakeImg.addEventListener("load", () => {
            cakeSurpriseStage.classList.add("has-cake-img");
        });
        surpriseCakeImg.addEventListener("error", () => {
            cakeSurpriseStage.classList.remove("has-cake-img");
        });
    }

    function spawnHearts(count = 20) {
        for (let i = 0; i < count; i++) {
            const heart = document.createElement("span");
            heart.className = "heart";
            heart.textContent = "💗";

            heart.style.left = Math.random() * 100 + "vw";
            heart.style.animationDelay = Math.random() * 0.8 + "s";

            document.body.appendChild(heart);
            setTimeout(() => heart.remove(), 3000);
        }
    }

    function applySpeaker(name) {
        const currentSpeaker = name || "Hello Kitty 🎀";
        if (speakerName) speakerName.textContent = currentSpeaker;
        if (dialogueBox) {
            dialogueBox.classList.add("show", "active");
            dialogueBox.classList.toggle("kuromi-speaking", currentSpeaker.includes("Kuromi"));
        }
    }

    // === الشاشة الأولى ===
    if (button) {
        button.addEventListener("click", () => {
            closeLauncherPanel(false);
            SFX.click();
            if (!isSongPlaying && !isSoundMuted) {
                startBgmLoop();
            }
            if (floatingAudioBar) floatingAudioBar.classList.add("show");
            syncAudioUI();

            spawnHearts(20);

            const kittyImage = welcome ? welcome.querySelector(".cat img") : null;
            if (kittyImage) {
                attachFallback(kittyImage, "images/kitty.png");
                kittyImage.src = "images/kitty-happy.png";
            }

            const cat = welcome ? welcome.querySelector(".cat") : null;
            if (cat) {
                cat.classList.add("laughing");
            }

            if (message) {
                message.textContent = "Yayyy! 💗🎀";
            }

            button.disabled = true;

            setTimeout(() => {
                if (welcome) welcome.classList.add("leaving");

                setTimeout(() => {
                    if (welcome) welcome.style.display = "none";
                    if (screenTwo) screenTwo.classList.add("active");
                }, 700);
            }, 1200);
        });
    }

    // === سيناريو الأسئلة مع ردود فعل خاصة لكل خيار ===
    const story = {
        start: {
            text: "Let's go 🎀 How old are you turning today?",
            mood: "normal",
            speaker: "Hello Kitty 🎀",
            saveAs: "age",
            choices: [
                {
                    label: "14 ✨",
                    next: "party_question",
                    reaction: {
                        text: "Hmph! 14?! Nope, you're 15 today, Joujou! Don't try to trick me 😤🎀",
                        mood: "mad",
                        speaker: "Hello Kitty 🎀"
                    }
                },
                {
                    label: "15! 💗",
                    next: "party_question",
                    reaction: {
                        text: "Ding ding ding! 🎉 15 looks SO good on you, Joujou!",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 14
                    }
                },
                {
                    label: "16 🎂",
                    next: "party_question",
                    reaction: {
                        text: "Whoa, rushing ahead?! You're 15 right now, silly 😤💗",
                        mood: "mad",
                        speaker: "Hello Kitty 🎀"
                    }
                },
                {
                    label: "Secret hehe 🤫",
                    next: "party_question",
                    reaction: {
                        text: "A secret?! Fine, I'll pretend I didn't already know it's 15 😏🎀",
                        mood: "surprised",
                        speaker: "Hello Kitty 🎀"
                    }
                }
            ]
        },

        party_question: {
            text: "Did you get a birthday party this year?",
            mood: "normal",
            speaker: "Hello Kitty 🎀",
            saveAs: "partyStatus",
            choices: [
                {
                    label: "Yes, a big one! 🎉",
                    next: "friends_question",
                    reaction: {
                        text: "YAY! A big party?! Save me a slice of cake! 🎂✨",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 16
                    }
                },
                {
                    label: "Just a small cozy one 🕯️",
                    next: "friends_question",
                    reaction: {
                        text: "Cozy parties are the sweetest and warmest kind 🕯️💗",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 10
                    }
                },
                {
                    label: "Not yet... 🥺",
                    next: "friends_question",
                    reaction: {
                        text: "Aww... no party yet?! That makes me so sad... we're celebrating right here! 🥺💗",
                        mood: "sad",
                        speaker: "Hello Kitty 🎀"
                    }
                }
            ]
        },

        friends_question: {
            text: "Now tell me honestly... did your friends remember your birthday? 👀🎀",
            mood: "normal",
            speaker: "Hello Kitty 🎀",
            saveAs: "friendsRemembered",
            choices: [
                {
                    label: "Yes, right away! 🥰",
                    next: "party_wish",
                    reaction: {
                        text: "Real ones! That makes me so happy for you 🥳💗",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 12
                    }
                },
                {
                    label: "Some of them did 🌷",
                    next: "party_wish",
                    reaction: {
                        text: "At least the sweetest ones showed up! 🌷🎀",
                        mood: "normal",
                        speaker: "Hello Kitty 🎀"
                    }
                },
                {
                    label: "Nope, they forgot... 😒",
                    next: "party_wish",
                    reaction: {
                        text: "Oh no... they forgot?! That breaks my little heart... I'll always remember you! 🥺💔",
                        mood: "sad",
                        speaker: "Hello Kitty 🎀"
                    }
                }
            ]
        },

        party_wish: {
            text: "If we threw your dream party right now, what would you want in it? 🎈🍰",
            mood: "happy",
            speaker: "Hello Kitty 🎀",
            saveAs: "partyWish",
            choices: [
                {
                    label: "Giant strawberry cake & sweets 🍓🎂",
                    next: "friend_whisper",
                    reaction: {
                        text: "Strawberry cake?! Okay now I'm hungry too! 🍓😋",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 12
                    }
                },
                {
                    label: "Balloons, music & dancing 🎶🎈",
                    next: "friend_whisper",
                    reaction: {
                        text: "Dance floor energy! Let's goooo! 💃🎶",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 14
                    }
                },
                {
                    label: "Cozy aesthetic & gifts 🎀🎁",
                    next: "friend_whisper",
                    reaction: {
                        text: "Ribbon aesthetic unlocked! So cute 🎀✨",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 10
                    }
                },
                {
                    label: "Everything all at once! ✨👑",
                    next: "friend_whisper",
                    reaction: {
                        text: "Queen behavior! You deserve the whole universe! 👑💗",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 20
                    }
                }
            ]
        },

        friend_whisper: {
            text: "Wait... *whisper whisper* ...OMG really?! Kuromi just told me a secret! Bonus questions time 🤫💜",
            mood: "normal",
            speaker: "Hello Kitty 🎀",
            friendPose: "enter",
            choices: [
                {
                    label: "Ooh, Tell me! 👀",
                    next: "friend_q1",
                    reaction: {
                        text: "Hehe, told you she was curious! Ready? 😈💜",
                        mood: "surprised",
                        speaker: "Kuromi 💜"
                    }
                }
            ]
        },

        friend_q1: {
            text: "Tell me.. Do you have a boy friend ? 🌸",
            mood: "happy",
            speaker: "Kuromi 💜",
            friendPose: "stand",
            saveAs: "boyfriendStatus",
            choices: [
                {
                    label: "Kuromi whyyy 😭",
                    next: "friend_q2",
                    reaction: {
                        text: "Hhhh. She is a little shy! 😽💜",
                        mood: "happy",
                        speaker: "Kuromi 💜"
                    }
                },
                {
                    label: "Yes I have one 🫣",
                    next: "friend_q2",
                    reaction: {
                        text: "Aha!! I KNEW IT! Spill the details later 🫣✨",
                        mood: "happy",
                        speaker: "Kuromi 💜",
                        hearts: 15
                    }
                },
                {
                    label: "Of course, I do not have 😞",
                    next: "friend_q2",
                    reaction: {
                        text: "Fair enough! No drama, just birthday vibes 💗🎀",
                        mood: "normal",
                        speaker: "Hello Kitty 🎀"
                    }
                }
            ]
        },

        friend_q2: {
            text: "I became curious! 😃 Did he bring you a gift for your birthday? 🎁",
            mood: "normal",
            speaker: "Kuromi 💜",
            friendPose: "stand",
            saveAs: "giftWish",
            choices: [
                {
                    label: "Yes, he brought it for me ❣️🎁",
                    next: "final_check",
                    reaction: {
                        text: "Aww, points for him! Hope it's super cute 🎁💗",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 14
                    }
                },
                {
                    label: "No, he actually forgot my birthday 😔",
                    next: "final_check",
                    reaction: {
                        text: "Oof... forgetting Joujou's birthday?! We're putting him on notice 😤💜",
                        mood: "sad",
                        speaker: "Kuromi 💜"
                    }
                },
                {
                    label: "It is a secret 🤫",
                    next: "final_check",
                    reaction: {
                        text: "Hmph! Keeping secrets from us too?! Fine, we'll still spoil you 😤💗",
                        mood: "mad",
                        speaker: "Hello Kitty 🎀"
                    }
                }
            ]
        },

        final_check: {
            text: "Noted! ✍️ Let's go to my house and throw a super special birthday party there! 🏠🎉",
            mood: "happy",
            speaker: "Hello Kitty 🎀",
            friendPose: "leave",
            choices: [
                {
                    label: "Let's go to Kitty's house! 🏠💗",
                    next: "end",
                    reaction: {
                        text: "Follow me! Setting up the table and cake inside... ✨",
                        mood: "happy",
                        speaker: "Hello Kitty 🎀",
                        hearts: 18
                    }
                }
            ]
        }
    };

    function typeWriter(text, callback, options = {}) {
        clearTimeout(typingTimer);
        if (!dialogueText) return;
        if (dialogueBox) dialogueBox.classList.add("show", "active");

        const {
            waitForNext = false,
            nextLabel = "Next ➔",
            onNext = null
        } = options;

        dialogueText.textContent = "";
        let i = 0;
        const speed = 30;
        let done = false;
        onAdvanceFn = null;

        function complete() {
            if (done) return;
            done = true;
            clearTimeout(typingTimer);
            dialogueText.textContent = text;

            if (waitForNext && typeof onNext === "function") {
                onAdvanceFn = onNext;
                if (skipBtn) {
                    skipBtn.textContent = nextLabel;
                    skipBtn.classList.add("next-mode");
                    skipBtn.style.display = "inline-block";
                }
            } else {
                resetSkipButton();
                if (callback) callback();
            }
        }

        finishTypingFn = complete;
        if (skipBtn) {
            skipBtn.textContent = "Skip";
            skipBtn.classList.remove("next-mode");
            skipBtn.style.display = "inline-block";
        }

        function type() {
            if (done) return;
            if (i < text.length) {
                dialogueText.textContent += text.charAt(i);
                i++;
                typingTimer = setTimeout(type, speed);
            } else {
                complete();
            }
        }
        type();
    }

    if (skipBtn) {
        skipBtn.addEventListener("click", () => {
            SFX.click();
            if (onAdvanceFn) {
                const fn = onAdvanceFn;
                resetSkipButton();
                fn();
                return;
            }
            if (finishTypingFn) finishTypingFn();
        });
    }

    function renderLetterPicks() {
        if (!letterPicks) return;
        const labels = {
            age: "Age",
            partyStatus: "Party",
            friendsRemembered: "Friends",
            partyWish: "Dream Party",
            boyfriendStatus: "Kuromi's Q1",
            giftWish: "Gift",
            wyr_1: "WYR Cake",
            wyr_2: "WYR Spot",
            wyr_3: "WYR Surprise",
            wyr_4: "WYR Song",
            wyr_5: "WYR Gift"
        };

        letterPicks.innerHTML = "";
        const entries = Object.entries(joujouAnswers).filter(([, v]) => Boolean(v));

        if (!entries.length) {
            const chip = document.createElement("span");
            chip.className = "pick-chip";
            chip.textContent = "15th Birthday Surprise for Joujou";
            letterPicks.appendChild(chip);
            return;
        }

        entries.forEach(([key, value]) => {
            const chip = document.createElement("span");
            chip.className = "pick-chip";
            chip.textContent = `${labels[key] || key}: ${value}`;
            letterPicks.appendChild(chip);
        });
    }

    function showFinalLetterButton() {
        resetSkipButton();
        if (mailNotif) mailNotif.classList.remove("show");
        if (!choicesContainer) return;

        choicesContainer.innerHTML = "";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = "Open Birthday Letter 💌";

        btn.addEventListener("click", () => {
            SFX.letterOpen();
            choicesContainer.innerHTML = "";
            spawnHearts(25);
            if (mailNotif) mailNotif.classList.add("show");
            renderLetterPicks();
            if (letterOverlay) letterOverlay.classList.add("open");
        });

        choicesContainer.appendChild(btn);
        isChoiceLocked = false;
    }

    function triggerSurpriseLetterNotif() {
        resetSkipButton();
        setFriendPose("leave");
        if (choicesContainer) choicesContainer.innerHTML = "";
        if (mailNotif) mailNotif.classList.remove("show");
        applySpeaker("Hello Kitty 🎀");
        setKittyMood("happy", true);

        enterKittyHouse(() => {
            typeWriter("Welcome to my house, Joujou! Watch the table and cake... 🏠🎂", () => {
                playTableThenCakeSurprise(() => {
                    typeWriter(
                        "I hope you enjoyed the little birthday surprise! Whenever you're ready, open your birthday letter! 💌💗",
                        () => showFinalLetterButton()
                    );
                });
            });
        });
    }

    function renderChoices(node) {
        if (!choicesContainer) return;
        choicesContainer.innerHTML = "";

        (node.choices || []).forEach((choice) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "choice-btn";
            btn.textContent = choice.label;

            btn.addEventListener("click", () => {
                if (isChoiceLocked) return;
                isChoiceLocked = true;
                SFX.click();
                choicesContainer.innerHTML = "";

                if (node.saveAs) {
                    joujouAnswers[node.saveAs] = choice.label;
                }

                clearTimeout(reactionTimer);

                const proceed = () => {
                    if (choice.next === "end") {
                        triggerSurpriseLetterNotif();
                    } else {
                        showNode(choice.next);
                    }
                };

                if (choice.reaction) {
                    applySpeaker(choice.reaction.speaker || node.speaker);
                    setKittyMood(choice.reaction.mood || "normal", true);
                    if (choice.reaction.hearts) spawnHearts(choice.reaction.hearts);

                    typeWriter(choice.reaction.text, null, {
                        waitForNext: true,
                        nextLabel: "Next ➔",
                        onNext: proceed
                    });
                } else {
                    proceed();
                }
            });

            choicesContainer.appendChild(btn);
        });

        isChoiceLocked = false;
    }

    function showNode(nodeKey) {
        const node = story[nodeKey];
        if (!node) {
            triggerSurpriseLetterNotif();
            return;
        }

        if (choicesContainer) choicesContainer.innerHTML = "";
        applySpeaker(node.speaker);
        setKittyMood(node.mood || "normal", true);
        if (node.friendPose) setFriendPose(node.friendPose);

        typeWriter(node.text, () => {
            renderChoices(node);
        });
    }

    function playKittyIntroGreeting() {
        resetSkipButton();
        if (choicesContainer) choicesContainer.innerHTML = "";
        applySpeaker("Hello Kitty 🎀");
        setKittyMood("happy", true);
        spawnHearts(12);

        const introText = "Hiiii Joujou! Welcome to my little world 🎀 I'm so excited to celebrate your birthday with you... ready for a quick pop quiz?";

        typeWriter(introText, null, {
            waitForNext: true,
            nextLabel: "Next ➔",
            onNext: () => {
                showNode("start");
            }
        });
    }

    function startSceneThree() {
        clearTimeout(reactionTimer);
        resetSkipButton();
        resetKittyHouse();
        resetCakeSurprise();
        if (giftMachine) { giftMachine.hidden = true; giftMachine.classList.remove("is-visible"); giftMachine.innerHTML = ""; }
        if (miniGameHost) { miniGameHost.hidden = true; miniGameHost.innerHTML = ""; }
        if (giftMachineGameCard) giftMachineGameCard.hidden = false;
        closeLauncherPanel(false);
        setFriendPose("leave");
        if (mailNotif) mailNotif.classList.remove("show");
        if (choicesContainer) choicesContainer.innerHTML = "";
        Object.keys(joujouAnswers).forEach((k) => delete joujouAnswers[k]);

        if (gameKittyContainer) {
            gameKittyContainer.classList.remove("arrived");
            gameKittyContainer.classList.add("walking");
        }
        setKittyMood("normal", false);

        setTimeout(() => {
            if (gameKittyContainer) {
                gameKittyContainer.classList.remove("walking");
                gameKittyContainer.classList.add("arrived");
            }
            if (dialogueBox) dialogueBox.classList.add("show", "active");
            playKittyIntroGreeting();
        }, 600);
    }

    function returnToMainMenu() {
        SFX.click();
        clearTimeout(typingTimer);
        clearTimeout(jumpTimer);
        clearTimeout(friendPoseTimer);
        clearTimeout(reactionTimer);
        clearTimeout(cakeSurpriseTimer);
        clearTimeout(finalLetterTimer);
        clearTimeout(houseTransitionTimer);

        resetSkipButton();
        resetKittyHouse();
        resetCakeSurprise();
        if (giftMachine) { giftMachine.hidden = true; giftMachine.classList.remove("is-visible"); giftMachine.innerHTML = ""; }
        setFriendPose("leave");

        if (choicesContainer) choicesContainer.innerHTML = "";
        if (mailNotif) mailNotif.classList.remove("show");
        if (letterOverlay) letterOverlay.classList.remove("open");
        if (dialogueBox) dialogueBox.classList.remove("show", "active", "kuromi-speaking");

        if (screenThree) screenThree.classList.remove("active");
        if (screenTwo) screenTwo.classList.remove("active");

        if (welcome) {
            welcome.style.display = "";
            welcome.classList.remove("leaving");
        }

        if (button) button.disabled = false;
        if (message) message.textContent = "Happy Birthday, Joujou! 💗";

        const kittyImage = welcome ? welcome.querySelector(".cat img") : null;
        if (kittyImage) {
            attachFallback(kittyImage, "images/kitty.png");
            kittyImage.src = "images/kitty.png";
        }
        const cat = welcome ? welcome.querySelector(".cat") : null;
        if (cat) cat.classList.remove("laughing");

        isChoiceLocked = false;
    }

    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            SFX.click();
            if (screenTwo) screenTwo.classList.remove("active");
            if (screenThree) screenThree.classList.add("active");
            startSceneThree();
        });
    }

    if (mailNotif) {
        mailNotif.addEventListener("click", () => {
            SFX.letterOpen();
            renderLetterPicks();
            spawnHearts(14);
            if (letterOverlay) letterOverlay.classList.add("open");
        });
    }

    if (closeLetterBtn) {
        closeLetterBtn.addEventListener("click", () => {
            SFX.click();
            if (letterOverlay) letterOverlay.classList.remove("open");
        });
    }

    if (replayBtn) {
        replayBtn.addEventListener("click", () => {
            SFX.click();
            if (letterOverlay) letterOverlay.classList.remove("open");
            startSceneThree();
        });
    }

    if (backToMenuBtn) {
        backToMenuBtn.addEventListener("click", returnToMainMenu);
    }
});