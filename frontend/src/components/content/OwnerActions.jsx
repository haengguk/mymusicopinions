import { Button } from '../ui'

export default function OwnerActions({
    confirming,
    loading,
    onEdit,
    onRequestDelete,
    onConfirmDelete,
    onCancelDelete,
    itemLabel = '콘텐츠',
}) {
    if (confirming) {
        return (
            <span className="inline-flex flex-wrap items-center gap-1">
                <span className="mr-1 text-sm text-mb-text">{itemLabel}을 삭제할까요?</span>
                <Button variant="ghost" className="h-9 px-3 text-mb-danger hover:text-mb-danger" onClick={onConfirmDelete} loading={loading}>
                    삭제
                </Button>
                <Button variant="ghost" className="h-9 px-3" onClick={onCancelDelete} disabled={loading} autoFocus>
                    취소
                </Button>
            </span>
        )
    }

    return (
        <span className="inline-flex items-center gap-1">
            <Button variant="ghost" className="h-9 px-3" onClick={onEdit}>수정</Button>
            <Button variant="ghost" className="h-9 px-3" onClick={onRequestDelete}>삭제</Button>
        </span>
    )
}
