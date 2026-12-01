import { useId, useState } from 'react'
import { Button, ErrorNotice } from '../ui'
import ReportActionDialog from './ReportActionDialog'
import { SUSPEND_OPTIONS } from './reportLabels'

const MAX_TEXT = 500

// 펼친 접수 행의 처리 도구. 실행은 확인 대화상자를 거침
export default function ReportActionPanel({ group, onHandled }) {
    const noteId = useId()
    const reasonId = useId()
    const reasonErrorId = useId()
    const [note, setNote] = useState('')
    const [suspend, setSuspend] = useState('none')
    const [reason, setReason] = useState('')
    const [reasonError, setReasonError] = useState('')
    const [pendingAction, setPendingAction] = useState(null)
    const { target } = group
    const canSuspend = Boolean(target.author)
    const suspending = suspend !== 'none'

    const request = (action) => {
        if (suspending && !reason.trim()) {
            setReasonError('정지 사유를 입력해 주세요.')
            document.getElementById(reasonId)?.focus()
            return
        }
        setReasonError('')
        setPendingAction(action)
    }

    return (
        <section aria-label="처리" className="mt-6 border-t border-mb-border pt-5">
            <label htmlFor={noteId} className="block text-[15px] font-semibold text-mb-text">
                처리 메모 <span className="text-sm font-normal text-mb-text-2">(선택, 처리됨 탭에 남음)</span>
            </label>
            <textarea
                id={noteId}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={MAX_TEXT}
                rows={2}
                className="mt-2 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 py-2 text-[15px] leading-relaxed"
            />

            <fieldset className="mt-4" disabled={!canSuspend}>
                <legend className="text-[15px] font-semibold text-mb-text">작성자 정지</legend>
                {!canSuspend && <p className="mt-1 text-sm text-mb-text-2">작성자를 찾을 수 없어 정지할 수 없습니다.</p>}
                <div className="mt-2 inline-flex flex-wrap gap-1 rounded-lg bg-mb-surface-2 p-1">
                    {SUSPEND_OPTIONS.map((option) => (
                        <label
                            key={option.value}
                            className="relative flex h-9 cursor-pointer items-center rounded-md px-4 text-sm font-semibold text-mb-text-2 transition-colors before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:text-mb-text has-[:checked]:bg-mb-surface has-[:checked]:text-mb-text has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-mb-accent has-[:disabled]:cursor-not-allowed"
                        >
                            <input
                                type="radio"
                                name={`${noteId}-suspend`}
                                value={option.value}
                                checked={suspend === option.value}
                                onChange={() => setSuspend(option.value)}
                                className="sr-only"
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
                {suspending && (
                    <div className="mt-3">
                        <label htmlFor={reasonId} className="block text-[15px] font-semibold text-mb-text">
                            정지 사유 <span className="text-sm font-normal text-mb-text-2">(필수, 작성자에게는 보이지 않음)</span>
                        </label>
                        <input
                            id={reasonId}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            maxLength={MAX_TEXT}
                            aria-invalid={Boolean(reasonError)}
                            aria-describedby={reasonError ? reasonErrorId : undefined}
                            className="mt-2 h-11 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px]"
                        />
                        <ErrorNotice id={reasonErrorId} className="mt-1">{reasonError}</ErrorNotice>
                    </div>
                )}
            </fieldset>

            {target.deleted && (
                <p className="mt-4 text-sm text-mb-text-2">이미 삭제된 콘텐츠라 기각만 할 수 있습니다.</p>
            )}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={() => request('DISMISS')}>기각</Button>
                <Button variant="danger" disabled={target.deleted} onClick={() => request('HIDE')}>숨기기</Button>
            </div>

            {pendingAction && (
                <ReportActionDialog
                    group={group}
                    action={pendingAction}
                    note={note}
                    suspend={canSuspend ? suspend : 'none'}
                    reason={reason}
                    onDone={(result) => {
                        setPendingAction(null)
                        onHandled(pendingAction, result)
                    }}
                    onCancel={() => setPendingAction(null)}
                />
            )}
        </section>
    )
}
