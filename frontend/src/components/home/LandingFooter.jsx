import { Link } from 'react-router-dom'
import { SITE_FULL_NAME, SITE_NAME } from '../../brand'

const LINKS = [
    { name: '음악', to: '/songs' },
    { name: '커뮤니티', to: '/board' },
    { name: '로그인', to: '/login' },
]

export default function LandingFooter() {
    return (
        <footer className="border-t border-mb-border">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-8 text-sm text-mb-text-2 md:flex-row md:items-start md:justify-between md:px-6">
                <div>
                    <p className="text-base font-extrabold text-mb-text">{SITE_NAME}</p>
                    <p className="mt-1">곡 정보: iTunes Search API</p>
                    <p>&copy; 2026 {SITE_FULL_NAME}</p>
                </div>
                <nav aria-label="바로가기">
                    <ul className="flex gap-x-2">
                        {LINKS.map((link) => (
                            <li key={link.to}>
                                <Link to={link.to} className="inline-flex h-11 items-center rounded px-2 font-semibold hover:text-mb-text">
                                    {link.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </footer>
    )
}
