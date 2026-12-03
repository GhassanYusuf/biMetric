/*
| The phone app follows the VISIBLE part of the screen (owner, 2026-12-03: "the size auto adjusted when I open
| the keyboard"). iPhone Safari does not shrink the page when the keyboard opens; it slides a window over it.
| So the space actually visible is read from window.visualViewport and published as CSS variables on <html>:
|
|   --app-height   the visible height in px (the phone shell, sheets and dialogs size to it)
|   --vv-top       how far the visible window has slid down (they follow it)
|   data-keyboard  "open" while a keyboard takes more than 120 px (the bottom bar hides)
|
| Android Chrome resizes the page itself (interactive-widget=resizes-content in spa.blade.php); the same
| numbers then simply match. Without visualViewport the CSS falls back to 100dvh.
*/
export function trackVisualViewport() {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    const root = document.documentElement;
    let tallest = vv.height;

    const update = () => {
        tallest = Math.max(tallest, vv.height, window.innerHeight);
        root.style.setProperty('--app-height', `${Math.round(vv.height)}px`);
        root.style.setProperty('--vv-top', `${Math.round(vv.offsetTop)}px`);
        const open = tallest - vv.height > 120;
        const wasOpen = root.dataset.keyboard === 'open';
        if (open) root.dataset.keyboard = 'open';
        else delete root.dataset.keyboard;
        // Just opened: keep the field being typed into in the middle of what is still visible.
        if (open && !wasOpen) {
            setTimeout(() => {
                const el = document.activeElement;
                if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }, 80);
        }
    };

    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    window.addEventListener('orientationchange', () => { tallest = 0; setTimeout(update, 300); });
    update();
}
