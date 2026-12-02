import { useId, useState } from 'react'
import * as RadixSelect from '@radix-ui/react-select'
import { AnimatePresence, MotionConfig, motion as Motion } from 'motion/react'
import { Check, ChevronDown } from 'lucide-react'
import { FADE_ENTER, FADE_EXIT, SPRING_FADE, SPRING_SETTLE } from '../../utils/motion'

// Radix는 빈 문자열 값을 받지 않아 '전체' 같은 빈 선택은 이 값으로 주고받음
const EMPTY_VALUE = '__all__'

const POPOVER_MOTION = {
    initial: { opacity: 0, scale: 0.95, y: -4 },
    animate: { opacity: 1, scale: 1, y: 0, transition: { ...SPRING_FADE, opacity: FADE_ENTER } },
    exit: { opacity: 0, scale: 0.95, y: -4, transition: FADE_EXIT },
}

// '지역 서울 ▾'처럼 라벨과 값이 한 줄로 읽히는 선택 상자. 기능은 Radix Select(키보드·타이프어헤드·포커스 복귀),
// 열림·닫힘과 항목 사이를 미끄러지는 강조 면은 Motion
// options: [{ value, label }]. value ''은 '전체' 같은 빈 선택
export default function Select({ label, value, options, onChange, display, className = '' }) {
    const [open, setOpen] = useState(false)
    // 키보드·포인터로 가리킨 항목. 강조 면이 이 항목으로 옮겨 감
    const [highlighted, setHighlighted] = useState(null)
    const layoutId = useId()
    const current = options.find((option) => option.value === value)

    const changeOpen = (next) => {
        setOpen(next)
        if (next) setHighlighted(value || EMPTY_VALUE)
    }

    return (
        <MotionConfig reducedMotion="user">
            <RadixSelect.Root
                value={value || EMPTY_VALUE}
                onValueChange={(next) => onChange(next === EMPTY_VALUE ? '' : next)}
                open={open}
                onOpenChange={changeOpen}
            >
                <RadixSelect.Trigger
                    aria-label={`${label} ${display ?? current?.label ?? ''}`}
                    className={`group relative inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg pl-2 pr-7 text-sm text-mb-text-2 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px] data-[state=open]:bg-mb-surface-2 ${className}`}
                >
                    <span>{label}</span>
                    {/* 닫혀 있을 때는 목록을 그리지 않아 Radix의 Value 대신 직접 표시 */}
                    <span className="max-w-[10rem] truncate font-semibold text-mb-text">{display ?? current?.label}</span>
                    <Motion.span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-2 flex"
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={open ? FADE_ENTER : FADE_EXIT}
                    >
                        <ChevronDown className="h-4 w-4" />
                    </Motion.span>
                </RadixSelect.Trigger>

                <AnimatePresence>
                    {open && (
                        <RadixSelect.Portal forceMount>
                            <RadixSelect.Content
                                forceMount
                                position="popper"
                                side="bottom"
                                align="start"
                                sideOffset={8}
                                collisionPadding={8}
                                asChild
                            >
                                <Motion.div
                                    {...POPOVER_MOTION}
                                    style={{ transformOrigin: 'var(--radix-select-content-transform-origin)' }}
                                    // 닫히는 동안에는 눌림 차단
                                    className="z-50 min-w-[max(var(--radix-select-trigger-width),11rem)] overflow-hidden rounded-lg border border-mb-border bg-mb-surface data-[state=closed]:pointer-events-none"
                                >
                                    <RadixSelect.Viewport asChild>
                                        <Motion.div
                                            layoutScroll
                                            className="max-h-[min(480px,var(--radix-select-content-available-height))] overflow-y-auto p-1"
                                        >
                                            {options.map((option) => {
                                                const itemValue = option.value || EMPTY_VALUE
                                                const selected = itemValue === (value || EMPTY_VALUE)
                                                return (
                                                    <RadixSelect.Item
                                                        key={itemValue}
                                                        value={itemValue}
                                                        // Radix가 포인터·키보드로 가리킨 항목에 포커스를 줌
                                                        onFocus={() => setHighlighted(itemValue)}
                                                        className={`relative flex h-11 cursor-pointer select-none items-center justify-between gap-3 rounded-md px-3 text-[15px] outline-none ${selected ? 'font-semibold text-mb-accent-text' : 'text-mb-text'}`}
                                                    >
                                                        {highlighted === itemValue && (
                                                            <Motion.span
                                                                layoutId={layoutId}
                                                                aria-hidden="true"
                                                                className="absolute inset-0 rounded-md bg-mb-surface-2"
                                                                transition={SPRING_SETTLE}
                                                            />
                                                        )}
                                                        <RadixSelect.ItemText asChild>
                                                            <span className="relative">{option.label}</span>
                                                        </RadixSelect.ItemText>
                                                        <RadixSelect.ItemIndicator className="relative flex">
                                                            <Check className="h-4 w-4" aria-hidden="true" />
                                                        </RadixSelect.ItemIndicator>
                                                    </RadixSelect.Item>
                                                )
                                            })}
                                        </Motion.div>
                                    </RadixSelect.Viewport>
                                </Motion.div>
                            </RadixSelect.Content>
                        </RadixSelect.Portal>
                    )}
                </AnimatePresence>
            </RadixSelect.Root>
        </MotionConfig>
    )
}
