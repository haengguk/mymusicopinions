import { useEffect, useState } from 'react'
import api from '../api/axios'
import { logError } from '../utils/logError'

// 조건이 바뀌면 이전 결과를 잠깐이라도 보이지 않도록 응답에 조건 키를 붙여 비교. status는 loading | ready | error.
// params가 null이면 선행 조건을 기다리는 중이라 요청하지 않고 loading 유지.
export default function useRankings(params) {
    const paramsKey = JSON.stringify(params)
    const [retryCount, setRetryCount] = useState(0)
    const requestKey = `${paramsKey}#${retryCount}`
    const [result, setResult] = useState({ key: '', status: 'loading', data: null })

    useEffect(() => {
        if (paramsKey === 'null') return undefined
        let active = true
        api.get('/api/rankings', { params: JSON.parse(paramsKey) })
            .then((response) => {
                if (active) setResult({ key: requestKey, status: 'ready', data: response.data })
            })
            .catch((error) => {
                logError('Failed to fetch rankings', error)
                if (active) setResult({ key: requestKey, status: 'error', data: null })
            })
        return () => { active = false }
    }, [paramsKey, requestKey])

    const settled = result.key === requestKey
    return {
        status: settled ? result.status : 'loading',
        data: settled ? result.data : null,
        retry: () => setRetryCount((count) => count + 1),
    }
}
