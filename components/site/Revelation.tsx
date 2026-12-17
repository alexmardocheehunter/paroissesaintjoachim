'use client'
import { useEffect } from 'react'

// Apparition au défilement (.reveal -> .vu) et tracé des cadres à double filet, comme dans la maquette.
export function Revelation() {
  useEffect(() => {
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = 'IntersectionObserver' in window && !reduit
      ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io?.unobserve(e.target) } }), { threshold: 0.15 })
      : null
    const suivre = () => document.querySelectorAll('.reveal:not(.vu):not([data-suivi])').forEach(s => {
      s.setAttribute('data-suivi', '')
      if (io) io.observe(s); else s.classList.add('vu')
    })
    const cadres = () => document.querySelectorAll<SVGSVGElement>('.cadre svg.filets').forEach(sv => {
      const b = sv.getBoundingClientRect(), w = b.width, h = b.height
      if (!w) return
      ;([[sv.querySelector('.r1'), 1], [sv.querySelector('.r2'), 6]] as const).forEach(([r, o]) => {
        if (!r) return
        r.setAttribute('x', String(o)); r.setAttribute('y', String(o))
        r.setAttribute('width', String(Math.max(0, w - 2 * o))); r.setAttribute('height', String(Math.max(0, h - 2 * o)))
        ;(r as SVGElement).style.setProperty('--l', String(2 * (w + h)))
      })
    })
    suivre(); cadres()
    const mo = new MutationObserver(() => { suivre(); cadres() })
    mo.observe(document.body, { childList: true, subtree: true })
    addEventListener('resize', cadres)
    // Filet de sécurité : rien ne reste invisible.
    const t = setTimeout(() => document.querySelectorAll('.reveal').forEach(s => {
      const r = s.getBoundingClientRect(); if (r.top < innerHeight) s.classList.add('vu')
    }), 1500)
    return () => { io?.disconnect(); mo.disconnect(); removeEventListener('resize', cadres); clearTimeout(t) }
  }, [])
  return null
}

export function Filets() {
  return <svg className="filets" aria-hidden="true"><rect className="r1" strokeWidth="2" /><rect className="r2" strokeWidth="1" /></svg>
}
