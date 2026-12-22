import React from 'react';
import { blob, scatter } from './shapes';

/* Mâncarea de pe masă, văzută de sus. Lumina vine mereu din stânga-sus. */

const LEAF = 'M0 -26C15 -17 17 6 0 26C-17 6 -15 -17 0 -26Z';

function Leaf({ x, y, turn, scale = 1 }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`}>
            <path d={LEAF} fill="#1d3a17" opacity=".35" transform="translate(3 4)" />
            <path d={LEAF} fill="#4f8a35" />
            <path d="M0 -26C15 -17 17 6 0 26Z" fill="#6faa4a" />
            <path d="M0 -22V22M0 -8L8 -14M0 2L9 -4M0 -4L-8 -10M0 8L-8 2" fill="none" stroke="#2f5f22" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
        </g>
    );
}

function Plate({ id, rim }) {
    return (
        <>
            <defs>
                <linearGradient id={`${id}-rim`} x1=".15" y1=".1" x2=".85" y2=".92">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset=".55" stopColor="#f3edec" />
                    <stop offset="1" stopColor="#d8cccb" />
                </linearGradient>
                <linearGradient id={`${id}-well`} x1=".15" y1=".1" x2=".85" y2=".92">
                    <stop offset="0" stopColor="#d9cfce" />
                    <stop offset=".35" stopColor="#f1ebea" />
                    <stop offset="1" stopColor="#ffffff" />
                </linearGradient>
            </defs>
            <circle cx="200" cy="200" r="196" fill={`url(#${id}-rim)`} />
            <circle cx="200" cy="200" r="194" fill="none" stroke="#fff" strokeWidth="2" opacity=".8" />
            {rim && <circle cx="200" cy="200" r="181" fill="none" stroke={rim} strokeWidth="5" />}
            {rim && <circle cx="200" cy="200" r="172" fill="none" stroke={rim} strokeWidth="1.5" />}
            <circle cx="200" cy="200" r="153" fill={`url(#${id}-well)`} />
        </>
    );
}

const CHAR_SPOTS = Array.from({ length: 17 }, (_, i) => {
    const angle = (i / 17) * Math.PI * 2 + (i % 3) * 0.13;
    const r = 151 + (i % 4) * 4;
    return { d: blob(200 + Math.cos(angle) * r, 200 + Math.sin(angle) * r, 5 + (i % 5) * 1.8, 0.35, i + 40, 8), dark: i % 3 === 0 };
});
const MOZZARELLA = scatter(17, 200, 200, 112, 40, 11).map((p, i) => ({ ...p, d: blob(p.x, p.y, 15 + p.size * 13, 0.22, i + 90, 10) }));
const SALAMI = scatter(10, 200, 200, 106, 60, 27);
const OLIVES = scatter(9, 200, 200, 112, 52, 63);
const BASIL = [{ x: 148, y: 178, turn: 35 }, { x: 250, y: 142, turn: -50 }, { x: 228, y: 262, turn: 110, scale: 0.9 }, { x: 118, y: 250, turn: 160, scale: 0.8 }];

