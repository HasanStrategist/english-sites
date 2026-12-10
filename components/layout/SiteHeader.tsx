import Link from 'next/link'
import { ChevronDown, ChevronRight, Search } from 'lucide-react'
import Logo from './Logo'
import MobileMenu from './MobileMenu'
import { buildHeaderMenu, splitMenu, type MenuItem } from '@/lib/nav'
import type { NavCategory, SiteSettings } from '@/sanity/types'

interface Props {
  settings: SiteSettings
  categories: NavCategory[]
}

const barLink =
  'inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg text-[15px] font-medium whitespace-nowrap text-text-primary/80 hover:text-brand-primary hover:bg-surface-hover transition-colors'

function ItemLink({ item, className }: { item: MenuItem; className: string }) {
  const external = /^https?:\/\//i.test(item.href) || item.href.startsWith('mailto:')
  return external || item.newTab ? (
    <a href={item.href} {...(item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={className}>
      {item.label}
    </a>
  ) : (
    <Link prefetch={false} href={item.href} className={className}>
      {item.label}
    </Link>
  )
}

/**
 * A drop-down opens on hover or keyboard focus — no JavaScript needed.
 * `alignEnd` anchors it to the item's right edge (used for items on the right half of the bar).
 */
function DropdownPanel({ children, alignEnd = false }: { children: React.ReactNode; alignEnd?: boolean }) {
  return (
    <div
      className={`invisible opacity-0 translate-y-1 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 absolute ${alignEnd ? 'end-0' : 'start-0'} top-full pt-1.5 min-w-[13rem] z-50`}
    >
      <ul className="rounded-xl border border-surface-border bg-surface-card shadow-lg-light p-1.5">{children}</ul>
    </div>
  )
}

const panelLink = 'flex items-center min-h-[40px] px-3 rounded-lg text-sm font-medium text-text-primary hover:bg-surface-hover hover:text-brand-primary'

/**
 * One entry in a drop-down. When it has topics of its own (level 3), they open in a side panel
 * on hover or keyboard focus, to the right — or to the left when `flip` is set, so a panel near
 * the right edge of the screen stays visible. Still no JavaScript.
 */
function PanelEntry({ item, flip }: { item: MenuItem; flip: boolean }) {
  if (!item.children?.length) return <ItemLink item={item} className={panelLink} />
  return (
    <div className="relative group/sub">
      <Link prefetch={false} href={item.href} className={`${panelLink} justify-between gap-3`}>
        {item.label}
        <ChevronRight size={14} aria-hidden="true" className={`shrink-0 opacity-60 ${flip ? 'rotate-180' : ''}`} />
      </Link>
      <div
        className={`invisible opacity-0 transition-opacity duration-150 group-hover/sub:visible group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:opacity-100 absolute top-0 -mt-1.5 ${flip ? 'end-full pe-1.5' : 'start-full ps-1.5'} min-w-[13rem] z-50`}
      >
        <ul className="rounded-xl border border-surface-border bg-surface-card shadow-lg-light p-1.5">
          {item.children.map((c) => (
            <li key={c.href}>
              <ItemLink item={c} className={panelLink} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function BarItem({ item, onRight }: { item: MenuItem; onRight: boolean }) {
  if (!item.children?.length) return <ItemLink item={item} className={barLink} />
  return (
    <div className="relative group">
      <Link prefetch={false} href={item.href} className={barLink}>
        {item.label}
        <ChevronDown size={14} aria-hidden="true" className="opacity-60 transition-transform group-hover:rotate-180" />
      </Link>
      <DropdownPanel alignEnd={onRight}>
        {item.children.map((c) => (
          <li key={c.href}>
            <PanelEntry item={c} flip={onRight} />
          </li>
        ))}
      </DropdownPanel>
    </div>
  )
}

function MoreItem({ items }: { items: MenuItem[] }) {
  return (
    <div className="relative group">
      <button type="button" aria-haspopup="true" className={barLink}>
        More
        <ChevronDown size={14} aria-hidden="true" className="opacity-60 transition-transform group-hover:rotate-180" />
      </button>
      <DropdownPanel alignEnd>
        {items.map((item) => (
          <li key={`${item.href}-${item.label}`}>
            <ItemLink item={item} className={panelLink} />
          </li>
        ))}
      </DropdownPanel>
    </div>
  )
}

export default function SiteHeader({ settings, categories }: Props) {
  const items = buildHeaderMenu(settings, categories)
  const { visible, more } = splitMenu(items, settings.nav.maxVisible)
  const { ctaLabel, ctaHref } = settings.nav
  const showSearch = settings.modules.blog

  return (
    <header className="sticky top-0 z-50 h-16 bg-surface-base/95 backdrop-blur border-b border-surface-border">
      <div className="max-w-page mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
        <Logo settings={settings} />

        <nav className="hidden lg:flex items-center gap-0.5 flex-1 justify-center" aria-label="Main">
          {visible.map((item, i) => (
            <BarItem key={`${item.href}-${item.label}`} item={item} onRight={i >= Math.ceil(visible.length / 2)} />
          ))}
          {more.length > 0 && <MoreItem items={more} />}
        </nav>

        <div className="hidden lg:flex items-center gap-0.5">
          {showSearch && (
            <Link prefetch={false} href="/search" aria-label="Search" className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-text-primary/80 hover:text-brand-primary hover:bg-surface-hover transition-colors">
              <Search size={19} />
            </Link>
          )}
          {ctaLabel && ctaHref && (
            <Link prefetch={false} href={ctaHref} className="btn btn-accent ms-2 !min-h-[40px] !py-2">
              {ctaLabel}
            </Link>
          )}
        </div>

        <MobileMenu items={items} ctaLabel={ctaLabel} ctaHref={ctaHref} showSearch={showSearch} />
      </div>
    </header>
  )
}
