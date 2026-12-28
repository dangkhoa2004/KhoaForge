'use client'
import { useEffect } from 'react'
import { Button } from '../components/button'
import { Intro } from '../components/section'

// Shown when a part of the page did not load or failed.
export default function ErrorPage({ error }: { error: Error }) {
  useEffect(() => {
    document.documentElement.classList.remove('booting')
    console.error(error)
  }, [error])
  return (
    <>
      <Intro title="Chưa tải được trang">Kiểm tra kết nối mạng rồi tải lại trang.</Intro>
      <Button icon="reset" className="pill pill-main" onClick={() => location.reload()}>
        Tải lại
      </Button>
    </>
  )
}