export function Pizza() {
    return (
        <svg viewBox="0 0 400 400" aria-hidden="true">
            <Plate id="pizza-plate" />
            <defs>
                <radialGradient id="crust" cx=".5" cy=".5" r=".5">
                    <stop offset=".78" stopColor="#c77a2e" />
                    <stop offset=".88" stopColor="#e9ae5f" />
                    <stop offset=".95" stopColor="#d18a3b" />
                    <stop offset="1" stopColor="#9a5420" />
                </radialGradient>
                <radialGradient id="cheese" cx=".42" cy=".38" r=".62">
                    <stop offset="0" stopColor="#f8cf6d" />
                    <stop offset=".7" stopColor="#eeb04a" />
                    <stop offset="1" stopColor="#d9852f" />
                </radialGradient>
                <radialGradient id="salami" cx=".36" cy=".32" r=".75">
                    <stop offset="0" stopColor="#cf4a35" />
                    <stop offset=".7" stopColor="#a82c1f" />
                    <stop offset="1" stopColor="#7d1b14" />
                </radialGradient>
                <filter id="baked" x="0" y="0" width="1" height="1">
                    <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="4" />
                    <feColorMatrix values="0 0 0 0 .42  0 0 0 0 .17  0 0 0 0 .04  0 0 0 1.5 -.62" />
                    <feComposite in2="SourceGraphic" operator="in" />
                </filter>
            </defs>
            <path d={blob(207, 211, 166, 0.02, 5, 22)} fill="#4a2a20" opacity=".3" />
            <path d={blob(200, 200, 167, 0.022, 5, 22)} fill="url(#crust)" />
            {CHAR_SPOTS.map((spot) => <path key={spot.d} d={spot.d} fill={spot.dark ? '#5d2c12' : '#8f4c1c'} opacity={spot.dark ? 0.55 : 0.4} />)}
            <path d={blob(200, 200, 142, 0.03, 8, 20)} fill="#a5301a" />
            <path d={blob(200, 200, 135, 0.045, 9, 20)} fill="url(#cheese)" />
            {MOZZARELLA.map((m) => (
                <g key={m.d}>
                    <path d={m.d} fill="#c26a20" opacity=".35" transform="translate(2 3)" />
                    <path d={m.d} fill="#fdeec2" />
                </g>
            ))}
            <path d={blob(200, 200, 160, 0.02, 5, 22)} filter="url(#baked)" opacity=".55" />
            {SALAMI.map((s) => (
                <g key={`${s.x}-${s.y}`} transform={`translate(${s.x} ${s.y}) rotate(${s.turn})`}>
                    <circle r="22" fill="#4f1a08" opacity=".4" cx="2" cy="4" />
                    <path d={blob(0, 0, 22, 0.05, Math.round(s.turn), 12)} fill="url(#salami)" />
                    <g fill="#e79a83" opacity=".8">
                        <circle cx="-8" cy="-5" r="2.4" /><circle cx="6" cy="-9" r="1.8" /><circle cx="9" cy="5" r="2.6" />
                        <circle cx="-3" cy="8" r="2" /><circle cx="-12" cy="7" r="1.5" /><circle cx="1" cy="-1" r="1.6" />
                    </g>
                </g>
            ))}
            {OLIVES.map((o) => (
                <g key={`${o.x}-${o.y}`} transform={`translate(${o.x} ${o.y})`}>
                    <circle r="7.5" fill="none" stroke="#3a1a0a" strokeWidth="6" opacity=".35" cx="1.5" cy="2.5" />
                    <circle r="7.5" fill="none" stroke="#33283a" strokeWidth="6" />
                    <path d="M-7 -5A9 9 0 0 1 3 -9" fill="none" stroke="#8d7f98" strokeWidth="1.6" strokeLinecap="round" />
                </g>
            ))}
            {BASIL.map((leaf) => <Leaf key={leaf.x} {...leaf} />)}
            <g strokeLinecap="round" fill="none">
                {[22, 67, 112, 157].map((angle) => (
                    <g key={angle} transform={`rotate(${angle} 200 200)`}>
                        <path d="M38 200H362" stroke="#6b2b10" strokeWidth="2.6" opacity=".55" />
                        <path d="M38 202.4H362" stroke="#ffe7ad" strokeWidth="1.2" opacity=".5" />
                    </g>
                ))}
            </g>
        </svg>
    );
}

const BUBBLES = scatter(34, 0, 0, 62, 8, 71);

