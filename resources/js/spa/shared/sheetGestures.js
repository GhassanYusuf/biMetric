/*
| Swipe a phone bottom sheet down to close it (2026-12-03; app.css "every form and dialog is a bottom sheet").
|
| One listener for the whole app, so no dialog has to change. A drag that starts in the top 40 px of a sheet
| (the handle and title) moves the sheet with the finger; let go past 110 px, or flicked down fast, and it
| "taps outside", the same click every dialog already answers with close. A dialog that ignores outside taps
| while saving (rule 7) therefore ignores the swipe too, and the sheet springs back.
*/
const SHEET = '.fixed.inset-0.flex:not(.items-start) > *';

export function installSheetGestures() {
    if (typeof window === 'undefined' || !('ontouchstart' in window)) return;
    let drag = null;

    window.addEventListener('touchstart', (e) => {
        if (window.innerWidth >= 768 || e.touches.length !== 1) return;
        const sheet = e.target.closest?.(SHEET);
        if (!sheet) return;
        const top = sheet.getBoundingClientRect().top;
        const y = e.touches[0].clientY;
        if (y - top > 40 || sheet.scrollTop > 0) return; // only from the handle area, and only when not scrolled
        drag = { sheet, startY: y, startT: Date.now(), dy: 0 };
        sheet.style.transition = 'none';
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!drag) return;
        drag.dy = Math.max(0, e.touches[0].clientY - drag.startY);
        drag.sheet.style.transform = `translateY(${drag.dy}px)`;
    }, { passive: true });

    window.addEventListener('touchend', () => {
        if (!drag) return;
        const { sheet, dy, startT } = drag;
        drag = null;
        const fast = dy > 40 && dy / Math.max(1, Date.now() - startT) > 0.6;
        sheet.style.transition = 'transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1)';
        if (dy > 110 || fast) {
            const scrim = sheet.parentElement;
            scrim?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            // Still open (the dialog refused: something is saving)? Spring back.
            setTimeout(() => { if (document.contains(sheet)) sheet.style.transform = ''; }, 60);
        } else {
            sheet.style.transform = '';
        }
    });
}
