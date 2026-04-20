// Matches the API schemas exactly

export interface Note {
  id: number;
  content: string;
}

export interface NoteDetail {
  id: number;
  content: string;
  created_at: string; // ISO 8601 string, e.g. "2026-04-14T10:30:00+00:00"
  updated_at?: string; // ISO 8601 string; present when the backend returns it
}

export interface NoteWithScore extends Note {
  score: number; // cosine similarity, 0-1, only present in semantic search
}

export interface NoteListResponse {
  total: number;
  search_type: 'semantic' | 'like' | null;
  page: number;
  limit: number;
  pages: number;
  items: Note[] | NoteWithScore[];
}

export interface NoteCreatedResponse {
  id: number;
  content: string;
  created: boolean;
}

export interface SimilarNote {
  id: number;
  content: string;
  score: number;
}

export interface NoteConflictDetail {
  message: string;
  similar_notes: SimilarNote[];
}
