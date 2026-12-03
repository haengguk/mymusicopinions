import useDocumentTitle from '../hooks/useDocumentTitle'

// 콘솔 탭이 가리키는 화면 중 아직 만들지 않은 곳. 회원·작업·기록 화면이 생기면 대체
export default function AdminPendingPage({ title }) {
    useDocumentTitle(title)
    return (
        <div className="pt-6">
            <h1 className="text-[28px] font-bold leading-tight text-mb-text sm:text-[40px]">{title}</h1>
            <p className="mt-4 rounded-lg bg-mb-surface px-4 py-10 text-center text-[15px] text-mb-text-2">아직 준비 중인 화면입니다</p>
        </div>
    )
}
