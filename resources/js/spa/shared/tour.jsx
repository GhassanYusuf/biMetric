import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from './api';
import { useAuth } from './auth';
import { FOCUS } from './theme';
import { Button } from './ui';
import { TOURS, guideForPath } from './tours';
import { TrainingVideoModal, takeTrainingVideoDue } from './trainingVideo';

/*
| Guided tours (owner, 2026-11-29: "a tutorial on how to use the system, a stepwise guide once a person
| logs in"; chose a menu tour plus a guide per main page).
|
|   - The MENU tour starts on its own after the first sign-in (once any forced password change is done).
|   - Each main page's GUIDE starts on its own the first time that page is opened, after the menu tour.
|   - Finishing or skipping marks it seen ON THE USER (POST /auth/tours/{key}), so it never comes back on
|     another computer. Help (?) in the top bar replays either.
|
| Steps are filtered by permission and by what is on screen: a step whose page the person cannot open is
| dropped; a step whose element is not there (an empty table, a phone layout) is shown as a centred card.
|
| Mounted ONCE, in AppLayout (inside the router and auth), and rendered over both chromes (rule 5).
| Escape closes; ← → move; focus goes to the card (rule 7).
*/
const TourContext = createContext(null);

export function useTour() {
    return useContext(TourContext);
}

const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
};

function findTarget(selector) {
    if (!selector) return null;
    try {
        return [...document.querySelectorAll(selector)].find(visible) ?? null;
    } catch {
        return null;
    }
}

export function TourProvider({ children }) {
    const { user, can, setCurrentUser } = useAuth();
    const location = useLocation();
    const [active, setActive] = useState(null); // { key, steps, index }
    // The training video: { fromLogin } while open (2026-11-29). Shown after every sign-in, before any tour.
    const [video, setVideo] = useState(null);

    useEffect(() => {
        if (user && !user.must_change_password && takeTrainingVideoDue()) setVideo({ fromLogin: true });
    }, [user]);

    const closeVideo = useCallback(() => setVideo(null), []);

    const stepsFor = useCallback(
        (key) => (TOURS[key]?.steps ?? []).filter((s) => !s.permission || can(s.permission)),
        [can],
    );

    const start = useCallback((key) => {
        const steps = stepsFor(key);
        if (steps.length > 0) setActive({ key, steps, index: 0 });
    }, [stepsFor]);

    const markSeen = useCallback(async (key) => {
        // Shown as seen at once; the server keeps it for next time and other computers.
        setCurrentUser((u) => (u ? { ...u, tours_seen: [...new Set([...(u.tours_seen ?? []), key])] } : u));
        try { await api.post(`/auth/tours/${key}`); } catch { /* it simply shows again next time */ }
    }, [setCurrentUser]);

    const close = useCallback(() => {
        setActive((a) => {
            if (a) markSeen(a.key);
            return null;
        });
    }, [markSeen]);

    const go = useCallback((delta) => {
        setActive((a) => {
            if (!a) return a;
            const index = a.index + delta;
            if (index < 0) return a;
            if (index >= a.steps.length) {
                markSeen(a.key);
                return null;
            }
            return { ...a, index };
        });
    }, [markSeen]);

    // Starts on its own: the menu tour first, then the guide of the page being opened.
    useEffect(() => {
        if (!user || user.must_change_password || active || video) return undefined;
        const seen = user.tours_seen ?? [];
        const key = !seen.includes('menu') ? 'menu' : guideForPath(location.pathname);
        if (!key || seen.includes(key)) return undefined;
        // Give the page a moment to draw what the steps point at.
        const t = setTimeout(() => start(key), 900);
        return () => clearTimeout(t);
    }, [user, location.pathname, active, video, start]);

    const watchVideo = useCallback(() => setVideo({ fromLogin: false }), []);

    const value = useMemo(
        () => ({ start, watchVideo, pageGuide: guideForPath(location.pathname) }),
        [start, watchVideo, location.pathname],
    );

    return (
        <TourContext.Provider value={value}>
            {children}
            {video && <TrainingVideoModal fromLogin={video.fromLogin} onClose={closeVideo} />}
            {active && <TourOverlay tour={active} onNext={() => go(1)} onBack={() => go(-1)} onClose={close} />}
        </TourContext.Provider>
    );
}

