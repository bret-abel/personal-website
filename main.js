

/**
 * Animate the element with class `special-title` by scaling it between two values.
 *
 * Return value:
 * - If `onComplete` is provided, the function returns `undefined` and the callback
 *   will be called when the animation completes.
 * - If no callback is provided, a Promise is returned and resolves when the
 *   animation finishes, allowing `await animateSpecialTitle(...)` usage.
 */
function animateSpecialTitle(startScale = 1, endScale = 1.3, duration = 2000, onComplete) {
    
    const titleElement = document.querySelector('.special-title');
    if (!titleElement) return;

    // Track the requestAnimationFrame id so we can cancel it when done.
    let rafId = null;
    const startTime = performance.now();

    // Create a Promise that will be resolved when the animation completes.
    let resolvePromise;
    const promise = new Promise((resolve) => { resolvePromise = resolve; });

    function animate() {
        // Compute how far through the animation we are (0..1).
        const elapsed = performance.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Lerp between startScale and endScale.
        const currentScale = startScale + (endScale - startScale) * progress;

        // Update only the scale CSS variable; other transforms remain in CSS.
        titleElement.style.setProperty('--scale', currentScale);

        if (progress < 1) {
            // Continue the animation on the next frame.
            rafId = requestAnimationFrame(animate);
        } else {
            // Ensure final state is exactly the target scale.
            titleElement.style.setProperty('--scale', endScale);
            if (rafId) cancelAnimationFrame(rafId);
            // Call the completion callback (if provided) and resolve the Promise.
            if (typeof onComplete === 'function') onComplete();
            if (resolvePromise) resolvePromise();
        }
    }

    // Start the animation loop.
    animate();

    // Return undefined when using a callback style, otherwise return the Promise.
    return typeof onComplete === 'function' ? undefined : promise;
}

function animateLoop() {
    const animationTime = 1000; // 1 second
    const startScale = 1.0;
    const endScale = 1.25;
    animateSpecialTitle(startScale, endScale, animationTime, () => {
        animateSpecialTitle(endScale, startScale, animationTime, animateLoop);
    });
}

// Global state
let translations = null;

// Util
// Load translations from JSON file
async function loadTranslations() {
    if (translations) return;
    const response = await fetch('translations.json');
    translations = await response.json();
}

// Theme switching functionality
async function setupThemeToggle() {
    const themeSelect = document.getElementById('theme-select');
    const stylesheet = document.getElementById('theme-stylesheet');
    if (!themeSelect || !stylesheet) return;

    await loadTranslations();

    // Check for saved theme preference or default to dark
    const currentTheme = localStorage.getItem('theme') || 'dark';
    themeSelect.value = currentTheme;
    setTheme(currentTheme);

    themeSelect.addEventListener('change', () => {
        setTheme(themeSelect.value);
    });

    function setTheme(theme) {
        if (theme === 'dark') {
            stylesheet.href = 'dark.css';
            addCrtStylesheet();
        } else {
            stylesheet.href = 'light.css';
            removeCrtStylesheet();
        }

        localStorage.setItem('theme', theme);
    }

    function addCrtStylesheet() {
        if (!document.getElementById('crt-stylesheet')) {
            const link = document.createElement('link');
            link.id = 'crt-stylesheet';
            link.rel = 'stylesheet';
            link.href = 'crt.css';
            document.head.appendChild(link);
        }
    }

    function removeCrtStylesheet() {
        const link = document.getElementById('crt-stylesheet');
        if (link) {
            link.remove();
        }
    }
}

