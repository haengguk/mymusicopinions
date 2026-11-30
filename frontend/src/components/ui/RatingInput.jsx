import { useId, useState } from 'react'
import { Star } from 'lucide-react'
import RollingNumber from './RollingNumber'

const FILL_STEP_MS = 25

// showScore: 별 아래에 점수 문구를 두고 값이 바뀔 때 숫자 드럼으로 굴린다
export default function RatingInput({ value = 0, onChange, size = 32, disabled = false, label = '평점', showScore = false, className = '' }) {
    const name = useId()
    const [hovered, setHovered] = useState(0)
    const [popped, setPopped] = useState({ n: 0, tick: 0 })
    const shown = hovered || value

    const select = (n) => {
        if (disabled) return
        setPopped((prev) => ({ n, tick: prev.tick + 1 }))
        onChange(n)
    }

    const group = (
        <div
            role="radiogroup"
            aria-label={label}
            aria-busy={disabled || undefined}
            onPointerLeave={() => setHovered(0)}
            className={`inline-flex gap-1 ${showScore ? 'self-start' : className}`}
        >
            {[1, 2, 3, 4, 5].map((n) => (
                <label
                    key={n}
                    onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(n) }}
                    className={`${disabled ? 'cursor-wait' : 'cursor-pointer'} rounded has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mb-accent`}
                >
                    <input
                        type="radio"
                        name={name}
                        value={n}
                        checked={value === n}
                        onChange={() => select(n)}
                        className="sr-only"
                        aria-label={`${n}점`}
                    />
                    <Star
                        key={popped.n === n ? popped.tick : 'idle'}
                        aria-hidden="true"
                        style={{ width: size, height: size, transitionDelay: n <= shown ? `${(n - 1) * FILL_STEP_MS}ms` : '0ms' }}
                        className={`transition-colors duration-100 ${popped.n === n && popped.tick > 0 ? 'mb-star-pop' : ''} ${n <= shown ? 'fill-mb-star text-mb-star-edge' : 'fill-transparent text-mb-text-2'}`}
                    />
                </label>
            ))}
        </div>
    )

    if (!showScore) return group

    return (
        <div className={`inline-flex flex-col ${className}`}>
            {group}
            <p aria-hidden="true" className="mt-1 h-5 text-sm text-mb-text-2">
                {shown > 0 && <span className="mb-fade-in inline-block"><RollingNumber value={shown} />점</span>}
            </p>
        </div>
    )
}
