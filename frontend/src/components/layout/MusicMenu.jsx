import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, Compass, Crown, Flame, TrendingUp } from 'lucide-react'

function rankingPath({ type, sort }) {
    const params = new URLSearchParams()
    if (type !== 'ALBUM') params.set('type', type)
    if (sort !== 'rating') params.set('sort', sort)
    const query = params.toString()
    return query ? `/rankings?${query}` : '/rankings'
}

// 연도·장르를 걸어도 같은 대상·정렬이면 같은 메뉴 항목으로 봄
const isRanking = (type, sort) => (location) => {
    if (location.pathname !== '/rankings') return false
    const params = new URLSearchParams(location.search)
    return (params.get('type') ?? 'ALBUM') === type && (params.get('sort') ?? 'rating') === sort
}

const rankingLink = (name, type, sort, icon) => ({ name, icon, to: rankingPath({ type, sort }), isCurrent: isRanking(type, sort), group: type })

// '음악' 자체가 메뉴 단추라 곡 찾기도 메뉴 항목으로. 순위 아이콘은 정렬 종류를 나타내 앨범·곡이 같은 모양을 씀
const MUSIC_MENU = [
    { name: '음악 찾기', icon: Compass, to: '/songs', isCurrent: (location) => location.pathname === '/songs', group: 'browse' },
    rankingLink('평점 높은 앨범 100', 'ALBUM', 'rating', Crown),
    rankingLink('이번 주 인기 앨범', 'ALBUM', 'week', TrendingUp),
    rankingLink('많이 평가된 앨범', 'ALBUM', 'popular', Flame),
    rankingLink('평점 높은 곡 100', 'SONG', 'rating', Crown),
    rankingLink('이번 주 인기 곡', 'SONG', 'week', TrendingUp),
    rankingLink('많이 평가된 곡', 'SONG', 'popular', Flame),
]

const OPEN_DELAY = 120
// 단추에서 패널로 비스듬히 내려가는 동안 닫히지 않도록 여유
const CLOSE_DELAY = 200
// 닫힘 애니메이션이 끝나지 않는 환경 대비
const EXIT_FALLBACK = 250

const isMusicPath = (pathname) => pathname.startsWith('/songs') || pathname.startsWith('/rankings')

