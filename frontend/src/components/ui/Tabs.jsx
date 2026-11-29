import { useRef } from 'react'
import { tabId } from './tabIds'

// variant "underline": 상세 화면 탭, "segment": 정렬·카테고리 같은 묶음 선택
export default function Tabs({ items, value, onChange, variant = 'underline', label, idBase, className = '' }) {
    const refs = useRef([])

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
        : 'flex overflow-x-auto border-b border-mb-border'

    return (
        <div role="tablist" aria-label={label} className={`${wrapper} ${className}`}>
            {items.map((item, index) => {
                const active = item.key === value
                const style = variant === 'segment'
                    ? `rounded-md px-4 py-1.5 text-sm font-semibold ${active ? 'bg-mb-surface text-mb-text' : 'text-mb-text-2 hover:text-mb-text'}`
                    : `shrink-0 border-b-[3px] px-4 py-3 text-[15px] font-semibold ${active ? 'border-mb-accent text-mb-accent-text' : 'border-transparent text-mb-text-2 hover:text-mb-text'}`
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
        </div>
    )
}
