import { Banda } from '@/types';

/**
 * Funções utilitárias para gerenciamento de autenticação local
 * Compatibilidade com armazenamento no localStorage
 */

export function getStoredAuth(): Banda | null {
  if (typeof window === 'undefined') return null;
  
  const stored = localStorage.getItem('auth');
  if (!stored) return null;

  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function storeAuth(banda: Banda): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('auth', JSON.stringify(banda));
}

export function clearAuth(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('auth');
  localStorage.removeItem('auth_token');
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

/**
 * Valida se um recurso pertence ao tenant atual
 * Esta é uma validação de segurança adicional no frontend.
 * A segurança real deve ser implementada no backend.
 * 
 * @param resourceBandId - ID da banda do recurso (ex: evento.band_id)
 * @param currentBandId - ID da banda atual do usuário
 * @returns true se o recurso pertence ao tenant atual
 */
export function validateResourceOwnership(
  resourceBandId: number,
  currentBandId: number | null
): boolean {
  if (!currentBandId) {
    return false;
  }
  return resourceBandId === currentBandId;
}
