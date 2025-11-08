import { apiClient } from './client';
import { API_ENDPOINTS } from '@/lib/config';
import {
  Evento,
  CreateEventoRequest,
  UpdateEventoRequest,
  EventosResponse,
  EventoResponse,
  CreateEventoResponse,
} from '@/types';

/**
 * Serviço de eventos
 * Gerencia CRUD completo de eventos
 */
export class EventosService {
  /**
   * Listar eventos da banda
   */
  static async list(): Promise<Evento[]> {
    const response: EventosResponse = await apiClient.get<EventosResponse>(
      API_ENDPOINTS.EVENTOS
    );
    return response.eventos;
  }

  /**
   * Ver evento específico
   */
  static async getById(id: number): Promise<Evento | null> {
    const response = await apiClient.get<EventoResponse | null>(
      API_ENDPOINTS.EVENTO_BY_ID(id),
      { allowNotFound: true }
    );

    if (!response) {
      return null;
    }

    return response.evento;
  }

  /**
   * Criar evento
   */
  static async create(data: CreateEventoRequest): Promise<Evento> {
    const response: CreateEventoResponse = await apiClient.post<CreateEventoResponse>(
      API_ENDPOINTS.EVENTOS,
      data
    );
    return response.evento;
  }

  /**
   * Atualizar evento
   */
  static async update(
    id: number,
    data: UpdateEventoRequest
  ): Promise<Evento> {
    const response: EventoResponse = await apiClient.put<EventoResponse>(
      API_ENDPOINTS.EVENTO_BY_ID(id),
      data
    );
    return response.evento;
  }

  /**
   * Deletar evento
   */
  static async delete(id: number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.EVENTO_BY_ID(id));
  }
}
