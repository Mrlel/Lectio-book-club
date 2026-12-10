import type {
  CodePermission,
  CodeRole,
  CodeRoleAttribuable,
  Communaute,
  Visibilite,
} from '@/types/api'

/** Niveaux hiérarchiques (identiques à l'énumération RoleCommunaute du serveur). */
export const NIVEAUX: Record<CodeRole, number> = {
  proprietaire: 100,
  administrateur: 80,
  moderateur: 50,
  membre: 10,
}

export const LIBELLES_ROLES: Record<CodeRole, string> = {
  proprietaire: 'Propriétaire',
  administrateur: 'Administrateur',
  moderateur: 'Modérateur',
  membre: 'Membre',
}

const ATTRIBUABLES: CodeRoleAttribuable[] = ['administrateur', 'moderateur', 'membre']

/** Rôles qu'un membre peut attribuer : strictement inférieurs au sien. */
export function rolesAttribuablesPar(role: CodeRole | undefined): CodeRoleAttribuable[] {
  if (!role) return []

  return ATTRIBUABLES.filter((code) => NIVEAUX[code] < NIVEAUX[role])
}

/**
 * Indique si l'interface doit proposer une action. Purement cosmétique :
 * le serveur vérifie toujours la permission lui-même.
 */
export function peut(communaute: Communaute | undefined, permission: CodePermission): boolean {
  return communaute?.mes_permissions?.includes(permission) ?? false
}

export function estProprietaire(communaute: Communaute | undefined): boolean {
  return communaute?.mon_role?.code === 'proprietaire'
}

export function libelleVisibilite(visibilite: Visibilite): string {
  return visibilite === 'privee' ? 'Communauté privée' : 'Communauté publique'
}
