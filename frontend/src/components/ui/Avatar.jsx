export default function Avatar({ name = '', size = 40, className = '' }) {
    const initial = (Array.from(name.trim())[0] || '?').toUpperCase()
    return (
        <span
            aria-hidden="true"
            style={{ width: size, height: size, fontSize: Math.max(12, size * 0.4) }}
            className={`inline-flex shrink-0 items-center justify-center rounded-full bg-mb-border font-semibold text-mb-text ${className}`}
        >
            {initial}
        </span>
    )
}