// localization
async function setupLocalization() {
    const langSelect = document.getElementById('lang-select');
    if (!langSelect) return;

    await loadTranslations();

    // Extract English text from HTML as source of truth
    translations.en = {
        "welcome-message": document.getElementById('welcome-message').textContent,
        "manifesto-header": document.getElementById('manifesto-header').textContent,
        "manifesto-text-1": document.getElementById('manifesto-text-1').textContent,
        "theme-label": document.getElementById('theme-label').textContent,
        "lang-label": document.getElementById('lang-label').textContent,
        "footer": document.querySelector('footer p').textContent,
        "links-header": document.getElementById('links-header').textContent,
        "links-credits": document.getElementById('links-credits').textContent,
        "links-projects": document.getElementById('links-projects').textContent,
        "links-blog": document.getElementById('links-blog').textContent,
        "links-webring": document.getElementById('links-webring').textContent
    };

    const languages = ['en', 'ja', 'fr'];

    // Check for saved language preference or default to English
    let currentLang = localStorage.getItem('language') || 'en';
    langSelect.value = currentLang;
    setLanguage(currentLang);

    langSelect.addEventListener('change', () => {
        currentLang = langSelect.value;
        setLanguage(currentLang);
    });

    function setLanguage(lang) {
        // Set language attribute on body
        document.body.setAttribute('data-lang', lang);

        // Mapping of translation keys to their DOM selectors and update method
        const elementMap = {
            "welcome-message": {
                selector: '#welcome-message',
                method: 'innerHTML',
                transform: (text) => text.replace('BretSpace', '<span class="special-title">BretSpace</span>')
            },
            "manifesto-header": {
                selector: '#manifesto-header',
                method: 'textContent'
            },
            "manifesto-text-1": {
                selector: '#manifesto-text-1',
                method: 'textContent'
            },
            "theme-label": {
                selector: '#theme-label',
                method: 'textContent'
            },
            "lang-label": {
                selector: '#lang-label',
                method: 'textContent'
            },
            "links-header": {
                selector: '#links-header',
                method: 'textContent'
            },
            "links-credits": {
                selector: '#links-credits',
                method: 'textContent'
            },
            "links-projects": {
                selector: '#links-projects',
                method: 'textContent'
            },
            "links-blog": {
                selector: '#links-blog',
                method: 'textContent'
            },
            "links-webring": {
                selector: '#links-webring',
                method: 'textContent'
            }
        };

        // Loop through and update each element
        for (const [key, config] of Object.entries(elementMap)) {
            const element = document.querySelector(config.selector);
            if (element && translations[lang] && translations[lang][key]) {
                let text = translations[lang][key];
                if (config.transform) {
                    text = config.transform(text);
                }
                element[config.method] = text;
            }
        }

        // Save preference
        localStorage.setItem('language', lang);
    }
}

// Random text shadow animation
let textShadowRafId = null;

function CrtFuzzyText() {
    const elements = document.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, a, select, label, li, .special-title, .crt');
    let lastUpdateTime = Date.now();
    const updateInterval = 100; // milliseconds
    
    function animate() {
        const now = Date.now();
        
        if (now - lastUpdateTime >= updateInterval) {
            lastUpdateTime = now;
            
            if (localStorage.getItem('theme') === 'light') {
                // Remove text shadow in light mode
                elements.forEach(el => {
                    el.style.setProperty('text-shadow', '', '');
                });
            } else {
                // Apply random text shadow in dark mode
                elements.forEach(el => {
                    const offsetX = (Math.random()) + 0.3;
                    const offsetY = (Math.random()) + 0.3;
                    const opacity = 0.8;
                    const shadowValue = `${offsetX}px ${offsetY}px 3px rgba(0, 255, 0, ${opacity}),
                         ${-offsetX}px ${-offsetY}px 3px rgba(0, 255, 0, ${opacity}),
                         0 0 4px rgba(0, 255, 0, 0.3)`;
                    el.style.setProperty('text-shadow', shadowValue, 'important');
                });
            }
        }
        
        textShadowRafId = requestAnimationFrame(animate);
    }
    
    animate();
}

// initialization
function main() {
    animateLoop();
    setupThemeToggle();
    setupLocalization();
    CrtFuzzyText();
}

document.addEventListener('DOMContentLoaded', main);