// 글자색은 배경 대비 4.5:1 이상 유지
const PALETTE = [
    ['#dbeafe', '#1e40af'],
    ['#ede9fe', '#5b21b6'],
    ['#fce7f3', '#9d174d'],
    ['#ffedd5', '#9a3412'],
    ['#fef3c7', '#92400e'],
    ['#dcfce7', '#166534'],
    ['#ccfbf1', '#115e59'],
    ['#cffafe', '#155e75'],
    ['#ffe4e6', '#9f1239'],
    ['#e0e7ff', '#3730a3'],
]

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
