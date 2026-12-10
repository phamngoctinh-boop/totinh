(() => {
    "use strict";
    const REJECT_IMAGE = "style/img/Reject.jpg";
    const ACCEPT_IMAGE = "style/img/Accept.jpg";

    const REJECT_TEXTS = [
        "Ủa... em bấm nhầm nút đúng không? Hỏi lại nha, làm người yêu anh nhé?",
        "Đừng từ chối vội mà... anh đợi câu trả lời này lâu lắm rồi đó.",
        "Hu hu thật sự không cho anh một cơ hội nhỏ xíu nào luôn hả em?",
        "Em suy nghĩ lại thêm một chút đi mà, anh thương em nhiều thật sự luôn!",
        "Từ chối nữa là tối nay anh mất ngủ thiệt đó nha..."
    ];

    const PASTEL_COLORS = ["#FF9EBB", "#FFE885", "#A8F0D2", "#DCD3FF", "#BDE4FF", "#FFD6BA"];

    // === Web Audio API Sound Synthesizer ===
    class SoundEngine {
        constructor() {
            this.ctx = null;
            this.lastHoverAt = 0;
        }

        ensureContext() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === "suspended") {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        playTone({ freqStart, freqEnd, duration, type = "triangle", volume = 0.12, delay = 0 }) {
            const ctx = this.ensureContext();
            if (!ctx) return;

            const startTime = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freqStart, startTime);
            if (freqEnd && freqEnd !== freqStart) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
            }

            gain.gain.setValueAtTime(0.0001, startTime);
            gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(startTime);
            osc.stop(startTime + duration + 0.02);
        }

        playHover() {
            const now = performance.now();
            if (now - this.lastHoverAt < 90) return;
            this.lastHoverAt = now;
            this.playTone({
                freqStart: 540,
                freqEnd: 680,
                duration: 0.055,
                type: "sine",
                volume: 0.045,
            });
        }
    }

    const sfx = new SoundEngine();

    // === DOM Elements ===
    const body = document.body;
    const bgMusic = document.getElementById("bgMusic");
    const mainCard = document.getElementById("mainCard");

    const questionView = document.getElementById("questionView");
    const celebrateView = document.getElementById("celebrateView");

    const moodImage = document.getElementById("moodImage");
    const questionText = document.getElementById("questionText");

    const yesBtn = document.getElementById("yesBtn");
    const noBtn = document.getElementById("noBtn");

    const happyPhotoFrame = document.getElementById("happyPhotoFrame");

    const confettiCanvas = document.getElementById("confettiCanvas");
    const ctx2d = confettiCanvas.getContext("2d");

    // === State ===
    let rejectCount = 0;
    let confettiParticles = [];
    let confettiRaf = null;

    if (bgMusic) {
        const seekStart = () => {
            if (bgMusic.currentTime < 79) {
                try {
                    bgMusic.currentTime = 79;
                } catch (_) {}
            }
        };
        if (bgMusic.readyState >= 1) {
            seekStart();
        } else {
            bgMusic.addEventListener("loadedmetadata", seekStart, { once: true });
        }
    }

    function program(delay = 200) {
        (function () {
            const _b = (s) => decodeURIComponent(escape(atob(s)));
            const _d = [
            "QuG6o24gcXV54buBbiB0aHXhu5ljIHbhu4IgRHIuR2lmdGVy",
            "VGlrdG9rOiBodHRwczovL3d3dy50aWt0b2suY29tL0Bkci5naWZ0ZXIzMDY=",
            "R2l0aHViOiBodHRwczovL2dpdGh1Yi5jb20vRHJHaWZ0ZXI="
            ];

            setTimeout(() => {
            _d.forEach(x => console.log(_b(x)));
            }, delay);
        })();
    }

    ["style/img/Love.jpg", REJECT_IMAGE, ACCEPT_IMAGE].forEach((src) => {
        const preload = new Image();
        preload.src = src;
    });

    function restartAnim(el, className) {
        el.classList.remove(className);
        void el.offsetWidth;
        el.classList.add(className);
    }

    function resizeCanvas() {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    function launchConfetti(amount = 80) {
        const shapes = ["rect", "circle", "diamond"];
        const maxParticles = 140;
        if (confettiParticles.length >= maxParticles) {
            confettiParticles = confettiParticles.slice(confettiParticles.length - (maxParticles - amount));
        }

        for (let i = 0; i < amount; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.55;
            const speed = 7 + Math.random() * 11;
            confettiParticles.push({
                x: window.innerWidth * (0.2 + Math.random() * 0.6),
                y: window.innerHeight * 0.55 + (Math.random() - 0.5) * 80,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 3,
                size: 8 + Math.random() * 8,
                color: PASTEL_COLORS[Math.floor(Math.random() * PASTEL_COLORS.length)],
                shape: shapes[Math.floor(Math.random() * shapes.length)],
                rotation: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.22,
                gravity: 0.26 + Math.random() * 0.08,
                alpha: 1,
            });
        }

        if (!confettiRaf) {
            confettiRaf = requestAnimationFrame(renderConfetti);
        }
    }

    function renderConfetti() {
        const w = confettiCanvas.width;
        const h = confettiCanvas.height;
        ctx2d.setTransform(1, 0, 0, 1, 0, 0);
        ctx2d.globalAlpha = 1;
        ctx2d.clearRect(0, 0, w, h);

        let writeIdx = 0;
        ctx2d.strokeStyle = "#1E1B24";
        ctx2d.lineWidth = 2;

        for (let i = 0; i < confettiParticles.length; i++) {
            const p = confettiParticles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.99;
            p.rotation += p.vr;
            if (p.y > h * 0.8) {
                p.alpha -= 0.025;
            }
            if (p.alpha <= 0.03 || p.y >= h + 40) continue;

            confettiParticles[writeIdx++] = p;

            const cos = Math.cos(p.rotation);
            const sin = Math.sin(p.rotation);
            ctx2d.globalAlpha = p.alpha;
            ctx2d.setTransform(cos, sin, -sin, cos, p.x, p.y);
            ctx2d.fillStyle = p.color;

            if (p.shape === "circle") {
                ctx2d.beginPath();
                ctx2d.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
                ctx2d.fill();
                ctx2d.stroke();
            } else if (p.shape === "diamond") {
                ctx2d.beginPath();
                ctx2d.moveTo(0, -p.size * 0.65);
                ctx2d.lineTo(p.size * 0.55, 0);
                ctx2d.lineTo(0, p.size * 0.65);
                ctx2d.lineTo(-p.size * 0.55, 0);
                ctx2d.closePath();
                ctx2d.fill();
                ctx2d.stroke();
            } else {
                const halfW = p.size * 0.5;
                const halfH = p.size * 0.35;
                ctx2d.fillRect(-halfW, -halfH, p.size, p.size * 0.7);
                ctx2d.strokeRect(-halfW, -halfH, p.size, p.size * 0.7);
            }
        }
        confettiParticles.length = writeIdx;

        if (writeIdx > 0) {
            confettiRaf = requestAnimationFrame(renderConfetti);
        } else {
            confettiRaf = null;
            ctx2d.setTransform(1, 0, 0, 1, 0, 0);
            ctx2d.globalAlpha = 1;
            ctx2d.clearRect(0, 0, w, h);
        }
    }

    [yesBtn, noBtn].forEach((btn) => {
        btn.addEventListener("mouseenter", () => sfx.playHover());
    });

    noBtn.addEventListener("click", () => {
        rejectCount += 1;
        const text = REJECT_TEXTS[(rejectCount - 1) % REJECT_TEXTS.length];

        moodImage.src = REJECT_IMAGE;
        moodImage.alt = "Biểu cảm buồn đáng thương";
        questionText.textContent = text;

        restartAnim(questionText, "text-pop");
    });

    yesBtn.addEventListener("click", () => {
        if (bgMusic) {
            if (bgMusic.currentTime < 79) {
                try {
                    bgMusic.currentTime = 79;
                } catch (_) {}
            }
            bgMusic.volume = 0.55;
            bgMusic.play().catch(() => {});
        }

        body.classList.add("mood-happy");

        questionView.classList.add("hidden");
        celebrateView.classList.remove("hidden");

        restartAnim(happyPhotoFrame, "img-swap");
        restartAnim(mainCard, "pop-happy");
        requestAnimationFrame(() => launchConfetti(80));
    });
    program();
})();
