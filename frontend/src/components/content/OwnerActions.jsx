import { LoaderCircle, Pencil, Trash2, X } from 'lucide-react'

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
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[color:var(--mmo-rule)] pt-4">
                <span className="text-sm text-[var(--mmo-accent)]">
                    {itemLabel}을 삭제할까요?
                </span>
                <button
                    type="button"
                    onClick={onConfirmDelete}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 border-b border-[var(--mmo-accent)] pb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--mmo-accent)] disabled:opacity-50"
                >
                    {loading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    삭제
                </button>
                <button
                    type="button"
                    onClick={onCancelDelete}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 border-b border-[color:var(--mmo-rule)] pb-1 text-[11px] uppercase tracking-[0.22em] text-[var(--mmo-muted)]"
                >
                    <X className="h-3.5 w-3.5" />
                    취소
                </button>
            </div>
        )
    }

    return (
        <div className="flex flex-wrap items-center gap-4">
            <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 border-b border-[color:var(--mmo-rule)] pb-1 text-[11px] uppercase tracking-[0.22em] text-[var(--mmo-muted)] transition-colors hover:text-[var(--mmo-ink)]"
            >
                <Pencil className="h-3.5 w-3.5" />
                수정
            </button>
            <button
                type="button"
                onClick={onRequestDelete}
                className="inline-flex items-center gap-1.5 border-b border-transparent pb-1 text-[11px] uppercase tracking-[0.22em] text-[var(--mmo-muted)] transition-colors hover:border-[var(--mmo-accent)] hover:text-[var(--mmo-accent)]"
            >
                <Trash2 className="h-3.5 w-3.5" />
                삭제
            </button>
        </div>
    )
}
