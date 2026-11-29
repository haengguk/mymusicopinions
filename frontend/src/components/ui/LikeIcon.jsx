import { useState } from 'react'

const BURST_DOTS = [0, 60, 120, 180, 240, 300]

// 꺼짐 → 켜짐으로 바뀔 때만 팝과 버스트를 재생한다. 처음부터 켜져 있으면 움직이지 않는다.
export default function LikeIcon({ icon, liked, hideWhenOff = false, className = '' }) {
    const [previous, setPrevious] = useState(Boolean(liked))
    const [burst, setBurst] = useState(0)
    const Glyph = icon
    const on = Boolean(liked)
    if (previous !== on) {
        setPrevious(on)
        if (on) setBurst((count) => count + 1)
    }

    if (hideWhenOff && !on) return null
    return (
        <span className="relative inline-flex">
            <Glyph
                aria-hidden="true"
                className={`${className} ${on ? 'fill-current' : ''} ${on && burst > 0 ? 'mb-pop' : ''}`}
            />
            {on && burst > 0 && (
                <span key={burst} className="mb-burst" aria-hidden="true">
                    {BURST_DOTS.map((angle) => <i key={angle} style={{ '--angle': `${angle}deg` }} />)}
                </span>
            )}
        </span>
    )
}
