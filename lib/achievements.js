/**
 * Achievement progress — one place that knows which user stat each
 * achievement key measures. Used by the profile tab and /achievements.
 */
export function achievementMetric(user, a) {
  if (!user) return 0;
  switch (a.key) {
    case "first-party": return user.partiesHosted || 0;
    case "party-joiner": return user.partiesJoined || 0;
    case "party-marathon": return user.partyHours || 0;
    case "friends-5": return user.friendsCount || 0;
    case "explorer": return (user.categoriesWatched || []).length;
    case "reactor": return user.reactionsCount || 0;
    case "subs-1m": return user.subscriberCount || 0;
    case "uploads-10": return user.uploadsCount || 0;
    case "views-100k": return user.totalViews || 0;
    case "bounty-hero": return user.bountiesFulfilled || 0;
    default: return user.hoursWatched || 0; // hours-100, hours-500
  }
}

export function achievementProgress(user, a) {
  const metric = achievementMetric(user, a);
  const threshold = a.threshold || 1;
  const unlocked = metric >= threshold;
  const pct = unlocked ? 100 : Math.min(100, Math.floor((metric / threshold) * 100));
  return { metric, pct, unlocked };
}
