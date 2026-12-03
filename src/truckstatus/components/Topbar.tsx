export default function Topbar() {
  return (
    <header className="ts-topbar">
      <div className="ts-logo">
        <span className="ts-logo-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="5" width="14" height="11" rx="1" />
            <path d="M15 9h4l3 3v4h-7z" />
            <circle cx="6" cy="18" r="2" />
            <circle cx="18" cy="18" r="2" />
          </svg>
        </span>
        <span className="ts-logo-text">
          <b>truck</b>
          <span>status</span>
        </span>
      </div>
      <div className="ts-topbar-right">
        <span className="ts-live">
          <span className="ts-live-dot" aria-hidden="true" />
          Operación en vivo
        </span>
        <span className="ts-divider" aria-hidden="true" />
        <span className="ts-avatar ts-avatar--lg" role="img" aria-label="Usuario CM">
          CM
        </span>
      </div>
    </header>
  )
}
