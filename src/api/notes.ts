import { apiClient } from './client';
import type { NoteListResponse, NoteDetail, NoteCreatedResponse } from '../types/note';

// Fetch all notes, or search if `search` is provided
export const getNotes = async (params?: {
  search?: string;
  search_type?: 'semantic' | 'like';
  top_k?: number;
  sort_by?: 'id' | 'content' | 'created_at' | 'updated_at';
  order_by?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}): Promise<NoteListResponse> => {
  const { data } = await apiClient.get('/notes', { params });
  return data;
};

// Fetch a single note by ID
export const getNoteById = async (id: number): Promise<NoteDetail> => {
  const { data } = await apiClient.get(`/notes/${id}`);
  return data;
};

// Create a new note
export const createNote = async (content: string): Promise<NoteCreatedResponse> => {
  const { data } = await apiClient.post('/notes', { content });
  return data;
};

// Delete a note by ID
export const deleteNote = async (id: number): Promise<void> => {
  await apiClient.delete(`/notes/${id}`);
};
