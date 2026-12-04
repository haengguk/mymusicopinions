import { useEffect, useRef, useState } from 'react'
import { Check, Link2, PencilLine, Play, Share2 } from 'lucide-react'
import { useAuth } from '../../context/authState'
import { usePlayer } from '../../context/playerState'
import { logError } from '../../utils/logError'
import { loadPreview, previewTargetOf } from '../../utils/reviewPreview'
import { ActionList, AppleMusicLink, ErrorNotice, IconSwap, NowPlayingBars, PreviewCredit, SwapText } from '../ui'

const COPIED_MS = 2000

// 같은 이름의 다른 아티스트와 섞이지 않고 OG 미리보기가 붙도록 주소창 값 대신 ID가 든 주소로 공유
const artistShareUrl =(artistName, artistId) =>
    `${window.location.origin}/artists/${encodeURIComponent(artistName)}${artistId ? `?id=${artistId}` : ''}`

// 대표곡 미리듣기. undefined는 조회 전, null은 미리듣기 없음
function useArtistPreview(artistName, artistId, enabled) {
    const [item, setItem] = useState(undefined)

    useEffect(() => {
        if (!enabled) return undefined
        let active = true
        loadPreview(previewTargetOf({ targetType: 'ARTIST', artistName, itunesArtistId: artistId }))
            .then((next) => { if (active) setItem(next) })
            .catch((error) => {
                logError('Failed to fetch artist preview', error)
                if (active) setItem(null)
            })
        return () => { active = false }
    }, [artistName, artistId, enabled])

    return item
}

// 아티스트 사이드 상호작용: 내 행동(리뷰) → 듣기 → 바깥으로(복사·공유), 아래에 Apple Music 배지.
// artistId: 확인된 iTunes 아티스트 ID, idSettled: 프로필 조회가 끝나 ID 확인 여부가 정해진 상태
export default function ArtistSideActions({ artistName, artistId, idSettled, reviews }) {
    const { user } = useAuth()
    const player = usePlayer()
    const preview = useArtistPreview(artistName, artistId, idSettled)
    const [copied, setCopied] = useState(false)
    const [error, setError] = useState('')
    const copiedTimerRef = useRef(null)
    useEffect(() => () => window.clearTimeout(copiedTimerRef.current), [])

    const unavailable = idSettled && !artistId
    const shareUrl = artistShareUrl(artistName, artistId)
    const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

    const previewCurrent = Boolean(preview) && player.isCurrent(preview.id)
    const previewPlaying = previewCurrent && player.playing
    const togglePreview = () => {
        if (!preview) return
        if (previewCurrent) player.toggle()
        else player.play([preview])
    }

    const copyLink = async () => {
        setError('')
        try {
            await navigator.clipboard.writeText(shareUrl)
            setCopied(true)
            window.clearTimeout(copiedTimerRef.current)
            copiedTimerRef.current = window.setTimeout(() => setCopied(false), COPIED_MS)
        } catch (copyError) {
            logError('Copy failed', copyError)
            setError('링크를 복사하지 못했습니다.')
        }
    }

    const share = async () => {
        try {
            await navigator.share({ title: artistName, url: shareUrl })
        } catch (shareError) {
            // 공유 창을 닫은 것은 실패가 아님. 그 밖의 실패는 링크 복사로 대신
            if (shareError?.name === 'AbortError') return
            logError('Share failed', shareError)
            copyLink()
        }
    }

    const writeLabel = !user ? '로그인하고 평가하기' : reviews.myReview ? '내 리뷰 수정' : '리뷰 쓰기'

    const items = [
        {
            key: 'review',
            label: writeLabel,
            leading: <PencilLine className="h-4 w-4" aria-hidden="true" />,
            onClick: reviews.openDialog,
            disabled: !artistId,
        },
        preview === null
            ? { key: 'preview', label: '미리듣기 없음', disabled: true }
            : {
                key: 'preview',
                label: previewPlaying ? '미리듣기 일시정지' : '대표곡 미리듣기',
                leading: previewPlaying
                    ? <NowPlayingBars className="text-mb-accent-text" />
                    : <Play className="h-4 w-4 fill-current" aria-hidden="true" />,
                onClick: togglePreview,
                disabled: preview === undefined,
            },
        {
            key: 'copy',
            label: <SwapText>{copied ? '복사됨' : '링크 복사'}</SwapText>,
            leading: <IconSwap from={Link2} to={Check} done={copied} />,
            onClick: copyLink,
        },
        ...(canShare ? [{ key: 'share', label: '공유', leading: <Share2 className="h-4 w-4" aria-hidden="true" />, onClick: share }] : []),
    ]

    return (
        <>
            <ActionList items={items} />
            {unavailable && (
                <p className="mt-2 text-sm text-mb-text-2">아티스트를 확인하지 못해 리뷰를 쓸 수 없습니다.</p>
            )}
            <div className="mt-2 flex flex-col items-start">
                <AppleMusicLink href={artistId ? `https://music.apple.com/kr/artist/${artistId}` : null} />
                {preview && <PreviewCredit />}
            </div>
            <span className="sr-only" role="status">{copied ? '링크를 복사했습니다' : ''}</span>
            {error && <ErrorNotice className="mt-2">{error}</ErrorNotice>}
        </>
    )
}
