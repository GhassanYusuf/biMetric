import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTour } from '../shared/tour';
import { useAuth } from '../shared/auth';
import { useLastSync, shortAgo, failingTarget } from '../shared/useLastSync';
import { TopBarSlot } from '../shared/topbar';
import { useEscapeKey } from '../shared/useEscapeKey';
import { useInstallApp } from '../shared/installApp';
import { Icon, Logo, MOBILE_BAR_ITEMS, NAV_SECTIONS } from './nav';
import { ICON, M_CARD, M_FOCUS, MAvatar, MBadge, MDanger, MIcon, MIconTile, MList, MOverline, MRoundButton, MRow } from '../shared/mobile';

/*
| Phone chrome, owner's mobile redesign (2026-12-03, draft/mobile-design s02 and s11).
|
|   - Each page draws its own header (MPageHeader); the Dashboard's greeting header is drawn here, because
|     the search palette, alerts and sync status live in the shell.
|   - Bottom bar: Dashboard, Employees, Attendance, Devices, More. Devices carries a red dot while any
|     terminal is failing (the same figure as the sync status). Pages reached from More keep More active.
|   - More is a full-screen sheet (no new route): profile, the sidebar's own groups and items, Help, Install
|     the app, Sign out, and the build.
| Inter is the phone font (the desktop keeps Figtree): set on this root only.
*/
const MORE_SECTIONS = NAV_SECTIONS
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.mobileBar) }))
    .filter((s) => s.items.length > 0);

const ICON_MAP = { bell: 'bell', calendar: 'calendar', report: 'chart', sliders: 'filter', building: 'building', shield: 'shield', timer: 'clock', list: 'filter', alert: 'alert', archive: 'download', refresh: 'refresh', bolt: 'user', search: 'search' };

function buildName() {
    const s = [...document.scripts].map((x) => x.src).find((src) => /\/assets\/main-[^/]+\.js$/.test(src));
    return s ? s.split('/').pop().replace(/^main-|\.js$/g, '') : null;
}

