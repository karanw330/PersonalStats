import type { DashboardData, ImportedProject } from '../types';

export type Win = { key: string; label: string; number: string; title: string; line: string };
export type History = { target?: number; phases?: string[]; seen: string[] };

export function observe(data: DashboardData, projects: ImportedProject[], last: History) {
  const wins: Win[] = [];
  const seen = new Set(last.seen);
  const target = data.goals.leetcodeTarget;
  const { solved, username } = data.leetcode;
  const key = JSON.stringify(['lc', username, target]);
  if (target > 0 && solved != null && solved >= target && !seen.has(key)) {
    // An already satisfied edit isn't a new solve.
    if (last.target === undefined || last.target === target) {
      wins.push({ key, label: 'LeetCode', number: String(target), title: 'Target reached',
        line: target === 100 ? 'Three digits, Karan. Remember 38?' :
          ['That last green tick was yours, Karan.', 'One stubborn problem at a time.', 'Look how far you’ve come, Karan.'][target % 3] });
    }
    seen.add(key);
  }

  const phases: string[] = [];
  for (const project of [{ id: 'aws-billing', name: 'AWS Billing', phases: data.phases }, ...projects]) {
    for (const phase of project.phases) {
      if (!phase.milestones.length) continue;
      const key = JSON.stringify([project.id, phase.id]);
      phases.push(key);
      if (seen.has(key) || !phase.milestones.every(item => item.done)) continue;
      // Previously completed work on first unlock or project import stays quiet.
      if (last.phases?.includes(key)) {
        wins.push({ key, label: project.name, number: 'M' + phase.id, title: phase.title,
          line: project.phases.every(p => p.milestones.length && p.milestones.every(m => m.done))
            ? 'The entire roadmap. Every last box.' : 'Milestone complete. Take a bow, Karan.' });
      }
      seen.add(key);
    }
  }
  return { wins, history: { target, phases, seen: [...seen] } };
}
