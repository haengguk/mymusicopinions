// Motion 라이브러리용 전환 값. index.css의 --mb-* 모션 토큰에 맞춘 값만 여기 두고 컴포넌트마다 새로 만들지 않음

// --mb-spring-settle(680ms, 약 6% 넘침)에 가까운 스프링. 자리를 옮겨 내려앉는 표시자용
export const SPRING_SETTLE = { type: 'spring', visualDuration: 0.42, bounce: 0.2 }

// --mb-spring-fade(460ms, 약 2% 넘침)에 가까운 스프링. 위치·크기가 살짝 자리 잡는 등장용
export const SPRING_FADE = { type: 'spring', visualDuration: 0.28, bounce: 0.12 }

// --mb-dur-2 + --mb-ease-enter. 불투명도는 넘침 없이
export const FADE_ENTER = { duration: 0.15, ease: [0, 0, 0.15, 1] }

// --mb-dur-1 + --mb-ease-exit
export const FADE_EXIT = { duration: 0.1, ease: [0.35, 0, 1, 1] }