function Mug({ x, y, turn }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${turn})`}>
            <path d="M70 -30H112A22 22 0 0 1 112 30H70" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="19" />
            <path d="M70 -30H112A22 22 0 0 1 112 30H70" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" transform="translate(-1 -6)" />
            <circle r="86" fill="#fff" fillOpacity=".25" />
            <circle r="84" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" />
            <circle r="77" fill="url(#beer)" />
            <path d={blob(-1, -1, 69, 0.05, 31, 18)} fill="url(#foam)" />
            {BUBBLES.map((b) => <circle key={`${b.x}${b.y}`} cx={b.x} cy={b.y} r={1.2 + b.size * 3.4} fill="#e8c98d" opacity={0.25 + b.size * 0.3} />)}
            <path d="M-78 -18A80 80 0 0 1 -18 -78" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".9" transform={`rotate(${-turn})`} />
        </g>
    );
}

export function Beer() {
    return (
        <svg viewBox="0 0 420 260" aria-hidden="true">
            <defs>
                <radialGradient id="beer" cx=".4" cy=".35" r=".7">
                    <stop offset="0" stopColor="#f3b63c" />
                    <stop offset="1" stopColor="#b56a10" />
                </radialGradient>
                <radialGradient id="foam" cx=".38" cy=".32" r=".75">
                    <stop offset="0" stopColor="#fffdf5" />
                    <stop offset=".7" stopColor="#fbedcb" />
                    <stop offset="1" stopColor="#e9cb8f" />
                </radialGradient>
            </defs>
            <Mug x={108} y={128} turn={-28} />
            <Mug x={296} y={140} turn={24} />
        </svg>
    );
}

export function Lemonade() {
    return (
        <svg viewBox="0 0 220 220" aria-hidden="true">
            <defs>
                <radialGradient id="lemonade" cx=".4" cy=".35" r=".75">
                    <stop offset="0" stopColor="#fbf0a8" />
                    <stop offset="1" stopColor="#d9bd45" />
                </radialGradient>
            </defs>
            <circle cx="110" cy="110" r="92" fill="#fff" fillOpacity=".24" />
            <circle cx="110" cy="110" r="90" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.5" />
            <circle cx="110" cy="110" r="81" fill="url(#lemonade)" />
            {[[72, 88, 14], [138, 70, 48], [150, 140, 20]].map(([x, y, turn]) => (
                <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
                    <rect x="-22" y="-22" width="44" height="44" rx="9" fill="#fff" opacity=".42" />
                    <path d="M-16 14V-10Q-16 -16 -10 -16H12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
                </g>
            ))}
            <g transform="translate(94 130) rotate(12)">
                <circle r="44" fill="#6b5510" opacity=".3" cx="3" cy="5" />
                <circle r="44" fill="#f2bf1d" />
                <circle r="39.5" fill="#fffbe0" />
                {Array.from({ length: 9 }, (_, i) => (
                    <path key={i} transform={`rotate(${i * 40})`} d="M0 -4L-10.5 -31Q0 -39 10.5 -31Z" fill={i % 2 ? '#f9dc55' : '#fbe57a'} stroke="#f0c53a" strokeWidth=".8" strokeLinejoin="round" />
                ))}
            </g>
            <Leaf x={132} y={98} turn={40} scale={0.95} />
            <Leaf x={152} y={112} turn={105} scale={0.8} />
            <Leaf x={122} y={76} turn={-25} scale={0.7} />
            <g transform="rotate(-52 128 104)">
                <rect x="124" y="98" width="108" height="13" rx="3" fill="#2a0e17" opacity=".25" transform="translate(4 7)" />
                <rect x="124" y="98" width="108" height="13" rx="3" fill="#fff" />
                {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${130 + i * 17} 111l8 -13h7l-8 13z`} fill="#a3223f" />)}
                <rect x="124" y="99" width="108" height="3.5" rx="1.7" fill="#fff" opacity=".6" />
            </g>
            <path d="M24 86A90 90 0 0 1 74 28" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".9" />
        </svg>
    );
}

const CREAM = 'M-46 -20C-40 -48 -8 -56 18 -49C44 -44 55 -20 51 2C50 15 60 22 63 36C66 50 50 55 44 43C40 33 34 32 27 41C22 49 26 60 18 65C8 69 2 58 4 47C2 40 -8 45 -20 42C-44 35 -53 8 -46 -20Z';
const JAM = 'M14 -34C30 -34 42 -16 38 4C36 18 46 26 45 35C42 43 33 38 29 28C24 21 16 25 13 34C11 44 13 51 7 52C0 52 1 41 0 30C6 18 20 14 20 -4C20 -16 8 -26 14 -34Z';
const DRIZZLE = 'M-46 4C-34 -22 -26 -30 -20 -18S-22 14 -10 6S-2 -34 8 -26S0 14 14 10S28 -20 38 -14';
const BERRIES = scatter(15, 200, 210, 116, 24, 118);
const SUGAR = scatter(70, 200, 200, 140, 9, 300);

