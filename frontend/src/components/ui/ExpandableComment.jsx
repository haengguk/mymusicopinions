import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

const CLAMP_LINES = 6

// 긴 본문은 여섯 줄까지만 보이고, 더 보기로 높이가 스프링으로 펼쳐진다.
// 접을 때는 글이 그대로인 채 높이만 줄고, 끝나면 말줄임이 돌아온다.
export default function ExpandableComment({ text }) {
    const [expanded, setExpanded] = useState(false)
    const [clamped, setClamped] = useState(true)
    const [overflowing, setOverflowing] = useState(false)
    const ref = useRef(null)
    const cleanupRef = useRef(null)

    useLayoutEffect(() => {
        const node = ref.current
        if (!node || !clamped) return undefined
        const check = () => setOverflowing(node.scrollHeight > node.clientHeight + 1)
        check()
        const observer = new ResizeObserver(check)
        observer.observe(node)
        return () => observer.disconnect()
    }, [clamped, text])

    useLayoutEffect(() => () => cleanupRef.current?.(), [])

    const glide = (from, to, onDone, easing = 'var(--mb-spring-settle)', duration = 'var(--mb-spring-settle-time)') => {
        const node = ref.current
        node.style.transition = 'none'
        node.style.overflow = 'hidden'
        node.style.height = `${from}px`
        void node.offsetHeight
        node.style.transition = `height ${duration} ${easing}`
        node.style.height = `${to}px`
        const finish = () => {
            cleanupRef.current = null
            node.removeEventListener('transitionend', handleEnd)
            clearTimeout(timer)
            node.style.transition = ''
            node.style.overflow = ''
            node.style.height = ''
            onDone?.()
        }
        const handleEnd = (event) => {
            if (event.target === node && event.propertyName === 'height') finish()
        }
        node.addEventListener('transitionend', handleEnd)
        const timer = setTimeout(finish, 1200)
        cleanupRef.current = finish
    }

    const toggle = () => {
        const node = ref.current
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const from = node.getBoundingClientRect().height
        // 진행 중이던 전환은 현재 높이에서 끊고 이어 간다.
        cleanupRef.current?.()

        if (!expanded) {
            flushSync(() => { setExpanded(true); setClamped(false) })
            if (reduce) return
            glide(from, node.scrollHeight)
            return
        }

        setExpanded(false)
        if (reduce) {
            setClamped(true)
            return
        }
        const lineHeight = parseFloat(getComputedStyle(node).lineHeight)
        // 접을 때는 넘침 없는 곡선으로 줄여 여섯째 줄이 잘리지 않게 한다
        glide(from, Math.min(from, lineHeight * CLAMP_LINES), () => setClamped(true), 'var(--mb-ease-standard)', 'var(--mb-dur-5)')
    }

    return (
        <>
            <p
                ref={ref}
                className={`mt-2 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-mb-text [overflow-wrap:break-word] ${clamped ? 'line-clamp-6' : ''}`}
            >
                {text}
            </p>
            {(expanded || overflowing) && (
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={toggle}
                    className="relative mt-1 rounded text-sm font-semibold text-mb-accent-text before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] hover:underline"
                >
                    {expanded ? '접기' : '더 보기'}
                </button>
            )}
        </>
    )
}
