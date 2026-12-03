import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { installBrowserMocks, resetMediaQueries } from './browserMocks'

installBrowserMocks()

// 전역 API(globals)를 켜지 않으므로 Testing Library 자동 정리 대신 직접 등록
afterEach(() => {
    cleanup()
    localStorage.clear()
    sessionStorage.clear()
    resetMediaQueries()
})
