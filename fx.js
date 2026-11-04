/* =========================================================================
   FX — strato cinematografico del sito (GSAP + ScrollTrigger + SplitText + Lenis)
   Se le librerie non si caricano, il sito resta usabile grazie a main.js e al CSS base.
   ========================================================================= */
(() => {
    const root = document.documentElement;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!window.gsap || !window.ScrollTrigger || reduceMotion) {
        root.classList.remove('intro-on');
        return;
    }

    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const DESKTOP = '(min-width: 900px) and (hover: hover) and (pointer: fine)';
    const mm = gsap.matchMedia();

    /* ---------- 1. Scroll fluido ---------- */
    let lenis = null;
    if (finePointer && window.Lenis) {
        lenis = new Lenis({ lerp: 0.11, anchors: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);

        // Menu e lightbox bloccano il body: Lenis deve fermarsi con loro
        new MutationObserver(() => {
            document.body.style.overflow === 'hidden' ? lenis.stop() : lenis.start();
        }).observe(document.body, { attributes: true, attributeFilter: ['style'] });
    }

    /* ---------- 2. Intro: coda pellicola 3-2-1 (solo home, una volta per sessione) ---------- */
    const introDone = new Promise((resolve) => {
        const intro = $('.intro-leader');
        if (!intro || !root.classList.contains('intro-on')) {
            if (intro) intro.remove();
            root.classList.remove('intro-on');
            resolve();
            return;
        }

        lenis?.stop();
        const num = $('.intro-num', intro);
        const sweep = $('.intro-sweep', intro);
        const length = 2 * Math.PI * sweep.r.baseVal.value;
        gsap.set(sweep, { strokeDasharray: length, strokeDashoffset: length });

        const tl = gsap.timeline({
            onComplete() {
                try { sessionStorage.setItem('timap-intro', '1'); } catch (e) { /* storage bloccato */ }
                root.classList.remove('intro-on');
                intro.remove();
                lenis?.start();
            }
        });

        ['3', '2', '1'].forEach((n) => {
            tl.call(() => { num.textContent = n; });
            tl.fromTo(sweep, { strokeDashoffset: length }, { strokeDashoffset: 0, duration: 0.48, ease: 'none' });
        });
        tl.to('.intro-frame', { autoAlpha: 0, scale: 1.08, duration: 0.25, ease: 'power2.in' });
        tl.call(resolve);
        tl.to('.intro-door--top', { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, '<0.1');
        tl.to('.intro-door--bottom', { yPercent: 100, duration: 1.05, ease: 'expo.inOut' }, '<');

        intro.addEventListener('click', () => tl.progress(1));
        addEventListener('keydown', () => { if (tl.progress() < 1) tl.progress(1); }, { once: true });
    });

    /* ---------- 3. Hero: HUD da monitor di set + trasformazione allo scroll ---------- */
    const hero = $('.hero');
    if (hero) {
        const hud = document.createElement('div');
        hud.className = 'hero-hud';
        hud.setAttribute('aria-hidden', 'true');
        hud.innerHTML = '<span class="hud-rec"><i></i>REC</span><span class="hud-tc">00:00:00:00</span><span class="hud-ratio">2.39:1</span>';
        hero.appendChild(hud);

        const tc = $('.hud-tc', hud);
        const pad = (n) => String(n).padStart(2, '0');
        let lastFrame = -1;
        gsap.ticker.add((time) => {
            const frame = Math.floor(time * 24);
            if (frame === lastFrame) return;
            lastFrame = frame;
            const s = Math.floor(frame / 24);
            tc.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(frame % 24)}`;
        });

        const layers = [$('.video-background', hero), $('.hero-overlay', hero)];
        const content = $('.hero-content', hero);

        mm.add(DESKTOP, () => {
            if (hero.hasAttribute('data-hero-pin')) {
                gsap.set(layers, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
                gsap.timeline({
                    scrollTrigger: { trigger: hero, start: 'top top', end: '+=120%', pin: true, scrub: 0.6, anticipatePin: 1 },
                    defaults: { ease: 'none' }
                })
                    // prima le bande del 2.39:1, poi l'inquadratura si stacca dai bordi
                    .to(layers, { clipPath: 'inset(12.5% 0% 12.5% 0% round 0px)', duration: 0.4 }, 0)
                    .to(hero, { '--hero-fade': 0, duration: 0.25 }, 0)
                    .to(hud, { autoAlpha: 0, duration: 0.2 }, 0)
                    .to(content, { y: -70, autoAlpha: 0, duration: 0.45 }, 0.1)
                    .to(layers, { clipPath: 'inset(19% 16% 19% 16% round 6px)', duration: 0.6 }, 0.4);
            } else {
                gsap.to(layers, {
                    yPercent: 14, ease: 'none',
                    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
                });
            }
        });
    }

    /* ---------- 4. Pellicola dei progetti: scorrimento orizzontale bloccato ---------- */
    const strip = $('.film-strip');
    if (strip) {
        mm.add(DESKTOP, () => {
            root.classList.add('fx-strip');
            const track = $('.film-strip-track', strip);
            const bar = $('.film-strip-progress span', strip);
            const distance = () => Math.max(0, track.scrollWidth - innerWidth);

            const move = gsap.to(track, {
                x: () => -distance(),
                ease: 'none',
                scrollTrigger: {
                    trigger: strip,
                    start: 'top top',
                    end: () => '+=' + distance(),
                    pin: true,
                    scrub: 0.5,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                    onUpdate: (self) => gsap.set(bar, { scaleX: self.progress })
                }
            });

            $$('.film-panel', strip).forEach((panel) => {
                const media = $('.film-panel-media', panel);
                if (!media) return;
                gsap.fromTo(media, { xPercent: -5 }, {
                    xPercent: 5, ease: 'none',
                    scrollTrigger: { trigger: panel, containerAnimation: move, start: 'left right', end: 'right left', scrub: true }
                });
            });

            return () => root.classList.remove('fx-strip');
        });
    }

    /* ---------- 5. Titoli di coda ---------- */
    const credits = $('.end-credits');
    if (credits) {
        mm.add(DESKTOP, () => {
            root.classList.add('fx-credits');
            const roll = $('.end-credits-roll', credits);
            gsap.fromTo(roll, { y: () => innerHeight }, {
                y: () => -roll.offsetHeight + innerHeight * 0.32,
                ease: 'none',
                scrollTrigger: {
                    trigger: credits, start: 'top top', end: '+=170%', pin: true, scrub: 0.4,
                    anticipatePin: 1, invalidateOnRefresh: true
                }
            });
            return () => root.classList.remove('fx-credits');
        });
    }

    /* ---------- 6. Titoli riga per riga ---------- */
    if (window.SplitText) {
        $$('h1, .section-title, .footer-left h2, .saga-card h3').forEach((el) => {
            el.classList.add('split-title');
            const inHero = !!el.closest('.hero');

            SplitText.create(el, {
                type: 'lines',
                mask: 'lines',
                linesClass: 'split-line',
                autoSplit: true,
                onSplit(self) {
                    gsap.set(el, { visibility: 'visible' });
                    const vars = {
                        yPercent: 118,
                        duration: 1.25,
                        ease: 'expo.out',
                        stagger: 0.1,
                        onStart: () => el.classList.add('is-revealed'),
                        onComplete: () => el.classList.add('is-done')
                    };
                    if (inHero) {
                        const tween = gsap.from(self.lines, { ...vars, paused: true });
                        introDone.then(() => tween.play());
                        return tween;
                    }
                    return gsap.from(self.lines, {
                        ...vars,
                        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
                    });
                }
            });
        });
    }

    /* ---------- 7. Immagini che si aprono come un'iride verticale ---------- */
    const reveals = $$('.team-img-wrapper, .yt-thumbnail, .saga-card-img, .checkerboard-img, .gallery-item, .portfolio-card');
    if (reveals.length) {
        gsap.set(reveals, { clipPath: 'inset(0% 0% 100% 0%)' });
        ScrollTrigger.batch(reveals, {
            start: 'top 92%',
            once: true,
            onEnter: (batch) => gsap.to(batch, {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 1.2,
                ease: 'expo.inOut',
                stagger: 0.12,
                clearProps: 'clipPath'
            })
        });
    }

    /* ---------- 8. Saga: ogni film colora la pagina mentre scorre ---------- */
    const sagaCards = $$('.saga-card[data-theme]');
    if (sagaCards.length) {
        const baseAccent = getComputedStyle(root).getPropertyValue('--accent-orange').trim();
        const themeColor = (name) => getComputedStyle(root).getPropertyValue('--theme-' + name).trim();
        const setAccent = (color) => gsap.to(root, { '--accent-orange': color, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });

        const glow = document.createElement('div');
        glow.className = 'saga-glow';
        glow.setAttribute('aria-hidden', 'true');
        document.body.prepend(glow);

        sagaCards.forEach((card) => {
            ScrollTrigger.create({
                trigger: card,
                start: 'top 62%',
                end: 'bottom 38%',
                onToggle: (self) => { if (self.isActive) setAccent(themeColor(card.dataset.theme)); }
            });
        });
        ScrollTrigger.create({
            trigger: sagaCards[0].parentElement,
            start: 'top 62%',
            end: 'bottom 38%',
            onLeave: () => setAccent(baseAccent),
            onLeaveBack: () => setAccent(baseAccent)
        });
    }

    /* ---------- 9. Pulsanti magnetici ---------- */
    if (finePointer) {
        $$('.btn').forEach((btn) => {
            const x = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
            const y = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
            btn.addEventListener('mousemove', (e) => {
                const r = btn.getBoundingClientRect();
                x((e.clientX - r.left - r.width / 2) * 0.28);
                y((e.clientY - r.top - r.height / 2) * 0.4);
            });
            btn.addEventListener('mouseleave', () => { x(0); y(0); });
        });
    }

    /* ---------- 10. Distorsione WebGL al passaggio sulla pellicola ---------- */
    if (finePointer && strip) initFilmDistortion($$('.film-panel-media', strip));

    function initFilmDistortion(medias) {
        const canvas = document.createElement('canvas');
        canvas.className = 'film-gl';
        canvas.setAttribute('aria-hidden', 'true');
        const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
        if (!gl || !medias.length) return;

        const compile = (type, src) => {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, src);
            gl.compileShader(shader);
            return shader;
        };
        const program = gl.createProgram();
        gl.attachShader(program, compile(gl.VERTEX_SHADER, `
            attribute vec2 p; varying vec2 vUv;
            void main() { vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`));
        gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
            precision mediump float;
            varying vec2 vUv;
            uniform sampler2D tex; uniform vec2 fit; uniform vec2 mouse; uniform float power; uniform float time;
            void main() {
                vec2 uv = (vUv - .5) * fit + .5;
                vec2 toMouse = vUv - mouse;
                float lens = exp(-dot(toMouse, toMouse) * 14.);
                vec2 wave = vec2(sin(vUv.y * 26. + time * 2.), cos(vUv.x * 22. + time * 1.6)) * .004;
                vec2 shift = (wave + toMouse * lens * .09) * power;
                gl_FragColor = vec4(
                    texture2D(tex, uv + shift * 1.5).r,
                    texture2D(tex, uv + shift).g,
                    texture2D(tex, uv + shift * .5).b,
                    1.);
            }`));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
        gl.useProgram(program);

        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const attribute = gl.getAttribLocation(program, 'p');
        gl.enableVertexAttribArray(attribute);
        gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

        const uniform = (name) => gl.getUniformLocation(program, name);
        const uFit = uniform('fit'), uMouse = uniform('mouse'), uPower = uniform('power'), uTime = uniform('time');
        const textures = new Map();
        const state = { power: 0, x: 0.5, y: 0.5 };
        let active = null;

        const textureFor = (img) => {
            if (textures.has(img)) return textures.get(img);
            const texture = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            textures.set(img, texture);
            return texture;
        };

        const render = (time) => {
            if (!active) return;
            const img = $('img', active);
            const w = active.clientWidth, h = active.clientHeight;
            const dpr = Math.min(devicePixelRatio, 1.5);
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);
                gl.viewport(0, 0, canvas.width, canvas.height);
            }
            const boxRatio = w / h, imgRatio = img.naturalWidth / img.naturalHeight;
            try {
                gl.bindTexture(gl.TEXTURE_2D, textureFor(img));
            } catch (e) {
                // Aperto da file locale il browser vieta la lettura dell'immagine: si resta senza effetto
                gsap.ticker.remove(render);
                active = null;
                canvas.remove();
                return;
            }
            gl.uniform2f(uFit, Math.min(boxRatio / imgRatio, 1), Math.min(imgRatio / boxRatio, 1));
            gl.uniform2f(uMouse, state.x, state.y);
            gl.uniform1f(uPower, state.power);
            gl.uniform1f(uTime, time);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        gsap.ticker.add(render);

        medias.forEach((media) => {
            const panel = media.closest('.film-panel');
            const img = $('img', media);
            panel.addEventListener('mouseenter', () => {
                if (!img.complete || !img.naturalWidth) return;
                active = media;
                media.appendChild(canvas);
                gsap.to(state, { power: 1, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
            });
            panel.addEventListener('mousemove', (e) => {
                const r = media.getBoundingClientRect();
                gsap.to(state, { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, duration: 0.4, overwrite: 'auto', power: 1 });
            });
            panel.addEventListener('mouseleave', () => {
                gsap.to(state, {
                    power: 0, duration: 0.6, ease: 'power2.inOut', overwrite: 'auto',
                    onComplete() { active = null; canvas.remove(); }
                });
            });
        });
    }

    /* ---------- Ricalcolo a pagina caricata ---------- */
    addEventListener('load', () => ScrollTrigger.refresh());
})();
