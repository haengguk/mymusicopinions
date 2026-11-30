import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, Search, User, X } from 'lucide-react'
import { SITE_NAME } from '../../brand'
import { useAuth } from '../../context/authState'
import { Avatar, Button } from '../ui'

const NAV_LINKS = [
    { name: '음악', path: '/songs' },
    { name: '커뮤니티', path: '/board' },
]

const menuLinkClass = ({ isActive }) =>
    `text-[15px] ${isActive ? 'font-semibold text-mb-text' : 'font-semibold text-mb-text-2 hover:text-mb-text'}`

function SearchField({ query, onChange, onSubmit, inputRef, className = '' }) {
    return (
        <form role="search" aria-label="사이트 검색" onSubmit={onSubmit} className={`relative ${className}`}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mb-text-2" aria-hidden="true" />
            <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => onChange(event.target.value)}
                placeholder="곡, 아티스트 검색"
                aria-label="곡, 아티스트 검색"
                className="h-10 w-full rounded-lg bg-mb-bg pl-9 pr-3 text-[15px] text-mb-text placeholder:text-mb-text-2"
            />
        </form>
    )
}

export default function Navbar() {
    const { user, logout } = useAuth()
    const location = useLocation()
    const navigate = useNavigate()
    // 열린 시점의 경로를 함께 저장해 페이지를 옮기면 자동으로 닫힌 상태가 된다
    const [sheetPath, setSheetPath] = useState(null)
    const [searchPath, setSearchPath] = useState(null)
    const [userMenuPath, setUserMenuPath] = useState(null)
    const sheetOpen = sheetPath === location.pathname
    const searchOpen = searchPath === location.pathname
    const userMenuOpen = userMenuPath === location.pathname
    const setSheetOpen = (next) => setSheetPath((prev) => ((typeof next === 'function' ? next(prev === location.pathname) : next) ? location.pathname : null))
    const setSearchOpen = (next) => setSearchPath(next ? location.pathname : null)
    const setUserMenuOpen = (next) => setUserMenuPath((prev) => ((typeof next === 'function' ? next(prev === location.pathname) : next) ? location.pathname : null))
    const [query, setQuery] = useState('')
    const userMenuRef = useRef(null)
    const mobileSearchRef = useRef(null)
    const userMenuButtonRef = useRef(null)

    useEffect(() => {
        if (!userMenuOpen) return undefined
        const close = (event) => {
            if (event.type === 'keydown' && event.key !== 'Escape') return
            if (event.type === 'keydown') userMenuButtonRef.current?.focus()
            if (event.type === 'mousedown' && userMenuRef.current?.contains(event.target)) return
            setUserMenuPath(null)
        }
        document.addEventListener('mousedown', close)
        document.addEventListener('keydown', close)
        return () => {
            document.removeEventListener('mousedown', close)
            document.removeEventListener('keydown', close)
        }
    }, [userMenuOpen])

    useEffect(() => {
        if (searchOpen) mobileSearchRef.current?.focus()
    }, [searchOpen])

    const submitSearch = (event) => {
        event.preventDefault()
        const trimmed = query.trim()
        if (!trimmed) return
        navigate(`/songs?q=${encodeURIComponent(trimmed)}&type=song`)
        setSearchOpen(false)
    }

    const handleLogout = () => {
        setUserMenuOpen(false)
        setSheetOpen(false)
        logout()
    }

    return (
        <header className="sticky top-0 z-50 border-b border-mb-border bg-mb-surface">
            <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-4 md:px-6">
                {searchOpen ? (
                    <div className="flex flex-1 items-center gap-2 md:hidden">
                        <SearchField query={query} onChange={setQuery} onSubmit={submitSearch} inputRef={mobileSearchRef} className="flex-1" />
                        <button
                            type="button"
                            onClick={() => setSearchOpen(false)}
                            aria-label="검색 닫기"
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-mb-text-2 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>
                ) : null}
                <Link to="/" className={`text-xl font-extrabold text-mb-text md:mr-2 ${searchOpen ? 'max-md:hidden' : ''}`} aria-label={`${SITE_NAME} 홈`}>
                    {SITE_NAME}
                </Link>

                <SearchField query={query} onChange={setQuery} onSubmit={submitSearch} className="hidden w-[280px] md:block" />

                <nav aria-label="주요 메뉴" className="hidden items-center gap-6 md:flex">
                    {NAV_LINKS.map((link) => (
                        <NavLink key={link.path} to={link.path} className={menuLinkClass}>
                            {link.name}
                        </NavLink>
                    ))}
                </nav>

                <div className="ml-auto hidden items-center gap-2 md:flex">
                    {user ? (
                        <div
                            ref={userMenuRef}
                            className="relative"
                            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setUserMenuPath(null) }}
                        >
                            <button
                                ref={userMenuButtonRef}
                                type="button"
                                onClick={() => setUserMenuOpen((open) => !open)}
                                aria-expanded={userMenuOpen}
                                aria-controls="user-menu"
                                className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-3 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                            >
                                <Avatar name={user.username} size={32} />
                                <span className="text-[15px] font-semibold text-mb-text">{user.username}</span>
                            </button>
                            {userMenuOpen && (
                                <div id="user-menu" className="absolute right-0 top-full mt-2 w-44 overflow-hidden rounded-lg border border-mb-border bg-mb-surface py-1">
                                    <Link to="/profile" className="flex h-11 items-center gap-2 px-4 text-[15px] text-mb-text hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]">
                                        <User className="h-4 w-4" aria-hidden="true" /> 내 프로필
                                    </Link>
                                    <button type="button" onClick={handleLogout} className="flex h-11 w-full items-center gap-2 px-4 text-[15px] text-mb-text hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]">
                                        <LogOut className="h-4 w-4" aria-hidden="true" /> 로그아웃
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <Button variant="secondary" to="/login">로그인</Button>
                            <Button to="/signup">회원가입</Button>
                        </>
                    )}
                </div>

                {!searchOpen && (
                    <div className="ml-auto flex items-center gap-1 md:hidden">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label="검색"
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-mb-text hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                        >
                            <Search className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setSheetOpen((open) => !open)}
                            aria-label={sheetOpen ? '메뉴 닫기' : '메뉴 열기'}
                            aria-expanded={sheetOpen}
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-mb-text hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                        >
                            {sheetOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
                        </button>
                    </div>
                )}
            </div>

            {sheetOpen && (
                <nav aria-label="모바일 메뉴" className="border-t border-mb-border bg-mb-surface px-4 py-2 md:hidden">
                    {NAV_LINKS.map((link) => (
                        <NavLink key={link.path} to={link.path} className={(state) => `flex h-12 items-center ${menuLinkClass(state)}`}>
                            {link.name}
                        </NavLink>
                    ))}
                    <div className="mt-1 border-t border-mb-border pt-2">
                        {user ? (
                            <>
                                <div className="flex h-12 items-center gap-2">
                                    <Avatar name={user.username} size={32} />
                                    <span className="font-semibold text-mb-text">{user.username}</span>
                                </div>
                                <Link to="/profile" className="flex h-12 items-center text-[15px] text-mb-text">내 프로필</Link>
                                <button type="button" onClick={handleLogout} className="flex h-12 w-full items-center text-[15px] text-mb-text">로그아웃</button>
                            </>
                        ) : (
                            <div className="flex gap-2 py-2">
                                <Button variant="secondary" to="/login" className="flex-1">로그인</Button>
                                <Button to="/signup" className="flex-1">회원가입</Button>
                            </div>
                        )}
                    </div>
                </nav>
            )}
        </header>
    )
}
