'use client'
export function SkipLink() {
  return (
    <button
      type="button"
      id="skip"
      className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-btn focus:text-btnink focus:px-5 focus:py-3"
      onClick={() => document.querySelector('main')?.focus()}
    >
      Đến nội dung chính
    </button>
  )
}
