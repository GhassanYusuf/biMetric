import { useNavigate } from 'react-router-dom';

/*
| The phone design system (owner's mobile redesign, 2026-12-03: draft/mobile-design/PROMPT.md). Used ONLY by
| the phone presentation files (…Mobile.jsx, MobileLayout.jsx) and the phone block of single-file pages, so
| the desktop never sees it. Colours are Tailwind arbitrary values here, never new theme tokens: the
| desktop's tokens stay untouched (the brief forbids editing tailwind.config).
|
| Each piece is built once and reused: page header, card, overline, list row, key-value row, badge, chip,
| segmented control, search pill, round icon button, buttons, avatar, switch.
*/

export const M = {
    primary: '#673DE6',
    primaryDark: '#4F2DBA',
    primaryLight: '#F0EBFF',
    bg: '#F7F7FB',
    text: '#17152B',
    muted: '#6B6980',
    icon: '#77758B',
    border: '#E8E7EF',
    hair: '#F0EFF5',
};

// Whole class strings (Tailwind only builds what it can read).
export const M_FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#673DE6]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F7FB]';
export const M_CARD = 'rounded-[20px] bg-white shadow-[0_1px_2px_#1816270d,0_2px_8px_#18162712]';
export const M_TEXT = 'text-[#17152B]';
export const M_MUTED = 'text-[#6B6980]';

const TONES = {
    success: 'bg-[#E0F7E5] text-[#05773B]',
    warning: 'bg-[#FEF0D4] text-[#955E05]',
    danger: 'bg-[#FFF3F1] text-[#C91B1D]',
    info: 'bg-[#E0F2FF] text-[#04638F]',
    primary: 'bg-[#F0EBFF] text-[#4F2DBA]',
    neutral: 'bg-[#EFEEF4] text-[#4B4960]',
};
const DOTS = { success: 'bg-[#16A36A]', warning: 'bg-[#E6A23C]', danger: 'bg-[#DC4545]', info: 'bg-[#3185D8]', primary: 'bg-[#673DE6]', neutral: 'bg-[#B4B2C4]' };

/** A status badge. Always a word (colour is never the only signal). `dashed` for Inactive. */
export function MBadge({ tone = 'neutral', children, dashed = false, className = '' }) {
    return (
        <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${dashed ? 'border border-dashed border-[#B4B2C4] bg-white text-[#4B4960]' : TONES[tone]} ${className}`}>
            {children}
        </span>
    );
}

export function MDot({ tone = 'success', className = '' }) {
    return <span aria-hidden="true" className={`inline-block h-2 w-2 shrink-0 rounded-full ${DOTS[tone]} ${className}`} />;
}

/** Outline icon on a 24 grid, stroke 1.75, currentColor. `d` is one path or several. */
export function MIcon({ d, className = 'h-5 w-5' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {(Array.isArray(d) ? d : [d]).map((p) => <path key={p} d={p} />)}
        </svg>
    );
}

export const ICON = {
    back: 'M15 18l-6-6 6-6',
    chevron: 'M9 6l6 6-6 6',
    plus: 'M12 5v14M5 12h14',
    close: 'M6 6l12 12M18 6L6 18',
    edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
    search: 'M11 4a7 7 0 105.2 11.7L21 20M11 4a7 7 0 015.2 11.7',
    filter: 'M4 6h16M7 12h10M10 18h4',
    bell: 'M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1',
    calendar: 'M7 3v3M17 3v3M4 8h16M5 6h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    refresh: 'M4 12a8 8 0 0113.7-5.7L20 8M20 4v4h-4M20 12a8 8 0 01-13.7 5.7L4 16M4 20v-4h4',
    device: 'M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM9 7h6M9 11h6M10 17h4',
    users: 'M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4z',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0',
    building: 'M4 21V5a1 1 0 011-1h9a1 1 0 011 1v16M15 10h4a1 1 0 011 1v10M3 21h18M8 8h3M8 12h3M8 16h3',
    alert: 'M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
    check: 'M5 12l5 5 9-11',
    clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.5 2',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    question: 'M9.1 9a3 3 0 015.8 1c0 2-3 2.5-3 4.5M12 18h.01',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2',
    mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4',
    logout: 'M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3',
    map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
};

/** A 44px round button (search, bell, back, edit, close, calendar, export). `primary` for "+". */
export function MRoundButton({ icon, label, onClick, primary = false, dot = false, href, className = '' }) {
    const cls = `relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${primary ? 'bg-[#673DE6] text-white shadow-[0_8px_20px_#673DE64D]' : 'bg-white text-[#17152B] shadow-[0_1px_2px_#1816270d,0_2px_8px_#18162712]'} ${M_FOCUS} ${className}`;
    const inner = (
        <>
            <MIcon d={ICON[icon] ?? icon} />
            {dot && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#DC4545] ring-2 ring-white" aria-hidden="true" />}
        </>
    );
    if (href) return <a href={href} aria-label={label} className={cls}>{inner}</a>;
    return <button type="button" onClick={onClick} aria-label={label} title={label} className={cls}>{inner}</button>;
}

/**
 * The page header: a grey context line over the title, round actions on the right, and a back button on
 * detail pages (`back` = true → history back, or a path).
 */
export function MPageHeader({ context, title, back, actions, size = 'page' }) {
    const navigate = useNavigate();
    return (
        <div className="flex items-center gap-3 pb-1">
            {back && (
                <MRoundButton icon="back" label="Back" onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))} />
            )}
            <div className="min-w-0 flex-1">
                {context && <p className="truncate text-[13px] text-[#6B6980]">{context}</p>}
                <h1 className={`truncate font-extrabold tracking-[-0.025em] text-[#17152B] ${size === 'detail' ? 'text-[22px]' : 'text-[26px]'} leading-tight`}>{title}</h1>
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
    );
}

export function MCard({ children, className = '', as: Tag = 'div', ...props }) {
    return <Tag className={`${M_CARD} ${className}`} {...props}>{children}</Tag>;
}

export function MOverline({ children, className = '' }) {
    return <h2 className={`px-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#6B6980] ${className}`}>{children}</h2>;
}

export function MCardTitle({ children, aside }) {
    return (
        <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#17152B]">{children}</h2>
            {aside}
        </div>
    );
}

// One tint per person, from the id, so it stays the same (violet, blue, green, amber, teal).
const TINTS = [
    'bg-[#F0EBFF] text-[#4F2DBA]',
    'bg-[#E0F2FF] text-[#04638F]',
    'bg-[#E1F5E5] text-[#0D6F38]',
    'bg-[#FCECDA] text-[#7E5104]',
    'bg-[#D9F6F4] text-[#026A68]',
];

export function initialsOf(name) {
    const w = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    return ((w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] ?? '?').slice(0, 2)) || '?').toUpperCase();
}

