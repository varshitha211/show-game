(function () {
    const CARD_TYPES = [
        { name: 'Mango', color: '#FFD700', hex: 0xFFD700, emoji: '\uD83E\uDD6D' },
        { name: 'Orange', color: '#FF8C00', hex: 0xFF8C00, emoji: '\uD83C\uDF4A' },
        { name: 'Banana', color: '#FFE135', hex: 0xFFE135, emoji: '\uD83C\uDF4C' },
        { name: 'Strawberry', color: '#FF4757', hex: 0xFF4757, emoji: '\uD83C\uDF53' },
        { name: 'Grapes', color: '#A55EEA', hex: 0xA55EEA, emoji: '\uD83C\uDF47' },
        { name: 'Watermelon', color: '#26DE81', hex: 0x26DE81, emoji: '\uD83C\uDF49' },
        { name: 'Apple', color: '#FC5C65', hex: 0xFC5C65, emoji: '\uD83C\uDF4E' },
        { name: 'Blueberry', color: '#45AAF2', hex: 0x45AAF2, emoji: '\uD83C\uDF53' }
    ];

    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

    function fs(ratio, min, max) { return Math.min(Math.max(W * ratio, min || 8), max || 60) + 'px'; }
    function sz(ratio, min, max) { return Math.min(Math.max(W * ratio, min || 8), max || 60); }

    let W, H;
    const nameInput = document.getElementById('name-input');

    // ── Procedural audio (Web Audio API) ──
    let audioCtx = null;
    function getAudioCtx() {
        if (!audioCtx) {
            try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
        }
        return audioCtx;
    }
    function resumeAudio() {
        const ctx = getAudioCtx();
        if (ctx && ctx.state === 'suspended') ctx.resume();
    }
    function playTone(freq, dur, type, vol) {
        if (!SDK.audioEnabled) return;
        const ctx = getAudioCtx(); if (!ctx) return;
        resumeAudio();
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(vol || 0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(ctx.currentTime); osc.stop(ctx.currentTime + dur);
    }
    function sfxClick() { playTone(800, 0.08, 'sine', 0.18); }
    function sfxCardPass() { playTone(440, 0.12, 'triangle', 0.15); setTimeout(() => playTone(660, 0.1, 'triangle', 0.12), 60); }
    function sfxShow() { playTone(523, 0.15, 'square', 0.15); setTimeout(() => playTone(659, 0.15, 'square', 0.15), 120); setTimeout(() => playTone(784, 0.2, 'square', 0.18), 240); }
    function sfxWin() {
        [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => playTone(f, 0.25, 'square', 0.15), i * 150));
    }
    function sfxBluff() { playTone(200, 0.3, 'sawtooth', 0.15); }

    // ── Background music ──
    let bgMusicInterval = null;
    let bgMusicMuted = false;
    const MELODY = [
        { f: 262, d: 0.22 }, { f: 330, d: 0.22 }, { f: 392, d: 0.22 }, { f: 330, d: 0.22 },
        { f: 262, d: 0.22 }, { f: 330, d: 0.22 }, { f: 392, d: 0.35 }, { f: 440, d: 0.35 },
        { f: 392, d: 0.22 }, { f: 330, d: 0.22 }, { f: 262, d: 0.22 }, { f: 294, d: 0.22 },
        { f: 330, d: 0.22 }, { f: 349, d: 0.22 }, { f: 330, d: 0.35 }, { f: 294, d: 0.35 },
        { f: 523, d: 0.3 }, { f: 440, d: 0.2 }, { f: 392, d: 0.3 }, { f: 330, d: 0.2 },
        { f: 262, d: 0.3 }, { f: 330, d: 0.2 }, { f: 392, d: 0.3 }, { f: 262, d: 0.4 }
    ];
    let musicNoteIdx = 0;
    let nextNoteTime = 0;
    let musicTimer = null;
    function startBgMusic() {
        if (bgMusicInterval) return;
        musicNoteIdx = 0;
        resumeAudio();
        const ctx = getAudioCtx(); if (!ctx) return;
        nextNoteTime = ctx.currentTime;
        function scheduleNote() {
            if (bgMusicMuted) { musicTimer = setTimeout(scheduleNote, 100); return; }
            const c = getAudioCtx(); if (!c) return;
            if (c.state === 'suspended') { resumeAudio(); musicTimer = setTimeout(scheduleNote, 200); return; }
            if (!SDK.audioEnabled) { musicTimer = setTimeout(scheduleNote, 200); return; }
            const note = MELODY[musicNoteIdx % MELODY.length];
            const now = c.currentTime;
            if (now < nextNoteTime) { musicTimer = setTimeout(scheduleNote, (nextNoteTime - now) * 1000); return; }
            const osc1 = c.createOscillator(), gain1 = c.createGain();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(note.f, now);
            gain1.gain.setValueAtTime(0.18, now);
            gain1.gain.exponentialRampToValueAtTime(0.001, now + note.d);
            osc1.connect(gain1); gain1.connect(c.destination);
            osc1.start(now); osc1.stop(now + note.d);
            const osc2 = c.createOscillator(), gain2 = c.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(note.f * 0.5, now);
            gain2.gain.setValueAtTime(0.06, now);
            gain2.gain.exponentialRampToValueAtTime(0.001, now + note.d * 1.2);
            osc2.connect(gain2); gain2.connect(c.destination);
            osc2.start(now); osc2.stop(now + note.d * 1.2);
            nextNoteTime = now + note.d;
            musicNoteIdx++;
            musicTimer = setTimeout(scheduleNote, 50);
        }
        bgMusicInterval = true;
        scheduleNote();
    }
    function stopBgMusic() { if (bgMusicInterval) { bgMusicInterval = null; if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; } } }
    function toggleMute() {
        bgMusicMuted = !bgMusicMuted;
        return bgMusicMuted;
    }

    // ── Playables SDK wrapper ──
    const SDK = {
        audioEnabled: true,
        loaded: false,
        savedData: null,
        saveReady: false,
        gameReadyCalled: false,

        call(fn) { try { return YT.Playables[fn](); } catch (e) { return null; } },

        init() {
            try {
                YT.Playables.onPause(() => { this.onPauseCb(); });
                YT.Playables.onResume(() => { this.onResumeCb(); });
                YT.Playables.onAudioEnabledChange((enabled) => { this.audioEnabled = enabled; });
                this.audioEnabled = YT.Playables.isAudioEnabled();
                this.loaded = true;
            } catch (e) { this.loaded = false; }
        },

        firstFrameReady() { this.call('firstFrameReady'); },

        gameReady() {
            if (this.gameReadyCalled) return;
            this.gameReadyCalled = true;
            this.call('gameReady');
        },

        sendScore(score) { try { YT.Playables.sendScore(score); } catch (e) {} },

        saveData(data) {
            if (!this.saveReady) return;
            try { YT.Playables.saveData(JSON.stringify(data)); } catch (e) {}
        },

        loadData(cb) {
            try {
                YT.Playables.loadData((data) => {
                    try { this.savedData = data ? JSON.parse(data) : null; } catch (e) { this.savedData = null; }
                    this.saveReady = true;
                    cb(this.savedData);
                });
            } catch (e) { this.savedData = null; this.saveReady = true; cb(null); }
        },

        onPauseCb() {},
        onResumeCb() {},
        onPause(cb) { this.onPauseCb = cb; },
        onResume(cb) { this.onResumeCb = cb; }
    };

    function gradientRect(g, x, y, w, h, c1, c2, r) {
        const steps = 20;
        for (let i = 0; i < steps; i++) {
            const t = i / steps;
            const color = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.IntegerToColor(c1), Phaser.Display.Color.IntegerToColor(c2), steps, i
            );
            g.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b), 1);
            const rowH = h / steps + 1;
            g.fillRoundedRect(x, y + i * rowH, w, rowH, i === 0 ? r : 0);
        }
    }

    let gameInstance = null;

    class BootScene extends Phaser.Scene {
        constructor() { super('Boot'); }
        create() {
            W = this.cameras.main.width; H = this.cameras.main.height;

            const bg = this.add.graphics();
            gradientRect(bg, 0, 0, W, H, 0x0a0a2e, 0x1a1a4e, 0);
            this.add.text(W / 2, H * 0.42, 'SHOW', {
                fontSize: fs(0.18, 40, 110), fontFamily: 'Arial Black, Arial, sans-serif',
                color: '#FFD700', fontStyle: 'bold', stroke: '#B8860B', strokeThickness: 6
            }).setOrigin(0.5);
            this.add.text(W / 2, H * 0.54, 'Loading...', {
                fontSize: fs(0.04, 13, 18), fontFamily: 'Arial', color: '#8888bb'
            }).setOrigin(0.5);

            SDK.firstFrameReady();

            SDK.init();

            SDK.loadData((data) => {
                this.scene.start('Menu');
            });

            this.input.keyboard.on('keydown-ESC', () => {});
        }
    }

    class MenuScene extends Phaser.Scene {
        constructor() { super('Menu'); }
        create() {
            W = this.cameras.main.width; H = this.cameras.main.height;

            const bg = this.add.graphics();
            gradientRect(bg, 0, 0, W, H, 0x0a0a2e, 0x1a1a4e, 0);

            for (let i = 0; i < 50; i++) {
                const s = this.add.circle(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), Phaser.Math.Between(1, 3), 0xffffff, Phaser.Math.FloatBetween(0.05, 0.3));
                this.tweens.add({ targets: s, alpha: { from: s.alpha, to: 0.02 }, duration: Phaser.Math.Between(2000, 5000), yoyo: true, repeat: -1 });
            }

            const logoG = this.add.graphics();
            logoG.fillStyle(0xFFD700, 0.1); logoG.fillCircle(W / 2, H * 0.18, W * 0.18);
            logoG.fillStyle(0xFFD700, 0.05); logoG.fillCircle(W / 2, H * 0.18, W * 0.25);

            this.add.text(W / 2, H * 0.16, 'SHOW', {
                fontSize: fs(0.22, 48, 110), fontFamily: 'Arial Black, Arial, sans-serif',
                color: '#FFD700', fontStyle: 'bold', stroke: '#B8860B', strokeThickness: 8
            }).setOrigin(0.5);

            this.add.text(W / 2, H * 0.27, 'The Card Game', {
                fontSize: fs(0.042, 14, 22), fontFamily: 'Arial', color: '#8888bb', letterSpacing: 4
            }).setOrigin(0.5);

            const cardY = H * 0.4;
            const cardW = Math.min(W * 0.12, 55), cardH = cardW * 1.4;
            const emojis = ['\uD83E\uDD6D', '\uD83C\uDF4A', '\uD83C\uDF4E', '\uD83C\uDF53'];
            const cardColors = [0xFFD700, 0xFF8C00, 0xFC5C65, 0xA55EEA];
            for (let i = 0; i < 4; i++) {
                const cx = W / 2 + (i - 1.5) * (cardW + Math.min(W * 0.025, 12));
                const g = this.add.graphics();
                g.fillStyle(0x2d2d6e, 1); g.fillRoundedRect(cx - cardW / 2, cardY - cardH / 2, cardW, cardH, 8);
                g.fillStyle(cardColors[i], 1); g.fillRoundedRect(cx - cardW / 2 + 3, cardY - cardH / 2 + 3, cardW - 6, cardH - 6, 6);
                this.add.text(cx, cardY, emojis[i], { fontSize: fs(0.055, 16, 28) }).setOrigin(0.5);
                this.tweens.add({ targets: g, y: -8, duration: 1200 + i * 150, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            }

            const bw = Math.min(W * 0.65, 280), bh = Math.min(H * 0.075, 54);
            this.makeBtn(W / 2, H * 0.58, bw, bh, '\u25B6  PLAY', 0x6c5ce7, 0x7c6cf7, () => this.scene.start('Setup'));
            this.makeBtn(W / 2, H * 0.58 + bh + 14, bw, bh, '\u2753  HOW TO PLAY', 0x2d2d6e, 0x3d3d8e, () => this.help());

            const saved = SDK.savedData;
            if (saved && saved.wins > 0) {
                this.add.text(W / 2, H * 0.78, '\u2605 ' + saved.wins + ' win' + (saved.wins !== 1 ? 's' : '') + ' \u2022 ' + saved.games + ' game' + (saved.games !== 1 ? 's' : ''), {
                    fontSize: fs(0.032, 11, 16), fontFamily: 'Arial', color: '#555577'
                }).setOrigin(0.5);
            }

            const credG = this.add.graphics();
            credG.fillStyle(0xffffff, 0.03); credG.fillRoundedRect(W * 0.15, H * 0.88, W * 0.7, Math.min(H * 0.04, 30), 15);
            this.add.text(W / 2, H * 0.88, 'A party card game for everyone', {
                fontSize: fs(0.03, 11, 14), fontFamily: 'Arial', color: '#555577'
            }).setOrigin(0.5);

            SDK.gameReady();

            this.input.keyboard.on('keydown-ESC', () => {});

            this.input.on('pointerdown', () => { resumeAudio(); }, this);
        }

        makeBtn(x, y, w, h, text, c1, c2, cb) {
            const c = this.add.container(x, y);
            const bg = this.add.graphics();
            gradientRect(bg, -w / 2, -h / 2, w, h, c1, c2, 12);
            bg.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
            const lbl = this.add.text(0, 0, text, { fontSize: Math.min(h * 0.42, 20) + 'px', fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
            c.add([bg, lbl]);
            bg.on('pointerdown', () => { sfxClick(); this.tweens.add({ targets: c, scaleX: 0.95, scaleY: 0.95, duration: 60, yoyo: true, onComplete: cb }); });
        }

        help() {
            const objs = [];
            const ov = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.88).setInteractive().setDepth(100);
            objs.push(ov);
            const pw = W * 0.92, ph = H * 0.72;
            const py = H / 2;
            const panel = this.add.graphics().setDepth(101);
            gradientRect(panel, W / 2 - pw / 2, py - ph / 2, pw, ph, 0x1a1a4e, 0x111133, 16);
            panel.lineStyle(2, 0x6c5ce7, 0.5); panel.strokeRoundedRect(W / 2 - pw / 2, py - ph / 2, pw, ph, 16);
            objs.push(panel);

            const closeR = Math.min(W * 0.04, 18);
            const closeBg = this.add.graphics().setDepth(103);
            closeBg.fillStyle(0xff4757, 0.2); closeBg.fillCircle(W / 2 + pw / 2 - closeR - 8, py - ph / 2 + closeR + 8, closeR);
            closeBg.setInteractive(new Phaser.Geom.Circle(W / 2 + pw / 2 - closeR - 8, py - ph / 2 + closeR + 8, closeR), Phaser.Geom.Circle.Contains);
            const closeX = this.add.text(W / 2 + pw / 2 - closeR - 8, py - ph / 2 + closeR + 8, '\u2715', { fontSize: fs(0.035, 12, 16), fontFamily: 'Arial', color: '#ff4757', fontStyle: 'bold' }).setOrigin(0.5).setDepth(104);
            objs.push(closeBg, closeX);
            const destroyAll = () => { objs.forEach(o => o.destroy()); this.scene.start('Menu'); };
            closeBg.on('pointerdown', destroyAll);

            this.input.keyboard.on('keydown-ESC', () => { objs.forEach(o => o.destroy()); this.scene.start('Menu'); });

            const lines = [
                { t: 'HOW TO PLAY', s: 22, c: '#FFD700', b: true, y: -0.44 },
                { t: 'Pick a card name (Mango, Orange...)', s: 13, c: '#ccccee', y: -0.34 },
                { t: '4 cards of each name dealt equally', s: 13, c: '#ccccee', y: -0.25 },
                { t: 'Take turns passing ONE card', s: 13, c: '#ccccee', y: -0.16 },
                { t: 'to the next player in the circle', s: 12, c: '#8888bb', y: -0.08 },
                { t: 'After receiving, check your hand:', s: 13, c: '#ccccee', y: 0.02 },
                { t: 'Have 4 cards of the SAME name?', s: 14, c: '#FFD700', b: true, y: 0.12 },
                { t: 'YES \u2192 Tap SHOW! to win!', s: 14, c: '#4CAF50', b: true, y: 0.22 },
                { t: 'NO \u2192 Pass a card and continue', s: 13, c: '#FC5C65', y: 0.31 },
                { t: 'Only YOUR cards are visible', s: 13, c: '#A55EEA', b: true, y: 0.38 }
            ];
            lines.forEach(l => {
                const t = this.add.text(W / 2, py + ph * l.y, l.t, {
                    fontSize: fs(l.s > 18 ? 0.042 : 0.034, l.s, l.s > 18 ? 24 : 18),
                    fontFamily: l.b ? 'Arial Black' : 'Arial', color: l.c, fontStyle: l.b ? 'bold' : 'normal'
                }).setOrigin(0.5).setDepth(102);
                objs.push(t);
            });

            const clBg = this.add.graphics().setDepth(102);
            gradientRect(clBg, W / 2 - 80, py + ph * 0.47 - 18, 160, 36, 0x6c5ce7, 0x7c6cf7, 18);
            clBg.setInteractive(new Phaser.Geom.Rectangle(W / 2 - 80, py + ph * 0.47 - 18, 160, 36), Phaser.Geom.Rectangle.Contains);
            const clTxt = this.add.text(W / 2, py + ph * 0.47, 'GOT IT!', { fontSize: fs(0.04, 13, 18), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(103);
            objs.push(clBg, clTxt);
            clBg.on('pointerdown', destroyAll);
        }
    }

    class SetupScene extends Phaser.Scene {
        constructor() { super('Setup'); }
        create() {
            W = this.cameras.main.width; H = this.cameras.main.height;
            const bg = this.add.graphics();
            gradientRect(bg, 0, 0, W, H, 0x0a0a2e, 0x1a1a4e, 0);

            this.state = 'TOTAL';
            this.totalPlayers = 3;
            this.humanCount = 1;
            this.humanNames = [];
            this.currentNameIdx = 0;
            this.allPlayers = [];

            this.uiGroup = this.add.container(0, 0);

            this.backBtn = this.add.container(40, 30);
            const bb = this.add.graphics();
            bb.fillStyle(0xffffff, 0.05); bb.fillRoundedRect(-30, -14, 60, 28, 14);
            bb.setInteractive(new Phaser.Geom.Rectangle(-30, -14, 60, 28), Phaser.Geom.Rectangle.Contains);
            const bt = this.add.text(0, 0, '\u2190', { fontSize: fs(0.045, 14, 20), fontFamily: 'Arial', color: '#8888bb' }).setOrigin(0.5);
            this.backBtn.add([bb, bt]).setDepth(200);
            bb.on('pointerdown', () => this.goBack());

            this.input.keyboard.on('keydown-ESC', () => this.goBack());

            this.showTotal();
        }

        clearUI() { this.uiGroup.removeAll(true); }

        goBack() {
            nameInput.style.display = 'none';
            if (this.state === 'TOTAL') this.scene.start('Menu');
            else if (this.state === 'HUMAN') { this.state = 'TOTAL'; this.clearUI(); this.showTotal(); }
            else if (this.state === 'NAME') { this.currentNameIdx--; if (this.currentNameIdx < 0) { this.state = 'HUMAN'; this.clearUI(); this.showHuman(); } else { this.clearUI(); this.showNameEntry(); } }
            else if (this.state === 'CONFIRM') { this.state = 'NAME'; this.currentNameIdx = this.humanCount - 1; this.clearUI(); this.showNameEntry(); }
        }

        stepTitle(text, y) {
            const t = this.add.text(W / 2, y || H * 0.1, text, {
                fontSize: fs(0.06, 22, 36), fontFamily: 'Arial Black', color: '#FFD700', fontStyle: 'bold'
            }).setOrigin(0.5);
            this.uiGroup.add(t);
        }
        stepSub(text, y) {
            const t = this.add.text(W / 2, y || H * 0.17, text, {
                fontSize: fs(0.035, 12, 18), fontFamily: 'Arial', color: '#8888bb'
            }).setOrigin(0.5);
            this.uiGroup.add(t);
        }

        showTotal() {
            this.clearUI(); this.state = 'TOTAL';
            this.stepTitle('How many players?');
            this.stepSub('Choose total players in the game');
            const boxS = Math.min(W * 0.22, 100);
            for (let i = 3; i <= 4; i++) {
                const bx = W / 2 + (i - 3.5) * (boxS + 10), by = H * 0.35;
                const g = this.add.graphics();
                gradientRect(g, bx - boxS / 2, by - boxS / 2, boxS, boxS, 0x2d2d6e, 0x1a1a4e, 16);
                g.lineStyle(2, 0x6c5ce7, 0.6); g.strokeRoundedRect(bx - boxS / 2, by - boxS / 2, boxS, boxS, 16);
                g.setInteractive(new Phaser.Geom.Rectangle(bx - boxS / 2, by - boxS / 2, boxS, boxS), Phaser.Geom.Rectangle.Contains);
                const num = this.add.text(bx, by - 8, i.toString(), { fontSize: fs(0.1, 32, 48), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
                const lbl = this.add.text(bx, by + boxS * 0.28, 'players', { fontSize: fs(0.03, 11, 14), fontFamily: 'Arial', color: '#8888bb' }).setOrigin(0.5);
                this.uiGroup.add([g, num, lbl]);
                g.on('pointerdown', () => { this.totalPlayers = i; this.state = 'HUMAN'; this.clearUI(); this.showHuman(); });
            }
        }

        showHuman() {
            this.clearUI(); this.state = 'HUMAN';
            this.stepTitle(this.totalPlayers + ' players total');
            this.stepSub('How many are human players?');
            const boxS = Math.min(W * 0.16, 72);
            for (let i = 1; i <= this.totalPlayers; i++) {
                const spacing = Math.min(boxS + 10, (W * 0.7) / this.totalPlayers);
                const bx = W / 2 + (i - (this.totalPlayers + 1) / 2) * spacing;
                const by = H * 0.35;
                const g = this.add.graphics();
                gradientRect(g, bx - boxS / 2, by - boxS / 2, boxS, boxS, 0x2d2d6e, 0x1a1a4e, 14);
                g.lineStyle(2, 0x6c5ce7, 0.6); g.strokeRoundedRect(bx - boxS / 2, by - boxS / 2, boxS, boxS, 14);
                g.setInteractive(new Phaser.Geom.Rectangle(bx - boxS / 2, by - boxS / 2, boxS, boxS), Phaser.Geom.Rectangle.Contains);
                const num = this.add.text(bx, by, i.toString(), { fontSize: fs(0.075, 22, 32), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
                const lbl = this.add.text(bx, by + boxS * 0.32, i === 1 ? 'human' : 'humans', { fontSize: fs(0.025, 9, 12), fontFamily: 'Arial', color: '#8888bb' }).setOrigin(0.5);
                this.uiGroup.add([g, num, lbl]);
                g.on('pointerdown', () => {
                    this.humanCount = i;
                    this.humanNames = [];
                    this.currentNameIdx = 0;
                    this.state = 'NAME';
                    this.clearUI();
                    this.showNameEntry();
                });
            }
            const cpuCount = this.totalPlayers - 1;
            this.stepSub(cpuCount + ' will be CPU opponents', H * 0.5);
        }

        showNameEntry() {
            this.clearUI(); this.state = 'NAME';
            const idx = this.currentNameIdx;
            this.stepTitle('Player ' + (idx + 1));
            this.stepSub('Enter your name below');

            nameInput.style.display = 'block';
            nameInput.style.left = '50%';
            nameInput.style.transform = 'translateX(-50%)';
            nameInput.style.top = (H * 0.32) + 'px';
            nameInput.value = '';
            nameInput.focus();

            const doneW = Math.min(W * 0.5, 220), doneH = Math.min(H * 0.065, 52);
            const g = this.add.graphics();
            gradientRect(g, W / 2 - doneW / 2, H * 0.48, doneW, doneH, 0x26DE81, 0x20bf6b, 24);
            g.setInteractive(new Phaser.Geom.Rectangle(W / 2 - doneW / 2, H * 0.48, doneW, doneH), Phaser.Geom.Rectangle.Contains);
            const t = this.add.text(W / 2, H * 0.48 + doneH / 2, 'DONE \u2714', { fontSize: fs(0.045, 15, 20), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
            this.uiGroup.add([g, t]);
            g.on('pointerdown', () => this.submitName());

            this.input.keyboard.on('keydown-ENTER', () => this.submitName());

            for (let i = 0; i < this.humanCount; i++) {
                const dotR = Math.max(W * 0.018, 7);
                const dot = this.add.circle(W * 0.15 + i * (dotR * 2 + 8), H * 0.7, dotR, i <= idx ? 0x6c5ce7 : 0x333355);
                this.uiGroup.add(dot);
                if (i === idx) {
                    this.tweens.add({ targets: dot, scaleX: 1.3, scaleY: 1.3, duration: 400, yoyo: true, repeat: -1 });
                }
            }
        }

        submitName() {
            const name = nameInput.value.trim();
            if (name.length === 0) { nameInput.style.borderColor = '#FF4757'; return; }
            nameInput.style.borderColor = '#6c5ce7';
            this.humanNames.push(name);
            this.currentNameIdx++;
            if (this.currentNameIdx < this.humanCount) {
                this.clearUI();
                this.showNameEntry();
            } else {
                nameInput.style.display = 'none';
                this.buildPlayerList();
                this.clearUI();
                this.showConfirm();
            }
        }

        buildPlayerList() {
            this.allPlayers = [];
            for (let i = 0; i < this.humanCount; i++) this.allPlayers.push({ name: this.humanNames[i], isAI: false });
            for (let i = this.humanCount; i < this.totalPlayers; i++) this.allPlayers.push({ name: 'Player ' + (i + 1), isAI: true });
        }

        showConfirm() {
            this.clearUI(); this.state = 'CONFIRM';
            this.stepTitle('Ready to Play!');
            this.stepSub('Review your players');

            const slotH = Math.min(H * 0.1, 65);
            const startY = H * 0.2;
            const avatarR = Math.min(W * 0.04, 18);
            for (let i = 0; i < this.allPlayers.length; i++) {
                const py = startY + i * slotH;
                const p = this.allPlayers[i];
                const g = this.add.graphics();
                gradientRect(g, W * 0.08, py - slotH / 2 + 4, W * 0.84, slotH - 8, 0x151530, 0x111128, 12);
                g.lineStyle(1, p.isAI ? 0x333355 : 0x6c5ce7, 0.5); g.strokeRoundedRect(W * 0.08, py - slotH / 2 + 4, W * 0.84, slotH - 8, 12);

                const avatar = this.add.graphics();
                avatar.fillStyle(p.isAI ? 0x333355 : 0x6c5ce7, 1); avatar.fillCircle(W * 0.18, py, avatarR);
                this.add.text(W * 0.18, py, p.isAI ? 'CPU' : 'YOU', { fontSize: fs(0.022, 7, 10), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);

                this.add.text(W * 0.26, py - 8, p.name, { fontSize: fs(0.042, 14, 20), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0, 0.5);
                const tn = CARD_TYPES[i % CARD_TYPES.length];
                this.add.text(W * 0.26, py + 12, tn.emoji + ' ' + tn.name, { fontSize: fs(0.03, 10, 14), fontFamily: 'Arial', color: tn.color }).setOrigin(0, 0.5);
                this.uiGroup.add(g);
            }

            const btnY = startY + this.allPlayers.length * slotH + 20;
            const btnW = Math.min(W * 0.6, 260), btnH = Math.min(H * 0.07, 56);
            const btnG = this.add.graphics();
            gradientRect(btnG, W / 2 - btnW / 2, btnY - btnH / 2, btnW, btnH, 0x6c5ce7, 0x7c6cf7, 26);
            btnG.setInteractive(new Phaser.Geom.Rectangle(W / 2 - btnW / 2, btnY - btnH / 2, btnW, btnH), Phaser.Geom.Rectangle.Contains);
            this.add.text(W / 2, btnY, '\u25B6  START GAME', { fontSize: fs(0.045, 15, 20), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
            btnG.on('pointerdown', () => {
                nameInput.style.display = 'none';
                this.scene.start('Game', { count: this.totalPlayers, names: this.allPlayers.map(p => p.name), isAI: this.allPlayers.map(p => p.isAI) });
            });
            this.uiGroup.add(btnG);
        }
    }

    class GameScene extends Phaser.Scene {
        constructor() { super('Game'); }
        init(data) {
            this.pCount = data.count; this.pNames = data.names; this.pIsAI = data.isAI;
            this.curP = 0; this.phase = 'idle'; this.selCard = -1;
            this.locked = false; this.gameOver = false; this.passCount = 0;
            this.humanIndices = [];
            this.pIsAI.forEach((a, i) => { if (!a) this.humanIndices.push(i); });
            this.isPaused = false;
        }
        create() {
            W = this.cameras.main.width; H = this.cameras.main.height;
            const bg = this.add.graphics();
            gradientRect(bg, 0, 0, W, H, 0x0a0a2e, 0x12123a, 0);

            this.players = [];
            this.buildDeck(); this.dealCards();

            this.tableGfx = this.add.container(0, 0);
            this.cardGfx = this.add.container(0, 0);
            this.handGfx = this.add.container(0, 0);
            this.uiGfx = this.add.container(0, 0);
            this.animGfx = this.add.container(0, 0).setDepth(200);

            this.drawTable(); this.drawOpponents(); this.drawHand(); this.drawUI();

            startBgMusic();

            const pauseBtnS = Math.min(W * 0.1, 44);
            const pauseBtnX = W - pauseBtnS / 2 - 8;
            const pauseBtnY = pauseBtnS / 2 + 8;
            const pauseG = this.add.graphics().setDepth(500);
            pauseG.fillStyle(0xffffff, 0.08); pauseG.fillRoundedRect(pauseBtnX - pauseBtnS / 2, pauseBtnY - pauseBtnS / 2, pauseBtnS, pauseBtnS, 10);
            pauseG.lineStyle(1, 0xffffff, 0.2); pauseG.strokeRoundedRect(pauseBtnX - pauseBtnS / 2, pauseBtnY - pauseBtnS / 2, pauseBtnS, pauseBtnS, 10);
            pauseG.setInteractive(new Phaser.Geom.Rectangle(pauseBtnX - pauseBtnS / 2, pauseBtnY - pauseBtnS / 2, pauseBtnS, pauseBtnS), Phaser.Geom.Rectangle.Contains);
            this.add.text(pauseBtnX, pauseBtnY, '\u23F8', { fontSize: Math.min(pauseBtnS * 0.45, 20) + 'px', fontFamily: 'Arial', color: '#aaaacc' }).setOrigin(0.5).setDepth(501);
            pauseG.on('pointerdown', () => { sfxClick(); this.showPause(); });

            const muteBtnX = pauseBtnX - pauseBtnS - 6;
            this.muteG = this.add.graphics().setDepth(500);
            this.muteG.fillStyle(0xffffff, 0.08); this.muteG.fillRoundedRect(muteBtnX - pauseBtnS / 2, pauseBtnY - pauseBtnS / 2, pauseBtnS, pauseBtnS, 10);
            this.muteG.lineStyle(1, 0xffffff, 0.2); this.muteG.strokeRoundedRect(muteBtnX - pauseBtnS / 2, pauseBtnY - pauseBtnS / 2, pauseBtnS, pauseBtnS, 10);
            this.muteG.setInteractive(new Phaser.Geom.Rectangle(muteBtnX - pauseBtnS / 2, pauseBtnY - pauseBtnS / 2, pauseBtnS, pauseBtnS), Phaser.Geom.Rectangle.Contains);
            this.muteTxt = this.add.text(muteBtnX, pauseBtnY, bgMusicMuted ? '\uD83D\uDD07' : '\uD83D\uDD0A', { fontSize: Math.min(pauseBtnS * 0.4, 18) + 'px', fontFamily: 'Arial', color: '#aaaacc' }).setOrigin(0.5).setDepth(501);
            this.muteG.on('pointerdown', () => {
                sfxClick();
                const muted = toggleMute();
                this.muteTxt.setText(muted ? '\uD83D\uDD07' : '\uD83D\uDD0A');
            });
            this.input.keyboard.on('keydown-ESC', () => { if (!this.gameOver) this.showPause(); });

            this.time.delayedCall(800, () => this.startTurn());
            this.input.on('pointerdown', (p) => { resumeAudio(); this.onTap(p); }, this);

            SDK.onPause(() => {
                this.isPaused = true;
            });
            SDK.onResume(() => {
                this.isPaused = false;
            });

            const saved = SDK.savedData || { wins: 0, games: 0, bestScore: 0 };
            saved.games++;
            SDK.saveData(saved);
        }

        buildDeck() {
            this.deck = [];
            for (let i = 0; i < this.pCount; i++) for (let j = 0; j < 4; j++) this.deck.push({ type: CARD_TYPES[i].name, color: CARD_TYPES[i].hex, ownerIdx: i });
            shuffle(this.deck);
        }
        dealCards() {
            for (let i = 0; i < this.pCount; i++) this.players.push({ name: this.pNames[i], type: CARD_TYPES[i].name, typeColor: CARD_TYPES[i].hex, cards: [], isAI: this.pIsAI[i] });
            this.deck.forEach((c, i) => this.players[i % this.pCount].cards.push(c));
            this.players.forEach(p => shuffle(p.cards));
        }

        pPos(i) {
            const cx = W / 2, cy = H * 0.38, r = W * 0.38;
            if (this.pCount === 3) { const a = [-Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]; return { x: cx + Math.cos(a[i]) * r, y: cy + Math.sin(a[i]) * r }; }
            else { const a = [-Math.PI / 2, Math.PI, Math.PI / 2, 0]; return { x: cx + Math.cos(a[i]) * r, y: cy + Math.sin(a[i]) * r }; }
        }

        drawTable() {
            this.tableGfx.removeAll(true);
            const g = this.add.graphics(), cx = W / 2, cy = H * 0.38, r = W * 0.34;
            g.fillStyle(0x0d0d28, 0.8); g.fillCircle(cx, cy, r);
            g.lineStyle(2, 0x6c5ce7, 0.15); g.strokeCircle(cx, cy, r);
            g.fillStyle(0x151535, 0.6); g.fillCircle(cx, cy, r * 0.22);
            g.lineStyle(1, 0x6c5ce7, 0.08); g.strokeCircle(cx, cy, r * 0.22);
            this.tableGfx.add(g);
        }

        drawOpponents() {
            this.cardGfx.removeAll(true);
            const avR = Math.min(W * 0.045, 24);
            const cardBackW = Math.min(W * 0.06, 28);
            const cardBackH = cardBackW * 1.4;
            const cardBackGap = Math.min(W * 0.035, 16);
            for (let i = 0; i < this.pCount; i++) {
                if (i === this.curP) continue;
                const pos = this.pPos(i), p = this.players[i], isCur = i === this.curP;

                const avatarG = this.add.graphics();
                avatarG.fillStyle(isCur ? 0x4CAF50 : 0x333355, 1); avatarG.fillCircle(pos.x, pos.y - avR * 2.2, avR);
                avatarG.lineStyle(2, isCur ? 0x66BB6A : 0x444466, 1); avatarG.strokeCircle(pos.x, pos.y - avR * 2.2, avR);
                this.add.text(pos.x, pos.y - avR * 2.2, p.name.charAt(0).toUpperCase(), { fontSize: fs(0.04, 12, 18), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
                if (isCur) this.tweens.add({ targets: avatarG, alpha: { from: 1, to: 0.5 }, duration: 400, yoyo: true, repeat: -1 });

                this.add.text(pos.x, pos.y - avR * 0.5, p.name, { fontSize: fs(0.033, 11, 15), fontFamily: 'Arial Black', color: isCur ? '#4CAF50' : '#888899', fontStyle: 'bold' }).setOrigin(0.5);
                this.add.text(pos.x, pos.y + avR * 0.3, p.type, { fontSize: fs(0.027, 9, 12), fontFamily: 'Arial', color: '#' + p.typeColor.toString(16).padStart(6, '0') }).setOrigin(0.5);

                const cnt = p.cards.length;
                for (let c = 0; c < cnt; c++) {
                    const ox = (c - (cnt - 1) / 2) * cardBackGap;
                    const cg = this.add.graphics();
                    cg.fillStyle(0x2d2d6e, 1); cg.fillRoundedRect(pos.x + ox - cardBackW / 2, pos.y + avR * 0.9, cardBackW, cardBackH, 4);
                    cg.fillStyle(0x3d3d8e, 1); cg.fillRoundedRect(pos.x + ox - cardBackW / 2 + 2, pos.y + avR * 0.9 + 2, cardBackW - 4, cardBackH - 4, 3);
                    cg.fillStyle(0x4a4a9e, 1); cg.fillCircle(pos.x + ox, pos.y + avR * 0.9 + cardBackH * 0.5, Math.max(cardBackW * 0.17, 3));
                    this.cardGfx.add(cg);
                }
                this.add.text(pos.x, pos.y + avR * 0.9 + cardBackH + 6, cnt + ' cards', { fontSize: fs(0.024, 8, 11), fontFamily: 'Arial', color: '#555577' }).setOrigin(0.5);
            }
        }

        drawHand() {
            this.handGfx.removeAll(true);
            if (!this.humanIndices.includes(this.curP)) return;
            const p = this.players[this.curP];
            const cw = Math.min(W * 0.16, 72), ch = cw * 1.45, gap = Math.min(W * 0.03, 12);
            const total = p.cards.length * cw + (p.cards.length - 1) * gap;
            const sx = (W - total) / 2 + cw / 2, y = H * 0.88;

            p.cards.forEach((card, i) => {
                const cx = sx + i * (cw + gap);
                const sel = i === this.selCard, yOff = sel ? -18 : 0, sc = sel ? 1.1 : 1;
                const g = this.add.graphics();

                if (sel) { g.fillStyle(0xFFD700, 0.15); g.fillRoundedRect(cx - (cw * sc) / 2 - 4, y - (ch * sc) / 2 + yOff - 4, cw * sc + 8, ch * sc + 8, 12); }
                g.fillStyle(0x1a1a4e, 1); g.fillRoundedRect(cx - (cw * sc) / 2, y - (ch * sc) / 2 + yOff, cw * sc, ch * sc, 10);
                g.fillStyle(card.color, 1); g.fillRoundedRect(cx - (cw * sc * 0.86) / 2, y - (ch * sc * 0.86) / 2 + yOff, cw * sc * 0.86, ch * sc * 0.86, 8);
                g.fillStyle(0xffffff, 0.15); g.fillRoundedRect(cx - (cw * sc * 0.86) / 2 + 3, y - (ch * sc * 0.86) / 2 + yOff, cw * sc * 0.86 - 6, ch * sc * 0.2, 8);

                if (sel) { g.lineStyle(3, 0xFFD700, 1); g.strokeRoundedRect(cx - (cw * sc) / 2, y - (ch * sc) / 2 + yOff, cw * sc, ch * sc, 10); }

                const ab = this.add.text(cx, y - 4 + yOff, card.type.substring(0, 3).toUpperCase(), { fontSize: fs(cw * 0.35 / W, 11, 18), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
                const fl = this.add.text(cx, y + ch * 0.22 + yOff, card.type, { fontSize: fs(cw * 0.17 / W, 8, 11), fontFamily: 'Arial', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);

                g.setInteractive(new Phaser.Geom.Rectangle(cx - cw / 2 - 5, y - ch / 2 - 18, cw + 10, ch + 20), Phaser.Geom.Rectangle.Contains);
                g.setData('idx', i);
                this.handGfx.add([g, ab, fl]);
            });

            const isMyTurn = this.humanIndices.includes(this.curP) && this.phase === 'pass';
            const hint = this.add.text(W / 2, H * 0.73, isMyTurn ? '\u2B07 Tap a card, then tap again to pass' : 'Waiting for other players...', {
                fontSize: fs(0.032, 11, 15), fontFamily: 'Arial', color: isMyTurn ? '#FFD700' : '#444466', fontStyle: 'bold'
            }).setOrigin(0.5);
            this.handGfx.add(hint);
        }

        drawUI() {
            this.uiGfx.removeAll(true);
            for (let i = 0; i < this.pCount; i++) {
                const isMe = i === this.curP && this.humanIndices.includes(i);
                const x = isMe ? W / 2 : this.pPos(i).x;
                const y = isMe ? H * 0.77 : this.pPos(i).y - 75;
                const isCur = i === this.curP;
                const tag = this.add.text(x, y, (isMe ? '\u25BC ' : '') + this.players[i].name + ' \u2022 ' + this.players[i].cards.length, {
                    fontSize: fs(0.028, 10, 14), fontFamily: 'Arial', color: isCur ? '#4CAF50' : '#555577', fontStyle: 'bold'
                }).setOrigin(0.5);
                this.uiGfx.add(tag);
            }
        }

        msg(text, color, y) {
            if (this.msgObj) this.msgObj.destroy();
            this.msgObj = this.add.text(W / 2, y || H * 0.58, text, {
                fontSize: fs(0.042, 13, 20), fontFamily: 'Arial', color: color || '#ccccee', fontStyle: 'bold', backgroundColor: 'rgba(0,0,0,0.3)', padding: { x: 16, y: 8 }
            }).setOrigin(0.5).setDepth(150);
        }

        showPause() {
            if (this.isPaused) return;
            this.isPaused = true;
            this.pauseObjs = [];

            const ov = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.85).setDepth(600).setInteractive();
            this.pauseObjs.push(ov);

            const pw = Math.min(W * 0.8, 400), ph = Math.min(H * 0.45, 320);
            const panel = this.add.graphics().setDepth(601);
            gradientRect(panel, W / 2 - pw / 2, H / 2 - ph / 2, pw, ph, 0x1a1a4e, 0x111133, 16);
            panel.lineStyle(2, 0x6c5ce7, 0.5); panel.strokeRoundedRect(W / 2 - pw / 2, H / 2 - ph / 2, pw, ph, 16);
            this.pauseObjs.push(panel);

            const title = this.add.text(W / 2, H * 0.35, 'PAUSED', {
                fontSize: fs(0.1, 30, 44), fontFamily: 'Arial Black', color: '#FFD700', fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(602);
            this.pauseObjs.push(title);

            const resumeW = Math.min(W * 0.55, 220), resumeH = Math.min(H * 0.065, 50);
            const resumeG = this.add.graphics().setDepth(602);
            gradientRect(resumeG, W / 2 - resumeW / 2, H * 0.5 - resumeH / 2, resumeW, resumeH, 0x26DE81, 0x20bf6b, 24);
            resumeG.setInteractive(new Phaser.Geom.Rectangle(W / 2 - resumeW / 2, H * 0.5 - resumeH / 2, resumeW, resumeH), Phaser.Geom.Rectangle.Contains);
            const resumeTxt = this.add.text(W / 2, H * 0.5, '\u25B6  RESUME', {
                fontSize: fs(0.045, 14, 20), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(603);
            this.pauseObjs.push(resumeG, resumeTxt);

            const menuW = Math.min(W * 0.55, 220), menuH = Math.min(H * 0.065, 50);
            const menuG = this.add.graphics().setDepth(602);
            gradientRect(menuG, W / 2 - menuW / 2, H * 0.6 - menuH / 2, menuW, menuH, 0x2d2d6e, 0x3d3d8e, 24);
            menuG.setInteractive(new Phaser.Geom.Rectangle(W / 2 - menuW / 2, H * 0.6 - menuH / 2, menuW, menuH), Phaser.Geom.Rectangle.Contains);
            const menuTxt = this.add.text(W / 2, H * 0.6, '\u2190  MAIN MENU', {
                fontSize: fs(0.045, 14, 20), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(603);
            this.pauseObjs.push(menuG, menuTxt);

            const cleanup = () => {
                if (this.pauseObjs) { this.pauseObjs.forEach(o => o.destroy()); this.pauseObjs = null; }
                this.isPaused = false;
            };

            resumeG.on('pointerdown', () => { sfxClick(); cleanup(); });
            menuG.on('pointerdown', () => {
                sfxClick();
                stopBgMusic();
                if (this.pauseObjs) { this.pauseObjs.forEach(o => o.destroy()); this.pauseObjs = null; }
                this.isPaused = false;
                this.scene.start('Menu');
            });
        }

        startTurn() {
            if (this.gameOver) return;
            const p = this.players[this.curP];

            if (this.humanIndices.length > 1 && this.humanIndices.includes(this.curP) && this.passCount > 0) {
                this.handGfx.removeAll(true);
                this.cardGfx.removeAll(true);
                this.uiGfx.removeAll(true);

                const ov = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.85).setDepth(400);
                const title = this.add.text(W / 2, H * 0.35, 'Pass the device to', {
                    fontSize: fs(0.042, 14, 20), fontFamily: 'Arial', color: '#8888bb'
                }).setOrigin(0.5).setDepth(401);
                const nameText = this.add.text(W / 2, H * 0.45, p.name, {
                    fontSize: fs(0.1, 30, 50), fontFamily: 'Arial Black', color: '#FFD700', fontStyle: 'bold'
                }).setOrigin(0.5).setDepth(401);

                const bw = Math.min(W * 0.55, 240), bh = Math.min(H * 0.07, 50);
                const btnG = this.add.graphics().setDepth(401);
                gradientRect(btnG, W / 2 - bw / 2, H * 0.6 - bh / 2, bw, bh, 0x26DE81, 0x20bf6b, 25);
                btnG.setInteractive(new Phaser.Geom.Rectangle(W / 2 - bw / 2, H * 0.6 - bh / 2, bw, bh), Phaser.Geom.Rectangle.Contains);
                const btnTxt = this.add.text(W / 2, H * 0.6, 'TAP WHEN READY', {
                    fontSize: fs(0.045, 14, 20), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold'
                }).setOrigin(0.5).setDepth(402);
                this.tweens.add({ targets: btnG, alpha: { from: 1, to: 0.7 }, duration: 600, yoyo: true, repeat: -1 });

                const cleanup = () => { ov.destroy(); title.destroy(); nameText.destroy(); btnG.destroy(); btnTxt.destroy(); this.checkAndProceed(); };
                btnG.on('pointerdown', cleanup);
                this.input.keyboard.once('keydown-SPACE', cleanup);

                return;
            }

            if (this.passCount > 0) {
                this.msg(p.name + ' received a card', '#aaaacc');
                this.time.delayedCall(600, () => this.checkAndProceed());
            } else {
                this.checkAndProceed();
            }
        }

        checkAndProceed() {
            const p = this.players[this.curP];
            if (p.cards.length >= 4) {
                const counts = {}; p.cards.forEach(c => { counts[c.type] = (counts[c.type] || 0) + 1; });
                const has = Object.values(counts).some(v => v >= 4);
                if (has) {
                    if (!p.isAI) {
                        this.phase = 'show';
                        this.drawOpponents(); this.drawUI(); this.drawHand();
                        const sbW = Math.min(W * 0.5, 200), sbH = Math.min(H * 0.07, 56);
                        const sb = this.add.graphics().setDepth(300);
                        gradientRect(sb, W / 2 - sbW / 2, H * 0.5 - sbH / 2, sbW, sbH, 0xFFD700, 0xFFA000, 28);
                        sb.setInteractive(new Phaser.Geom.Rectangle(W / 2 - sbW / 2, H * 0.5 - sbH / 2, sbW, sbH), Phaser.Geom.Rectangle.Contains);
                        this.add.text(W / 2, H * 0.5, 'SHOW!', { fontSize: fs(0.07, 22, 32), fontFamily: 'Arial Black', color: '#1a0a2e', fontStyle: 'bold' }).setOrigin(0.5).setDepth(301);
                        this.tweens.add({ targets: sb, scaleX: 1.06, scaleY: 1.06, duration: 350, yoyo: true, repeat: -1 });
                        sb.on('pointerdown', () => { sfxShow(); this.doShow(); });
                        this.input.keyboard.once('keydown-SPACE', () => { sfxShow(); this.doShow(); });
                        this.uiGfx.add(sb);
                    } else {
                        this.msg(p.name + ' says SHOW!', '#FFD700');
                        this.time.delayedCall(800, () => this.doShow());
                    }
                    return;
                }
            }

            this.phase = 'pass';
            this.drawOpponents(); this.drawUI(); this.drawHand();
            if (p.isAI) {
                this.time.delayedCall(400, () => this.aiPass());
            }
        }

        aiPass() {
            const p = this.players[this.curP];
            const ni = p.cards.findIndex(c => c.type !== p.type);
            this.performPass(ni >= 0 ? ni : 0);
        }

        onTap(pointer) {
            if (this.gameOver || this.locked || this.phase !== 'pass' || !this.humanIndices.includes(this.curP)) return;
            const layer = this.handGfx;
            for (let i = layer.list.length - 1; i >= 0; i--) {
                const ch = layer.list[i];
                if (ch.type === 'Graphics' && ch.input && ch.input.hitArea) {
                    const h = ch.input.hitArea;
                    if (h.contains(pointer.x - ch.x, pointer.y - ch.y)) {
                        const idx = ch.getData('idx');
                        if (idx === undefined) continue;
                        if (this.selCard === idx) { this.performPass(idx); }
                        else { this.selCard = idx; this.drawHand(); }
                        return;
                    }
                }
            }
        }

        performPass(cardIdx) {
            this.locked = true; this.phase = 'anim';
            const p = this.players[this.curP], card = p.cards[cardIdx];
            const nextI = (this.curP + 1) % this.pCount, nextP = this.players[nextI];
            p.cards.splice(cardIdx, 1); this.selCard = -1;

            this.msg(p.name + ' \u2192 ' + nextP.name, '#FFD700');
            this.drawOpponents(); this.drawHand();

            const from = this.pPos(this.curP), to = this.pPos(nextI);
            const anim = this.add.graphics();
            anim.fillStyle(0x2d2d6e, 1); anim.fillRoundedRect(-16, -22, 32, 44, 6);
            anim.fillStyle(0x3d3d8e, 1); anim.fillRoundedRect(-13, -19, 26, 38, 4);
            anim.fillStyle(0x4a4a9e, 1); anim.fillCircle(0, 0, 5);
            anim.x = from.x; anim.y = from.y;
            this.animGfx.add(anim);

            this.tweens.add({
                targets: anim, x: to.x, y: to.y, duration: 600, ease: 'Power2',
                onComplete: () => {
                    anim.destroy();
                    sfxCardPass();
                    nextP.cards.push(card);
                    this.curP = nextI; this.passCount++;
                    this.locked = false;

                    this.tableGfx.removeAll(true); this.cardGfx.removeAll(true);
                    this.drawTable(); this.drawOpponents(); this.drawHand(); this.drawUI();

                    this.time.delayedCall(500, () => this.startTurn());
                }
            });
        }

        doShow() {
            if (this.gameOver) return; this.gameOver = true;
            const p = this.players[this.curP];
            const counts = {}; p.cards.forEach(c => { counts[c.type] = (counts[c.type] || 0) + 1; });
            const valid = Object.entries(counts).find(([, v]) => v >= 4);
            if (!valid) {
                sfxBluff();
                this.msg(p.name + ' bluffed! No valid SHOW!', '#FF4757');
                this.time.delayedCall(2000, () => { stopBgMusic(); this.scene.start('Menu'); });
                return;
            }

            const saved = SDK.savedData || { wins: 0, games: 0, bestScore: 0 };
            if (!p.isAI) {
                saved.wins = (saved.wins || 0) + 1;
                SDK.saveData(saved);
                SDK.sendScore(saved.wins);
            }

            stopBgMusic();
            this.scene.start('Win', { winner: p.name, wType: valid[0], wColor: p.typeColor, cards: p.cards, isHuman: !p.isAI });
        }
    }

    class WinScene extends Phaser.Scene {
        constructor() { super('Win'); }
        init(d) { this.winner = d.winner; this.wType = d.wType; this.wColor = d.wColor; this.cards = d.cards; this.isHuman = d.isHuman; }
        create() {
            sfxWin();
            W = this.cameras.main.width; H = this.cameras.main.height;
            const bg = this.add.graphics();
            gradientRect(bg, 0, 0, W, H, 0x0a0a2e, 0x1a1a4e, 0);

            for (let i = 0; i < 80; i++) {
                const x = Phaser.Math.Between(0, W), sz = Phaser.Math.Between(3, 7);
                const colors = [0xFFD700, 0xFF4757, 0x4CAF50, 0x45AAF2, 0xA55EEA, 0xFF8C00, 0x26DE81];
                const pc = this.add.rectangle(x, Phaser.Math.Between(-30, -5), sz, sz, colors[Phaser.Math.Between(0, colors.length - 1)], Phaser.Math.FloatBetween(0.6, 1));
                this.tweens.add({ targets: pc, y: H + 50, x: x + Phaser.Math.Between(-80, 80), angle: 360, alpha: 0, duration: Phaser.Math.Between(2500, 5000), delay: Phaser.Math.Between(0, 2000), repeat: -1 });
            }

            const glow = this.add.graphics();
            glow.fillStyle(this.wColor, 0.08); glow.fillCircle(W / 2, H * 0.22, W * 0.3);
            glow.fillStyle(this.wColor, 0.04); glow.fillCircle(W / 2, H * 0.22, W * 0.45);

            this.add.text(W / 2, H * 0.12, 'SHOW!', { fontSize: fs(0.22, 50, 110), fontFamily: 'Arial Black', color: '#FFD700', fontStyle: 'bold', stroke: '#B8860B', strokeThickness: 6 }).setOrigin(0.5);
            this.add.text(W / 2, H * 0.25, this.winner + ' WINS!', { fontSize: fs(0.08, 22, 42), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);

            if (this.isHuman) {
                const badgeG = this.add.graphics();
                gradientRect(badgeG, W / 2 - 80, H * 0.31 - 14, 160, 28, 0x4CAF50, 0x26DE81, 14);
                this.add.text(W / 2, H * 0.31, '\u2605 CHAMPION \u2605', { fontSize: fs(0.032, 11, 15), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
            }

            this.add.text(W / 2, H * 0.4, 'Winning hand:', { fontSize: fs(0.035, 12, 16), fontFamily: 'Arial', color: '#8888bb' }).setOrigin(0.5);

            const cw = Math.min(W * 0.18, 80), ch = cw * 1.45, gap = Math.min(W * 0.035, 14);
            const tw = 4 * cw + 3 * gap, sx = (W - tw) / 2 + cw / 2, cy = H * 0.58;

            for (let i = 0; i < 4; i++) {
                const cx = sx + i * (cw + gap);
                this.time.delayedCall(300 + i * 250, () => {
                    const g = this.add.graphics();
                    g.fillStyle(0x1a1a4e, 1); g.fillRoundedRect(cx - cw / 2, cy - ch / 2, cw, ch, 10);
                    g.fillStyle(this.wColor, 1); g.fillRoundedRect(cx - cw / 2 + 4, cy - ch / 2 + 4, cw - 8, ch - 8, 8);
                    g.fillStyle(0xffffff, 0.12); g.fillRoundedRect(cx - cw / 2 + 7, cy - ch / 2 + 4, cw - 14, ch * 0.25, 8);
                    this.add.text(cx, cy - 6, this.wType.substring(0, 3).toUpperCase(), { fontSize: fs(0.045, 14, 22), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
                    this.add.text(cx, cy + ch * 0.22, this.wType, { fontSize: fs(0.03, 9, 12), fontFamily: 'Arial', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
                    g.setScale(0); this.tweens.add({ targets: g, scaleX: 1, scaleY: 1, duration: 350, ease: 'Back.easeOut' });
                });
            }

            const btnY = H * 0.78;
            const btnW = Math.min(W * 0.55, 220), btnH = Math.min(H * 0.065, 52);
            const btnG = this.add.graphics();
            gradientRect(btnG, W / 2 - btnW / 2, btnY - btnH / 2, btnW, btnH, 0x6c5ce7, 0x7c6cf7, 24);
            btnG.setInteractive(new Phaser.Geom.Rectangle(W / 2 - btnW / 2, btnY - btnH / 2, btnW, btnH), Phaser.Geom.Rectangle.Contains);
            this.add.text(W / 2, btnY, '\u25B6  PLAY AGAIN', { fontSize: fs(0.045, 14, 20), fontFamily: 'Arial Black', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
            btnG.on('pointerdown', () => this.scene.start('Menu'));

            this.input.keyboard.on('keydown-SPACE', () => this.scene.start('Menu'));
            this.input.keyboard.on('keydown-ENTER', () => this.scene.start('Menu'));
        }
    }

    const config = {
        type: Phaser.AUTO, parent: 'game-container',
        width: window.innerWidth, height: window.innerHeight, backgroundColor: '#0a0a2e',
        scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
        dom: { createContainer: true },
        scene: [BootScene, MenuScene, SetupScene, GameScene, WinScene],
        render: { antialias: true, pixelArt: false }
    };
    gameInstance = new Phaser.Game(config);
    function resizeGame() {
        const w = window.innerWidth, h = window.innerHeight;
        W = w; H = h;
        if (gameInstance) gameInstance.scale.resize(w, h);
    }
    window.addEventListener('resize', resizeGame);
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', resizeGame);
    }
    setTimeout(resizeGame, 300);
    setTimeout(resizeGame, 1000);
    document.addEventListener('pointerdown', () => { resumeAudio(); });
    document.addEventListener('keydown', () => { resumeAudio(); }, { once: true });
})();