function TourOverlay({ tour, onNext, onBack, onClose }) {
    const step = tour.steps[tour.index];
    const last = tour.index === tour.steps.length - 1;
    const [rect, setRect] = useState(null);
    const cardRef = useRef(null);
    const [cardPos, setCardPos] = useState(null);

    // Where the step's element is, kept current through scrolling and resizing.
    useLayoutEffect(() => {
        let el = findTarget(step.target);
        if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const measure = () => {
            el = el && document.contains(el) ? el : findTarget(step.target);
            setRect(el ? el.getBoundingClientRect() : null);
        };
        measure();
        window.addEventListener('resize', measure);
        window.addEventListener('scroll', measure, true);
        return () => {
            window.removeEventListener('resize', measure);
            window.removeEventListener('scroll', measure, true);
        };
    }, [step]);

    // The card beside the element when there is room, else centred; at the bottom on a phone.
    useLayoutEffect(() => {
        const card = cardRef.current;
        if (!card) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w < 640) { setCardPos({ phone: true }); return; }
        if (!rect) { setCardPos({ center: true }); return; }
        const cw = card.offsetWidth;
        const ch = card.offsetHeight;
        const gap = 14;
        let left;
        let top;
        if (rect.right + gap + cw < w - 16) { left = rect.right + gap; top = rect.top; }
        else if (rect.bottom + gap + ch < h - 16) { left = rect.left; top = rect.bottom + gap; }
        else { left = rect.left; top = rect.top - gap - ch; }
        left = Math.max(16, Math.min(left, w - cw - 16));
        top = Math.max(16, Math.min(top, h - ch - 16));
        setCardPos({ left, top });
    }, [rect, step]);

    // Focus on the card's main button, so Enter moves on (React 18: Button takes no ref).
    useEffect(() => { cardRef.current?.querySelector('[data-tour-next]')?.focus(); }, [step]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
            else if (e.key === 'ArrowRight') onNext();
            else if (e.key === 'ArrowLeft') onBack();
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [onNext, onBack, onClose]);

    const pad = 6;
    const spot = rect && {
        left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2,
    };
    const cardStyle = cardPos?.phone || cardPos?.center || !cardPos ? undefined : { left: cardPos.left, top: cardPos.top };
    const cardClass = cardPos?.phone
        ? 'fixed inset-x-3 bottom-3'
        : cardPos?.center || !cardPos ? 'fixed left-1/2 top-1/2 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2' : 'fixed w-[22rem]';

    return (
        <div className="fixed inset-0 z-[90]" role="presentation">
            {/* The dimmed page, with a clear window over the element being explained. */}
            {spot ? (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed rounded-xl ring-2 ring-violet-400 transition-all duration-200"
                    style={{ ...spot, boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.55)' }}
                />
            ) : (
                <div aria-hidden="true" className="fixed inset-0 bg-slate-900/55" />
            )}
            {/* Clicks outside the card do nothing: a tour is left with Skip or Escape, never by accident. */}
            <div className="fixed inset-0" />

            <div
                ref={cardRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="tour-title"
                aria-describedby="tour-body"
                className={`${cardClass} rounded-2xl bg-white p-5 shadow-2xl`}
                style={cardStyle}
            >
                <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-violet-700">{TOURS[tour.key]?.title}</span>
                    <span className="text-xs tabular-nums text-slate-500">{tour.index + 1} of {tour.steps.length}</span>
                </div>
                <h2 id="tour-title" className="mt-1.5 text-base font-semibold text-slate-900">{step.title}</h2>
                <div id="tour-body" className="mt-1.5 space-y-1.5 text-sm text-slate-600">
                    {(Array.isArray(step.body) ? step.body : [step.body]).map((p, i) => <p key={i}>{p}</p>)}
                </div>
                <div className="mt-4 flex items-center gap-2">
                    <button type="button" onClick={onClose} className={`mr-auto rounded px-1 text-sm text-slate-500 hover:text-slate-700 ${FOCUS}`}>
                        {last ? 'Close' : 'Skip tour'}
                    </button>
                    {tour.index > 0 && <Button variant="secondary" onClick={onBack}>Back</Button>}
                    <Button data-tour-next="" onClick={onNext}>{last ? 'Done' : 'Next'}</Button>
                </div>
            </div>
        </div>
    );
}

/*
| Help (?) in the top bar: replay the menu tour, this page's guide when it has one, or the training video. Shared by the desktop
| and mobile top bars (rule 5).
*/
export function HelpButton({ className = '' }) {
    const tour = useTour();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onDoc = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
    }, [open]);

    if (!tour) return null;
    const pick = (key) => { setOpen(false); tour.start(key); };

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                data-tour="help"
                aria-label="Help and guided tours"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-base font-semibold text-slate-600 ${className} ${FOCUS}`}
            >
                ?
            </button>
            {open && (
                <div role="menu" className="absolute right-0 z-40 mt-2 w-64 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200">
                    <button role="menuitem" type="button" onClick={() => pick('menu')} className={`block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 ${FOCUS}`}>
                        Tour of the menu
                        <span className="block text-xs text-slate-500">What each page is for</span>
                    </button>
                    {tour.pageGuide && (
                        <button role="menuitem" type="button" onClick={() => pick(tour.pageGuide)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 ${FOCUS}`}>
                            Guide for this page
                            <span className="block text-xs text-slate-500">{TOURS[tour.pageGuide]?.title}</span>
                        </button>
                    )}
                    <button role="menuitem" type="button" onClick={() => { setOpen(false); tour.watchVideo(); }} className={`block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 ${FOCUS}`}>
                        Training video
                        <span className="block text-xs text-slate-500">How to use the system, about 6 minutes</span>
                    </button>
                </div>
            )}
        </div>
    );
}
