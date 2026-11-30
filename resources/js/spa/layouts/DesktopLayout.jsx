import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../shared/auth';
import { FOCUS } from '../shared/theme';
import TopBar from './TopBar';
import { Icon, Logo, NAV_SECTIONS } from './nav';

const ITEM_BASE = `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${FOCUS}`;
// The active pill carries a violet left marker as well as the tint, so the
// current page survives a greyscale render.
const ITEM_ACTIVE = 'bg-violet-50 text-violet-700';
const ITEM_IDLE = 'text-slate-600 hover:bg-slate-50 hover:text-slate-900';

function Chevron({ open }) {
    return (
        <Icon
            name="chevron"
            className={`h-4 w-4 shrink-0 transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
        />
    );
}

/*
| One sidebar row: icon, label, violet active marker, and the alerts count.
|
| Every item is one of these. The nav has no nesting (see nav.jsx): Devices used to
| render instead as a disclosure <button> holding the other hardware screens, which
| made the one page it pointed at unreachable from the sidebar and left it
| unhighlighted while you were standing on it. Four plain siblings cost one row each
| and have neither problem.
*/
function NavItem({ item, unread, rail }) {
    const count = item.to === '/notifications' ? unread.count : 0;
    return (
        <NavLink
            to={item.to}
            data-tour={`nav:${item.to}`}
            title={rail ? item.label : undefined}
            aria-label={rail ? (count > 0 ? `${item.label}, ${count} unread` : item.label) : undefined}
            className={({ isActive }) => `relative ${ITEM_BASE} ${rail ? 'justify-center px-0' : ''} ${isActive ? ITEM_ACTIVE : ITEM_IDLE}`}
        >
            {({ isActive }) => (
                <>
                    {isActive && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-violet-600" aria-hidden="true" />
                    )}
                    <Icon name={item.icon} />
                    {!rail && <span>{item.label}</span>}
                    {count > 0 && (rail ? (
                        <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />
                    ) : (
                        <span className="ml-auto rounded-full bg-rose-500 px-1.5 text-[11px] font-semibold text-white">
                            {count}
                        </span>
                    ))}
                </>
            )}
        </NavLink>
    );
}

// Collapsible section ("MENU", "WORKFORCE") — the header itself is the toggle.
function NavSection({ section, unread, can, rail }) {
    const items = section.items.filter((i) => !i.permission || can(i.permission));
    const [open, setOpen] = useState(true);

    if (!items.length) return null;

    // The icon rail has no room for headings: a hairline separates the sections and every item shows.
    if (rail) {
        return (
            <div className="mb-3 space-y-1 border-b border-slate-100 pb-3 last:border-b-0" role="group" aria-label={section.label}>
                {items.map((item) => (
                    <NavItem key={item.to || item.label} item={item} unread={unread} rail />
                ))}
            </div>
        );
    }

    return (
        <div className="mb-6">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className={`flex w-full items-center gap-1.5 rounded-lg px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 transition-colors duration-150 hover:text-slate-700 ${FOCUS}`}
            >
                <span className="flex-1 text-left">{section.label}</span>
                <Chevron open={open} />
            </button>
            {open && (
                <div className="space-y-1">
                    {items.map((item) => (
                        <NavItem key={item.to || item.label} item={item} unread={unread} />
                    ))}
                </div>
            )}
        </div>
    );
}

/*
| The sidebar folds to an icon rail (responsive-desktop, 2026-11-30). On the owner's 1366×768 laptop the full
| 256 px sidebar left pages about 1030 px; the 72 px rail gives them about 1210 px. In a narrow page column it starts
| folded, at 1440 and above open; once someone presses the toggle, their choice is kept for that browser.
*/
const RAIL_KEY = 'zkt.sidebar';
const WIDE = '(min-width: 1440px)';

function readRailChoice() {
    try {
        const v = localStorage.getItem(RAIL_KEY);
        return v === 'rail' ? true : v === 'open' ? false : null;
    } catch {
        return null;
    }
}

function useSidebarRail() {
    const [choice, setChoice] = useState(readRailChoice);
    const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);

    useEffect(() => {
        const mq = window.matchMedia(WIDE);
        const onChange = () => setWide(mq.matches);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    const rail = choice ?? !wide;
    const toggle = useCallback(() => {
        const next = !rail;
        setChoice(next);
        try { localStorage.setItem(RAIL_KEY, next ? 'rail' : 'open'); } catch { /* kept for this visit only */ }
    }, [rail]);

    return [rail, toggle];
}

// Desktop chrome: white left sidebar with collapsible labelled sections and a
// violet active pill, plus the pill-card top bar.
export default function DesktopLayout({ unread, onOpenPalette }) {
    const { can } = useAuth();
    const [rail, toggleRail] = useSidebarRail();

    return (
        <div className="flex h-full bg-[#f6f7fb]">
            {/* Sidebar — a second, cooler neutral layer against the content canvas. */}
            <aside className={`flex shrink-0 flex-col border-r border-slate-200/70 bg-white transition-[width] duration-200 ${rail ? 'w-[72px]' : 'w-64'}`}>
                <div className={`flex items-center py-5 ${rail ? 'flex-col gap-3 px-3' : 'justify-between px-6'}`}>
                    <Logo compact={rail} />
                    <button
                        type="button"
                        onClick={toggleRail}
                        aria-label={rail ? 'Show the menu names' : 'Fold the menu to icons'}
                        aria-expanded={!rail}
                        title={rail ? 'Show the menu names' : 'Fold the menu to icons'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 ${FOCUS}`}
                    >
                        <Icon name="sidebar" />
                    </button>
                </div>
                <nav className={`flex-1 overflow-y-auto pb-4 ${rail ? 'px-3' : 'px-4'}`}>
                    {NAV_SECTIONS.map((section) => (
                        <NavSection key={section.label} section={section} unread={unread} can={can} rail={rail} />
                    ))}
                </nav>
            </aside>

            {/* Main column — the `page` container every `wide:` rule measures (tailwind.config.js), so the
                top bar and the page follow the room left by the sidebar, not the window width. */}
            <div className="flex min-w-0 flex-1 flex-col [container-name:page] [container-type:inline-size]">
                <TopBar unread={unread} onOpenPalette={onOpenPalette} />

                {/* Page content always spans the full available width — no centred
                    max-width wrapper. Wide tables get the whole viewport. Narrower
                    gutters in a narrow page column (`wide:`, a container query), where every pixel goes to the table. */}
                <main className="flex-1 overflow-y-auto px-5 pb-8 wide:px-8 wide:pb-10">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
