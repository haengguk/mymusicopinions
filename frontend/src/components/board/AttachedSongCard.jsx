import { Music } from 'lucide-react'
import { CoverArt } from '../ui'

// 글에 첨부한 곡 카드. 목록 행과 글쓰기 화면이 같은 모양을 쓰도록 공유. action은 오른쪽 끝 단추 자리
export default function AttachedSongCard({ title, artist, imageUrl, action, className = '' }) {
    return (
        <div className={`relative flex max-w-md items-center gap-3 overflow-hidden rounded-lg border border-mb-border bg-mb-surface-2 p-2 ${action ? 'pr-1' : 'pr-4'} ${className}`}>
            {imageUrl && (
                <img
                    src={imageUrl}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-15 blur-2xl saturate-150"
                />
            )}
            <CoverArt src={imageUrl} alt="" size={56} className="relative" />
            <div className="relative min-w-0 flex-1">
                <p className="inline-flex items-center gap-1 text-xs font-semibold text-mb-accent-text">
                    <Music className="h-3 w-3" aria-hidden="true" />
                    첨부한 곡
                </p>
                <p className="truncate text-sm font-semibold text-mb-text">{title}</p>
                {artist && <p className="truncate text-sm text-mb-text-2">{artist}</p>}
            </div>
            {action && <div className="relative shrink-0">{action}</div>}
        </div>
    )
}
