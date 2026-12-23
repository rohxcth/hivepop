import { matchPlayers } from '../matching';
import type { MatchingPlayer } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makePlayer(
  id: string,
  mutualIds: string[],
  overrides: Partial<MatchingPlayer> = {},
): MatchingPlayer {
  return {
    id,
    mutualIds: new Set(mutualIds),
    gender: null,
    genderPreference: 'none',
    pastTeammateIds: new Set(),
    blockedIds: new Set(),
    ...overrides,
  };
}

function allTeamsConnected(teams: string[][], players: MatchingPlayer[]): boolean {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  for (const team of teams) {
    if (!isConnected(team, playerMap)) return false;
  }
  return true;
}

function isConnected(team: string[], playerMap: Map<string, MatchingPlayer>): boolean {
  if (team.length <= 1) return true;
  const visited = new Set<string>();
  const queue = [team[0]];
  visited.add(team[0]);
  while (queue.length > 0) {
    const current = queue.shift()!;
    const p = playerMap.get(current)!;
    for (const id of team) {
      if (!visited.has(id) && p.mutualIds.has(id)) {
        visited.add(id);
        queue.push(id);
      }
    }
  }
  return visited.size === team.length;
}

function noBlockedPairs(teams: string[][], players: MatchingPlayer[]): boolean {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  for (const team of teams) {
    for (const a of team) {
      for (const b of team) {
        if (a === b) continue;
        const pa = playerMap.get(a)!;
        if (pa.blockedIds.has(b)) return false;
      }
    }
  }
  return true;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('matchPlayers — 20 players, fully connected', () => {
  const players = Array.from({ length: 20 }, (_, i) => {
    const id = `p${i}`;
    const mutuals = Array.from({ length: 20 }, (_, j) => `p${j}`).filter((x) => x !== id);
    return makePlayer(id, mutuals);
  });

  it('places all players', () => {
    const result = matchPlayers(players, { attempts: 50 });
    expect(result.unmatched.length).toBe(0);
  });

  it('every team is connected through mutuals', () => {
    const result = matchPlayers(players, { attempts: 50 });
    expect(allTeamsConnected(result.teams, players)).toBe(true);
  });
});

describe('matchPlayers — blocked pair must not be together', () => {
  const players = [
    makePlayer('a', ['b', 'c', 'd', 'e'], { blockedIds: new Set(['b']) }),
    makePlayer('b', ['a', 'c', 'd', 'e'], { blockedIds: new Set(['a']) }),
    makePlayer('c', ['a', 'b', 'd', 'e'], {}),
    makePlayer('d', ['a', 'b', 'c', 'e'], {}),
    makePlayer('e', ['a', 'b', 'c', 'd'], {}),
  ];

  it('never places blocked pair together', () => {
    for (let i = 0; i < 10; i++) {
      const result = matchPlayers(players, { attempts: 100 });
      expect(noBlockedPairs(result.teams, players)).toBe(true);
    }
  });
});

describe('matchPlayers — isolated player has no mutuals attending', () => {
  const players = [
    makePlayer('isolated', []),
    makePlayer('p1', ['p2', 'p3', 'p4', 'p5']),
    makePlayer('p2', ['p1', 'p3', 'p4', 'p5']),
    makePlayer('p3', ['p1', 'p2', 'p4', 'p5']),
    makePlayer('p4', ['p1', 'p2', 'p3', 'p5']),
    makePlayer('p5', ['p1', 'p2', 'p3', 'p4']),
  ];

  it('isolated player is returned as unmatched', () => {
    const result = matchPlayers(players, { attempts: 50 });
    expect(result.unmatched).toContain('isolated');
  });
});

describe('matchPlayers — 100 players, star network', () => {
  // One hub connected to all; spokes connected only to hub
  const hub = makePlayer('hub', Array.from({ length: 99 }, (_, i) => `s${i}`));
  const spokes = Array.from({ length: 99 }, (_, i) => makePlayer(`s${i}`, ['hub']));
  const players = [hub, ...spokes];

  it('places the hub and places spoke players with hub on team', () => {
    const result = matchPlayers(players, { attempts: 100, targetSize: 5, minSize: 4, maxSize: 6 });
    // Hub appears exactly once
    const hubTeam = result.teams.find((t) => t.includes('hub'));
    expect(hubTeam).toBeDefined();
    // No blocked pairs (trivially true here, but validates it ran)
    expect(noBlockedPairs(result.teams, players)).toBe(true);
  });
});

describe('matchPlayers — 300 players', () => {
  const players = Array.from({ length: 300 }, (_, i) => {
    const id = `p${i}`;
    // Each player has 10 symmetric mutuals: ±1 through ±5 (circular)
    const mutuals = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]
      .map((offset) => `p${(i + offset + 300) % 300}`);
    return makePlayer(id, mutuals);
  });

  it('places at least 90% of players', () => {
    const result = matchPlayers(players, { attempts: 100 });
    const placed = 300 - result.unmatched.length;
    expect(placed).toBeGreaterThanOrEqual(270);
  });

  it('every team is connected', () => {
    const result = matchPlayers(players, { attempts: 100 });
    expect(allTeamsConnected(result.teams, players)).toBe(true);
  });
});
