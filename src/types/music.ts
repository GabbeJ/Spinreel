export type Genre =
  | 'Pop'
  | 'Rock'
  | 'Electronic'
  | 'Hip-Hop & R&B'
  | 'Indie & Alt'
  | 'Funk & Soul'
  | 'Hot Girls';

export type GenreFilter = 'All' | Genre | 'Saved' | 'Custom';

export type Decade = '70s' | '80s' | '90s' | '2000s' | '2010s' | '2020s';

export type DecadeFilter = 'All' | Decade;

export interface MusicVideo {
  id: string;
  title: string;
  artist: string;
  genre: Genre | string;
  year: number;
  decade: Decade;
  duration: string;
  views?: string;
  publishedText?: string;
  director?: string;
  isCustom?: boolean;
  discoveredQuery?: string;
}

export interface HistoryEntry {
  videoId: string;
  playedAt: number;
}

export type ViewMode = 'player' | 'saved' | 'history';
