import { useQuery, useQueryClient } from '@tanstack/react-query'
import { MailCheck } from 'lucide-react'
import { useEffect } from 'react'
import { useSearchParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { ChargementBloc } from '@/components/ui/Chargement'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { verifierEmail } from '../api'
import type { ParametresVerification } from '../api'
import { BoutonRenvoyerVerification } from '../components/BoutonRenvoyerVerification'
import { CLE_UTILISATEUR, useUtilisateurConnecte } from '../session'

function lireParametres(parametres: URLSearchParams): ParametresVerification | null {
  const id = parametres.get('id')
  const hash = parametres.get('hash')
  const expires = parametres.get('expires')
  const signature = parametres.get('signature')

  return id && hash && expires && signature ? { id, hash, expires, signature } : null
}

/**
 * Deux usages : rappel « vérifiez votre boîte mail » après l'inscription,
 * et validation du lien reçu (paramètres signés dans l'URL).
 */
export function VerificationEmailPage() {
  const utilisateur = useUtilisateurConnecte()
  const [parametres] = useSearchParams()
  const lien = lireParametres(parametres)

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <EnTetePage titre="Vérification de l’adresse e-mail" />
      {lien ? (
        <ValidationLien lien={lien} />
      ) : utilisateur.email_verifie ? (
        <Alerte ton="succes" titre="Adresse vérifiée">
          Votre adresse {utilisateur.email} est confirmée.
        </Alerte>
      ) : (
        <Carte>
          <div className="flex flex-col items-start gap-4">
            <MailCheck aria-hidden="true" className="size-8 text-accent" strokeWidth={1.6} />
            <p className="titre-display text-xl">Consultez votre boîte de réception</p>
            <p className="text-encre-douce">
              Un lien de confirmation a été envoyé à{' '}
              <strong className="text-encre">{utilisateur.email}</strong>. Ouvrez-le pour activer
              toutes les fonctions de votre compte, comme la création d’une communauté.
            </p>
            <BoutonRenvoyerVerification />
          </div>
        </Carte>
      )}
    </div>
  )
}

function ValidationLien({ lien }: { lien: ParametresVerification }) {
  const queryClient = useQueryClient()
  const verification = useQuery({
    queryKey: ['verification-email', lien],
    queryFn: () => verifierEmail(lien),
    staleTime: Infinity,
    retry: false,
  })

  useEffect(() => {
    if (verification.isSuccess) {
      void queryClient.invalidateQueries({ queryKey: CLE_UTILISATEUR })
    }
  }, [verification.isSuccess, queryClient])

  if (verification.isPending) {
    return <ChargementBloc libelle="Vérification du lien…" />
  }

  if (verification.isError) {
    return (
      <Alerte ton="erreur" titre="Ce lien n’est pas valide">
        <p>
          Il a peut-être expiré, ou il a été ouvert depuis un autre compte que celui auquel il était
          destiné. Demandez un nouveau lien :
        </p>
        <div className="mt-3">
          <BoutonRenvoyerVerification />
        </div>
      </Alerte>
    )
  }

  return (
    <Alerte
      ton="succes"
      titre="Adresse confirmée"
      action={<BoutonLien to="/tableau-de-bord">Continuer</BoutonLien>}
    >
      Merci ! Votre compte est entièrement activé.
    </Alerte>
  )
}
