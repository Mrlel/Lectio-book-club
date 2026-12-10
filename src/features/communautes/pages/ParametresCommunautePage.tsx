import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { ChoixImage, TAILLE_MAX_IMAGE_MO } from '@/components/ui/ChoixImage'
import { CaseACocher, ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { SqueletteFormulaire, SqueletteListe } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { ErreurApi } from '@/lib/http'
import type {
  CodePermission,
  CodeRoleAttribuable,
  ConfigurationPermissions,
  ParametresCommunaute,
} from '@/types/api'
import {
  useChangerImage,
  useChangerStatut,
  useMembres,
  useModifierCommunaute,
  useModifierParametres,
  useModifierPermissions,
  useParametres,
  usePermissions,
  useSupprimerCommunaute,
  useTransfererPropriete,
} from '../api'
import { ChoixVisibilite } from '../components/ChoixVisibilite'
import { estProprietaire, peut } from '../roles'
import { schemaCommunaute } from '../schemas'
import { useCommunauteCourante } from '../contexte'

export function ParametresCommunautePage() {
  const communaute = useCommunauteCourante()
  const proprietaire = estProprietaire(communaute)

  if (!peut(communaute, 'communaute.modifier') && !proprietaire) {
    return (
      <EtatVide icone={Lock} titre="Accès réservé">
        Les paramètres sont gérés par les responsables de la communauté.
      </EtatVide>
    )
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <SectionImage />
      <SectionInformations />
      <SectionAdhesion />
      {proprietaire && <SectionPermissions />}
      {proprietaire && <ZoneSensible />}
    </div>
  )
}

/** Image facultative de la communauté (listes, en-tête). */
function SectionImage() {
  const communaute = useCommunauteCourante()
  const changement = useChangerImage(communaute.slug)
  const erreur = changement.error
  const erreurServeur =
    erreur instanceof ErreurApi
      ? (erreur.erreurs.image?.[0] ?? erreur.message)
      : (erreur?.message ?? null)

  return (
    <Carte titre="Image de la communauté" aparte="Facultative">
      <ChoixImage
        nom={communaute.nom}
        image={communaute.image_url}
        forme="carre"
        libelleChamp="Choisir l’image de la communauté"
        aide={`Affichée dans les listes de communautés et en tête de son espace. Sans image, les initiales du nom s’affichent. JPEG, PNG ou WebP, ${TAILLE_MAX_IMAGE_MO} Mo au maximum ; elle est recadrée au carré.`}
        envoi={changement.isPending && changement.variables !== null}
        retrait={changement.isPending && changement.variables === null}
        erreurServeur={erreurServeur}
        onEnvoyer={(fichier) => changement.mutate(fichier)}
        onRetirer={() => changement.mutate(null)}
      />
    </Carte>
  )
}

/** Message de confirmation discret, affiché quelques secondes après un enregistrement. */
function useConfirmation() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!visible) return
    const minuteur = setTimeout(() => setVisible(false), 4000)

    return () => clearTimeout(minuteur)
  }, [visible])

  return [visible, () => setVisible(true)] as const
}

function Enregistre({ visible }: { visible: boolean }) {
  return (
    <output className="text-[13px] text-succes">
      {visible ? 'Modifications enregistrées.' : ''}
    </output>
  )
}

type ValeursInformations = z.infer<typeof schemaCommunaute>

function SectionInformations() {
  const communaute = useCommunauteCourante()
  const modification = useModifierCommunaute(communaute.slug)
  const [enregistre, signalerEnregistre] = useConfirmation()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<ValeursInformations>({
    resolver: zodResolver(schemaCommunaute),
    defaultValues: {
      nom: communaute.nom,
      description: communaute.description ?? '',
      visibilite: communaute.visibilite,
    },
  })

  const soumettre = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      const misAJour = await modification.mutateAsync({
        ...valeurs,
        description: valeurs.description || null,
      })
      reset({
        nom: misAJour.nom,
        description: misAJour.description ?? '',
        visibilite: misAJour.visibilite,
      })
      signalerEnregistre()
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, ['nom', 'description', 'visibilite']),
      )
    }
  })

  return (
    <Carte titre="Informations">
      <form onSubmit={soumettre} noValidate className="flex flex-col gap-5">
        {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
        <ChampTexte
          libelle="Nom"
          aide="L’adresse de la communauté ne change pas."
          erreur={errors.nom?.message}
          {...register('nom')}
        />
        <ZoneTexte
          libelle="Description"
          facultatif
          erreur={errors.description?.message}
          {...register('description')}
        />
        <ChoixVisibilite
          enregistrement={register('visibilite')}
          erreur={errors.visibilite?.message}
        />
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Enregistre visible={enregistre} />
          <Bouton type="submit" enCours={modification.isPending} disabled={!isDirty}>
            Enregistrer
          </Bouton>
        </div>
      </form>
    </Carte>
  )
}

