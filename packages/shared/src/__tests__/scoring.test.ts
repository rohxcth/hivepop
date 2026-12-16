import { calculateScore } from '../scoring';

const base = (mins: number) => ({
  basePoints: 100,
  targetTimeMinutes: 20,
  unlockedAt: new Date('2027-02-25T18:00:00Z'),
  submittedAt: new Date(new Date('2027-02-25T18:00:00Z').getTime() + mins * 60_000),
});

describe('calculateScore', () => {
  it('awards full speed points at exactly target time', () => {
    const result = calculateScore(base(20));
    expect(result.speedPoints).toBe(100);
    expect(result.totalPoints).toBe(200);
  });

  it('awards full speed points under target time', () => {
    const result = calculateScore(base(10));
    expect(result.speedPoints).toBe(100);
  });

  it('awards 50 speed points at 1.5× target time (30 min)', () => {
    const result = calculateScore(base(30));
    expect(result.speedPoints).toBe(50);
    expect(result.totalPoints).toBe(150);
  });

  it('awards 0 speed points at exactly 2× target time', () => {
    const result = calculateScore(base(40));
    expect(result.speedPoints).toBe(0);
    expect(result.totalPoints).toBe(100);
  });

  it('awards 0 speed points beyond 2× target time', () => {
    const result = calculateScore(base(60));
    expect(result.speedPoints).toBe(0);
  });

  it('records elapsed time correctly', () => {
    const result = calculateScore(base(30));
    expect(result.elapsedMinutes).toBeCloseTo(30, 1);
  });
});
