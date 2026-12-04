import { useState } from 'react'
import { ArtistPhotoCredit, Avatar, CoverArt, Skeleton } from '../ui'
import { artistBannerSrc, artistBannerSrcSet, artistPhotoUrl } from '../../utils/commons'

const COVER = 'h-[120px] w-[120px] rounded-full sm:h-[170px] sm:w-[170px]'
// 본문 폭(1200px 컨테이너에서 좌우 여백을 뺀 값)에 맞춘 배경 후보 선택 기준
const BANNER_SIZES = '(min-width: 1200px) 1152px, 100vw'

const focusOf = (banner) => Math.min(100, Math.max(0, banner?.focusY ?? 30))

// 아티스트 머리말(시안 B). 배경이 있으면 위에 넓은 사진 띠를 두고 원형 사진을 띠 아래 경계에 걸침.
// 배경이 없거나 불러오지 못하면 빈 띠 없이 기존 머리말 그대로. 이름·통계·버튼은 늘 밝은 바탕 위
export default function ArtistHero({ artistName, loading, photo, coverUrl, banner, actions }) {
    const [failedPhoto, setFailedPhoto] = useState(null)
    const [failedBanner, setFailedBanner] = useState(null)
    const [loadedBanner, setLoadedBanner] = useState(null)

    const photoSrc = artistPhotoUrl(photo)
    const shownPhoto = photoSrc && failedPhoto !== photoSrc ? photo : null
    // 불러오는 동안은 배경 유무를 모르므로 띠를 그리지 않아 자리 이동 방지
    const bannerSrc = loading ? null : artistBannerSrc(banner)
    const shownBanner = bannerSrc && failedBanner !== bannerSrc ? banner : null
    const withBanner = Boolean(shownBanner)

    // 캐시에서 바로 뜬 이미지는 onLoad 전에 complete라 페이드 없이 표시
    const markIfComplete = (node) => {
        if (node?.complete && node.naturalWidth > 0) setLoadedBanner(bannerSrc)
    }

    let media
    if (loading) {
        media = (
            <>
                <Skeleton circle width={120} height={120} className="sm:hidden" />
                <Skeleton circle width={170} height={170} className="hidden sm:block" />
            </>
        )
    } else if (shownPhoto) {
        media = (
            <img
                src={photoSrc}
                alt={`${artistName} 사진`}
                onError={() => setFailedPhoto(photoSrc)}
                className={`${COVER} block bg-mb-surface-2 object-cover`}
            />
        )
    } else if (coverUrl) {
        media = <CoverArt src={coverUrl} alt="" className={COVER} />
    } else {
        media = <Avatar name={artistName} size={170} />
    }

    return (
        <header>
            {withBanner && (
                <div className="h-[140px] overflow-hidden rounded-lg bg-mb-surface-2 sm:h-[200px] lg:h-[260px]">
                    <img
                        ref={markIfComplete}
                        src={bannerSrc}
                        srcSet={artistBannerSrcSet(shownBanner)}
                        sizes={BANNER_SIZES}
                        alt=""
                        decoding="async"
                        fetchPriority="high"
                        data-loaded={loadedBanner === bannerSrc ? '' : undefined}
                        onLoad={() => setLoadedBanner(bannerSrc)}
                        onError={() => setFailedBanner(bannerSrc)}
                        style={{ objectPosition: `50% ${focusOf(shownBanner)}%` }}
                        className="mb-poster-img h-full w-full object-cover"
                    />
                </div>
            )}
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                {/* 좁은 화면은 크레딧이 길어 이름이 띠에 닿지 않도록 사진 아래로 내림 */}
                <div className={withBanner
                    ? 'flex flex-col items-start gap-4 pl-4 sm:flex-row sm:items-end sm:gap-6 sm:pl-6'
                    : 'flex items-center gap-4 sm:gap-6'}
                >
                    {/* 그림자 대신 바탕색 고리로 배경 사진과 경계를 나눔 */}
                    <div className={`shrink-0 rounded-full ${withBanner ? '-mt-12 ring-4 ring-mb-bg sm:-mt-20' : ''}`}>
                        {media}
                    </div>
                    <div className={`min-w-0 ${withBanner ? 'sm:pt-3' : ''}`}>
                        <h1 className="text-headline font-bold leading-tight text-mb-text [overflow-wrap:anywhere] sm:text-display">
                            {artistName}
                        </h1>
                        {!loading && <ArtistPhotoCredit image={shownPhoto} banner={shownBanner} className="mt-2" />}
                    </div>
                </div>

                {/* 원형 사진만 띠에 걸치고 통계 묶음은 띠와 떨어뜨림 */}
                <div className={`w-full lg:w-[320px] lg:shrink-0 ${withBanner ? 'lg:pt-6' : ''}`}>{actions}</div>
            </div>
        </header>
    )
}
