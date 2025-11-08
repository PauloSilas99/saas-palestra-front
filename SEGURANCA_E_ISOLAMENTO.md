# Segurança e Isolamento de Dados - Next.js e Backend

## 📚 Documento de Estudo

Este documento explica **como o Next.js se relaciona com o backend** e **como garante que o usuário A não pode ver as informações do usuário B** (isolamento multi-tenant).

---

## 🎯 Visão Geral

Este projeto implementa um sistema **multi-tenant** onde cada banda (tenant) tem seus próprios dados isolados. A segurança é garantida através de:

1. **Autenticação via JWT (JSON Web Token)**
2. **Isolamento de dados no backend baseado no tenant_id**
3. **Validações de segurança no frontend e backend**

---

## 🔐 Como Funciona a Segurança

### 1. Autenticação e Identificação do Tenant

#### Fluxo de Login

```
1. Usuário faz login com email e senha
   ↓
2. Backend valida credenciais
   ↓
3. Backend cria token JWT contendo:
   - user_id
   - band_id (tenant_id)
   - email
   - expiração
   ↓
4. Backend retorna:
   - token JWT
   - dados da banda { id, nome, email }
   ↓
5. Frontend armazena:
   - token no localStorage como 'auth_token'
   - dados da banda no localStorage como 'auth'
```

**Código relevante:**
- `lib/api/auth.service.ts` (linhas 48-72): Login e armazenamento
- `lib/auth.ts` (linhas 21-24): Armazenamento no localStorage

#### Validação do Token ao Carregar

O frontend valida o token ao carregar a aplicação:

**Arquivo**: `contexts/AuthContext.tsx` (linhas 14-42)

```typescript
useEffect(() => {
  const validateAuth = async () => {
    const stored = getStoredAuth();
    const token = getAuthToken();
    
    if (token && stored) {
      try {
        // Verificar se o token ainda é válido
        const currentBanda = await AuthService.me();
        setBanda(currentBanda);
        storeAuth(currentBanda);
      } catch (error) {
        // Token inválido ou expirado
        clearAuth();
        setBanda(null);
      }
    }
  };
  validateAuth();
}, []);
```

**O que isso garante:**
- ✅ Token expirado é detectado e removido
- ✅ Sessão inválida é limpa automaticamente
- ✅ Dados atualizados são sincronizados

---

### 2. Envio do Token nas Requisições

Todas as requisições autenticadas incluem o token JWT no header `Authorization`.

**Arquivo**: `lib/api/client.ts` (linhas 15-29)

```typescript
private getHeaders(includeAuth: boolean = true): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  if (includeAuth) {
    const token = getAuthToken(); // Obtém token do localStorage
    if (token) {
      headers['Authorization'] = `Bearer ${token}`; // ⭐ Token enviado
    }
  }

  return headers;
}
```

**Exemplo de requisição:**
```http
GET /api/eventos
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

### 3. Isolamento de Dados no Backend

#### Como o Backend Identifica o Tenant

O backend (Laravel) faz o seguinte em cada requisição:

1. **Recebe a requisição** com header `Authorization: Bearer {token}`
2. **Valida o token JWT** (assinatura, expiração)
3. **Decodifica o token** e extrai o payload
4. **Obtém o `band_id` (tenant_id)** do payload do token
5. **Filtra os dados** baseado no `band_id`

**Exemplo no Backend (Laravel):**

```php
// No controller ou middleware
$user = auth()->user(); // Obtém usuário do token JWT
$bandId = $user->band_id; // ⭐ Extrai tenant_id do token

// Filtra eventos apenas do tenant atual
$eventos = Evento::where('band_id', $bandId)->get();

// Validação ao acessar recurso específico
$evento = Evento::where('id', $eventoId)
    ->where('band_id', $bandId) // ⭐ Garante isolamento
    ->firstOrFail();
```

**O que isso garante:**
- ✅ Usuário A só vê eventos com `band_id` = ID da banda do usuário A
- ✅ Usuário B só vê eventos com `band_id` = ID da banda do usuário B
- ✅ Tentativa de acessar recurso de outro tenant retorna 403 (Forbidden)

---

### 4. Validação de Segurança no Frontend

#### Validação de Propriedade de Recursos

O frontend valida se um recurso pertence ao tenant atual antes de exibir:

**Arquivo**: `lib/auth.ts` (linhas 37-54)

```typescript
export function validateResourceOwnership(
  resourceBandId: number,
  currentBandId: number | null
): boolean {
  if (!currentBandId) {
    return false;
  }
  return resourceBandId === currentBandId;
}
```

**Uso na página de detalhes do evento:**

**Arquivo**: `app/dashboard/eventos/[id]/page.tsx` (linhas 75-81)

```typescript
const eventoData = await EventosService.getById(eventoId);

