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
