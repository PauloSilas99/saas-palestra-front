import { apiClient } from './client';
import { API_ENDPOINTS } from '@/lib/config';
import {
  Musico,
  CreateMusicoRequest,
  UpdateMusicoRequest,
  MusicosResponse,
  MusicoResponse,
} from '@/types';

/**
 * Serviço de músicos
 * Gerencia CRUD completo de músicos por evento
 */
export class MusicosService {
  /**
   * Listar músicos de um evento
   */
  static async list(eventoId: number): Promise<Musico[]> {
    const response: MusicosResponse = await apiClient.get<MusicosResponse>(
      API_ENDPOINTS.EVENTO_MUSICOS(eventoId)
    );
    return response.musicos;
  }

  /**
   * Ver músico específico
   */
  static async getById(
    eventoId: number,
    musicoId: number
  ): Promise<Musico> {
    const response: MusicoResponse = await apiClient.get<MusicoResponse>(
      API_ENDPOINTS.EVENTO_MUSICO_BY_ID(eventoId, musicoId)
    );
    return response.musico;
  }

  /**
   * Adicionar músico
   */
  static async create(
    eventoId: number,
    data: CreateMusicoRequest
  ): Promise<Musico> {
    const response: MusicoResponse = await apiClient.post<MusicoResponse>(
      API_ENDPOINTS.EVENTO_MUSICOS(eventoId),
      data
    );
    return response.musico;
  }

  /**
   * Atualizar músico
   */
  static async update(
    eventoId: number,
    musicoId: number,
    data: UpdateMusicoRequest
  ): Promise<Musico> {
    const response: MusicoResponse = await apiClient.put<MusicoResponse>(
      API_ENDPOINTS.EVENTO_MUSICO_BY_ID(eventoId, musicoId),
      data
    );
    return response.musico;
  }

  /**
   * Remover músico
   */
  static async delete(eventoId: number, musicoId: number): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.EVENTO_MUSICO_BY_ID(eventoId, musicoId)
    );
  }
}
