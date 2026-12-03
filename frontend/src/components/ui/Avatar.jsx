// 값은 index.css의 --mb-avatar-* 토큰. 순서를 바꾸면 기존 사용자의 색이 바뀌므로 유지
const PALETTE = ['blue', 'violet', 'pink', 'orange', 'amber', 'green', 'teal', 'cyan', 'rose', 'indigo']
    .map((hue) => [`var(--mb-avatar-${hue})`, `var(--mb-avatar-${hue}-ink)`])

// 같은 이름은 어느 화면에서나 같은 색이 되도록 이름 해시로 선택
function paletteFor(name) {
    let hash = 0
    for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
    return PALETTE[hash % PALETTE.length]
}

// size가 null이면 className 너비를 따르는 정사각 원(격자 타일용)
export default function Avatar({ name = '', size = 40, className = '' }) {
    const trimmed = name.trim()
    const initial = (Array.from(trimmed)[0] || '?').toUpperCase()
    const [background, color] = trimmed ? paletteFor(trimmed) : ['var(--mb-border)', 'var(--mb-text)']
    const sized = typeof size === 'number'
    return (
        <span
            aria-hidden="true"
            style={sized ? { width: size, height: size, fontSize: Math.max(12, size * 0.4), background, color } : { background, color }}
            className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sized ? '' : 'aspect-square text-[2rem]'} ${className}`}
        >
            {initial}
        </span>
    )
}
