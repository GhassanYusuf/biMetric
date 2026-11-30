import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { ELEVATION, FOCUS } from './theme';
import { Button, Skeleton } from './ui';
import { useEscapeKey } from './useEscapeKey';

/*
| The staff training video (owner, 2026-11-29: "the video we created to pop up every time the user logs in").
|
| Opened by TourProvider after EVERY sign-in — the login sets a flag for this tab only, so a page reload or a
| second tab does not replay it — and from Help (?) at any time. The guided tours wait until it is closed.
| The file is served from a short-lived signed link (TrainingVideoController), because a <video> element cannot
| send the bearer token. When no video has been placed on the server, the sign-in popup simply does not appear.
*/
const FLAG = 'zkt.trainingVideoAfterLogin';

/** Called by the login: the next screen after it shows the video. */
export function markTrainingVideoDue() {
    try { sessionStorage.setItem(FLAG, '1'); } catch { /* private window: no popup this time */ }
}

/** True once per sign-in, then cleared. */
export function takeTrainingVideoDue() {
    try {
        const due = sessionStorage.getItem(FLAG) === '1';
        sessionStorage.removeItem(FLAG);
        return due;
    } catch {
        return false;
    }
}

export function TrainingVideoModal({ fromLogin, onClose }) {
    const [state, setState] = useState({ loading: true, url: null });
    const videoRef = useRef(null);
    const closeRef = useRef(null);

    useEscapeKey(onClose);

    useEffect(() => {
        let alive = true;
        api.get('/auth/training-video')
            .then(({ data }) => {
                if (!alive) return;
                // After a sign-in there is nothing to explain: no video placed means no popup.
                if (!data?.available && fromLogin) { onClose(); return; }
                setState({ loading: false, url: data?.available ? data.url : null });
            })
            .catch(() => { if (alive) { if (fromLogin) onClose(); else setState({ loading: false, url: null }); } });
        return () => { alive = false; };
    }, [fromLogin, onClose]);

    useEffect(() => { closeRef.current?.focus(); }, []);

    // Start playing; a browser that refuses sound without a click leaves the play button for the person.
    const onReady = useCallback(() => { videoRef.current?.play()?.catch(() => {}); }, []);

    return (
        <div
            className="fixed inset-0 z-[80] flex [align-items:safe_flex-end] justify-center overflow-y-auto bg-slate-900/60 p-0 backdrop-blur-sm sm:[align-items:safe_center] sm:p-6"
            onClick={onClose}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="training-video-title"
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-[min(56rem,calc((100vh-12rem)*16/9))] overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl ${ELEVATION.overlay}`}
                style={{ animation: 'menu-in 160ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            >
                <div className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                        <h2 id="training-video-title" className="text-base font-semibold tracking-[-0.01em] text-slate-900">
                            How to use the attendance system
                        </h2>
                        <p className="text-sm text-slate-500">Staff training · about 6 minutes</p>
                    </div>
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        aria-label="Close the training video"
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700 ${FOCUS}`}
                    >
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </div>

                <div className="aspect-video w-full bg-slate-900">
                    {state.loading ? (
                        <Skeleton className="h-full w-full rounded-none" />
                    ) : state.url ? (
                        <video
                            ref={videoRef}
                            src={state.url}
                            controls
                            playsInline
                            preload="auto"
                            onCanPlay={onReady}
                            className="h-full w-full"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-200">
                            The training video is not available on this server yet.
                        </div>
                    )}
                </div>

                <div className="flex flex-col-reverse gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-500">You can watch it again any time from Help (?) at the top.</p>
                    <Button onClick={onClose}>Close</Button>
                </div>
            </div>
        </div>
    );
}
