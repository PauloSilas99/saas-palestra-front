'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Banda, RegisterRequest, AuthContextType } from '@/types';
import { AuthService } from '@/lib/api/auth.service';
import { getStoredAuth, getAuthToken, clearAuth, storeAuth } from '@/lib/auth';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [banda, setBanda] = useState<Banda | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Validar token ao carregar a aplicação
    const validateAuth = async () => {
      const stored = getStoredAuth();
      const token = getAuthToken();
      
      // Se há token e dados armazenados, validar com o backend
      if (token && stored) {
        try {
          // Verificar se o token ainda é válido e obter dados atualizados
          const currentBanda = await AuthService.me();
          setBanda(currentBanda);
          // Atualizar dados armazenados caso tenham mudado
          storeAuth(currentBanda);
        } catch (error) {
          // Token inválido ou expirado, limpar autenticação
          clearAuth();
          setBanda(null);
        }
      } else {
        // Sem token ou dados, limpar estado
        clearAuth();
        setBanda(null);
      }
      setIsLoading(false);
    };

    validateAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await AuthService.login(email, password);
      setBanda(result.banda);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (data: RegisterRequest) => {
    setIsLoading(true);
    try {
      const result = await AuthService.register(data);
      setBanda(result.banda);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await AuthService.logout();
      setBanda(null);
    } catch (error) {
      // Mesmo que falhe, limpar localmente
      setBanda(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        banda,
        login,
        register: handleRegister,
        logout,
        isLoading,
        isAuthenticated: !!banda,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
