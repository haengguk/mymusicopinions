// 약관·개인정보처리방침에 들어가는 운영자 정보. 비어 있으면 화면에 "입력 필요"로 표시된다.
// 시행일은 배포일이 정해지면 채운다.
export const OPERATOR = {
    name: '송형욱',
    contactEmail: 'guddnrb14@naver.com',
    privacyOfficer: '송형욱 (연락처 010-7334-6899)',
    rightsContactEmail: 'guddnrb14@naver.com',
    effectiveDate: '',
    retentionAfterWithdrawal: '탈퇴 후 법령에 따라 별도로 보존하는 개인정보는 없습니다.',
    hostingNote: '서비스 서버와 데이터베이스는 Oracle Cloud Infrastructure의 일본 도쿄 리전에서 운영되어, 이용자의 정보는 일본에 있는 서버에 저장됩니다.',
}

export const PLACEHOLDER = '[입력 필요]'

export const operatorValue = (value, label) => (value ? value : `${PLACEHOLDER} ${label}`)