function Papanas({ x, y, turn, seed }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <path d={blob(6, 10, 68, 0.03, seed, 16)} fill="#3b1c14" opacity=".35" />
            <path d={blob(0, 0, 68, 0.03, seed, 16)} fill="url(#dough)" />
            <g transform={`rotate(${turn})`}>
                {/* Smântâna și dulceața curg într-o parte, peste gogoașă. */}
                <path d={CREAM} fill="#7a4a2a" opacity=".35" transform="translate(3 5)" />
                <path d={CREAM} fill="#fffaf3" />
                <path d={JAM} fill="#2c0a24" opacity=".35" transform="translate(2 3)" />
                <path d={JAM} fill="url(#jam)" />
            </g>
            <circle cx="-4" cy="-3" r="25" fill="#5a2a18" opacity=".3" />
            <path d={blob(-7, -7, 25, 0.04, seed + 3, 12)} fill="url(#dough-ball)" />
            {/* Dulceața trece și peste gogoșica de sus. */}
            <g transform={`rotate(${turn})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={DRIZZLE} stroke="#4d123d" strokeWidth="9" />
                <path d={DRIZZLE} stroke="#8d2f6d" strokeWidth="5" transform="translate(-1 -1.500)" />
            </g>
        </g>
    );
}

export function Papanasi() {
    return (
        <svg viewBox="0 0 400 400" aria-hidden="true">
            <Plate id="dessert-plate" rim="#2f5b8f" />
            <defs>
                <radialGradient id="dough" cx=".42" cy=".38" r=".62">
                    <stop offset="0" stopColor="#c47a34" />
                    <stop offset=".6" stopColor="#d68f43" />
                    <stop offset="1" stopColor="#8c4a1b" />
                </radialGradient>
                <radialGradient id="dough-ball" cx=".35" cy=".3" r=".8">
                    <stop offset="0" stopColor="#eab268" />
                    <stop offset=".6" stopColor="#c97f37" />
                    <stop offset="1" stopColor="#854417" />
                </radialGradient>
                <radialGradient id="jam" cx=".35" cy=".3" r=".8">
                    <stop offset="0" stopColor="#8d2f6d" />
                    <stop offset="1" stopColor="#4d123d" />
                </radialGradient>
                <radialGradient id="berry" cx=".35" cy=".3" r=".8">
                    <stop offset="0" stopColor="#7484c4" />
                    <stop offset="1" stopColor="#262c5c" />
                </radialGradient>
            </defs>
            <path d={blob(196, 292, 40, 0.24, 77, 11)} fill="#5c1848" />
            <path d={blob(286, 118, 20, 0.3, 78, 9)} fill="#5c1848" />
            <Papanas x={138} y={172} turn={18} seed={12} />
            <Papanas x={266} y={226} turn={-62} seed={57} />
            {BERRIES.filter((b) => Math.hypot(b.x - 138, b.y - 170) > 82 && Math.hypot(b.x - 264, b.y - 226) > 82).map((b) => (
                <g key={`${b.x}-${b.y}`} transform={`translate(${b.x} ${b.y})`}>
                    <circle r="11" cx="2" cy="4" fill="#2a0e17" opacity=".3" />
                    <circle r="11" fill="url(#berry)" />
                    <circle r="3" cx="1" cy="1" fill="#1a1e44" />
                </g>
            ))}
            {SUGAR.map((s) => <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={0.8 + s.size * 1.3} fill="#fff" opacity=".8" />)}
        </svg>
    );
}

export function Cutlery() {
    return (
        <svg viewBox="0 0 150 380" aria-hidden="true">
            <defs>
                <linearGradient id="steel" x1="0" x2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset=".45" stopColor="#d9d3d6" />
                    <stop offset="1" stopColor="#938a90" />
                </linearGradient>
                <linearGradient id="napkin" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#fbeef0" />
                    <stop offset="1" stopColor="#e2c9cf" />
                </linearGradient>
            </defs>
            <path d="M8 14L138 8L144 366L12 372Z" fill="url(#napkin)" />
            <path d="M26 13.500L30 371.500M34 13L38 371" stroke="#a3223f" strokeWidth="2.500" opacity=".75" />
            <path d="M104 9.500L109 367.500" stroke="#fff" strokeWidth="2" opacity=".8" />
            <path d="M108 9.500L113 367.500" stroke="#b99aa3" strokeWidth="1.500" opacity=".5" />
            <g transform="translate(5 7)" fill="#4a1c2a" opacity=".28">
                <path d="M50 42V92Q50 112 62 116L59 324Q59 336 66 336Q73 336 73 324L70 116Q82 112 82 92V42H77V88H72V42H67V88H60V42Z" />
            </g>
            <path d="M46 42Q46 38 49 38Q52 38 52 42V86H57V42Q57 38 60 38Q63 38 63 42V86H68V42Q68 38 71 38Q74 38 74 42V86H77V42Q77 38 80 38Q83 38 83 42V92Q83 112 70 117L73 324Q73 337 65 337Q57 337 57 324L60 117Q46 112 46 92Z" fill="url(#steel)" />
            <path d="M61.500 130L60 322" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

/** Farfuria goală, pentru listele în care nu e nimic încă. */
export function EmptyPlate() {
    return (
        <svg viewBox="0 0 400 400" aria-hidden="true">
            <Plate id="empty-plate" rim="#a3223f" />
        </svg>
    );
}
