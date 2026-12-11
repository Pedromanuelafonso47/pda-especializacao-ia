import type { PasswordCredential } from '../resources/identity/service'

/**
 * Fictitious test collectors. The passwords are documented in the README
 * ("Credenciais fictícias") and exist only in the simulated backend.
 * The stored credentials are PBKDF2 hashes precomputed with the same
 * parameters as service.ts; a unit test guards against drift.
 */
export const SEED_USERS = [
  {
    id: 'usr_ana',
    name: 'Ana Colecionadora',
    email: 'ana@example.test',
    password: 'ana-demo-2026',
  },
  {
    id: 'usr_bruno',
    name: 'Bruno Colecionador',
    email: 'bruno@example.test',
    password: 'bruno-demo-2026',
  },
] as const

export const SEED_CREDENTIALS: Record<string, PasswordCredential> = {
  usr_ana: {
    salt: 'AAECAwQFBgcICQoLDA0ODw==',
    hash: 'TmqT1b1JaEcq+Lq1Kve9fR6E77ML/fWnQQixtHlQr6g=',
  },
  usr_bruno: {
    salt: 'EBESExQVFhcYGRobHB0eHw==',
    hash: 'RpgUkIZDq1SncWPhflhmZ8BYUQcr22WzfoPcjoy9jDA=',
  },
}