/** 44px avatar (photo or initials); `square` for a company tile; `presence` 'present'|'absent'. */
export function MAvatar({ id, name, src, square = false, size = 'h-11 w-11', presence, unknown = false }) {
    const shape = square ? 'rounded-xl' : 'rounded-full';
    const tint = unknown ? 'bg-[#FEF0D4] text-[#955E05]' : TINTS[Math.abs(Number(id) || String(name ?? '').length) % TINTS.length];
    return (
        <span className={`relative inline-flex ${size} shrink-0`}>
            {src
                ? <img src={src} alt="" loading="lazy" className={`${size} ${shape} object-cover ${square ? 'bg-white object-contain ring-1 ring-[#E8E7EF]' : ''}`} />
                : <span aria-hidden="true" className={`inline-flex ${size} ${shape} items-center justify-center text-sm font-bold ${tint}`}>{unknown ? '?' : initialsOf(name)}</span>}
            {presence && (
                <span aria-hidden="true" className={`absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-white ${presence === 'present' ? 'bg-[#16A36A]' : 'bg-[#B4B2C4]'}`} />
            )}
        </span>
    );
}

/** A 40px icon tile for menu, settings and device rows. */
export function MIconTile({ icon, tone = 'primary' }) {
    const tones = { primary: 'bg-[#F0EBFF] text-[#4F2DBA]', danger: 'bg-[#FFF3F1] text-[#C91B1D]', success: 'bg-[#E0F7E5] text-[#05773B]', warning: 'bg-[#FEF0D4] text-[#955E05]' };
    return <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><MIcon d={ICON[icon] ?? icon} /></span>;
}

/**
 * A list row: leading avatar/tile, title over a meta line, optional trailing badge, and a chevron.
 * Becomes a <button> with onClick or a link with `to` via onClick; otherwise a plain row.
 */
export function MRow({ leading, title, meta, trailing, onClick, chevron = !!onClick, compact = false, faded = false, titleClass = '', label }) {
    const body = (
        <>
            {leading}
            <span className={`min-w-0 flex-1 ${faded ? 'opacity-60' : ''}`}>
                <span className={`block truncate text-[15px] font-semibold text-[#17152B] ${titleClass}`}>{title}</span>
                {meta && <span className="block truncate text-xs text-[#6B6980]">{meta}</span>}
            </span>
            {trailing}
            {chevron && <MIcon d={ICON.chevron} className="h-5 w-5 shrink-0 text-[#77758B]" />}
        </>
    );
    const cls = `flex w-full items-center gap-3 px-4 text-left ${compact ? 'min-h-[56px] py-2' : 'min-h-[64px] py-2.5'}`;
    if (onClick) return <button type="button" onClick={onClick} aria-label={label} className={`${cls} rounded-[16px] active:bg-[#F7F7FB] ${M_FOCUS}`}>{body}</button>;
    return <div className={cls}>{body}</div>;
}

/** Rows inside one card, separated by hairlines. */
export function MList({ children, className = '' }) {
    return <div className={`${M_CARD} divide-y divide-[#F0EFF5] overflow-hidden ${className}`}>{children}</div>;
}

