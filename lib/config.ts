/**
 * Configurações da aplicação
 * Para produção, usar variáveis de ambiente
 */

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api';

export const API_ENDPOINTS = {
  // Autenticação
  REGISTER: '/register',
  LOGIN: '/login',
  LOGOUT: '/logout',
  ME: '/me',
  
  // Eventos
  EVENTOS: '/eventos',
  EVENTO_BY_ID: (id: number) => `/eventos/${id}`,
  
  // Músicos
  EVENTO_MUSICOS: (eventoId: number) => `/eventos/${eventoId}/musicos`,
  EVENTO_MUSICO_BY_ID: (eventoId: number, musicoId: number) => `/eventos/${eventoId}/musicos/${musicoId}`,
  
  // Músicas
  EVENTO_MUSICAS: (eventoId: number) => `/eventos/${eventoId}/musicas`,
  EVENTO_MUSICA_BY_ID: (eventoId: number, musicaId: number) => `/eventos/${eventoId}/musicas/${musicaId}`,
  EVENTO_MUSICAS_REORDER: (eventoId: number) => `/eventos/${eventoId}/musicas/reorder`,
} as const;
