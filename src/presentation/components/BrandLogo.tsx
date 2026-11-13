import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../shared/constants/app'
import type { ThemeMode } from '../theme/themeMode'

type BrandLogoProps = {
  className?: string
  size?: number
  /** Full wordmark for dashboard sidebar */
  variant?: 'mark' | 'main'
  theme?: ThemeMode
}

/** Brand logo — cube mark or theme-aware main wordmark. */
export function BrandLogo({
  className = '',
  size = 52,
  variant = 'mark',
  theme = 'light',
}: BrandLogoProps) {
  const t = useT(APP_ID)
  if (variant === 'main') {
    const src =
      theme === 'dark' ? '/image/logo-main-white.png' : '/image/logo-main-black.png'
    return (
      <img
        src={src}
        alt={t('brand.wordmark')}
        className={`mx-auto h-11 w-auto max-w-[12.5rem] object-contain object-center ${className}`}
      />
    )
  }

  return (
    <img
      src="/image/logo.png"
      alt={t('brand.mark')}
      width={size}
      height={size}
      className={`object-contain mix-blend-lighten ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