/** A key-value row: label left, value right at weight 600. */
export function MKeyValue({ label, value }) {
    return (
        <div className="flex min-h-[48px] items-center justify-between gap-4 px-4 py-2">
            <span className="text-sm text-[#6B6980]">{label}</span>
            <span className="min-w-0 truncate text-right text-sm font-semibold text-[#17152B]">{value ?? '—'}</span>
        </div>
    );
}

/** Segmented control: [{ value, label }]. */
export function MSegmented({ options, value, onChange, label }) {
    return (
        <div role="radiogroup" aria-label={label} className="flex rounded-[14px] bg-[#EBEAF2] p-1">
            {options.map((o) => {
                const on = o.value === value;
                return (
                    <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onChange(o.value)}
                        className={`h-9 flex-1 truncate rounded-[10px] px-2 text-[13px] ${on ? 'bg-white font-bold text-[#17152B] shadow-[0_1px_2px_#1816270F]' : 'font-medium text-[#6B6980]'} ${M_FOCUS}`}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}

/** A filter chip, 36px pill; selected = filled dark. */
export function MChip({ selected = false, onClick, children, dot }) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold ${selected ? 'bg-[#17152B] text-white' : 'border border-[#E8E7EF] bg-white text-[#17152B]'} ${M_FOCUS}`}
        >
            {dot && <MDot tone={dot} />}
            {children}
        </button>
    );
}

/** Search pill (48px) with an optional round button beside it. */
export function MSearch({ value, onChange, placeholder, label, aside }) {
    return (
        <div className="flex items-center gap-2">
            <label className="relative block flex-1">
                <span className="sr-only">{label ?? placeholder}</span>
                <MIcon d={ICON.search} className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#77758B]" />
                <input
                    type="search"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="block h-12 w-full rounded-full border-0 bg-white pl-11 pr-4 text-[15px] text-[#17152B] shadow-[0_1px_2px_#1816270d,0_2px_8px_#18162712] placeholder:text-[#6B6980] focus:outline-none focus:ring-2 focus:ring-[#673DE6]/40"
                />
            </label>
            {aside}
        </div>
    );
}

const BTN = 'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold disabled:opacity-50';

export function MPrimary({ children, className = '', loading = false, ...props }) {
    return (
        <button type="button" className={`${BTN} bg-[#673DE6] text-white shadow-[0_8px_20px_#673DE64D] active:bg-[#5A33D0] ${M_FOCUS} ${className}`} disabled={loading || props.disabled} {...props}>
            {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />}
            {children}
        </button>
    );
}

export function MSecondary({ children, className = '', ...props }) {
    return <button type="button" className={`${BTN} border border-[#673DE6] bg-white text-[#4F2DBA] ${M_FOCUS} ${className}`} {...props}>{children}</button>;
}

export function MSoft({ children, className = '', ...props }) {
    return <button type="button" className={`${BTN} bg-[#F0EBFF] text-[#4F2DBA] ${M_FOCUS} ${className}`} {...props}>{children}</button>;
}

export function MDanger({ children, className = '', ...props }) {
    return <button type="button" className={`${BTN} w-full bg-white text-[#C91B1D] shadow-[0_1px_2px_#1816270d,0_2px_8px_#18162712] ${M_FOCUS} ${className}`} {...props}>{children}</button>;
}

/** 46×28 switch. */
export function MSwitch({ checked, onChange, label, disabled = false }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex h-7 w-[46px] shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none ${checked ? 'bg-[#673DE6]' : 'bg-[#D6D5E0]'} disabled:opacity-50 ${M_FOCUS}`}
        >
            <span className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${checked ? 'translate-x-[20px]' : 'translate-x-0.5'}`} />
        </button>
    );
}

/** A big number over its label (summary cards). */
export function MFigure({ value, label, tone, dot }) {
    return (
        <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-[#6B6980]">{dot && <MDot tone={dot} />}{label}</div>
            <div className={`text-[22px] font-extrabold tabular-nums ${tone === 'warning' ? 'text-[#955E05]' : 'text-[#17152B]'}`}>{value}</div>
        </div>
    );
}

/** The empty state inside a phone card. */
export function MEmpty({ title, hint, action }) {
    return (
        <div className="px-6 py-10 text-center">
            <p className="text-[15px] font-semibold text-[#17152B]">{title}</p>
            {hint && <p className="mt-1 text-sm text-[#6B6980]">{hint}</p>}
            {action && <div className="mt-4 flex justify-center">{action}</div>}
        </div>
    );
}

/**
 * The design's header for the phone pages that still render the shared PageHeader's props (title, subtitle,
 * actions as children): back button, subtitle as the grey context line, title, and the actions in a row
 * beneath, so wide buttons are never squeezed into the header.
 */
export function MPageHeaderCompat({ title, subtitle, children, back = true }) {
    return (
        <div className="space-y-3">
            <MPageHeader back={back} context={typeof subtitle === 'string' ? subtitle : undefined} title={title} />
            {subtitle && typeof subtitle !== 'string' && <div className="text-sm text-[#6B6980]">{subtitle}</div>}
            {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
        </div>
    );
}
