import { useId, useRef } from 'react'
import { MotionConfig, motion as Motion } from 'motion/react'
import { SPRING_SETTLE } from '../../utils/motion'

// 화면을 바꾸지 않고 지금 목록을 다르게 보는 선택(정렬 등). 화면 전환인 탭과 구분해 radiogroup
// 흰 면 하나가 고른 칸으로 미끄러져 내려앉음. 동작 줄이기면 이동 없이 바로 자리
export default function SegmentedControl({ label, items, value, onChange, className = '' }) {
    const layoutId = useId()
    const refs = useRef([])

    const handleKeyDown = (event, index) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
        if (!step) return
        event.preventDefault()
        const next = (index + step + items.length) % items.length
        onChange(items[next].key)
        refs.current[next]?.focus()
    }

    return (
        <MotionConfig reducedMotion="user">
            <div role="radiogroup" aria-label={label} className={`flex gap-1 rounded-lg bg-mb-surface-2 p-1 ${className}`}>
                {items.map((item, index) => {
                    const active = item.key === value
                    return (
                        <button
                            key={item.key}
                            ref={(node) => { refs.current[index] = node }}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            tabIndex={active ? 0 : -1}
                            onClick={() => onChange(item.key)}
                            onKeyDown={(event) => handleKeyDown(event, index)}
                            className={`relative flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-offset-[-2px] before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] ${active ? 'text-mb-text' : 'text-mb-text-2 hover:text-mb-text'}`}
                        >
                            {active && (
                                <Motion.span
                                    layoutId={layoutId}
                                    aria-hidden="true"
                                    className="absolute inset-0 rounded-md bg-mb-surface"
                                    transition={SPRING_SETTLE}
                                />
                            )}
                            <span className="relative">{item.label}</span>
                        </button>
                    )
                })}
            </div>
        </MotionConfig>
    )
}
