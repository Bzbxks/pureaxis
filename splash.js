// ========== SPLASH SCREEN LOGIC ==========
(function() {
    const splash = document.getElementById('splashScreen');
    const mainContent = document.getElementById('mainContent');
    let splashDismissed = false;
    
    // Typing effect for splash
    const typingTextElement = document.getElementById('typingText');
    const splashPhrases = ['Welcome...', 'to PureAxis'];
    let phraseIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    
    function typeEffect() {
        if (!typingTextElement) return;
        
        const currentPhrase = splashPhrases[phraseIndex];
        
        if (isDeleting) {
            typingTextElement.textContent = currentPhrase.substring(0, charIndex - 1);
            charIndex--;
        } else {
            typingTextElement.textContent = currentPhrase.substring(0, charIndex + 1);
            charIndex++;
        }
        
        if (!isDeleting && charIndex === currentPhrase.length) {
            isDeleting = true;
            setTimeout(typeEffect, 1200);
            return;
        }
        
        if (isDeleting && charIndex === 0) {
            isDeleting = false;
            phraseIndex = (phraseIndex + 1) % splashPhrases.length;
            setTimeout(typeEffect, 400);
            return;
        }
        
        const speed = isDeleting ? 40 : 80;
        setTimeout(typeEffect, speed);
    }
    
    setTimeout(typeEffect, 300);
    
    // Dismiss function
    function dismissSplash() {
        if (splashDismissed) return;
        splashDismissed = true;
        
        splash.classList.add('fade-out');
        
        if (mainContent) {
            mainContent.classList.add('visible');
        }
        
        setTimeout(() => {
            if (splash && splash.parentNode) {
                splash.style.display = 'none';
            }
        }, 600);
        
        if (typeof initProductLoader === 'function') {
            setTimeout(() => initProductLoader(), 100);
        }
        
        if (typeof loadData === 'function') {
            loadData().then(() => {
                if (document.getElementById('featuredProducts')) {
                    displayProducts('featuredProducts', 'all', '');
                }
            });
        }
    }
    
    // Event listeners
    const welcomeBtn = document.getElementById('welcomeBtn');
    if (welcomeBtn) {
        welcomeBtn.addEventListener('click', dismissSplash);
    }
    
    let hasScrolled = false;
    window.addEventListener('scroll', function onScroll() {
        if (!hasScrolled && window.scrollY > 10) {
            hasScrolled = true;
            dismissSplash();
            window.removeEventListener('scroll', onScroll);
        }
    });
    
    splash.addEventListener('click', function(e) {
        if (e.target === welcomeBtn || welcomeBtn?.contains(e.target)) return;
        dismissSplash();
    });
    
    document.addEventListener('keydown', function onKey(e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
            dismissSplash();
            document.removeEventListener('keydown', onKey);
        }
    });
    
    setTimeout(dismissSplash, 10000);
})();