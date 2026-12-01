import { useEffect, useState } from 'react'
import api from '../api/axios'
import { logError } from '../utils/logError'

// 공개 목록을 페이지 단위로 불러와 이어 붙임. url이 바뀌면 처음부터 다시 시작.
export function usePagedList(url, pageSize = 10) {
    const [state, setState] = useState({ items: [], page: 0, last: true, loading: true, error: false })

    const load = (page) => api.get(url, { params: { page, size: pageSize } })
        .then((response) => {
            setState((prev) => ({
                items: page === 0 ? response.data.content : [...prev.items, ...response.data.content],
                page,
                last: response.data.last,
                loading: false,
                error: false,
            }))
        })
        .catch((error) => {
            logError('목록을 불러오지 못했습니다.', error)
            setState((prev) => ({ ...prev, loading: false, error: true }))
        })

    useEffect(() => {
        load(0)
    }, [url]) // eslint-disable-line react-hooks/exhaustive-deps

    const start = (page) => {
        setState((prev) => ({ ...prev, loading: true, error: false }))
        load(page)
    }

    // 삭제처럼 서버 재조회 없이 불러온 항목만 고칠 때 사용
    const mutate = (update) => setState((prev) => ({ ...prev, items: update(prev.items) }))

    return { ...state, reload: () => start(0), loadMore: () => start(state.page + 1), mutate }
}
