import { apiClient } from './client';
import { API_ENDPOINTS } from '@/lib/config';
import {
  Musica,
  CreateMusicaRequest,
  UpdateMusicaRequest,
  MusicasResponse,
  MusicaResponse,
  ReorderMusicasRequest,
} from '@/types';

/**
 * Serviço de músicas (Setlist)
 * Gerencia CRUD completo de músicas por evento
 */
export class MusicasService {
  /**
   * Listar músicas de um evento
   */
  static async list(eventoId: number): Promise<Musica[]> {
    const response: MusicasResponse = await apiClient.get<MusicasResponse>(
      API_ENDPOINTS.EVENTO_MUSICAS(eventoId)
    );
    return response.musicas;
  }

  /**
   * Ver música específica
   */
  static async getById(
    eventoId: number,
    musicaId: number
  ): Promise<Musica> {
    const response: MusicaResponse = await apiClient.get<MusicaResponse>(
      API_ENDPOINTS.EVENTO_MUSICA_BY_ID(eventoId, musicaId)
    );
    return response.musica;
  }

  /**
   * Adicionar música
   */
  static async create(
    eventoId: number,
    data: CreateMusicaRequest
  ): Promise<Musica> {
    const response: MusicaResponse = await apiClient.post<MusicaResponse>(
      API_ENDPOINTS.EVENTO_MUSICAS(eventoId),
      data
    );
    return response.musica;
  }

  /**
   * Atualizar música
   */
  static async update(
    eventoId: number,
    musicaId: number,
    data: UpdateMusicaRequest
  ): Promise<Musica> {
    const response: MusicaResponse = await apiClient.put<MusicaResponse>(
      API_ENDPOINTS.EVENTO_MUSICA_BY_ID(eventoId, musicaId),
      data
    );
    return response.musica;
  }

  /**
   * Remover música
   */
  static async delete(eventoId: number, musicaId: number): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.EVENTO_MUSICA_BY_ID(eventoId, musicaId)
    );
  }

  /**
   * Reordenar setlist
   */
  static async reorder(
    eventoId: number,
    data: ReorderMusicasRequest
  ): Promise<void> {
    await apiClient.post(
      API_ENDPOINTS.EVENTO_MUSICAS_REORDER(eventoId),
      data
    );
  }
}
