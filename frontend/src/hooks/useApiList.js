import { useEffect, useState } from 'react'
import api from '../api/axios'

// 목록 API의 content 배열을 불러온다. state는 loading | ready | error.
export function useApiList(url, select = (items) => items) {
    const [items, setItems] = useState([])
    const [state, setState] = useState('loading')
    const [retryKey, setRetryKey] = useState(0)

    useEffect(() => {
        let active = true
        api.get(url)
            .then((response) => {
                if (!active) return
                setItems(select(response.data.content ?? []))
                setState('ready')
            })
            .catch((error) => {
                console.error(`Failed to fetch ${url}`, error)
                if (active) setState('error')
            })
        return () => { active = false }
        // select는 호출부에서 모듈 상수로 넘기므로 의존성에서 제외한다.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url, retryKey])

    const retry = () => {
        setState('loading')
        setRetryKey((key) => key + 1)
    }

    return { items, state, retry }
}
