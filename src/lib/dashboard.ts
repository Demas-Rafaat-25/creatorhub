import { cacheLife } from "next/cache";

export type UserStats = {
  totalViews: number;
  followers: number;
  drafts: number;
};

export async function getUserStats(): Promise<UserStats> {
  "use cache";
  cacheLife("minutes");

  // Simulated DB / API fetch
  await new Promise<void>((resolve) => setTimeout(resolve, 600));
  return { totalViews: 12840, followers: 342, drafts: 3 };
}
