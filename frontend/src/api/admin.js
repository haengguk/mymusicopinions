import api from './axios'

export const fetchAdminSummary = () => api.get('/api/admin/summary').then((response) => response.data)

// status: RECEIVED | HANDLED
export const fetchReportGroups = (status, page, size) => api
    .get('/api/admin/reports', { params: { status, page, size } })
    .then((response) => response.data)

// { targetType, targetId, action: HIDE | DISMISS, note, suspend: { days, reason } | null }
export const handleReportGroup = (payload) => api
    .post('/api/admin/reports/actions', payload)
    .then((response) => response.data)
