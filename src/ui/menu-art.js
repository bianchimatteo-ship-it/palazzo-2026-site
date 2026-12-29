// The palazzo facade of the main menu: the one illustration the first screen needs, kept apart so that the rest of the scenes (illustrations.js) are fetched only when a page asks for them.
export const PALAZZO = `<path class="ill-ground" d="M0 150h320"/>
    <path class="ill-soft" d="M40 150V96h240v54"/>
    <path d="M30 96h260M36 88h248M160 34 44 84h232z"/>
    <path class="ill-accent-fill" d="M160 44 72 82h176z"/>
    <path d="M56 96v50M80 96v50M104 96v50M128 96v50M192 96v50M216 96v50M240 96v50M264 96v50"/>
    <path d="M144 150v-34a16 16 0 0 1 32 0v34"/>
    <path d="M24 146h272M18 150h284"/>
    <path d="M160 34V8"/><path class="ill-accent-fill" d="M160 8h26l-6 7 6 7h-26z"/>
    <circle class="ill-accent" cx="160" cy="64" r="7"/>`;
export const menuArt = (className = '') => `<svg class="illustration ${className}" viewBox="0 0 320 160" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PALAZZO}</svg>`;
