export const RANGE_OPTIONS = [
    { key: '7', label: '7일' },
    { key: '30', label: '30일' },
    { key: '90', label: '90일' },
]
export const DEFAULT_RANGE = '30'

export const parseRange = (value) => (RANGE_OPTIONS.some((option) => option.key === value) ? value : DEFAULT_RANGE)

export const REVIEW_TARGET_LABELS = { SONG: '곡', ALBUM: '앨범', ARTIST: '아티스트' }
export const SIGNUP_METHOD_LABELS = { PASSWORD: '이메일', GOOGLE: '구글', NAVER: '네이버', KAKAO: '카카오' }
// 작업 키는 AD4에서 확정. 모르는 키는 그대로 표시
export const JOB_LABELS = { CONCERT_SYNC: '공연 동기화' }

// LocalDate 문자열은 UTC로 읽으면 하루 밀리므로 숫자만 떼어 씀
const dateParts = (value) => {
    const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
    return { year, month, day }
}

export const formatMonthDay = (value) => {
    if (!value) return ''
    const { month, day } = dateParts(value)
    return `${month}월 ${day}일`
}

// 2026-12-03T14:20:00 → 12월 3일 14:20
export const formatMonthDayTime = (value) => {
    if (!value) return ''
    const time = String(value).slice(11, 16)
    return time ? `${formatMonthDay(value)} ${time}` : formatMonthDay(value)
}

export const formatCount = (value) => Number(value ?? 0).toLocaleString('ko-KR')

// 적은 표본은 비율 대신 n/N
export const formatShare = ({ count, of, ratio }) => (ratio == null ? `${count}/${of}` : `${Math.round(ratio * 100)}%`)

// 코발트 진하기 5단계(0·10·25·45·70%). 글자는 모든 단계에서 본문색(70% 위 6.2:1)
export const INTENSITY_STEPS = [0, 0.1, 0.25, 0.45, 0.7]
export const intensityStep = (share) => {
    if (!share || share <= 0) return 0
    if (share < 0.15) return 1
    if (share < 0.3) return 2
    if (share < 0.5) return 3
    return 4
}
export const intensityColor = (step) => `color-mix(in srgb, var(--mb-accent) ${INTENSITY_STEPS[step] * 100}%, var(--mb-surface))`
