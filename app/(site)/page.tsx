import Link from 'next/link'
import { sansProvisoire } from '@/lib/provisoire'
import { Galerie } from '@/components/site/Galerie'
import { HorairesCartes } from '@/components/site/HorairesCartes'
import { Icone } from '@/components/site/Icones'
import { NousTrouver } from '@/components/site/NousTrouver'
import { Photo } from '@/components/site/Photo'
import { Plaque, Titre } from '@/components/site/Plaque'
import { ProchaineMesse } from '@/components/site/ProchaineMesse'
import { Filets } from '@/components/site/Revelation'
import {
  getAnnonces, getArticleALaUne, getDernierAlbum, getEvenementsAVenir, getHoraires, getMouvements, getParametres,
} from '@/lib/data'
import { dateLongue, heure, jourNumero, jourSemaine, metaAlbum, moisCourt } from '@/lib/format'
import { messesParJour, photosVue } from '@/lib/vues'

export const revalidate = 300

export default async function Accueil() {
  const [p, groupes, une, annonces, evts, mouvements, album] = await Promise.all([
    getParametres(), getHoraires(), getArticleALaUne(), getAnnonces(3), getEvenementsAVenir(3), getMouvements(), getDernierAlbum(),
  ])
  const { accueil, cure, saint, don } = p
  const usages = [don.usage_1, don.usage_2, don.usage_3].filter(Boolean)

  return (
    <>
      {/* Héros */}
      <section className="heros" aria-labelledby="titre-heros">
        <Photo chemin={accueil.image_chemin} eager />
        <div className="wrap">
          <div className="contenu">
            <Plaque className="apparait">{p.paroisse.nom.toUpperCase()}</Plaque>
            {accueil.theme_label && <p className="theme-label apparait d1">{accueil.theme_label}</p>}
            <h1 id="titre-heros" className="apparait d1">{accueil.titre}</h1>
            {accueil.citation && <p className="citation apparait d2">{accueil.citation}</p>}
            <div className="boutons apparait d3">
              <Link className="btn btn-blanc" href="/horaires">Horaires des messes <span className="fl">→</span></Link>
              <Link className="btn btn-ligne-blanc" href="/agenda">Agenda</Link>
            </div>
          </div>
        </div>
      </section>
      <ProchaineMesse messes={messesParJour(groupes)} />

      {/* Horaires */}
      <section className="section reveal" id="horaires" aria-labelledby="t-horaires">
        <div className="wrap">
          <div className="tete">
            <Titre plaque="CÉLÉBRATIONS" avant="Horaires de la" accent="semaine" id="t-horaires" />
            <Link className="lien-fleche" href="/horaires">Tous les horaires</Link>
          </div>
          <HorairesCartes groupes={groupes} />
        </div>
      </section>

      {/* Accès rapide */}
      <section className="reveal" aria-label="Accès rapide" style={{ paddingBottom: 64 }}>
        <div className="wrap">
          <nav className="acces">
            <Link className="monte" href="/sacrements">{Icone.sacrements}<span>Sacrements<small>Baptême, mariage, funérailles…</small></span></Link>
            <Link className="monte" href="/agenda">{Icone.agenda}<span>Agenda<small>Les rendez-vous à venir</small></span></Link>
            <a className="monte" href="https://www.aelf.org/" target="_blank" rel="noopener noreferrer">{Icone.livre}<span>Aujourd&apos;hui<small>Lectures du jour</small></span></a>
            <Link className="monte" href="/photos">{Icone.photos}<span>Photos<small>Les albums des événements</small></span></Link>
            <Link className="monte" href="/intention-de-messe">{Icone.coeur}<span>Intention de messe<small>Faire célébrer une messe</small></span></Link>
            <Link className="monte" href="/contact">{Icone.lieu}<span>Nous trouver<small>Adresse et itinéraire</small></span></Link>
          </nav>
        </div>
      </section>

      {/* Mot du curé */}
      {cure.texte && (
        <section className="section bg-beige reveal" id="paroisse" aria-labelledby="t-mot">
          <div className="wrap mot">
            <Photo chemin={cure.image_chemin} alt={cure.nom} className="portrait toit monte" />
            <div className="monte">
              <Plaque>MOT DU CURÉ</Plaque>
              <h2 className="sr" id="t-mot">Mot du curé</h2>
              <blockquote>{cure.texte}</blockquote>
              <p className="signature">{cure.nom}<small>{cure.fonction}</small></p>
              <Link className="lien-fleche" href="/la-paroisse">Découvrir la paroisse</Link>
            </div>
          </div>
        </section>
      )}

      {/* Actualités */}
      <section className="section reveal" id="actualites" aria-labelledby="t-actus">
        <div className="wrap">
          <div className="tete">
            <Titre plaque="ACTUALITÉS" avant="La vie de la" accent="paroisse" id="t-actus" />
            <Link className="lien-fleche" href="/actualites">Toutes les actualités</Link>
          </div>
          <div className="actus">
            {une ? (
              <Link className="carte-une monte" href={`/actualites/${une.slug}`}>
                <Photo chemin={une.image_chemin} alt=""><Plaque>{une.categorie.toUpperCase()}</Plaque></Photo>
                <div className="corps">
                  <div className="meta">{dateLongue(une.date_publication)} · {une.auteur}</div>
                  <h3><span className="souligne">{une.titre}</span></h3>
                  {une.resume && <p>{une.resume}</p>}
                </div>
              </Link>
            ) : <p className="vide monte">Les actualités de la paroisse paraîtront ici.</p>}
            <div className="annonces monte" aria-label="Annonces de la semaine">
              {annonces.length ? annonces.map(a => (
                <Link className="annonce" href="/annonces" key={a.id}>
                  <span className="tag">{a.etiquette}</span><h3>{a.titre}</h3>{a.texte && <p>{a.texte}</p>}
                </Link>
              )) : <p className="annonce vide">Pas d&apos;annonce cette semaine.</p>}
            </div>
          </div>
        </div>
      </section>

      {/* Agenda */}
      <section className="section agenda reveal" id="agenda" aria-labelledby="t-agenda">
        <div className="wrap">
          <div className="tete">
            <Titre plaque="AGENDA" avant="Les prochains" accent="rendez-vous" id="t-agenda" />
            <Link className="lien-fleche" href="/agenda">Tout l&apos;agenda</Link>
          </div>
          {evts.length ? (
            <div className="evts">
              {evts.map(e => (
                <Link className="evt monte" href={`/agenda#evt-${e.id}`} key={e.id}>
                  <div className="date"><div className="jour">{jourNumero(e.debut)}</div><span className="mois">{moisCourt(e.debut)}</span></div>
                  <div><h3>{e.titre}</h3><p>{jourSemaine(e.debut)} · {heure(e.debut)}{e.lieu ? ` · ${e.lieu.toLowerCase()}` : ''}</p></div>
                </Link>
              ))}
            </div>
          ) : <p style={{ opacity: .85 }}>Aucun rendez-vous programmé pour le moment.</p>}
        </div>
      </section>

      {/* Vie paroissiale */}
      {mouvements.length > 0 && (
        <section className="section reveal" id="vie" aria-labelledby="t-vie">
          <div className="wrap">
            <div className="tete">
              <Titre plaque="VIE PAROISSIALE" avant="Mouvements et" accent="groupes" id="t-vie" />
              <Link className="lien-fleche" href="/mouvements">Tous les mouvements</Link>
            </div>
            <div className="rail">
              {mouvements.map((m, i) => (
                <Link className="monte" href={`/mouvements/${m.slug}`} key={m.id}>
                  <Photo chemin={m.image_chemin} clair={i % 2 === 0} mini alt="" />
                  <div className="corps"><h3>{m.nom}</h3><p>{[m.sous_titre, m.horaire].filter(Boolean).join(' · ')}</p></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Galerie */}
      <section className="section bg-pale reveal" id="galerie" aria-labelledby="t-galerie">
        <div className="wrap">
          <div className="tete">
            <Titre plaque="MÉDIATHÈQUE" avant="Dernier" accent="album" id="t-galerie" />
            <Link className="lien-fleche" href="/photos">Toutes les photos</Link>
          </div>
          {album ? (
            <>
              <Galerie photos={photosVue(album.photos)} />
              <div className="album-info">
                <div><h3>{album.titre}</h3><div className="meta">{metaAlbum(album.date_evenement, album.nb_photos)}</div></div>
                <Link className="btn btn-ligne" href={`/photos/${album.slug}`}>Voir l&apos;album <span className="fl">→</span></Link>
              </div>
            </>
          ) : <p className="vide">Les albums photo des événements de la paroisse paraîtront ici.</p>}
        </div>
      </section>

      {/* Saint Joachim */}
      <section className="section reveal" id="aujourdhui" aria-labelledby="t-saint">
        <div className="wrap saint">
          <div className="cadre monte">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/saint-joachim.png" alt="Saint Joachim tenant deux colombes, image du bandeau de la paroisse" width={122} height={175} />
            <Filets />
          </div>
          <div className="monte">
            <Plaque>NOTRE PATRON</Plaque>
            <h2 className="titre-section" id="t-saint">Saint <em>Joachim</em></h2>
            {saint.texte && <p style={{ marginTop: 20 }}>{saint.texte}</p>}
            {sansProvisoire(saint.fete) && <p className="fete">{sansProvisoire(saint.fete)}</p>}
            <Link className="lien-fleche" href="/prier-saint-joachim">Prier saint Joachim</Link>
          </div>
        </div>
      </section>

      <div className="separateur" aria-hidden="true"><svg viewBox="0 0 14 20"><path d="M7 0v20M1 6h12" /></svg></div>

      {/* Don */}
      <section className="section reveal" id="don" aria-labelledby="t-don" style={{ paddingTop: 48 }}>
        <div className="wrap don">
          <div className="texte monte">
            <Titre plaque="SOUTENIR LA PAROISSE" avant="Votre don fait" accent="vivre" apres="la paroisse" id="t-don" />
            <ul className="usages">
              {usages.map((u, i) => <li key={i}><b>{String(i + 1).padStart(2, '0')}</b><span>{u}</span></li>)}
            </ul>
          </div>
          <div className="forte monte">
            <h3>Faire un don</h3>
            {don.texte && <p>{don.texte}</p>}
            <div className="moyens">
              {(don.moyens.length ? don.moyens.map(m => m.nom) : ['Orange Money', 'MTN MoMo', 'Moov Money', 'Wave', 'Virement']).map(n => <span key={n}>{n}</span>)}
            </div>
            <Link className="btn btn-blanc" href="/don">Voir les moyens de don <span className="fl">→</span></Link>
          </div>
        </div>
      </section>

      {/* Nous trouver */}
      <section className="section bg-beige reveal" id="trouver" aria-labelledby="t-trouver">
        <NousTrouver p={p.paroisse} />
      </section>
    </>
  )
}
