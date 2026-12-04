import { Link } from 'react-router-dom'
import { FileText, ListMusic, MessageSquareText } from 'lucide-react'
import { useCursorList } from '../../hooks/useCursorList'
import { Button, CoverArt, EmptyState, ErrorNotice, RatingStars, SectionHeader, Skeleton, SubjectArt } from '../ui'
import { formatRating } from '../../utils/rating'
import { reviewSubject } from '../../utils/reviewSubject'
import { PROFILE_TILE_GRID } from '../profile/profileLayout'

const PAGE_SIZE = 12
// 최애와 같은 격자. 한 번에 불러오는 12개가 4열 3줄로 딱 떨어짐
const GRID = PROFILE_TILE_GRID

// 곡은 "제목, 아티스트", 앨범·아티스트는 종류를 앞에 붙여 읽음
function subjectLabel(subject) {
    if (subject.kind === 'ALBUM') return `앨범 ${subject.title}`
    if (subject.kind === 'ARTIST') return `아티스트 ${subject.title}`
    return `${subject.title ?? '곡'}${subject.sub ? `, ${subject.sub}` : ''}`
}

function ActivityTile({ item }) {
    const isReview = item.type === 'REVIEW'
    const isList = item.type === 'LIST'
    const detail = isReview ? item.review : isList ? item.list : item.post
    if (!detail) return null
    const subject = isReview ? reviewSubject(detail) : null
    const song = detail.song
    const to = isReview ? `/reviews/${detail.id}` : isList ? `/lists/${detail.id}` : `/board/${detail.id}`
    const title = isReview ? subject.title : detail.title
    const sub = isReview
        ? subject.sub
        : isList
            ? `항목 ${detail.itemCount}개`
            : song ? `${song.title} · ${song.artist}` : ''
    const cover = isReview ? subject.cover : isList ? detail.previewImages?.[0] : song?.imageUrl
    const label = isReview
        ? `${subjectLabel(subject)}, ${formatRating(detail.rating)}점 평가${detail.comment?.trim() ? ', 리뷰 있음' : ''}`
        : isList
            ? `리스트 ${detail.title}, 항목 ${detail.itemCount}개`
            : `글 ${detail.title}`

    return (
        <li className="min-w-0">
            <Link to={to} aria-label={label} title={title} className="block rounded">
                {isReview
                    ? <SubjectArt shape={subject.imageShape} name={subject.title} src={cover?.replace('100x100', '300x300')} photo={subject.photo} className="w-full" />
                    : <CoverArt src={cover?.replace('100x100', '300x300')} alt="" className="w-full" />}
                <span className="mt-1.5 block truncate text-sm font-semibold leading-snug text-mb-text" aria-hidden="true">{title}</span>
                {sub && <span className="block truncate text-sm leading-snug text-mb-text-2" aria-hidden="true">{sub}</span>}
                <span className="mt-1.5 flex h-5 items-center justify-between gap-1 text-mb-text-2" aria-hidden="true">
                    {isReview ? (
                        <>
                            <RatingStars value={detail.rating} size="sm" />
                            {detail.comment?.trim() && <MessageSquareText className="h-4 w-4 shrink-0" />}
                        </>
                    ) : isList ? (
                        <span className="inline-flex items-center gap-1 text-sm"><ListMusic className="h-4 w-4" />리스트</span>
                    ) : (
                        <span className="inline-flex items-center gap-1 text-sm"><FileText className="h-4 w-4" />글</span>
                    )}
                </span>
            </Link>
        </li>
    )
}

// 프로필의 최근 활동. 활동은 표지·제목·아티스트와 별점으로 줄여 보이고, 리뷰 본문이 있으면 말풍선 아이콘 표시
export default function RecentActivity({ userId }) {
    const list = useCursorList(`/api/users/${userId}/activities`, PAGE_SIZE)

    return (
        <section className="mt-6" aria-busy={list.state === 'loading'}>
            <SectionHeader title="최근 활동" />
            {list.state === 'loading' && (
                <div className={GRID}>
                    {Array.from({ length: 4 }, (_, i) => (
                        <Skeleton key={i} height="auto" borderRadius={4} style={{ aspectRatio: '1 / 1' }} />
                    ))}
                </div>
            )}
            {list.state === 'error' && (
                <div className="flex items-center gap-2">
                    <ErrorNotice>최근 활동을 불러오지 못했습니다.</ErrorNotice>
                    <Button variant="ghost" className="h-11 px-3" onClick={list.retry}>다시 시도</Button>
                </div>
            )}
            {list.state === 'ready' && list.items.length === 0 && (
                <EmptyState title="아직 활동이 없습니다" description="리뷰나 글, 리스트를 남기면 여기에 쌓입니다." />
            )}
            {list.state === 'ready' && list.items.length > 0 && (
                <ul className={GRID}>
                    {list.items.map((item) => <ActivityTile key={item.activityId} item={item} />)}
                </ul>
            )}
            {list.moreError && <ErrorNotice className="mt-3">더 불러오지 못했습니다. 다시 시도해 주세요.</ErrorNotice>}
            {list.hasMore && (
                <div className="mt-4 flex justify-center">
                    <Button variant="secondary" loading={list.loadingMore} onClick={list.loadMore}>더 보기</Button>
                </div>
            )}
        </section>
    )
}
