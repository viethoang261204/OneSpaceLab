import type { GameLoader } from './types.ts';
export const loadGame: GameLoader = {
  meteor: () => import('./Meteor.tsx'), memory: () => import('./Memory.tsx'), assemble: () => import('./Assemble.tsx'), navigator: () => import('./Navigator.tsx'),
  bughunt: () => import('./Bughunt.tsx'), gates: () => import('./Gates.tsx'), typing: () => import('./Typing.tsx'), boss: () => import('./Boss.tsx'),
};
