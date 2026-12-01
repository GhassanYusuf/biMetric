import { useCallback } from 'react';
import { FOCUS } from './theme';

/*
| A small map from OpenStreetMap tiles (2026-12-01: the Companies cards, owner chose "real map, pin on a
| point"). Plain <img> tiles laid out around the point, with no map library, because a card only needs a
| still picture. The company form uses the same picture to pick the point (`onPick`): a click there moves
| the pin to the clicked place.
|
| The tiles come from tile.openstreetmap.org in the viewer's browser. OSM's tile policy asks for the
| attribution shown in the corner and for light use, and a page of company cards is light use.
*/

const TILE = 256;
const TILES = 'https://tile.openstreetmap.org';

/** Web Mercator: degrees → world pixels at zoom z. */
export function project(lat, lng, z) {
    const scale = TILE * 2 ** z;
    const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
    return {
        x: ((lng + 180) / 360) * scale,
        y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale,
    };
}

/** World pixels at zoom z → degrees. */
export function unproject(x, y, z) {
    const scale = TILE * 2 ** z;
    const n = Math.PI - (2 * Math.PI * y) / scale;
    return {
        lat: (180 / Math.PI) * Math.atan(Math.sinh(n)),
        lng: (x / scale) * 360 - 180,
    };
}

/** "https://maps.google.com/?q=…" for the ↗ button. */
export function googleMapsUrl(lat, lng) {
    return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/**
 * A lat/lng out of something pasted: "26.2285, 50.5860", or a Google Maps link
 * (".../@26.2285,50.586,17z", "?q=26.2285,50.586", "!3d26.2285!4d50.586"). Null when none is found.
 */
export function parseLatLng(text) {
    const t = String(text ?? '').trim();
    const patterns = [
        /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
        /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
        /[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i,
        /^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/,
    ];
    for (const re of patterns) {
        const m = re.exec(t);
        if (m) {
            const lat = Number(m[1]);
            const lng = Number(m[2]);
            if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
        }
    }
    return null;
}

/**
 * lat/lng   the centre (and the pin, when `pin` is true)
 * zoom      OSM zoom, 3–18
 * span      how far the tiles reach from the centre, in pixels: half the widest box it is shown in
 * onPick    optional: ({lat, lng}) when the map is clicked
 */
export function StaticMap({ lat, lng, zoom = 15, pin = true, span = { x: 420, y: 260 }, onPick, className = '', label }) {
    const z = Math.max(3, Math.min(18, Math.round(zoom)));
    const centre = project(lat, lng, z);
    const max = 2 ** z;

    const tiles = [];
    const x0 = Math.floor((centre.x - span.x) / TILE);
    const x1 = Math.floor((centre.x + span.x) / TILE);
    const y0 = Math.max(0, Math.floor((centre.y - span.y) / TILE));
    const y1 = Math.min(max - 1, Math.floor((centre.y + span.y) / TILE));
    for (let ty = y0; ty <= y1; ty += 1) {
        for (let tx = x0; tx <= x1; tx += 1) {
            const wx = ((tx % max) + max) % max;
            tiles.push({ key: `${tx}-${ty}`, src: `${TILES}/${z}/${wx}/${ty}.png`, left: tx * TILE - centre.x, top: ty * TILE - centre.y });
        }
    }

    const pick = useCallback((e) => {
        if (!onPick) return;
        const box = e.currentTarget.getBoundingClientRect();
        const dx = e.clientX - (box.left + box.width / 2);
        const dy = e.clientY - (box.top + box.height / 2);
        onPick(unproject(centre.x + dx, centre.y + dy, z));
    }, [onPick, centre.x, centre.y, z]);

    const Tag = onPick ? 'button' : 'div';

    return (
        <Tag
            type={onPick ? 'button' : undefined}
            onClick={onPick ? pick : undefined}
            aria-label={label}
            role={onPick ? undefined : 'img'}
            className={`relative block w-full overflow-hidden bg-slate-100 ${onPick ? `cursor-crosshair ${FOCUS}` : ''} ${className}`}
        >
            <span className="absolute left-1/2 top-1/2" aria-hidden="true">
                {tiles.map((t) => (
                    <img
                        key={t.key}
                        src={t.src}
                        alt=""
                        loading="lazy"
                        draggable={false}
                        className="absolute max-w-none select-none"
                        style={{ left: t.left, top: t.top, width: TILE, height: TILE }}
                    />
                ))}
            </span>
            {pin && (
                <svg className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-full drop-shadow" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2a7 7 0 00-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 00-7-7z" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
                    <circle cx="12" cy="9" r="2.6" fill="#7f1d1d" />
                </svg>
            )}
            <span className="pointer-events-none absolute right-1 top-1 rounded bg-white/80 px-1 text-[10px] leading-4 text-slate-600">
                © OpenStreetMap
            </span>
        </Tag>
    );
}
