export const TYPE_LABEL = { SONG: '곡', ALBUM: '앨범' }

export const itemPath = (item) => (item.type === 'ALBUM' ? `/albums/${item.itunesId}` : `/songs/${item.itunesId}`)
export const itemKey = (item) => `${item.type}:${item.itunesId}`
export const itemSub = (item) => [TYPE_LABEL[item.type], item.artist].filter(Boolean).join(' · ')