function MenuLinks({ location, linkClassName, dividerClassName = '' }) {
    return (
        <ul>
            {MUSIC_MENU.map((link, index) => {
                const current = link.isCurrent(location)
                const Icon = link.icon
                // 찾기·앨범 순위·곡 순위 묶음 경계를 선으로 구분. 앨범·곡이 같은 아이콘을 되풀이해 선 없이는 경계가 안 보임
                const groupStart = index > 0 && link.group !== MUSIC_MENU[index - 1].group
                return (
                    <li key={link.name} className={groupStart ? `relative mt-1.5 pt-1.5 before:absolute before:inset-x-0 before:top-0 before:border-t before:border-mb-border before:content-[''] ${dividerClassName}` : undefined}>
                        <Link
                            to={link.to}
                            aria-current={current ? 'page' : undefined}
                            className={`group flex h-11 items-center gap-3 rounded-md ${linkClassName} ${current ? 'font-semibold text-mb-accent-text' : 'text-mb-text'}`}
                        >
                            <Icon
                                className={`h-[18px] w-[18px] shrink-0 ${current ? '' : 'text-mb-text-2 group-hover:text-mb-text'}`}
                                strokeWidth={2}
                                aria-hidden="true"
                            />
                            {link.name}
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}

// '음악' 단추가 곡 찾기·순위 바로가기 묶음을 여닫음(APG 내비게이션 공개 패턴, menu 역할 아님).
// 마우스는 올리고 잠시 머물면 열리고, 눌러 연 메뉴는 Esc·바깥 클릭·포커스 이탈·이동으로만 닫힘
export function MusicMenu({ linkClassName }) {
    const location = useLocation()
    const idBase = useId()
    const panelId = `${idBase}-panel`
    // 연 이동(location.key)과 여는 방식을 함께 저장해 다른 화면으로 옮기면 저절로 닫힌 상태
    const [menu, setMenu] = useState(null)
    const [closingKey, setClosingKey] = useState(null)
    const timerRef = useRef(null)
    const wrapperRef = useRef(null)
    const buttonRef = useRef(null)

    const open = menu?.key === location.key
    const closing = !open && closingKey === location.key

    const clearTimer = () => clearTimeout(timerRef.current)

    const close = () => {
        clearTimer()
        if (!open) return
        setMenu(null)
        setClosingKey(location.key)
    }

    const openVia = (via) => {
        clearTimer()
        setClosingKey(null)
        setMenu({ key: location.key, via })
    }

    useEffect(() => () => clearTimeout(timerRef.current), [])

    useEffect(() => {
        if (!closing) return undefined
        const timer = setTimeout(() => setClosingKey(null), EXIT_FALLBACK)
        return () => clearTimeout(timer)
    }, [closing])

    useEffect(() => {
        if (!open) return undefined
        const onKeyDown = (event) => {
            if (event.key !== 'Escape') return
            close()
            buttonRef.current?.focus()
        }
        const onPointerDown = (event) => {
            if (!wrapperRef.current?.contains(event.target)) close()
        }
        document.addEventListener('keydown', onKeyDown)
        document.addEventListener('pointerdown', onPointerDown)
        return () => {
            document.removeEventListener('keydown', onKeyDown)
            document.removeEventListener('pointerdown', onPointerDown)
        }
    })

    const handlePointerEnter = (event) => {
        if (event.pointerType !== 'mouse') return
        clearTimer()
        if (!open) timerRef.current = setTimeout(() => openVia('hover'), OPEN_DELAY)
    }

    const handlePointerLeave = (event) => {
        if (event.pointerType !== 'mouse') return
        clearTimer()
        if (open && menu.via === 'hover') timerRef.current = setTimeout(close, CLOSE_DELAY)
    }

    // 올려서 열린 뒤 누르면 닫지 않고 붙잡아 둠. 바로 닫히면 연 직후 누른 사람에게 메뉴가 사라져 보임
    const handleClick = () => {
        if (!open) openVia('click')
        else if (menu.via === 'hover') setMenu({ ...menu, via: 'click' })
        else close()
    }

    const handleButtonKeyDown = (event) => {
        if (event.key !== 'ArrowDown' || !open) return
        event.preventDefault()
        wrapperRef.current?.querySelector(`#${CSS.escape(panelId)} a`)?.focus()
    }

    return (
        <div
            ref={wrapperRef}
            className="relative flex items-center"
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            onBlur={(event) => { if (!wrapperRef.current?.contains(event.relatedTarget)) close() }}
        >
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={handleClick}
                onKeyDown={handleButtonKeyDown}
                className={`flex h-11 items-center gap-1 rounded-sm ${linkClassName(open || isMusicPath(location.pathname))}`}
            >
                음악
                <ChevronDown className="mb-chevron-flip h-4 w-4" data-flipped={open ? '' : undefined} aria-hidden="true" />
            </button>

            {(open || closing) && (
                // 위쪽 8px 여백도 패널의 일부라 단추에서 내려가는 동안 마우스가 메뉴 밖으로 나가지 않음. 항목 아이콘이 '음악' 글자 왼쪽 끝에 맞도록 패널 안쪽 여백만큼 왼쪽으로
                <div className="absolute -left-[18px] top-full z-10 w-60 pt-2">
                    <div
                        id={panelId}
                        data-state={open ? 'open' : 'closed'}
                        onAnimationEnd={(event) => { if (!open && event.target === event.currentTarget) setClosingKey(null) }}
                        className="mb-menu-pop rounded-lg border border-mb-border bg-mb-surface p-1.5 data-[state=closed]:pointer-events-none"
                    >
                        <MenuLinks
                            location={location}
                            linkClassName="px-3 text-[15px] hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

// 모바일 시트에서는 접지 않고 '음악' 제목 아래에 늘 펼쳐 둠
export function MusicSheetLinks({ linkClassName }) {
    const location = useLocation()
    const titleId = useId()
    return (
        <>
            <p id={titleId} className={`flex h-12 items-center ${linkClassName(isMusicPath(location.pathname))}`}>
                음악
            </p>
            <div role="group" aria-labelledby={titleId} className="mb-1">
                {/* 시트 아래쪽 구역 구분선과 헷갈리지 않도록 항목 들여쓰기부터 선 시작 */}
                <MenuLinks location={location} linkClassName="px-3 text-[15px]" dividerClassName="before:left-3" />
            </div>
        </>
    )
}
