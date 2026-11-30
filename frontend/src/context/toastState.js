import { createContext, useContext } from 'react'

export const ToastContext = createContext(() => {})

// toast('문구', { action: { label: '보관함 보기', to: '/profile' } })
export const useToast = () => useContext(ToastContext)
