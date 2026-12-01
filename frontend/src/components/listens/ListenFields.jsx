import { MIN_LISTEN_DATE, todayIso } from '../../utils/listenDate'

const FIELD = 'h-11 w-full min-w-0 rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px] text-mb-text'

// 들은 날과 다시 들음 입력. ListenDialog와 ReviewDialog가 함께 씀
export default function ListenFields({ idPrefix, date, onDateChange, relisten, onRelistenChange, disabled = false }) {
    return (
        <div className="grid gap-1 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-x-4">
            <div>
                <label htmlFor={`${idPrefix}-date`} className="mb-1 block text-sm font-semibold text-mb-text">들은 날</label>
                <input
                    id={`${idPrefix}-date`}
                    type="date"
                    value={date}
                    min={MIN_LISTEN_DATE}
                    max={todayIso()}
                    required
                    disabled={disabled}
                    onChange={(event) => onDateChange(event.target.value)}
                    className={`${FIELD} sm:w-48`}
                />
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-mb-text sm:mt-6">
                <input
                    type="checkbox"
                    checked={relisten}
                    disabled={disabled}
                    onChange={(event) => onRelistenChange(event.target.checked)}
                    className="h-5 w-5 shrink-0 accent-mb-accent"
                />
                다시 들음
            </label>
        </div>
    )
}
