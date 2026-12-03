import api from './axios'

// 메뉴의 처리 대기 배지용 주기 확인이라 화면 로딩 표시에서 제외
export const fetchAdminSummary = () => api.get('/api/admin/summary', { background: true }).then((response) => response.data)

// status: RECEIVED | HANDLED
export const fetchReportGroups = (status, page, size) => api
    .get('/api/admin/reports', { params: { status, page, size } })
    .then((response) => response.data)

// { targetType, targetId, action: HIDE | DISMISS, note, suspend: { days, reason } | null }
export const handleReportGroup = (payload) => api
    .post('/api/admin/reports/actions', payload)
    .then((response) => response.data)

// 통계 API 주소. kind: overview | trends | engagement (range 7·30·90), retention (weeks 4~12)
export const adminStatsUrl = (kind, params) => `/api/admin/stats/${kind}?${new URLSearchParams(params)}`

// 회원 목록·관리 기록은 조건이 주소에 남아 화면이 주소로 직접 불러옴(useRetainedData)
export const adminUsersUrl = (params) => `/api/admin/users?${new URLSearchParams(params)}`
export const adminUserUrl = (userId) => `/api/admin/users/${userId}`
export const adminAuditUrl = (params) => `/api/admin/audit-logs?${new URLSearchParams(params)}`

export const fetchAuditPage = (url) => api.get(url).then((response) => response.data)

// { days: 7 | 30 | null(무기한), reason }
export const suspendUser = (userId, payload) => api
    .post(`/api/admin/users/${userId}/suspension`, payload)
    .then((response) => response.data)

export const liftSuspension = (userId) => api.delete(`/api/admin/users/${userId}/suspension`)

export const revokeUserSessions = (userId, note) => api.post(`/api/admin/users/${userId}/sessions/revoke`, { note: note || null })
