'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Menu, Search, X } from 'lucide-react'
import type { MenuItem } from '@/lib/nav'

interface Props {
  items: MenuItem[]
  ctaLabel?: string
  ctaHref?: string
  showSearch: boolean
}

type Level = 1 | 2 | 3

const entryClass: Record<Level, string> = {
  1: 'flex items-center min-h-[48px] px-3 rounded-lg text-[17px] font-medium text-text-primary hover:bg-surface-hover',
  2: 'flex items-center min-h-[44px] ps-8 pe-3 rounded-lg text-[15px] text-text-muted hover:bg-surface-hover hover:text-text-primary',
  3: 'flex items-center min-h-[44px] ps-12 pe-3 rounded-lg text-[14px] text-text-muted hover:bg-surface-hover hover:text-text-primary',
}

function Entry({ item, onNavigate, level = 1, className = '' }: { item: MenuItem; onNavigate: () => void; level?: Level; className?: string }) {
  const external = /^https?:\/\//i.test(item.href) || item.href.startsWith('mailto:')
  const props = {
    onClick: onNavigate,
    className: `${entryClass[level]} ${className}`.trim(),
    ...(item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
  }
  return external || item.newTab ? (
    <a href={item.href} {...props}>
      {item.label}
    </a>
  ) : (
    <Link prefetch={false} href={item.href} {...props}>
      {item.label}
    </Link>
  )
}

/** A sub-category. When it has topics (level 3), a button next to it shows or hides them. */
function SubEntry({ item, onNavigate }: { item: MenuItem; onNavigate: () => void }) {
  const [open, setOpen] = useState(false)
  if (!item.children?.length) return <Entry item={item} level={2} onNavigate={onNavigate} />
  return (
    <div>
      <div className="flex items-center">
        <Entry item={item} level={2} onNavigate={onNavigate} className="flex-1 min-w-0" />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={`${open ? 'Hide' : 'Show'} topics in ${item.label}`}
          className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-lg text-text-muted hover:bg-surface-hover"
        >
          <ChevronDown size={18} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && item.children.map((c) => <Entry key={c.href} item={c} level={3} onNavigate={onNavigate} />)}
    </div>
  )
}

export default function MobileMenu({ items, ctaLabel, ctaHref, showSearch }: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="w-11 h-11 -me-2 inline-flex items-center justify-center rounded-lg text-text-primary active:bg-surface-hover"
      >
        <Menu size={24} />
      </button>

      {/* Rendered on <body>: the header's backdrop blur would otherwise pin "fixed" to the header strip. */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Menu">
            <button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              onClick={() => setOpen(false)}
              className="absolute inset-0 w-full h-full bg-black/40 animate-fade-in cursor-default"
            />
            <div className="absolute inset-y-0 end-0 w-[min(88vw,22rem)] bg-surface-base shadow-lg-light flex flex-col animate-fade-in">
              <div className="flex items-center justify-between h-16 px-4 border-b border-surface-border">
                <span className="font-heading font-bold text-text-primary">Menu</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="w-11 h-11 -me-2 inline-flex items-center justify-center rounded-lg active:bg-surface-hover"
                >
                  <X size={22} />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3" aria-label="Mobile">
                {showSearch && (
                  <Link prefetch={false}
                    href="/search"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 min-h-[48px] px-3 rounded-lg text-text-primary hover:bg-surface-hover"
                  >
                    <Search size={18} /> Search
                  </Link>
                )}
                {items.map((item) => (
                  <div key={`${item.href}-${item.label}`}>
                    <Entry item={item} onNavigate={() => setOpen(false)} />
                    {item.children?.map((c) => (
                      <SubEntry key={c.href} item={c} onNavigate={() => setOpen(false)} />
                    ))}
                  </div>
                ))}
              </nav>
              {ctaLabel && ctaHref && (
                <div className="p-4 border-t border-surface-border">
                  <Link prefetch={false} href={ctaHref} onClick={() => setOpen(false)} className="btn btn-accent w-full">
                    {ctaLabel}
                  </Link>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
