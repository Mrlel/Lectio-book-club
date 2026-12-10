import { useMutation } from '@tanstack/react-query'
import { Bouton } from '@/components/ui/Bouton'
import { renvoyerVerification } from '../api'

/** Renvoie l'e-mail de vérification et indique le résultat à côté du bouton. */
export function BoutonRenvoyerVerification({ className }: { className?: string }) {
  const envoi = useMutation({ mutationFn: renvoyerVerification })

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Bouton
        variante="secondaire"
        onClick={() => envoi.mutate()}
        enCours={envoi.isPending}
        disabled={envoi.isSuccess}
        className={className}
      >
        {envoi.isSuccess ? 'E-mail envoyé' : 'Renvoyer l’e-mail'}
      </Bouton>
      <output className="text-[13px]">
        {envoi.isSuccess && (
          <span className="text-succes">Un nouveau lien vient de vous être envoyé.</span>
        )}
        {envoi.isError && <span className="text-danger">{envoi.error.message}</span>}
      </output>
    </div>
  )
}
