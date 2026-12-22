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
        "images/birthday-cake.png"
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
    const musicPanel = document.getElementById("musicPanel");
    const guidePanel = document.getElementById("guidePanel");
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
        if (musicMenuBtn) {
            musicMenuBtn.classList.remove("is-selected");
            musicMenuBtn.setAttribute("aria-expanded", "false");
        }
        if (guideMenuBtn) {
            guideMenuBtn.classList.remove("is-selected");
            guideMenuBtn.setAttribute("aria-expanded", "false");
        }
    }

    function switchLauncherTab(tab) {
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
            giftWish: "Gift"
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
                    clearTimeout(finalLetterTimer);
                    finalLetterTimer = setTimeout(() => {
                        typeWriter(
                            "Whenever you're ready, tap the button below to read your final birthday letter! 💌💗",
                            () => {
                                showFinalLetterButton();
                            }
                        );
                    }, 900);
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

                    // هنا يتوقف بعد رد الفعل ويظهر زر Next ➔ حتى تضغط عليه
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