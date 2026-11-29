export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Administrador general',
  INSTITUTION_ADMIN: 'Administrador institucional',
  RECEPTIONIST: 'Recepción',
  DOCTOR: 'Médico',
  PATIENT: 'Paciente',
}

export const ROLE_HOME: Record<string, string> = {
  PATIENT: '/portal/paciente',
  SUPER_ADMIN: '/portal/admin',
  INSTITUTION_ADMIN: '/portal/clinica',
  RECEPTIONIST: '/portal/clinica',
  DOCTOR: '/portal/clinica',
}

export function roleLabel(role?: string | null): string {
  if (!role) {
    return 'Usuario'
  }
  return ROLE_LABELS[role] ?? role
}

export function defaultPortalForRole(role?: string | null): string {
  if (!role) {
    return '/'
  }
  return ROLE_HOME[role] ?? '/'
}

export function portalLabelForRole(role?: string | null): string {
  if (role === 'PATIENT') {
    return 'Mi portal'
  }
  if (role === 'SUPER_ADMIN') {
    return 'Panel de administración'
  }
  if (role) {
    return 'Panel de la clínica'
  }
  return 'Mi panel'
}
