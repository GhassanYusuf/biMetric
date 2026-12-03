import { useEffect, useState } from 'react';

/*
| The system as an installable app (mobile-app branch, 2026-12-03; owner chose an installable web app for the
| staff who use the system now).
|
|   registerServiceWorker()  once, from main.jsx, in a production build only (public/sw.js says what it caches)
|   useInstallApp()          { canInstall, installed, ios, install } for the "Install the app" item
|
| Android and desktop Chrome/Edge fire `beforeinstallprompt`; we keep it and show our own item, since the
| browser's mini-bar is easy to miss. iPhone Safari has no such event: there the item explains Share → Add to
| Home Screen. Once running from the home screen (display-mode: standalone) the item is hidden.
*/

let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferred = e;
        notify();
    });
    window.addEventListener('appinstalled', () => {
        deferred = null;
        notify();
    });
}

export function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/app/' }).catch(() => { /* the app works without it */ });
    });
}

function isStandalone() {
    return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIos() {
    const ua = window.navigator.userAgent;
    return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export function useInstallApp() {
    const [, setTick] = useState(0);
    useEffect(() => {
        const fn = () => setTick((t) => t + 1);
        listeners.add(fn);
        return () => listeners.delete(fn);
    }, []);

    const installed = isStandalone();
    const ios = isIos();

    return {
        installed,
        ios,
        // Offered when the browser will install it, or on an iPhone/iPad where the person adds it by hand.
        canInstall: !installed && (deferred !== null || ios),
        async install() {
            if (!deferred) return 'manual';
            const prompt = deferred;
            deferred = null;
            notify();
            prompt.prompt();
            const choice = await prompt.userChoice.catch(() => null);
            return choice?.outcome === 'accepted' ? 'accepted' : 'dismissed';
        },
    };
}