const schemaAdhesion = z.object({
  mode_adhesion: z.enum(['sur_invitation', 'sur_demande']),
  membres_peuvent_inviter: z.boolean(),
  moderation_prealable: z.boolean(),
  regles: z.string().max(5000, '5 000 caractères au maximum.'),
})
type ValeursAdhesion = z.infer<typeof schemaAdhesion>

function SectionAdhesion() {
  const communaute = useCommunauteCourante()
  const { data, isPending, isError, error, refetch } = useParametres(communaute.slug)

  return (
    <Carte titre="Adhésion et règles">
      {isPending ? (
        <SqueletteFormulaire champs={3} />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : (
        <FormulaireAdhesion parametres={data} />
      )}
    </Carte>
  )
}

function FormulaireAdhesion({ parametres }: { parametres: ParametresCommunaute }) {
  const communaute = useCommunauteCourante()
  const modification = useModifierParametres(communaute.slug)
  const [enregistre, signalerEnregistre] = useConfirmation()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const versFormulaire = (p: ParametresCommunaute): ValeursAdhesion => ({
    mode_adhesion: p.mode_adhesion,
    membres_peuvent_inviter: p.membres_peuvent_inviter,
    moderation_prealable: p.moderation_prealable,
    regles: p.regles ?? '',
  })

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<ValeursAdhesion>({
    resolver: zodResolver(schemaAdhesion),
    defaultValues: versFormulaire(parametres),
  })

  const soumettre = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      const misAJour = await modification.mutateAsync({
        ...valeurs,
        regles: valeurs.regles.trim() || null,
      })
      reset(versFormulaire(misAJour))
      signalerEnregistre()
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'mode_adhesion',
          'membres_peuvent_inviter',
          'moderation_prealable',
          'regles',
        ]),
      )
    }
  })

  return (
    <form onSubmit={soumettre} noValidate className="flex flex-col gap-5">
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
      <ListeDeroulante
        libelle="Mode d’adhésion"
        erreur={errors.mode_adhesion?.message}
        {...register('mode_adhesion')}
      >
        <option value="sur_invitation">Sur invitation uniquement</option>
        <option value="sur_demande">Sur demande, validée par un responsable</option>
      </ListeDeroulante>
      <CaseACocher
        libelle="Les membres peuvent inviter"
        description="Sinon, seuls les rôles disposant de la permission « Inviter des membres » le peuvent."
        {...register('membres_peuvent_inviter')}
      />
      <CaseACocher
        libelle="Modération préalable des publications"
        description="Les publications des membres attendent la validation d’un modérateur avant d’être visibles."
        {...register('moderation_prealable')}
      />
      <ZoneTexte
        libelle="Règles de la communauté"
        facultatif
        rows={6}
        erreur={errors.regles?.message}
        {...register('regles')}
      />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Enregistre visible={enregistre} />
        <Bouton type="submit" enCours={modification.isPending} disabled={!isDirty}>
          Enregistrer
        </Bouton>
      </div>
    </form>
  )
}

