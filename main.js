document.addEventListener('DOMContentLoaded', () => {
    // 1. Custom Cursor (solo con mouse; sui touch resta il comportamento nativo)
    const cursor = document.querySelector('.custom-cursor');
    if (cursor && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        document.documentElement.classList.add('has-cursor');
        const interactive = 'a, button, input, select, textarea, .gallery-item, .grading-slider-handle, .video-poster-overlay';
        window.addEventListener('mousemove', (e) => {
            cursor.style.setProperty('--mouse-x', e.clientX + 'px');
            cursor.style.setProperty('--mouse-y', e.clientY + 'px');
            cursor.classList.add('is-ready');
        });
        document.addEventListener('mouseover', (e) => {
            const labelled = e.target.closest('[data-cursor]');
            cursor.classList.toggle('is-hovering', !!e.target.closest(interactive));
            cursor.classList.toggle('has-label', !!labelled);
            if (labelled) cursor.dataset.label = labelled.dataset.cursor;
        });
    }

    // 2. Back to Top Button
    const backToTop = document.getElementById('backToTop');
    if (backToTop) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                backToTop.classList.add('is-visible');
            } else {
                backToTop.classList.remove('is-visible');
            }
        });
    }

    // 3. Intersection Observer for Scroll Animations
    const faders = document.querySelectorAll('.fade-in-up');
    if (faders.length > 0) {
        const appearOptions = {
            threshold: 0,
            rootMargin: "0px 0px -100px 0px"
        };
        const appearOnScroll = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('appear');
                    observer.unobserve(entry.target);
                    // Il ritardo serve solo all'ingresso: non deve rallentare i passaggi del mouse
                    setTimeout(() => { entry.target.style.transitionDelay = ''; }, 1500);
                }
            });
        }, appearOptions);

        faders.forEach(fader => {
            appearOnScroll.observe(fader);
        });
    }

    // Trigger animation immediately for the hero section (servizi.html)
    setTimeout(() => {
        document.querySelectorAll('.services-hero-section .fade-in-up').forEach(el => {
            el.classList.add('appear');
        });
    }, 100);

    // 4. Text Reveal on Scroll Line by Line (index.html)
    const textReveal = document.getElementById('about-intro-text');
    if (textReveal) {
        const text = textReveal.innerText;
        textReveal.innerHTML = '';
        const words = text.split(/(\s+)/);
        words.forEach(wordAndSpace => {
            if (wordAndSpace.trim() === '') {
                textReveal.appendChild(document.createTextNode(wordAndSpace));
            } else {
                const span = document.createElement('span');
                span.textContent = wordAndSpace;
                span.style.color = 'rgba(255, 255, 255, 0.2)';
                span.style.display = 'inline-block';
                span.style.fontFamily = 'inherit';
                span.className = 'reveal-word';
                textReveal.appendChild(span);
            }
        });

        const wordSpans = textReveal.querySelectorAll('.reveal-word');
        const totalWords = wordSpans.length;

        const updateReveal = () => {
            const rect = textReveal.getBoundingClientRect();
            const windowHeight = window.innerHeight;

            const startAnim = windowHeight * 0.9;
            const endAnim = windowHeight * 0.3;
            let progress = (startAnim - rect.top) / (startAnim - endAnim);

            if (progress < 0) progress = 0;
            if (progress > 1) progress = 1;

            wordSpans.forEach((span, index) => {
                const wordStart = index / totalWords;
                const wordEnd = (index + 1) / totalWords;

                if (progress >= wordEnd) {
                    span.style.color = '#ffffff';
                    span.style.backgroundImage = 'none';
                    span.style.webkitTextFillColor = 'initial';
                } else if (progress <= wordStart) {
                    span.style.color = 'rgba(255, 255, 255, 0.2)';
                    span.style.backgroundImage = 'none';
                    span.style.webkitTextFillColor = 'initial';
                } else {
                    const percent = ((progress - wordStart) / (wordEnd - wordStart)) * 100;
                    span.style.color = 'transparent';
                    span.style.backgroundImage = `linear-gradient(to right, #ffffff ${percent}%, rgba(255, 255, 255, 0.2) ${percent}%)`;
                    span.style.webkitBackgroundClip = 'text';
                    span.style.backgroundClip = 'text';
                }
            });
        };
        let revealQueued = false;
        window.addEventListener('scroll', () => {
            if (revealQueued) return;
            revealQueued = true;
            requestAnimationFrame(() => {
                revealQueued = false;
                updateReveal();
            });
        }, { passive: true });
        updateReveal();
    }
});

// 5. YouTube IFrame Player API for hover video play/pause (servizi.html)
let ytPlayers = {};
const cardPlayerMap = [
    { cardSelector: '.service-box:nth-child(1)', playerId: 'yt-1' },
    { cardSelector: '.service-box:nth-child(2)', playerId: 'yt-2' },
    { cardSelector: '.service-box:nth-child(3)', playerId: 'yt-3' },
];

function onYouTubeIframeAPIReady() {
    cardPlayerMap.forEach(({ cardSelector, playerId }) => {
        const card = document.querySelector(cardSelector);
        if (!card || !document.getElementById(playerId)) return;
        
        ytPlayers[playerId] = new YT.Player(playerId, {
            events: {
                onReady: (event) => {
                    event.target.pauseVideo();
                }
            }
        });

        card.addEventListener('mouseenter', () => {
            const player = ytPlayers[playerId];
            if (player && player.playVideo) player.playVideo();
        });

        card.addEventListener('mouseleave', () => {
            const player = ytPlayers[playerId];
            if (player && player.pauseVideo) player.pauseVideo();
        });
    });
}

// 6. Mobile Menu Toggle
document.addEventListener('DOMContentLoaded', () => {
    const mobileMenu = document.getElementById('mobile-menu');
    const navWrapper = document.querySelector('.nav-wrapper');

    if (mobileMenu && navWrapper) {
        mobileMenu.addEventListener('click', () => {
            mobileMenu.classList.toggle('active');
            navWrapper.classList.toggle('active');
            
            // Toggle body scroll
            if (navWrapper.classList.contains('active')) {
                document.body.style.overflow = 'hidden';
            } else {
                document.body.style.overflow = '';
            }
        });

        // Close menu when clicking on a link
        const navLinks = navWrapper.querySelectorAll('a');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.remove('active');
                navWrapper.classList.remove('active');
                document.body.style.overflow = '';
            });
        });
    }
});

// 7. Portfolio Filtering
document.addEventListener('DOMContentLoaded', () => {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const portfolioCards = document.querySelectorAll('.portfolio-card');

    if (filterBtns.length > 0 && portfolioCards.length > 0) {
        const urlParams = new URLSearchParams(window.location.search);
        const filterParam = urlParams.get('filter');

        function applyFilter(filterValue) {
            filterBtns.forEach(btn => {
                btn.classList.remove('active');
                if (btn.getAttribute('data-filter') === filterValue) {
                    btn.classList.add('active');
                }
            });

            portfolioCards.forEach(card => {
                if (filterValue === 'all' || card.getAttribute('data-category') === filterValue) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
            if (window.ScrollTrigger) ScrollTrigger.refresh();
        }

        if (filterParam) {
            applyFilter(filterParam);
        }

        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                applyFilter(btn.getAttribute('data-filter'));
            });
        });
    }
});
