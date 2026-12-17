import { FormulaireParametres, type ChampParam } from '@/components/admin/FormulaireParametres'
import { urlBaseImages } from '@/lib/admin-data'
import { supabaseAdmin } from '@/lib/supabase'

const SECTIONS: { cle: 'paroisse' | 'accueil' | 'cure' | 'saint' | 'don'; titre: string; aide?: string; champs: ChampParam[] }[] = [
  { cle: 'accueil', titre: 'Accueil (grande image et thème de l’année)', champs: [
    { nom: 'image_chemin', label: 'Grande photo de l’accueil', type: 'image' },
    { nom: 'theme_label', label: 'Petit titre', aide: 'Ex. « Thème de l’année pastorale 2026-2027 »' },
    { nom: 'titre', label: 'Grand titre' },
    { nom: 'citation', label: 'Citation', type: 'long' },
  ] },
  { cle: 'cure', titre: 'Mot du curé', champs: [
    { nom: 'texte', label: 'Texte', type: 'long' },
    { nom: 'nom', label: 'Nom', aide: 'Ex. « Père Jean Kouassi »' },
    { nom: 'fonction', label: 'Fonction' },
    { nom: 'image_chemin', label: 'Portrait', type: 'image' },
  ] },
  { cle: 'paroisse', titre: 'Coordonnées de la paroisse', champs: [
    { nom: 'nom', label: 'Nom' }, { nom: 'lieu', label: 'Quartier' }, { nom: 'diocese', label: 'Diocèse' },
    { nom: 'adresse', label: 'Adresse' }, { nom: 'reperes', label: 'Repères', aide: 'Ex. « Derrière la pharmacie … »' },
    { nom: 'secretariat', label: 'Heures du secrétariat' }, { nom: 'telephone', label: 'Téléphone' }, { nom: 'email', label: 'E-mail' },
    { nom: 'latitude', label: 'Latitude', aide: 'Pour afficher le plan. Dans Google Maps : clic droit sur l’église, le premier nombre.' },
    { nom: 'longitude', label: 'Longitude', aide: 'Le second nombre.' },
    { nom: 'lien_itineraire', label: 'Lien Google Maps (facultatif)', aide: 'Adresse commençant par https://' },
    { nom: 'facebook', label: 'Page Facebook', aide: 'https://…' }, { nom: 'whatsapp', label: 'Lien WhatsApp (chaîne ou groupe)', aide: 'https://…' },
    { nom: 'youtube', label: 'Chaîne YouTube', aide: 'https://…' },
  ] },
  { cle: 'don', titre: 'Dons', champs: [
    { nom: 'texte', label: 'Texte de présentation', type: 'long' },
    { nom: 'usage_1', label: 'Usage 01' }, { nom: 'usage_2', label: 'Usage 02' }, { nom: 'usage_3', label: 'Usage 03' },
    { nom: 'moyens', label: 'Moyens de don', type: 'long', aide: 'Une ligne par moyen : Nom | numéro | titulaire. Ex. « Wave | +225 07 00 00 00 00 | Paroisse Saint Joachim ». Ne publiez que des numéros validés par le trésorier.' },
  ] },
  { cle: 'saint', titre: 'Saint Joachim', champs: [
    { nom: 'texte', label: 'Présentation', type: 'long' }, { nom: 'fete', label: 'Fête patronale' },
  ] },
]

export default async function Parametres() {
  const { data } = await supabaseAdmin().from('parametres').select('cle, valeur')
  const vals = Object.fromEntries((data ?? []).map(l => [l.cle, l.valeur as Record<string, unknown>]))
  const base = urlBaseImages()
  return (
    <>
      <div className="a-tete"><div><h1>Paramètres</h1><p>Textes et coordonnées utilisés sur tout le site.</p></div></div>
      {SECTIONS.map(s => {
        const v = { ...(vals[s.cle] ?? {}) } as Record<string, unknown>
        if (s.cle === 'don') v.moyens = ((v.moyens as { nom: string; numero: string; titulaire: string }[]) ?? []).map(m => [m.nom, m.numero, m.titulaire].filter(Boolean).join(' | ')).join('\n')
        const valeurs = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x ?? '')]))
        return (
          <section className="a-panneau" key={s.cle} id={s.cle}>
            <h2>{s.titre}</h2>
            <FormulaireParametres key={JSON.stringify(valeurs)} cle={s.cle} champs={s.champs} valeurs={valeurs} urlBase={base} />
          </section>
        )
      })}
    </>
  )
}
