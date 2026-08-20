try {
    const referrerDomain = new URL(document.referrer).hostname;
    const currentDomain = window.location.hostname;
    document.documentElement.style.setProperty('--entry-animation-time', referrerDomain === currentDomain ? '0s' : '2s')
} catch {}