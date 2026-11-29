import { useId } from 'react'
import { Star } from 'lucide-react'

export default function RatingInput({ value = 0, onChange, className = '' }) {
    const name = useId()
    return (
        <div role="radiogroup" aria-label="평점" className={`inline-flex gap-1 ${className}`}>
            {[1, 2, 3, 4, 5].map((n) => (
                <label
                    key={n}
                    className="cursor-pointer rounded has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mb-accent"
                >
                    <input
                        type="radio"
                        name={name}
                        value={n}
                        checked={value === n}
                        onChange={() => onChange(n)}
                        className="sr-only"
                        aria-label={`${n}점`}
                    />
                    <Star
                        aria-hidden="true"
                        className={`h-8 w-8 ${n <= value ? 'fill-mb-star text-mb-star' : 'fill-transparent text-mb-text-2'}`}
                    />
                </label>
            ))}
        </div>
    )
}
