'use server'
import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase'

export type EtatFormulaire = { ok: boolean; message: string; erreurs?: Record<string, string> }

const schema = z.object({
  nom: z.string().trim().min(2, 'Indiquez votre nom').max(120),
  telephone: z.string().trim().regex(/^[+\d][\d\s.-]{5,28}$/, 'Numéro de téléphone invalide'),
  email: z.union([z.literal(''), z.string().trim().email('Adresse e-mail invalide').max(160)]),
  intention: z.string().trim().min(3, "Précisez l'intention").max(1000, '1000 caractères maximum'),
  date_souhaitee: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  messe_souhaitee: z.string().trim().max(120),
})

const LIMITE_PAR_HEURE = 5

export async function envoyerIntention(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  // Champ piège invisible : rempli seulement par les robots.
  if (String(fd.get('site_web') ?? '') !== '') return { ok: true, message: 'Merci, votre demande a bien été envoyée.' }

  const r = schema.safeParse({
    nom: fd.get('nom') ?? '', telephone: fd.get('telephone') ?? '', email: fd.get('email') ?? '',
    intention: fd.get('intention') ?? '', date_souhaitee: fd.get('date_souhaitee') ?? '', messe_souhaitee: fd.get('messe_souhaitee') ?? '',
  })
  if (!r.success) {
    const erreurs: Record<string, string> = {}
    for (const i of r.error.issues) erreurs[String(i.path[0])] ??= i.message
    return { ok: false, message: 'Merci de corriger les champs indiqués.', erreurs }
  }

  try {
    const db = supabaseAdmin()
    const h = await headers()
    const ip = (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'inconnu').trim()
    const cle = 'intention:' + createHash('sha256').update(ip + (process.env.ADMIN_SESSION_SECRET ?? '')).digest('hex').slice(0, 32)
    const { data: t } = await db.from('admin_tentatives').select('*').eq('cle', cle).maybeSingle()
    const fenetreExpiree = !t || Date.now() - new Date(t.premier_echec).getTime() > 3600e3
    if (!fenetreExpiree && t.echecs >= LIMITE_PAR_HEURE)
      return { ok: false, message: 'Vous avez déjà envoyé plusieurs demandes. Merci de réessayer plus tard ou de contacter le secrétariat.' }
    await db.from('admin_tentatives').upsert({
      cle, echecs: fenetreExpiree ? 1 : t.echecs + 1, premier_echec: fenetreExpiree ? new Date().toISOString() : t.premier_echec,
    })

    const v = r.data
    const { error } = await db.from('intentions_messe').insert({
      nom: v.nom, telephone: v.telephone, email: v.email || null, intention: v.intention,
      date_souhaitee: v.date_souhaitee || null, messe_souhaitee: v.messe_souhaitee || null, statut: 'nouvelle',
    })
    if (error) throw new Error(error.message)
    return { ok: true, message: 'Merci, votre demande a bien été envoyée. Le secrétariat vous recontactera pour confirmer la date et l’offrande.' }
  } catch (e) {
    console.error('[intention]', e)
    return { ok: false, message: "L'envoi n'a pas abouti. Réessayez dans quelques minutes ou contactez le secrétariat." }
  }
}
