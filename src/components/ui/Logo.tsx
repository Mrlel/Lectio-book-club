import { clsx } from 'clsx'

interface LogoProps {
  className?: string
}

/** Logotype Lectorum : signet vermillon et nom en grotesque grasse. */
export function Logo({ className }: LogoProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-2.25 text-[28px] leading-none font-bold tracking-[-0.05em] text-encre',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="h-[0.8em] w-[0.43em] shrink-0 bg-accent [clip-path:polygon(0_0,100%_0,100%_100%,50%_76%,0_100%)]"
      />
      lectorum
    </span>
  )
}
