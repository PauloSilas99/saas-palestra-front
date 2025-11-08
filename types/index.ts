// ============================================
// BANDA / TENANT
// ============================================
export interface Banda {
  id: number;
  nome: string;
  email: string;
}

// ============================================
// AUTENTICAÇÃO
// ============================================
export interface RegisterRequest {
  nome: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
  banda: Banda;
  token: string;
}

export interface LoginResponse {
  message: string;
  banda: Banda;
  token: string;
}

export interface MeResponse {
  banda: Banda;
}

// ============================================
// EVENTOS
// ============================================
export interface Evento {
  id: number;
  band_id: number;
  titulo: string;
  data: string;
  hora: string;
  local?: string;
  musicos?: Musico[];
  musicas?: Musica[];
}

export interface CreateEventoRequest {
  titulo: string;
  data: string;
  hora: string;
  local?: string;
}

export interface UpdateEventoRequest {
  titulo?: string;
  data?: string;
  hora?: string;
  local?: string;
}

export interface EventosResponse {
  eventos: Evento[];
}

export interface EventoResponse {
  evento: Evento;
}

export interface CreateEventoResponse {
  message: string;
  evento: Evento;
}

// ============================================
// MÚSICOS
// ============================================
export interface Musico {
  id: number;
  event_id: number;
  nome_musico: string;
  funcao: string;
}

export interface CreateMusicoRequest {
  nome_musico: string;
  funcao: string;
}

export interface UpdateMusicoRequest {
  nome_musico?: string;
  funcao?: string;
}

export interface MusicosResponse {
  musicos: Musico[];
}

export interface MusicoResponse {
  musico: Musico;
}

// ============================================
// MÚSICAS (SETLIST)
// ============================================
export interface Musica {
  id: number;
  event_id: number;
  titulo_musica: string;
  artista_ou_tom?: string;
  ordem: number;
  link_musica?: string;
}

export interface CreateMusicaRequest {
  titulo_musica: string;
  artista_ou_tom?: string;
  ordem?: number;
  link_musica?: string;
}

export interface UpdateMusicaRequest {
  titulo_musica?: string;
  artista_ou_tom?: string;
  ordem?: number;
  link_musica?: string;
}

export interface MusicasResponse {
  musicas: Musica[];
}

export interface MusicaResponse {
  musica: Musica;
}

export interface ReorderMusicasRequest {
  musicas: Array<{
    id: number;
    ordem: number;
  }>;
}

// ============================================
// CONTEXT TYPES
// ============================================
export interface AuthContextType {
  banda: Banda | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  isAuthenticated: boolean;
}
