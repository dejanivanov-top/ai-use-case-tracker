import { useEffect, useRef } from 'react'

// Asks before something that cannot be undone. Escape and Cancel both close it.
export default function ConfirmDialog({ title, confirmLabel, busyLabel, busy, onConfirm, onCancel, children }) {
  const dialog = useRef(null)

  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" className="card dialog"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel() }}>
      <h2 id="confirm-title" className="pr-4 [overflow-wrap:anywhere]">{title}</h2>
      <div className="mt-3">{children}</div>
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <button type="button" className="btn" disabled={busy} onClick={onCancel}>Cancel</button>
        <button type="button" className="link text-stamp-rejected" disabled={busy} onClick={onConfirm}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
