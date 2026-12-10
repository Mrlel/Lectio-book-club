import type { CompteursVocabulaire } from '@/types/api'

/** Répartition des mots par statut (barre empilée et légende). */
export function BarreMaitrise({ compteurs }: { compteurs: CompteursVocabulaire }) {
  const parts = [
    {
      cle: 'maitrise',
      libelle: 'Maîtrisé',
      nombre: compteurs.maitrise,
      classe: 'bg-encre border-encre',
    },
    {
      cle: 'en_apprentissage',
      libelle: 'En apprentissage',
      nombre: compteurs.en_apprentissage,
      classe: 'bg-accent border-accent',
    },
    {
      cle: 'nouveau',
      libelle: 'Nouveau',
      nombre: compteurs.nouveau,
      classe: 'bg-surligneur border-encre',
    },
  ]

  return (
    <div>
      {compteurs.tous > 0 && (
        <div aria-hidden="true" className="flex h-3.5">
          {parts.map(
            ({ cle, nombre, classe }) =>
              nombre > 0 && (
                <div key={cle} className={`border ${classe}`} style={{ flex: nombre }} />
              ),
          )}
        </div>
      )}
      <dl className="mt-3.5 flex flex-col gap-1.5">
        {parts.map(({ cle, libelle, nombre, classe }) => (
          <div key={cle} className="flex justify-between gap-3">
            <dt className="inline-flex items-center gap-2 etiquette">
              <span aria-hidden="true" className={`size-[9px] rounded-full border ${classe}`} />
              {libelle}
            </dt>
            <dd className="etiquette">{nombre}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
