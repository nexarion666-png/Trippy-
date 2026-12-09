export type XScoreMetrics = {
  created_at?: string;
  public_metrics?: {
    followers_count?: number;
    following_count?: number;
    tweet_count?: number;
    listed_count?: number;
    like_count?: number;
  };
};

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));
const logScore = (value: number, ceiling: number, maxPoints: number) =>
  clamp((Math.log10(Math.max(0, value) + 1) / Math.log10(ceiling + 1)) * maxPoints, maxPoints);

export function calculateInitialXScore(profile: XScoreMetrics) {
  const metrics = profile.public_metrics ?? {};
  const followers = Math.max(0, metrics.followers_count ?? 0);
  const following = Math.max(0, metrics.following_count ?? 0);
  const posts = Math.max(0, metrics.tweet_count ?? 0);
  const likes = Math.max(0, metrics.like_count ?? 0);
  const listed = Math.max(0, metrics.listed_count ?? 0);
  const created = profile.created_at ? new Date(profile.created_at).getTime() : Date.now();
  const ageDays = Number.isFinite(created) ? Math.max(0, (Date.now() - created) / 86400000) : 0;

  const breakdown = {
    accountAge: Math.round(clamp((ageDays / (365.25 * 5)) * 200, 200)),
    followers: Math.round(logScore(followers, 10000, 200)),
    posts: Math.round(logScore(posts, 5000, 150)),
    engagement: Math.round(logScore(likes, 10000, 250)),
    activityQuality: Math.round(
      clamp(logScore(listed, 100, 100) + (following === 0 ? 0 : clamp((followers / following) * 25, 0, 100)), 200)
    ),
  };
  const total = Math.min(1000, Object.values(breakdown).reduce((sum, points) => sum + points, 0));
  return {
    score: total,
    breakdown,
    estimated_usdt: Number((total * 0.1).toFixed(2)),
    estimated_trippy_tokens: total * 50,
  };
}
