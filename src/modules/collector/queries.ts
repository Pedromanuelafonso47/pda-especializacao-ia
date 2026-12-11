import { queryOptions } from '@tanstack/react-query'
import { fetchProfile } from './api'

/** The profile is private to its collector. */
export const profileKeys = {
  detail: (userId: string) => ['private', userId, 'profile'] as const,
}

export const profileQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: profileKeys.detail(userId),
    queryFn: ({ signal }) => fetchProfile(signal),
    staleTime: 0,
  })
