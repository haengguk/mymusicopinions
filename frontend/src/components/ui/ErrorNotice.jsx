export default function ErrorNotice({ children, className = '' }) {
    if (!children) return null
    return (
        <p role="alert" className={`text-sm text-mb-danger ${className}`}>
            {children}
        </p>
    )
}
