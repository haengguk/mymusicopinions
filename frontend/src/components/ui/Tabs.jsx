import { useLayoutEffect, useRef } from 'react'
import { tabId } from './tabIds'

// variant "underline": 상세 화면 탭, "segment": 정렬·카테고리 같은 묶음 선택
export default function Tabs({ items, value, onChange, variant = 'underline', label, idBase, className = '' }) {
    const refs = useRef([])
    const listRef = useRef(null)
    const indicatorRef = useRef(null)
    const measuredRef = useRef(false)
    const underline = variant !== 'segment'
    const activeIndex = items.findIndex((item) => item.key === value)

    // 활성 탭 밑줄은 하나의 요소를 transform으로 옮긴다. 첫 배치와 창 크기 변경에는 전환을 끈다.
    useLayoutEffect(() => {
        const indicator = indicatorRef.current
        const list = listRef.current
        if (!underline || !indicator || !list) return undefined

        const place = (animate) => {
            const tab = refs.current[activeIndex]
            if (!tab) {
                indicator.style.opacity = '0'
                return
            }
            indicator.style.transition = animate ? '' : 'none'
            indicator.style.opacity = '1'
            indicator.style.width = `${tab.offsetWidth}px`
            indicator.style.transform = `translateX(${tab.offsetLeft}px)`
        }

        place(measuredRef.current)
        measuredRef.current = true
        const observer = new ResizeObserver(() => place(false))
        observer.observe(list)
        return () => observer.disconnect()
    }, [activeIndex, underline, items])

    const handleKeyDown = (event, index) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        let next
        if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = items.length - 1
        else next = (index + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length
        onChange(items[next].key)
        refs.current[next]?.focus()
    }

    const wrapper = variant === 'segment'
        ? 'inline-flex gap-1 rounded-lg bg-mb-surface-2 p-1'
        : 'relative flex overflow-x-auto border-b border-mb-border'

    return (
        <div ref={listRef} role="tablist" aria-label={label} className={`${wrapper} ${className}`}>
            {items.map((item, index) => {
                const active = item.key === value
                const style = variant === 'segment'
                    ? `relative rounded-md px-4 py-1.5 text-sm font-semibold before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] ${active ? 'bg-mb-surface text-mb-text' : 'text-mb-text-2 hover:text-mb-text'}`
                    : `shrink-0 px-4 py-3 text-[15px] font-semibold ${active ? 'text-mb-accent-text' : 'text-mb-text-2 hover:text-mb-text'}`
                return (
                    <button
                        key={item.key}
                        ref={(node) => { refs.current[index] = node }}
                        type="button"
                        role="tab"
                        id={idBase ? tabId(idBase, item.key) : undefined}
                        aria-controls={idBase ? `${idBase}-panel` : undefined}
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onChange(item.key)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={`transition-colors focus-visible:outline-offset-[-2px] ${style}`}
                    >
                        {item.label}
                    </button>
                )
            })}
            {underline && (
                <span
                    ref={indicatorRef}
                    aria-hidden="true"
                    className="mb-tab-indicator pointer-events-none absolute bottom-0 left-0 h-[3px] bg-mb-accent opacity-0"
                />
            )}
        </div>
    )
}
