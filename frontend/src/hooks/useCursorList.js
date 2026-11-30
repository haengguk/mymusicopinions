import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import { logError } from '../utils/logError'

// { items, nextCursor } 형식의 커서 목록. url이 바뀌면 호출부에서 key로 다시 마운트해 처음부터 시작.
// state는 loading | ready | error, 추가 페이지의 실패는 moreError로 따로 알린다.
export function useCursorList(url, size = 20) {
    const [items, setItems] = useState([])
    const [cursor, setCursor] = useState(null)
    const [state, setState] = useState('loading')
    const [loadingMore, setLoadingMore] = useState(false)
    const [moreError, setMoreError] = useState(false)
    const [retryKey, setRetryKey] = useState(0)

    useEffect(() => {
        let active = true
        api.get(url, { params: { size } })
            .then((response) => {
                if (!active) return
                setItems(response.data.items)
                setCursor(response.data.nextCursor ?? null)
                setState('ready')
            })
            .catch((error) => {
                logError(`Failed to fetch ${url}`, error)
                if (active) setState('error')
            })
        return () => { active = false }
    }, [url, size, retryKey])

    const loadMore = useCallback(async () => {
        if (cursor == null || loadingMore) return
        setLoadingMore(true)
        setMoreError(false)
        try {
            const response = await api.get(url, { params: { cursor, size } })
            setItems((prev) => [...prev, ...response.data.items])
            setCursor(response.data.nextCursor ?? null)
        } catch (error) {
            logError(`Failed to fetch ${url}`, error)
            setMoreError(true)
        } finally {
            setLoadingMore(false)
        }
    }, [url, size, cursor, loadingMore])

    const retry = () => {
        setState('loading')
        setRetryKey((key) => key + 1)
    }

    return { items, state, hasMore: cursor != null, loadingMore, moreError, loadMore, retry }
}
