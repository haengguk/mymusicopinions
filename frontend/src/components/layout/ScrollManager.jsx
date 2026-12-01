import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { persistScroll, readScroll, rememberScroll } from '../../utils/scrollPositions'

const RESTORE_LIMIT_MS = 2500
const PERSIST_DELAY_MS = 250
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown']

// 목표 위치까지 내려갈 수 있을 만큼 화면이 자라는 동안 따라 내려감. 사용자가 직접 스크롤하면 중단
function restoreScroll(y) {
    const reach = () => {
        const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0)
        window.scrollTo(0, Math.min(y, max))
        return max >= y
    }
    if (reach()) return undefined

    const stop = () => {
        observer.disconnect()
        window.clearTimeout(timer)
        USER_SCROLL_EVENTS.forEach((type) => window.removeEventListener(type, stop))
    }
    const observer = new ResizeObserver(() => {
        if (reach()) stop()
    })
    observer.observe(document.body)
    USER_SCROLL_EVENTS.forEach((type) => window.addEventListener(type, stop, { passive: true }))
    const timer = window.setTimeout(stop, RESTORE_LIMIT_MS)
    return stop
}

// 새 화면은 맨 위에서 시작, 뒤로·앞으로 가기는 그 기록에서 보던 위치로 복원.
// 브라우저 기본 복원은 데이터가 그려지기 전에 끝나 위치가 어긋나므로 직접 관리.
// 같은 경로의 주소 조각·쿼리만 바뀌는 이동(탭 전환 등)은 위치 유지
export default function ScrollManager() {
    const { key, pathname } = useLocation()
    const navigationType = useNavigationType()
    const lastRef = useRef({ key: null, pathname, action: 'none' })

    useLayoutEffect(() => {
        if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    }, [])

    // 개발 모드의 효과 이중 실행에도 같은 동작을 다시 하도록 기록마다 정한 동작 보관
    useLayoutEffect(() => {
        const last = lastRef.current
        if (last.key !== key) {
            let action = 'none'
            if (navigationType === 'POP') {
                if (last.key !== null || readScroll(key) !== undefined) action = 'restore'
            } else if (pathname !== last.pathname) {
                action = 'top'
            }
            lastRef.current = { key, pathname, action }
        }
        const { action } = lastRef.current
        if (action === 'top') window.scrollTo(0, 0)
        if (action === 'restore') return restoreScroll(readScroll(key) ?? 0)
        return undefined
    }, [key, pathname, navigationType])

    // 스크롤 직후 바로 이동해도 놓치지 않도록 메모리에는 즉시 기록, 세션 저장소에는 모아서 기록
    useEffect(() => {
        let persistTimer = 0
        const onScroll = () => {
            rememberScroll(lastRef.current.key, Math.round(window.scrollY))
            window.clearTimeout(persistTimer)
            persistTimer = window.setTimeout(persistScroll, PERSIST_DELAY_MS)
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('pagehide', persistScroll)
        return () => {
            window.clearTimeout(persistTimer)
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('pagehide', persistScroll)
        }
    }, [])

    return null
}
