import { motion as Motion } from 'framer-motion'
import { ArrowRight, Heart, LoaderCircle, Star } from 'lucide-react'

const defaultArtwork =
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=800&auto=format&fit=crop'

export default function SongActivityList({
    items,
    emptyMessage,
    actionLabel,
    removingId,
    onOpen,
    onRemove,
}) {
    if (items.length === 0) {
        return <div className="border-y border-[color:var(--mmo-rule)] py-16 text-center text-[var(--mmo-muted)]">{emptyMessage}</div>
    }

    return (
        <div className="border-b border-[color:var(--mmo-rule)]">
            {items.map((song, index) => (
                <Motion.div
                    key={song.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.035 }}
                    className="grid gap-5 border-t border-[color:var(--mmo-rule)] py-6 lg:grid-cols-[88px_minmax(0,1fr)_150px]"
                >
                    <button type="button" onClick={() => onOpen(song)} className="text-left">
                        <img
                            src={song.imageUrl || defaultArtwork}
                            alt={song.title}
                            className="h-[88px] w-[88px] object-cover transition-transform duration-300 hover:scale-[1.03]"
                        />
                    </button>

                    <button type="button" onClick={() => onOpen(song)} className="group min-w-0 text-left">
                        <div className="text-[11px] uppercase tracking-[0.28em] text-[var(--mmo-muted)]">
                            {song.genre || 'Music'} · {song.releaseYear || '연도 미상'}
                        </div>
                        <h3 className="font-display mt-2 truncate text-[1.9rem] leading-[1.06] tracking-[-0.045em] text-[var(--mmo-ink)]">
                            {song.title}
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-[var(--mmo-muted)]">
                            {song.artist} · {song.album || '앨범 정보 없음'}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[var(--mmo-muted)]">
                            <span className="inline-flex items-center gap-1.5">
                                <Star className="h-4 w-4 fill-current text-[var(--mmo-accent)]" />
                                {Number(song.averageRating || 0).toFixed(1)}
                            </span>
                            <span>리뷰 {song.reviewCount || 0}</span>
                            <span className="inline-flex items-center gap-1.5">
                                <Heart className="h-4 w-4" />
                                {song.likeCount || 0}
                            </span>
                        </div>
                    </button>

                    <div className="flex items-start gap-5 lg:flex-col lg:items-end">
                        <button
                            type="button"
                            onClick={() => onOpen(song)}
                            className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)] transition-colors hover:text-[var(--mmo-ink)]"
                        >
                            곡 보기
                            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </button>
                        <button
                            type="button"
                            onClick={() => onRemove(song)}
                            disabled={removingId === song.id}
                            className="inline-flex items-center gap-2 border-b border-[color:var(--mmo-rule)] pb-1 text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)] transition-colors hover:border-[var(--mmo-accent)] hover:text-[var(--mmo-accent)] disabled:opacity-50"
                        >
                            {removingId === song.id && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                            {actionLabel}
                        </button>
                    </div>
                </Motion.div>
            ))}
        </div>
    )
}
