import type { ComponentType } from 'react';
import type { GameData, GameId } from '../../shared/types.ts';
export interface GameProps {
  data: GameData; lessonId: number;
  skin: string; // màu tàu Rô học sinh đang mặc
  /** Gọi ĐÚNG MỘT LẦN khi ván kết thúc. score 0-100 (>=40 1 sao, >=70 2 sao, >=90 3 sao). lines: tối đa 3 câu thống kê ngắn. */
  onFinish: (r: { score: number; won: boolean; lines: string[] }) => void;
}
export interface GameModule { Game: ComponentType<GameProps>; how: string[] /* 2-3 câu hướng dẫn, gồm phím và chạm */ }
export type GameLoader = Record<GameId, () => Promise<GameModule>>;
