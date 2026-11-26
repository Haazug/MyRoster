'use client'
import { Skeleton } from '@/components/Skeleton'
import { useT } from '@/lib/i18n'

export default function Loading() {
  const t = useT()
  return (
    <section role="status" aria-busy="true" aria-label={t('loading')} className="min-h-screen p-5 pb-32 sm:p-8">
      <Skeleton className="h-12 w-full rounded-full" />
      <Skeleton className="mt-8 h-3 w-10" />
      <div className="mt-3 rounded-3xl bg-white/[.04] p-5">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="mt-3 h-4 w-20" />
        <Skeleton className="mt-6 h-[3px] w-full rounded-full" />
      </div>
      <Skeleton className="mt-8 h-3 w-20" />
      <div className="mt-3 divide-y divide-white/[.06]">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center justify-between py-4">
            <div>
              <Skeleton className="h-6 w-32" />
              <Skeleton className="mt-2 h-4 w-20" />
            </div>
            <Skeleton className="size-6 rounded-full" />
          </div>
        ))}
      </div>
    </section>
  )
}
