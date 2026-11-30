import { Star } from 'lucide-react'

const SIZES = { sm: 'h-4 w-4', md: 'h-5 w-5' }

export default function RatingStars({ value = 0, size = 'md', className = '' }) {
    const rounded = Math.round(value)
    return (
        <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`5점 만점에 ${rounded}점`}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Star
                    key={n}
                    aria-hidden="true"
                    className={`${SIZES[size]} ${n <= rounded ? 'fill-mb-star text-mb-star-edge' : 'fill-mb-border text-mb-border'}`}
                />
            ))}
        </span>
    )
}
