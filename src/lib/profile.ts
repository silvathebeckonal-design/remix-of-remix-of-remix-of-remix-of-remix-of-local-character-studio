export type Profile = { name: string; avatar: string; bio: string };

export function isValidName(name: string) {
  return name.trim().length > 0 && name.trim().length <= 40;
}

/** Preserve existing offline profiles without keeping online identity fields. */
export function migrateProfile(profile: { name?: string; displayName?: string; username?: string; avatar: string; bio: string }): Profile {
  return { name: profile.name || profile.displayName || profile.username || "", avatar: profile.avatar, bio: profile.bio };
}