// Validação de segurança: verificar se o evento pertence ao tenant atual
if (!validateResourceOwnership(eventoData.band_id, banda?.id || null)) {
  setError('Você não tem permissão para acessar este evento. Este evento pertence a outro tenant.');
  setEvento(null);
  return;
}
```

**O que isso garante:**
- ✅ Frontend não exibe dados de outro tenant
- ✅ Mensagem de erro clara para o usuário
- ✅ Proteção adicional (a segurança real está no backend)

---

### 5. Tratamento de Erros de Segurança

#### Erro 401 (Unauthorized) - Token Inválido/Expirado

**Arquivo**: `lib/api/client.ts` (linhas 32-39)

```typescript
if (response.status === 401) {
  clearAuth(); // Limpa autenticação
  if (typeof window !== 'undefined') {
    window.location.href = '/login'; // Redireciona para login
  }
  throw new Error('Sessão expirada. Faça login novamente.');
}
```

#### Erro 403 (Forbidden) - Acesso Negado

**Arquivo**: `lib/api/client.ts` (linhas 41-49)

```typescript
if (response.status === 403) {
  const errorData = await response.json().catch(() => ({}));
  throw new Error(
    errorData.message ||
      'Você não tem permissão para acessar este recurso. Este recurso pertence a outro tenant.'
  );
}
```

**O que isso garante:**
- ✅ Usuário é informado quando tenta acessar recurso de outro tenant
- ✅ Sessão expirada é tratada automaticamente
- ✅ Mensagens de erro claras e úteis

---

## 🔄 Fluxo Completo: Como Usuário A Não Vê Dados do Usuário B

### Cenário: Usuário A tenta acessar evento do Usuário B

```
1. Usuário A faz login
   ↓
   Backend retorna token JWT com band_id = 1
   ↓
2. Usuário A navega para /dashboard/eventos/123
   ↓
3. Frontend faz requisição:
   GET /api/eventos/123
   Authorization: Bearer {token_com_band_id_1}
   ↓
4. Backend recebe requisição:
   - Valida token JWT
   - Extrai band_id = 1 do token
   - Busca evento 123
   ↓
5. Backend verifica:
   - Evento 123 tem band_id = 2 (pertence ao Usuário B)
   - band_id do token (1) ≠ band_id do evento (2)
   ↓
6. Backend retorna:
   HTTP 403 Forbidden
   { message: "Você não tem permissão para acessar este recurso" }
   ↓
7. Frontend recebe 403:
   - Exibe mensagem de erro
   - Não exibe dados do evento
   - Usuário A não vê informações do Usuário B ✅
```

---

## 🛡️ Camadas de Segurança

### 1. Backend (Segurança Principal)

✅ **Validação obrigatória do token JWT**
✅ **Filtragem automática por `band_id` em todas as queries**
✅ **Validação de propriedade ao acessar recursos específicos**
✅ **Retorno de 403 quando tentar acessar recurso de outro tenant**

**Responsabilidade**: Garantir que dados de um tenant nunca sejam retornados para outro tenant.

### 2. Frontend (Segurança Adicional)

✅ **Validação do token ao carregar aplicação**
✅ **Validação de propriedade de recursos antes de exibir**
✅ **Tratamento adequado de erros 401 e 403**
✅ **Limpeza automática de sessão expirada**

**Responsabilidade**: Melhorar UX e adicionar camada extra de proteção (não substitui segurança do backend).

---

## 📊 Diagrama de Arquitetura de Segurança

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js)                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Login                                                    │
│     └─> AuthService.login()                                 │
│         • Envia email/senha                                 │
│         • Recebe token JWT + dados da banda                │
│         • Armazena no localStorage                          │
│                                                              │
│  2. Validação Inicial                                        │
│     └─> AuthContext.useEffect()                             │
│         • Valida token com backend (AuthService.me())        │
│         • Limpa se inválido                                 │
│                                                              │
│  3. Requisições                                              │
│     └─> ApiClient.get/post/put/delete()                      │
│         • Adiciona header: Authorization: Bearer {token}     │
│         • Trata erros 401 (expirou) e 403 (sem permissão)   │
│                                                              │
│  4. Validação de Recursos                                    │
│     └─> validateResourceOwnership()                        │
│         • Verifica se recurso pertence ao tenant atual      │
│         • Bloqueia exibição se não pertencer                │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    [Requisição HTTP]
                  Authorization: Bearer {token}
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Laravel)                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Middleware de Autenticação                               │
│     └─> Valida token JWT                                     │
│         • Verifica assinatura                               │
│         • Verifica expiração                                 │
│         • Extrai dados do payload                            │
│                                                              │
│  2. Extração do Tenant ID                                    │
│     └─> $user = auth()->user()                              │
│         $bandId = $user->band_id; // ⭐ TENANT_ID            │
│                                                              │
│  3. Filtragem de Dados                                       │
│     └─> Evento::where('band_id', $bandId)->get()            │
│         • Retorna apenas dados do tenant                     │
│                                                              │
│  4. Validação de Propriedade                                 │
│     └─> Evento::where('id', $id)                            │
│            ->where('band_id', $bandId)                      │
│            ->firstOrFail()                                   │
│         • Retorna 403 se não pertencer ao tenant            │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## ✅ Garantias de Segurança

### O que está garantido:

1. ✅ **Token JWT contém o `band_id` (tenant_id)**
2. ✅ **Backend sempre filtra dados pelo `band_id` do token**
3. ✅ **Backend valida propriedade ao acessar recursos específicos**
4. ✅ **Frontend valida propriedade antes de exibir dados**
5. ✅ **Erros 401 e 403 são tratados adequadamente**
6. ✅ **Sessão expirada é limpa automaticamente**
7. ✅ **Usuário A nunca vê dados do Usuário B**

### O que o backend DEVE fazer:

⚠️ **IMPORTANTE**: O backend é responsável pela segurança real. Ele DEVE:

1. ✅ Validar token JWT em todas as rotas protegidas
2. ✅ Extrair `band_id` do token decodificado
3. ✅ Filtrar TODAS as queries por `band_id`
4. ✅ Validar propriedade ao acessar recursos específicos
5. ✅ Retornar 403 quando tentar acessar recurso de outro tenant
6. ✅ Nunca confiar em dados enviados pelo frontend

---

## 📝 Exemplos de Código

### Frontend: Listar Eventos

```typescript
// app/dashboard/page.tsx
const eventos = await EventosService.list();
// Backend automaticamente filtra por band_id do token
// Usuário A só vê eventos com band_id = ID da banda A
```

### Frontend: Acessar Evento Específico

```typescript
// app/dashboard/eventos/[id]/page.tsx
const evento = await EventosService.getById(eventoId);