function SectionPermissions() {
  const communaute = useCommunauteCourante()
  const { data, isPending, isError, error, refetch } = usePermissions(communaute.slug)

  return (
    <Carte
      titre="Permissions des rôles"
      aparte="Le propriétaire dispose toujours de toutes les permissions."
    >
      {isPending ? (
        <SqueletteListe nombre={4} />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : (
        <MatricePermissions configuration={data} />
      )}
    </Carte>
  )
}

function MatricePermissions({ configuration }: { configuration: ConfigurationPermissions }) {
  const communaute = useCommunauteCourante()
  const modification = useModifierPermissions(communaute.slug)
  const [matrice, setMatrice] = useState(configuration.matrice)
  const [enregistre, signalerEnregistre] = useConfirmation()

  const modifiee = JSON.stringify(matrice) !== JSON.stringify(configuration.matrice)
  const groupes = new Map<string, ConfigurationPermissions['permissions']>()
  for (const permission of configuration.permissions) {
    groupes.set(permission.groupe, [...(groupes.get(permission.groupe) ?? []), permission])
  }

  const basculer = (role: CodeRoleAttribuable, permission: CodePermission, valeur: boolean) =>
    setMatrice((actuelle) => ({ ...actuelle, [role]: { ...actuelle[role], [permission]: valeur } }))

  return (
    <div className="flex flex-col gap-4">
      {modification.isError && <Alerte ton="erreur">{modification.error.message}</Alerte>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <caption className="sr-only">Permissions accordées à chaque rôle</caption>
          <thead>
            <tr className="border-b border-ligne text-[13px] text-encre-douce">
              <th scope="col" className="py-2 pr-4 font-medium">
                Permission
              </th>
              {configuration.roles.map((role) => (
                <th key={role.code} scope="col" className="w-28 px-2 py-2 text-center font-medium">
                  {role.libelle}
                </th>
              ))}
            </tr>
          </thead>
          {[...groupes].map(([groupe, permissions]) => (
            <tbody key={groupe}>
              <tr>
                <th
                  colSpan={configuration.roles.length + 1}
                  scope="colgroup"
                  className="pt-4 pb-1 titre-display text-lg font-medium"
                >
                  {groupe}
                </th>
              </tr>
              {permissions.map((permission) => (
                <tr key={permission.code} className="border-b border-ligne last:border-b-0">
                  <th scope="row" className="py-2.5 pr-4 font-normal">
                    {permission.libelle}
                  </th>
                  {configuration.roles.map((role) => (
                    <td key={role.code} className="px-2 py-2.5 text-center">
                      <input
                        type="checkbox"
                        className="size-4.5 accent-accent"
                        aria-label={`${permission.libelle} — ${role.libelle}`}
                        checked={matrice[role.code]?.[permission.code] ?? false}
                        onChange={(evenement) =>
                          basculer(role.code, permission.code, evenement.target.checked)
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Enregistre visible={enregistre} />
        <Bouton
          variante="secondaire"
          disabled={!modifiee || modification.isPending}
          onClick={() => setMatrice(configuration.matrice)}
        >
          Annuler les changements
        </Bouton>
        <Bouton
          enCours={modification.isPending}
          disabled={!modifiee}
          onClick={() =>
            modification.mutate(matrice, {
              onSuccess: (nouvelle) => {
                setMatrice(nouvelle.matrice)
                signalerEnregistre()
              },
            })
          }
        >
          Enregistrer les permissions
        </Bouton>
      </div>
    </div>
  )
}

function ZoneSensible() {
  const communaute = useCommunauteCourante()
  const statut = useChangerStatut(communaute.slug)
  const [modale, setModale] = useState<'transfert' | 'suppression' | null>(null)
  const fermee = communaute.statut === 'fermee'

  return (
    <Carte titre="Zone sensible" className="border-danger/30">
      <ul className="flex flex-col">
        <li className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="max-w-md">
            <p className="font-semibold">
              {fermee ? 'Rouvrir la communauté' : 'Fermer la communauté'}
            </p>
            <p className="text-[13px] text-encre-douce">
              {fermee
                ? 'Les membres retrouveront l’accès à la communauté.'
                : 'Les membres perdent l’accès, sans que rien ne soit supprimé. Réversible à tout moment.'}
            </p>
            {statut.isError && (
              <p role="alert" className="mt-1 text-[13px] text-danger">
                {statut.error.message}
              </p>
            )}
          </div>
          <Bouton
            variante="secondaire"
            enCours={statut.isPending}
            onClick={() => statut.mutate(fermee ? 'reopen' : 'close')}
          >
            {fermee ? 'Rouvrir' : 'Fermer'}
          </Bouton>
        </li>
        <li className="flex flex-wrap items-center justify-between gap-3 border-t border-ligne py-3">
          <div className="max-w-md">
            <p className="font-semibold">Transférer la propriété</p>
            <p className="text-[13px] text-encre-douce">
              Vous deviendrez administrateur de la communauté.
            </p>
          </div>
          <Bouton variante="secondaire" onClick={() => setModale('transfert')}>
            Transférer
          </Bouton>
        </li>
        <li className="flex flex-wrap items-center justify-between gap-3 border-t border-ligne py-3">
          <div className="max-w-md">
            <p className="font-semibold">Supprimer la communauté</p>
            <p className="text-[13px] text-encre-douce">Elle disparaît pour tous ses membres.</p>
          </div>
          <Bouton variante="danger" onClick={() => setModale('suppression')}>
            Supprimer
          </Bouton>
        </li>
      </ul>

      <ModaleTransfert ouverte={modale === 'transfert'} onFermer={() => setModale(null)} />
      <ModaleSuppression ouverte={modale === 'suppression'} onFermer={() => setModale(null)} />
    </Carte>
  )
}

const schemaTransfert = z.object({
  membre_id: z.string().min(1, 'Choisissez un membre.'),
  password: z.string().min(1, 'Confirmez avec votre mot de passe.'),
})
type ValeursTransfert = z.infer<typeof schemaTransfert>

function ModaleTransfert({ ouverte, onFermer }: { ouverte: boolean; onFermer: () => void }) {
  const communaute = useCommunauteCourante()
  const transfert = useTransfererPropriete(communaute.slug)
  const membres = useMembres(communaute.slug, {}, ouverte)
  const candidats = (membres.data?.pages.flatMap((page) => page.data) ?? []).filter(
    (membre) => !membre.est_moi,
  )
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ValeursTransfert>({
    resolver: zodResolver(schemaTransfert),
    defaultValues: { membre_id: '', password: '' },
  })

  const fermer = () => {
    reset()
    setErreurGenerale(null)
    onFermer()
  }

  const soumettre = handleSubmit(async ({ membre_id: membreId, password }) => {
    setErreurGenerale(null)
    try {
      await transfert.mutateAsync({ membreId, password })
      fermer()
    } catch (erreur) {
      setErreurGenerale(appliquerErreursServeur(erreur, setError, ['membre_id', 'password']))
    }
  })

  return (
    <Modale
      ouverte={ouverte}
      onFermer={fermer}
      titre="Transférer la propriété"
      description="Le nouveau propriétaire disposera de tous les droits, y compris celui de vous retirer votre rôle."
    >
      <form onSubmit={soumettre} noValidate className="flex flex-col gap-4">
        {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
        {membres.isPending ? (
          <SqueletteListe nombre={3} avecVignette />
        ) : candidats.length === 0 ? (
          <Alerte>Aucun autre membre ne peut encore recevoir la propriété.</Alerte>
        ) : (
          <ListeDeroulante
            libelle="Nouveau propriétaire"
            erreur={errors.membre_id?.message}
            {...register('membre_id')}
          >
            <option value="">Choisir un membre…</option>
            {candidats.map((membre) => (
              <option key={membre.id} value={membre.id}>
                {membre.utilisateur.nom} (@{membre.utilisateur.pseudo}) — {membre.role.libelle}
              </option>
            ))}
          </ListeDeroulante>
        )}
        <ChampTexte
          libelle="Votre mot de passe"
          type="password"
          autoComplete="current-password"
          erreur={errors.password?.message}
          {...register('password')}
        />
        <div className="flex flex-wrap justify-end gap-2.5">
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton
            type="submit"
            variante="danger"
            enCours={transfert.isPending}
            disabled={candidats.length === 0}
          >
            Transférer
          </Bouton>
        </div>
      </form>
    </Modale>
  )
}

const schemaSuppression = z.object({
  password: z.string().min(1, 'Confirmez avec votre mot de passe.'),
})

function ModaleSuppression({ ouverte, onFermer }: { ouverte: boolean; onFermer: () => void }) {
  const communaute = useCommunauteCourante()
  const suppression = useSupprimerCommunaute(communaute.slug)
  const navigate = useNavigate()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<{ password: string }>({
    resolver: zodResolver(schemaSuppression),
    defaultValues: { password: '' },
  })

  const fermer = () => {
    reset()
    setErreurGenerale(null)
    onFermer()
  }

  const soumettre = handleSubmit(async ({ password }) => {
    setErreurGenerale(null)
    try {
      await suppression.mutateAsync(password)
      navigate('/communautes', { replace: true })
    } catch (erreur) {
      setErreurGenerale(appliquerErreursServeur(erreur, setError, ['password']))
    }
  })

  return (
    <Modale
      ouverte={ouverte}
      onFermer={fermer}
      titre={`Supprimer « ${communaute.nom} » ?`}
      description="Tous les membres perdront l’accès à la communauté et à son contenu."
    >
      <form onSubmit={soumettre} noValidate className="flex flex-col gap-4">
        {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
        <ChampTexte
          libelle="Votre mot de passe"
          type="password"
          autoComplete="current-password"
          erreur={errors.password?.message}
          {...register('password')}
        />
        <div className="flex flex-wrap justify-end gap-2.5">
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton type="submit" variante="danger" enCours={suppression.isPending}>
            Supprimer la communauté
          </Bouton>
        </div>
      </form>
    </Modale>
  )
}
