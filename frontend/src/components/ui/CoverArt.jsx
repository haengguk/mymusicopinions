import { useState } from 'react'
import { Music } from 'lucide-react'

export default function CoverArt({ src, alt = '', size, className = '' }) {
    const [failedSrc, setFailedSrc] = useState(null)
    const style = size ? { width: size, height: size } : undefined
    if (!src || failedSrc === src) {
        const decorative = alt === ''
        return (
            <div
                {...(decorative ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': alt })}
                style={style}
                className={`flex aspect-square shrink-0 items-center justify-center rounded bg-mb-surface-2 text-mb-text-2 ${className}`}
            >
                <Music className="h-1/3 w-1/3" aria-hidden="true" />
            </div>
        )
    }
    return (
        <img
            src={src}
            alt={alt}
            style={style}
            loading="lazy"
            onError={() => setFailedSrc(src)}
            className={`aspect-square shrink-0 rounded bg-mb-surface-2 object-cover ${className}`}
        />
    )
}
