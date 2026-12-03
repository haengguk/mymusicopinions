import { describe, expect, it } from 'vitest'
import { auditNotes, auditSentence } from './auditLabels'
import { addDays, daysBetween, formatShortDate, formatVisitDay, signupSentence, suspensionUntilText } from './userLabels'

const text = (pieces) => pieces.map((piece) => piece.text ?? piece.label ?? piece.user?.username).join('')
const someone = { id: 7, username: 'someone' }

describe('auditSentence', () => {
    it('정지는 기간을, 무기한은 9999년 날짜로 알아봄', () => {
        expect(text(auditSentence({ action: 'USER_SUSPEND', subjectUser: someone, details: { days: 7, until: '2026-12-10T10:00:00' } })))
            .toBe('someone 님을 7일 정지했습니다')
        expect(text(auditSentence({ action: 'USER_SUSPEND', subjectUser: someone, details: { days: null, until: '9999-12-31T00:00' } })))
            .toBe('someone 님을 무기한 정지했습니다')
    })

    it('신고 숨김은 대상 이름에 맞는 조사와 처리 건수', () => {
        const item = { action: 'REPORT_HIDE', subjectUser: someone, target: { type: 'REVIEW', path: '/reviews/3' }, details: { reportCount: 3 } }
        expect(text(auditSentence(item))).toBe('someone 님의 리뷰를 숨기고 신고 3건을 처리했습니다')
    })

    it('로그아웃은 끊은 기기 수를 덧붙이고 메모는 보조 줄', () => {
        const item = { action: 'USER_SESSIONS_REVOKE', subjectUser: someone, note: '비밀번호 유출 문의', details: { revokedFamilies: 2 } }
        expect(text(auditSentence(item))).toBe('someone 님을 모든 기기에서 로그아웃했습니다 (기기 2대)')
        expect(auditNotes(item)).toEqual(['메모: 비밀번호 유출 문의'])
    })
})

describe('userLabels', () => {
    it('최근 방문은 오늘·어제·n일 전, 일주일 넘으면 날짜', () => {
        expect(formatVisitDay('2026-12-03', '2026-12-03')).toBe('오늘')
        expect(formatVisitDay('2026-12-02', '2026-12-03')).toBe('어제')
        expect(formatVisitDay('2026-11-28', '2026-12-03')).toBe('5일 전')
        expect(formatVisitDay('2026-11-01', '2026-12-03')).toBe('11.01')
        expect(formatVisitDay(null, '2026-12-03')).toBe('기록 없음')
    })

    it('날짜 계산은 달·해를 넘어도 하루 단위', () => {
        expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
        expect(daysBetween('2025-12-31', '2026-01-02')).toBe(2)
        expect(formatShortDate('2025-11-30T10:00:00', 2026)).toBe('2025.11.30')
    })

    it('가입 경로 문장과 정지 기한', () => {
        expect(signupSentence('GOOGLE')).toBe('구글로 가입')
        expect(signupSentence('PASSWORD')).toBe('이메일로 가입')
        expect(suspensionUntilText('2026-12-10T10:00:00')).toBe('12월 10일까지')
        expect(suspensionUntilText('9999-12-31T00:00:00')).toBe('무기한')
    })
})
