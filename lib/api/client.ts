import { API_BASE_URL } from '@/lib/config';
import { getAuthToken, clearAuth } from '@/lib/auth';

interface RequestOptions {
  includeAuth?: boolean;
  allowNotFound?: boolean;
}

/**
 * Cliente HTTP centralizado para comunicação com a API
 * Gerencia autenticação, headers e tratamento de erros
 */
class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private getHeaders(includeAuth: boolean = true): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (includeAuth) {
      const token = getAuthToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  private async handleResponse<T>(
    response: Response,
    options: RequestOptions = {}
  ): Promise<T> {
    if (options.allowNotFound && response.status === 404) {
      return null as T;
    }

    // Se não autorizado, limpar autenticação
    if (response.status === 401) {
      clearAuth();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new Error('Sessão expirada. Faça login novamente.');
    }

    // Se proibido (403), usuário não tem permissão para acessar o recurso
    if (response.status === 403) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message ||
          errorData.error ||
          'Você não tem permissão para acessar este recurso. Este recurso pertence a outro tenant.'
      );
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));

      // Tratar erros de validação do Laravel
      if (errorData.errors) {
        const firstError = Object.values(errorData.errors)[0];
        const errorMessage = Array.isArray(firstError)
          ? firstError[0]
          : String(firstError);
        throw new Error(errorMessage || 'Erro de validação');
      }

      throw new Error(
        errorData.message ||
          errorData.error ||
          `Erro na requisição (${response.status}). Tente novamente.`
      );
    }

    return response.json();
  }

  async get<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const includeAuth = options.includeAuth ?? true;
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'GET',
      headers: this.getHeaders(includeAuth),
    });

    return this.handleResponse<T>(response, options);
  }

  async post<T>(
    endpoint: string,
    data?: unknown,
    options: RequestOptions = {}
  ): Promise<T> {
    const includeAuth = options.includeAuth ?? true;
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers: this.getHeaders(includeAuth),
      body: data ? JSON.stringify(data) : undefined,
    });

    return this.handleResponse<T>(response, options);
  }

  async put<T>(
    endpoint: string,
    data?: unknown,
    options: RequestOptions = {}
  ): Promise<T> {
    const includeAuth = options.includeAuth ?? true;
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'PUT',
      headers: this.getHeaders(includeAuth),
      body: data ? JSON.stringify(data) : undefined,
    });

    return this.handleResponse<T>(response, options);
  }

  async delete<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const includeAuth = options.includeAuth ?? true;
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'DELETE',
      headers: this.getHeaders(includeAuth),
    });

    return this.handleResponse<T>(response, options);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
