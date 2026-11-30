import { commonsFilePageUrl } from '../../utils/commons'

const isHttps = (url) => typeof url === 'string' && /^https:\/\//i.test(url)

// 자유 라이선스 사진의 작성자·라이선스 표기. 사진이 실제로 보일 때만 함께 보여 준다.
export default function ArtistPhotoCredit({ image, className = '' }) {
    if (!image?.fileName) return null
    const license = image.license || '라이선스 확인'
    return (
        <p className={`text-xs text-mb-text-2 ${className}`}>
            사진: {image.author || '작성자 미상'} ·{' '}
            {isHttps(image.licenseUrl) ? (
                <a href={image.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-mb-text">
                    {license}
                </a>
            ) : license}
            {' · '}
            <a href={commonsFilePageUrl(image.fileName)} target="_blank" rel="noopener noreferrer" className="underline hover:text-mb-text">
                Wikimedia Commons
            </a>
        </p>
    )
}
