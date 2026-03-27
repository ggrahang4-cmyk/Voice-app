document.addEventListener('DOMContentLoaded', () => {
    // Register GSAP plugins
    gsap.registerPlugin(ScrollTrigger);

    // --- Custom Cursor ---
    const cursor = document.querySelector('.custom-cursor');
    const links = document.querySelectorAll('a, button, .btn-contact');

    // Move cursor smoothy with GSAP
    window.addEventListener('mousemove', (e) => {
        gsap.to(cursor, {
            x: e.clientX,
            y: e.clientY,
            duration: 0.1,
            ease: "power2.out"
        });
    });

    // Cursor hover states
    links.forEach(link => {
        link.addEventListener('mouseenter', () => {
            cursor.classList.add('hover');
        });
        link.addEventListener('mouseleave', () => {
            cursor.classList.remove('hover');
        });
    });

    // --- Ethereal Background Animation ---
    const hueMatrix = document.getElementById('ethereal-hue-matrix');
    if (hueMatrix) {
        let startTimestamp = null;
        const duration = 5840; // ~5.84s per 360 degrees rotation for liquid shadow effect
        
        const animateHue = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = timestamp - startTimestamp;
            const degrees = (progress % duration) / duration * 360;
            hueMatrix.setAttribute("values", String(degrees));
            requestAnimationFrame(animateHue);
        };
        requestAnimationFrame(animateHue);
    }

    // --- Narrative Animations ---

    // 1. Reveal Elements on Scroll
    const revealElements = document.querySelectorAll('.reveal');
    
    revealElements.forEach((el) => {
        gsap.from(el, {
            scrollTrigger: {
                trigger: el,
                start: "top 85%",
                toggleActions: "play none none reverse",
            },
            y: 60,
            opacity: 0,
            duration: 1.2,
            ease: "power3.out"
        });
    });

    // 2. Discover Button Entrance
    const discoverBtn = document.querySelector('.discover-btn-wrapper');
    if (discoverBtn) {
        gsap.from(discoverBtn, {
            y: 30,
            opacity: 0,
            duration: 1,
            ease: "power3.out",
            delay: 1.5 // Appears slightly after the spring title sequence
        });
    }

    // 3. How It Works - Staggered Steps Animation
    const steps = document.querySelectorAll(".step-reveal");
    if (steps.length > 0) {
        gsap.from(steps, {
            scrollTrigger: {
                trigger: ".steps-grid-4",
                start: "top 80%",
                toggleActions: "play none none reverse"
            },
            y: 50,
            opacity: 0,
            duration: 1,
            stagger: 0.2,
            ease: "power3.out"
        });
    }

    // --- Smooth Scroll ---
    links.forEach(anchor => {
        if (anchor.getAttribute('href')?.startsWith('#')) {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const targetId = this.getAttribute('href');
                const target = document.querySelector(targetId);
                if (target) {
                    gsap.to(window, {
                        duration: 1.5,
                        scrollTo: target,
                        ease: "power3.inOut"
                    });
                }
            });
        }
    });

    // Navbar Show/Hide Logic if needed, but here we keep it simple
    initBackgroundPaths();
    animateHeroTitle();
});

// --- Spring Typography Character Reveal ---
function animateHeroTitle() {
    const title = document.getElementById('hero-title');
    if (!title) return;

    let originalHtml = title.innerHTML;
    // We only split text nodes, preserve <br> tags. A simple regex trick:
    const parts = originalHtml.split(/(<br\s*\/?>)/i);
    title.innerHTML = '';

    const letters = [];

    parts.forEach(part => {
        if (part.toLowerCase().startsWith('<br')) {
            title.appendChild(document.createElement('br'));
        } else {
            const words = part.split(' ');
            words.forEach((word, wordIndex) => {
                const wordElement = document.createElement('span');
                wordElement.style.display = 'inline-block';
                wordElement.style.marginRight = '0.3em'; // space between words

                for (let i = 0; i < word.length; i++) {
                    const span = document.createElement('span');
                    span.textContent = word[i];
                    span.style.display = 'inline-block';
                    wordElement.appendChild(span);
                    letters.push(span);
                }
                title.appendChild(wordElement);
            });
        }
    });

    // Animate with GSAP using .from() so elements gracefully enter
    // and inherently fallback to visually present text if JS timing issues occur!
    gsap.from(letters, {
        y: 100,
        opacity: 0,
        duration: 1.2,
        stagger: 0.03, // letterIndex * 0.03 equivalent
        ease: "elastic.out(1, 0.75)", // stiffness 150, damping 25 roughly
        delay: 0.2
    });
}

// --- Background Paths Native Implementation ---
function initBackgroundPaths() {
    const container = document.getElementById('background-paths-container');
    if (!container) return;
    
    container.innerHTML = '';
    const svgNS = "http://www.w3.org/2000/svg";
    
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "w-full h-full");
    // Original viewBox to keep the swirling perspective right
    svg.setAttribute("viewBox", "0 0 696 316");
    svg.setAttribute("fill", "none");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.style.width = "100%";
    svg.style.height = "100%";

    const positions = [1, -1];

    positions.forEach(position => {
        for (let i = 0; i < 36; i++) {
            const path = document.createElementNS(svgNS, "path");
            
            // The original beautiful swirling geometry
            const mX = 380 - i * 5 * position;
            const mY = 189 + i * 6;
            const c1X = 380 - i * 5 * position;
            const c1Y = 189 + i * 6;
            const c2X = 312 - i * 5 * position;
            const c2Y = 216 - i * 6;
            const c3X = 152 - i * 5 * position;
            const c3Y = 343 - i * 6;
            const c4X = 616 - i * 5 * position;
            const c4Y = 470 - i * 6;
            const c5X = 684 - i * 5 * position;
            const c5Y = 875 - i * 6;
            const c6X = 684 - i * 5 * position;
            const c6Y = 875 - i * 6;

            const d = `M-${mX} -${mY}C-${c1X} -${c1Y} -${c2X} ${c2Y} ${c3X} ${c3Y}C${c4X} ${c4Y} ${c5X} ${c5Y} ${c6X} ${c6Y}`;
            
            path.setAttribute("d", d);
            
            // "greyish and not so dark"
            path.setAttribute("stroke", "#d1d5db"); // Soft grey
            path.setAttribute("stroke-width", 0.5 + i * 0.03); 
            path.setAttribute("stroke-opacity", 0.15 + i * 0.015);
            
            // Make the dashes short and gaps visible so the movement is VERY obvious
            const dashLength = 20 + i * 2;
            const gapLength = 30 + i * 2;
            path.style.strokeDasharray = `${dashLength} ${gapLength}`;
            
            svg.appendChild(path);

            // Frame-by-frame robust manual animation
            // Speed varies slightly per line for organic flow
            const speed = 0.5 + Math.random() * 0.3;
            let offset = 0;
            const animateOffset = () => {
                offset -= speed;
                // Keep offset from growing infinitely huge to avoid precision floating bugs
                if(offset < -(dashLength + gapLength)) {
                    offset += (dashLength + gapLength); 
                }
                path.style.strokeDashoffset = offset;
                requestAnimationFrame(animateOffset);
            };
            // Start it immediately
            requestAnimationFrame(animateOffset);
        }
    });

    container.appendChild(svg);
}
