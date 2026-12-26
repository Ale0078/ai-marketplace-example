import type { ArtifactType, Part } from './types';

export const GLYPHS: Record<ArtifactType, string> = {
  plugin: 'M2 2H14V14H2ZM2 6H14',
  skill: 'M8 2A6 6 0 1 1 7.99 2Z',
  agent: 'M8 2L14.5 13.5H1.5Z',
  command: 'M5.5 2.5H14.5L10.5 13.5H1.5Z',
  hook: 'M8 1.5L13.6 4.75V11.25L8 14.5L2.4 11.25V4.75Z',
  mod: 'M8 1.2L14.8 8L8 14.8L1.2 8Z',
  mcp: 'M2 3H6.6V13H2ZM9.4 3H14V13H9.4Z',
};

export const LABELS: Record<ArtifactType, string> = {
  plugin: 'Plugin',
  skill: 'Skill',
  agent: 'Agent',
  command: 'Command',
  hook: 'Hook',
  mod: 'Mod',
  mcp: 'MCP server',
};

export const PLURALS: Record<ArtifactType, string> = {
  plugin: 'Plugins',
  skill: 'Skills',
  agent: 'Agents',
  command: 'Commands',
  hook: 'Hooks',
  mod: 'Mods',
  mcp: 'MCP servers',
};

const inSentence = (label: string) => (label.startsWith('MCP') ? label : label.toLowerCase());

export const pluralInSentence = (type: ArtifactType) => inSentence(PLURALS[type]);

/** "2 skills, 1 agent" */
export function summarize(parts: Part[]): string {
  const counts = new Map<ArtifactType, number>();
  for (const { type } of parts) counts.set(type, (counts.get(type) ?? 0) + 1);
  return [...counts]
    .map(([type, n]) => `${n} ${inSentence(n === 1 ? LABELS[type] : PLURALS[type])}`.replaceAll(' ', ' '))
    .join(', ');
}
