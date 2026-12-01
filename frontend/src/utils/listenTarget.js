// 다이어리·나중에 듣기 항목의 target({ type, itunesId, ... })에서 이동 경로와 종류 표기를 만듦
export const targetPath = (target) => `${target.type === 'ALBUM' ? '/albums' : '/songs'}/${target.itunesId}`

export const targetTypeLabel = (target) => (target.type === 'ALBUM' ? '앨범' : '곡')