// Validação adicional no frontend
if (!validateResourceOwnership(evento.band_id, banda?.id)) {
  // Não exibe dados
  setError('Acesso negado');
  return;
}
```

### Backend: Controller de Eventos (Laravel)

```php
public function index() {
    $user = auth()->user();
    $bandId = $user->band_id; // ⭐ Extrai do token
    
    // Filtra apenas eventos do tenant
    $eventos = Evento::where('band_id', $bandId)->get();
    
    return response()->json(['eventos' => $eventos]);
}

public function show($id) {
    $user = auth()->user();
    $bandId = $user->band_id;
    
    // Valida propriedade
    $evento = Evento::where('id', $id)
        ->where('band_id', $bandId) // ⭐ Garante isolamento
        ->firstOrFail();
    
    return response()->json(['evento' => $evento]);
}
```

---

## 🎓 Resumo para Apresentação

### Como o Next.js se relaciona com o Backend:

1. **Autenticação**: Frontend envia credenciais → Backend retorna token JWT
2. **Requisições**: Frontend envia token no header `Authorization` → Backend valida e extrai tenant_id
3. **Dados**: Backend filtra dados pelo tenant_id → Frontend exibe apenas dados do tenant atual

### Como garante que Usuário A não vê dados do Usuário B:

1. **Token JWT contém `band_id`**: Cada token identifica o tenant do usuário
2. **Backend filtra por `band_id`**: Todas as queries incluem filtro por tenant
3. **Validação de propriedade**: Backend verifica se recurso pertence ao tenant antes de retornar
4. **Frontend valida também**: Adiciona camada extra de segurança e melhor UX
5. **Erros tratados**: 403 (Forbidden) quando tenta acessar recurso de outro tenant

---

## 🔍 Arquivos Relevantes

| Arquivo | Função |
|---------|--------|
| `lib/api/auth.service.ts` | Login, registro, validação de token |
| `lib/api/client.ts` | Cliente HTTP com headers de autenticação |
| `contexts/AuthContext.tsx` | Estado global de autenticação e validação inicial |
| `lib/auth.ts` | Funções utilitárias de autenticação e validação de propriedade |
| `app/dashboard/eventos/[id]/page.tsx` | Exemplo de validação de propriedade de recursos |

---

## ⚠️ Importante

**A segurança real está no backend.** O frontend adiciona validações para melhorar UX e adicionar camada extra, mas **nunca confie apenas no frontend para segurança**.

O backend DEVE:
- ✅ Validar token JWT em todas as rotas
- ✅ Filtrar dados por `band_id` em todas as queries
- ✅ Validar propriedade ao acessar recursos específicos
- ✅ Retornar 403 quando tentar acessar recurso de outro tenant

