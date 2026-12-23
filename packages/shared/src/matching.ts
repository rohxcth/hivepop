import type { MatchingPlayer, MatchingResult, GenderPreference } from './types';

/**
 * Team matching algorithm.
 *
 * Hard rules (never broken):
 *  1. Every player has at least one mutual on the team
 *  2. The mutual links connect the whole team (connected subgraph)
 *  3. No blocked pair on the same team
 *  4. Gender preference respected
 *  5. Players with no mutuals attending are never placed — they are returned as unmatched
 *
 * Soft goals (in order):
 *  1. Place as many players as possible
 *  2. Avoid repeat teammates from past Hives
 *  3. Mix close and distant connections
 *  4. Randomise between equally good results
 */

export interface MatchingOptions {
  targetSize: number;   // default 5
  minSize: number;      // default 4
  maxSize: number;      // default 6
  attempts: number;     // number of random seeds to try; default 200
  seed?: string;        // force a specific seed (for reproducibility)
}

const DEFAULT_OPTIONS: MatchingOptions = {
  targetSize: 5,
  minSize: 4,
  maxSize: 6,
  attempts: 200,
};

// ─── Public API ───────────────────────────────────────────────────────────────

export function matchPlayers(
  players: MatchingPlayer[],
  options: Partial<MatchingOptions> = {},
): MatchingResult {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Players who have no mutuals among the attending set cannot be placed
  const attendingIds = new Set(players.map((p) => p.id));
  const eligible: MatchingPlayer[] = [];
  const noMutuals: string[] = [];

  for (const p of players) {
    const attendingMutuals = [...p.mutualIds].filter((id) => attendingIds.has(id));
    if (attendingMutuals.length === 0) {
      noMutuals.push(p.id);
    } else {
      eligible.push(p);
    }
  }

  let best: MatchingResult | null = null;
  const seedsToTry = opts.seed ? [opts.seed] : generateSeeds(opts.attempts);

  for (const seed of seedsToTry) {
    const result = attemptMatch(eligible, opts, seed);
    result.unmatched = [...result.unmatched, ...noMutuals];
    if (!best || scoreResult(result, eligible.length) > scoreResult(best, eligible.length)) {
      best = result;
    }
  }

  return best!;
}

// ─── Single attempt ───────────────────────────────────────────────────────────

function attemptMatch(
  players: MatchingPlayer[],
  opts: MatchingOptions,
  seed: string,
): MatchingResult {
  const rng = seededRng(seed);

  // Sort: least-connected first (fewest mutuals among attendees), with jitter
  const sorted = [...players].sort((a, b) => {
    const diff = a.mutualIds.size - b.mutualIds.size;
    return diff !== 0 ? diff : rng() - 0.5;
  });

  const unassigned = new Set(sorted.map((p) => p.id));
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const teams: string[][] = [];

  for (const player of sorted) {
    if (!unassigned.has(player.id)) continue;

    const team = growTeam(player, unassigned, playerMap, opts, rng);
    if (team.length >= opts.minSize) {
      teams.push(team);
      for (const id of team) unassigned.delete(id);
    }
  }

  // Try to merge remaining players into existing teams (up to maxSize)
  const stillUnassigned = [...unassigned];
  const finalUnmatched: string[] = [];

  for (const id of stillUnassigned) {
    const player = playerMap.get(id)!;
    let placed = false;

    for (const team of teams) {
      if (team.length >= opts.maxSize) continue;
      if (!canJoinTeam(player, team, playerMap)) continue;

      team.push(id);
      placed = true;
      break;
    }

    if (!placed) finalUnmatched.push(id);
  }

  return {
    teams,
    unmatched: finalUnmatched,
    seed,
    score: 0, // filled by scoreResult
  };
}

// ─── Team growth ──────────────────────────────────────────────────────────────

function growTeam(
  seed: MatchingPlayer,
  unassigned: Set<string>,
  playerMap: Map<string, MatchingPlayer>,
  opts: MatchingOptions,
  rng: () => number,
): string[] {
  const team: string[] = [seed.id];
  const teamSet = new Set([seed.id]);

  // Grow to targetSize in the initial pass; maxSize is reserved for the merge phase
  while (team.length < opts.targetSize) {
    // Candidates: unassigned players who are mutual with someone on the team
    // and who can join without breaking hard rules
    const candidates: string[] = [];

    for (const memberId of team) {
      const member = playerMap.get(memberId)!;
      for (const mutualId of member.mutualIds) {
        if (!unassigned.has(mutualId) || teamSet.has(mutualId)) continue;
        const candidate = playerMap.get(mutualId)!;
        if (canJoinTeam(candidate, team, playerMap)) {
          candidates.push(mutualId);
        }
      }
    }

    if (candidates.length === 0) break;

    // Prefer candidates who are past teammates with fewest existing mutual links (mix connections)
    // then randomise
    const scored = candidates.map((id) => {
      const p = playerMap.get(id)!;
      const repeatPenalty = team.filter((tid) => p.pastTeammateIds.has(tid)).length;
      const mutualOverlap = team.filter((tid) => p.mutualIds.has(tid)).length;
      return { id, score: -repeatPenalty * 10 + mutualOverlap + rng() };
    });
    scored.sort((a, b) => b.score - a.score);

    const chosen = scored[0].id;
    team.push(chosen);
    teamSet.add(chosen);
  }

  return team;
}

// ─── Hard rule checks ─────────────────────────────────────────────────────────

function canJoinTeam(
  player: MatchingPlayer,
  team: string[],
  playerMap: Map<string, MatchingPlayer>,
): boolean {
  // 1. No blocked pair
  for (const memberId of team) {
    const member = playerMap.get(memberId)!;
    if (player.blockedIds.has(memberId) || member.blockedIds.has(player.id)) {
      return false;
    }
  }

  // 2. Player must have at least one mutual on the team
  const hasMutual = team.some((id) => player.mutualIds.has(id));
  if (!hasMutual) return false;

  // 3. Gender preference
  if (!genderPreferenceOk(player, team, playerMap)) return false;

  return true;
}

function genderPreferenceOk(
  player: MatchingPlayer,
  team: string[],
  playerMap: Map<string, MatchingPlayer>,
): boolean {
  if (player.genderPreference === 'none') return true;

  const teamMembers = team.map((id) => playerMap.get(id)!);

  if (player.genderPreference === 'at_least_one_same') {
    if (player.gender === null) return true;
    return teamMembers.some((m) => m.gender === player.gender);
  }

  if (player.genderPreference === 'only_same') {
    if (player.gender === null) return true;
    return teamMembers.every((m) => m.gender === null || m.gender === player.gender);
  }

  return true;
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

function scoreResult(result: MatchingResult, totalEligible: number): number {
  const placed = totalEligible - result.unmatched.length;
  return placed * 1000 - result.unmatched.length;
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function generateSeeds(count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    Math.random().toString(36).slice(2) + i,
  );
}

/** Mulberry32 — fast, seedable, deterministic PRNG */
function seededRng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = (Math.imul(h, 16777619) >>> 0);
  }
  let s = h >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