export default function MobileLayout({ unread, onOpenPalette }) {
    const { user, logout, can } = useAuth();
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const sync = useLastSync();
    const tour = useTour();
    const app = useInstallApp();
    const [moreOpen, setMoreOpen] = useState(false);
    const [iosHelp, setIosHelp] = useState(false);

    const allowed = (list) => list.filter((i) => !i.permission || can(i.permission));
    const bar = allowed(MOBILE_BAR_ITEMS);
    const sections = MORE_SECTIONS.map((s) => ({ ...s, items: allowed(s.items) })).filter((s) => s.items.length > 0);
    const moreActive = sections.some((s) => s.items.some((i) => pathname.startsWith(i.to)));

    useEffect(() => { setMoreOpen(false); }, [pathname]);
    useEscapeKey(() => setMoreOpen(false), moreOpen);

    const onDashboard = pathname === '/dashboard';
    const firstName = user?.name?.split(' ')[0] ?? '';
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const handle = user?.email?.split('@')[0] ?? '';
    const role = (user?.roles ?? [])[0]?.replace(/-/g, ' ');
    const build = buildName();

    const countFor = (to) => {
        if (to === '/notifications' && unread.count > 0) return <MBadge tone="danger">{unread.count} unread</MBadge>;
        if (to === '/device-sync-runs' && sync.errored > 0) return <MBadge tone="danger">{sync.errored} failing</MBadge>;
        return null;
    };

    return (
        // m-shell: on phones it is pinned to the visible screen (app.css + shared/viewport.js), so the keyboard
        // shrinks it instead of covering it. The bottom bar is part of the column, not floating over it.
        <div className="m-shell relative flex h-full flex-col bg-[#F7F7FB] font-['Inter',ui-sans-serif,system-ui,sans-serif] text-[#17152B]">
            <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
                {onDashboard && (
                    <header className="mb-4 flex items-center gap-3">
                        <Logo compact />
                        <div className="min-w-0 flex-1 leading-tight">
                            <p className="truncate text-[13px] text-[#6B6980]">{today}</p>
                            <p className="truncate text-[17px] font-bold">{greeting}{firstName && `, ${firstName}`}</p>
                        </div>
                        <MRoundButton icon="search" label="Search" onClick={onOpenPalette} />
                        <MRoundButton icon="bell" label={unread.count > 0 ? `Alerts, ${unread.count} unread` : 'Alerts'} dot={unread.count > 0} onClick={() => navigate('/notifications')} />
                    </header>
                )}
                {onDashboard && sync.available && !sync.empty && (
                    <button
                        type="button"
                        onClick={() => navigate(failingTarget(sync))}
                        className={`mb-4 flex w-full items-center gap-2 rounded-full px-4 py-2 text-left text-[13px] font-semibold ${sync.errored > 0 ? 'bg-[#FFF3F1] text-[#C91B1D]' : 'bg-[#E0F7E5] text-[#05773B]'} ${M_FOCUS}`}
                    >
                        <span className={`h-2 w-2 rounded-full ${sync.errored > 0 ? 'bg-[#DC4545]' : 'bg-[#16A36A]'}`} aria-hidden="true" />
                        <span className="flex-1 truncate">
                            {sync.errored > 0 ? `${sync.errored} device${sync.errored === 1 ? '' : 's'} failing to sync` : `Live · Last synced ${shortAgo(sync.at)}`}
                        </span>
                        <MIcon d={ICON.chevron} className="h-4 w-4" />
                    </button>
                )}
                {/* Controls a page registers for the top bar (e.g. the dashboard range). */}
                <div className="mb-3 flex flex-wrap items-center gap-2 empty:mb-0">
                    <TopBarSlot />
                </div>
                <Outlet />
            </main>

            <nav aria-label="Main" className="m-tabbar z-10 grid shrink-0 grid-cols-5 border-t border-[#E8E7EF] bg-white pb-[env(safe-area-inset-bottom)]">
                {bar.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        data-tour={`nav:${item.to}`}
                        className={({ isActive }) => `relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 pb-1 pt-1.5 text-[11px] ${isActive ? 'font-semibold text-[#4F2DBA]' : 'font-medium text-[#6B6980]'} ${M_FOCUS}`}
                    >
                        {({ isActive }) => (
                            <>
                                <span className={`relative flex h-[30px] w-14 items-center justify-center rounded-full ${isActive ? 'bg-[#F0EBFF]' : ''}`}>
                                    <Icon name={item.icon} className="h-5 w-5" />
                                    {item.to === '/devices' && sync.errored > 0 && (
                                        <span className="absolute right-3.5 top-0.5 h-2 w-2 rounded-full bg-[#DC4545] ring-2 ring-white" aria-label={`${sync.errored} failing`} />
                                    )}
                                </span>
                                <span>{item.label}</span>
                            </>
                        )}
                    </NavLink>
                ))}
                <button
                    type="button"
                    onClick={() => setMoreOpen(true)}
                    aria-expanded={moreOpen}
                    aria-current={moreActive ? 'page' : undefined}
                    className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 pb-1 pt-1.5 text-[11px] ${moreActive || moreOpen ? 'font-semibold text-[#4F2DBA]' : 'font-medium text-[#6B6980]'} ${M_FOCUS}`}
                >
                    <span className={`relative flex h-[30px] w-14 items-center justify-center rounded-full ${moreActive || moreOpen ? 'bg-[#F0EBFF]' : ''}`}>
                        <Icon name="more" className="h-5 w-5" />
                        {unread.count > 0 && <span className="absolute right-3.5 top-0.5 h-2 w-2 rounded-full bg-[#DC4545] ring-2 ring-white" aria-hidden="true" />}
                    </span>
                    <span>More</span>
                </button>
            </nav>

            {moreOpen && (
                <div role="dialog" aria-modal="true" aria-label="More" className="m-over-tabbar absolute inset-x-0 top-0 bottom-[calc(53px+env(safe-area-inset-bottom))] z-20 overflow-y-auto overscroll-contain bg-[#F7F7FB] px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
                    <div className="flex items-center gap-3 pb-1">
                        <div className="min-w-0 flex-1">
                            <p className="text-[13px] text-[#6B6980]">Account &amp; tools</p>
                            <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.025em]">More</h1>
                        </div>
                        <MRoundButton icon="close" label="Close" onClick={() => setMoreOpen(false)} />
                    </div>

                    <div className={`${M_CARD} mt-4 flex items-center gap-3 p-4`}>
                        <MAvatar id={user?.id} name={user?.name} src={user?.photo_url} size="h-12 w-12" />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-base font-bold">{user?.name}</p>
                            <p className="truncate text-xs capitalize text-[#6B6980]">@{handle}{role ? ` · ${role}` : ''}</p>
                        </div>
                    </div>

                    {sections.map((s) => (
                        <section key={s.label} className="mt-5 space-y-2">
                            <MOverline>{s.label}</MOverline>
                            <MList>
                                {s.items.map((item) => (
                                    <MRow
                                        key={item.to}
                                        compact
                                        leading={<MIconTile icon={ICON_MAP[item.icon] ?? 'chevron'} />}
                                        title={item.label}
                                        trailing={countFor(item.to)}
                                        onClick={() => { setMoreOpen(false); navigate(item.to); }}
                                    />
                                ))}
                            </MList>
                        </section>
                    ))}

                    <section className="mt-5 space-y-2">
                        <MOverline>Help</MOverline>
                        <MList>
                            {tour && <MRow compact leading={<MIconTile icon="question" />} title="Guided tour of the menu" onClick={() => { setMoreOpen(false); tour.start('menu'); }} />}
                            {tour?.pageGuide && <MRow compact leading={<MIconTile icon="question" />} title="Guide for this page" onClick={() => { setMoreOpen(false); tour.start(tour.pageGuide); }} />}
                            {tour?.watchVideo && <MRow compact leading={<MIconTile icon="chart" />} title="Training video" meta="How to use the system, about 6 minutes" onClick={() => { setMoreOpen(false); tour.watchVideo(); }} />}
                            {app.canInstall && (
                                <MRow
                                    compact
                                    leading={<img src="/app-icons/icon-192.png" alt="" className="h-10 w-10 rounded-xl" />}
                                    title="Install the app"
                                    meta={app.ios ? 'Add biMetric to your home screen' : 'Open biMetric from its own icon'}
                                    onClick={async () => { const r = await app.install(); if (r === 'manual') setIosHelp((v) => !v); }}
                                />
                            )}
                        </MList>
                        {iosHelp && (
                            <p className="rounded-[16px] bg-[#F0EBFF] px-4 py-3 text-sm text-[#4F2DBA]">
                                In Safari, tap <strong>Share</strong> (the square with the arrow), then <strong>Add to Home Screen</strong>.
                            </p>
                        )}
                    </section>

                    <div className="mt-6">
                        <MDanger onClick={logout}><MIcon d={ICON.logout} /> Sign out</MDanger>
                    </div>
                    <p className="mt-4 text-center text-xs text-[#6B6980]">biMetric{build ? ` · build ${build}` : ''}</p>
                </div>
            )}
        </div>
    );
}
