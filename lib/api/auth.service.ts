import { apiClient } from './client';
import { API_ENDPOINTS } from '@/lib/config';
import {
  RegisterRequest,
  LoginRequest,
  RegisterResponse,
  LoginResponse,
  MeResponse,
  Banda,
} from '@/types';
import { storeAuth, clearAuth, getAuthToken } from '@/lib/auth';

/**
 * Serviço de autenticação
 * Gerencia registro, login, logout e verificação de banda logada
 */
export class AuthService {
  /**
   * Registrar nova banda
   */
  static async register(
    data: RegisterRequest
  ): Promise<{ banda: Banda; token: string }> {
    const response: RegisterResponse = await apiClient.post<RegisterResponse>(
      API_ENDPOINTS.REGISTER,
      data,
      { includeAuth: false } // Não precisa de autenticação
    );

    // Armazenar token
    if (response.token) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', response.token);
        // Armazenar dados da banda
        storeAuth(response.banda);
      }
    }

    return {
      banda: response.banda,
      token: response.token,
    };
  }

  /**
   * Login
   */
  static async login(
    email: string,
    password: string
  ): Promise<{ banda: Banda; token: string }> {
    const loginData: LoginRequest = { email, password };
    const response: LoginResponse = await apiClient.post<LoginResponse>(
      API_ENDPOINTS.LOGIN,
      loginData,
      { includeAuth: false } // Não precisa de autenticação
    );

    // Armazenar token
    if (response.token) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', response.token);
        // Armazenar dados da banda
        storeAuth(response.banda);
      }
    }

    return {
      banda: response.banda,
      token: response.token,
    };
  }

  /**
   * Logout
   */
  static async logout(): Promise<void> {
    try {
      await apiClient.post(API_ENDPOINTS.LOGOUT);
    } catch (error) {
      // Mesmo que falhe no servidor, limpar localmente
      console.error('Erro ao fazer logout no servidor:', error);
    } finally {
      // Sempre limpar dados locais
      clearAuth();
    }
  }

  /**
   * Verificar banda logada (obter tenant ID)
   */
  static async me(): Promise<Banda> {
    const response: MeResponse = await apiClient.get<MeResponse>(
      API_ENDPOINTS.ME
    );
    return response.banda;
  }

  /**
   * Verificar se há token armazenado
   */
  static hasToken(): boolean {
    return !!getAuthToken();
  }
}
