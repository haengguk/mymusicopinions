const COMMONS = 'https://commons.wikimedia.org/wiki'

// 표준 썸네일 크기만 요청해 위키미디어의 비표준 크기 제한에 걸리지 않게 한다.
export const commonsPhotoUrl = (fileName, width = 330) =>
    `${COMMONS}/Special:FilePath/${encodeURIComponent(fileName)}?width=${width}`

export const commonsFilePageUrl = (fileName) =>
    `${COMMONS}/File:${encodeURIComponent(fileName.replaceAll(' ', '_'))}`
