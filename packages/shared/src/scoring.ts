import type { ScoreInput, ScoreOutput } from './types';

/**
 * Calculate points for a completed challenge.
 *
 * Base: 100 points (configurable via challenge.base_points)
 * Speed: up to 100 points
 *   - At or under target time: full 100 speed points
 *   - Falls linearly to 0 at 2× target time
 *   - Beyond 2× target: 0 speed points
 *
 * Retries keep the original unlock time, so failed attempts cost time.
 */
export function calculateScore(input: ScoreInput): ScoreOutput {
  const { basePoints, targetTimeMinutes, unlockedAt, submittedAt } = input;

  const elapsedMs = submittedAt.getTime() - unlockedAt.getTime();
  const elapsedMinutes = elapsedMs / 60_000;

  const maxSpeedPoints = 100;
  const doubleTarget = targetTimeMinutes * 2;

  let speedPoints: number;
  if (elapsedMinutes <= targetTimeMinutes) {
    speedPoints = maxSpeedPoints;
  } else if (elapsedMinutes >= doubleTarget) {
    speedPoints = 0;
  } else {
    // Linear decay from 100 to 0 between target and 2× target
    const overage = elapsedMinutes - targetTimeMinutes;
    const window = targetTimeMinutes; // size of the decay window
    speedPoints = Math.round(maxSpeedPoints * (1 - overage / window));
  }

  return {
    basePoints,
    speedPoints,
    totalPoints: basePoints + speedPoints,
    elapsedMinutes,
  };
}
