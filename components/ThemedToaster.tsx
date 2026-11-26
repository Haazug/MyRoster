'use client'
import { Toaster } from 'sonner'
import { useResolvedTheme } from '@/lib/theme'

export default function ThemedToaster() {
  const theme = useResolvedTheme()
  return <Toaster theme={theme} position="top-center" richColors />
}
