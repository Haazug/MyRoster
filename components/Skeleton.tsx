export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`${className.includes('rounded') ? '' : 'rounded-xl'} bg-white/[.07] motion-safe:animate-pulse ${className}`} />
}
