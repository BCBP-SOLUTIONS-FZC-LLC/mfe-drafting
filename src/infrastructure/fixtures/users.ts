import type { Users } from '../../application/ports/users'

/** Names for the ids the fixtures use (`user-1`, ...). Anything else is `missing`. */
export const FIXTURE_USERS: Readonly<Record<string, string>> = {
  'user-1': 'Amina Rahman',
  'user-2': 'Jonas Becker',
  'user-3': 'Priya Nair',
}

export function fixtureUsers(): Users {
  return {
    batch: (ids) =>
      Promise.resolve({
        users: Object.fromEntries(ids.filter((id) => id in FIXTURE_USERS).map((id) => [id, FIXTURE_USERS[id]])),
        missing: ids.filter((id) => !(id in FIXTURE_USERS)),
      }),
  }
}
