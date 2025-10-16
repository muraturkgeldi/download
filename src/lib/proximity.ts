import { locToPoint } from "./locationMap";

export function proximityScore(currentLoc?: string, taskLoc?: string): number {
  const a = locToPoint(currentLoc);
  const b = locToPoint(taskLoc);
  if (!a || !b) return 9999;
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.hypot(dx, dy);
}
