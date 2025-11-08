'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Modal } from '@/components/Modal';
import { EventosService } from '@/lib/api/eventos.service';
import { MusicosService } from '@/lib/api/musicos.service';
import { MusicasService } from '@/lib/api/musicas.service';
import { validateResourceOwnership } from '@/lib/auth';
import {
  Evento,
  Musico,
  Musica,
  UpdateEventoRequest,
  CreateMusicoRequest,
  UpdateMusicoRequest,
  CreateMusicaRequest,
  UpdateMusicaRequest,
} from '@/types';

const DROP_TARGET_END = -1;

function EventoDetailsContent() {
  const { banda, logout, isLoading: authIsLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const eventoId = Number(params.id);

  const [evento, setEvento] = useState<Evento | null>(null);
  const [musicos, setMusicos] = useState<Musico[]>([]);
  const [musicas, setMusicas] = useState<Musica[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'musicos' | 'musicas'>('info');

  // Modal states
  const [isEditEventoModalOpen, setIsEditEventoModalOpen] = useState(false);
  const [isAddMusicoModalOpen, setIsAddMusicoModalOpen] = useState(false);
  const [isEditMusicoModalOpen, setIsEditMusicoModalOpen] = useState(false);
  const [isAddMusicaModalOpen, setIsAddMusicaModalOpen] = useState(false);
  const [isEditMusicaModalOpen, setIsEditMusicaModalOpen] = useState(false);
  const [isLogoutConfirmModalOpen, setIsLogoutConfirmModalOpen] = useState(false);
  const [youtubeVideo, setYoutubeVideo] = useState<{ titulo: string; embedUrl: string } | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [draggedMusicaId, setDraggedMusicaId] = useState<number | null>(null);
  const [dragOverMusicaId, setDragOverMusicaId] = useState<number | null>(null);
  
  // Edit states
  const [editingMusico, setEditingMusico] = useState<Musico | null>(null);
  const [editingMusica, setEditingMusica] = useState<Musica | null>(null);
  
  // Form states
  const [eventoForm, setEventoForm] = useState<UpdateEventoRequest>({});
  const [musicoForm, setMusicoForm] = useState<CreateMusicoRequest | UpdateMusicoRequest>({
    nome_musico: '',
    funcao: '',
  });
  const [musicaForm, setMusicaForm] = useState<CreateMusicaRequest | UpdateMusicaRequest>({
    titulo_musica: '',
    artista_ou_tom: '',
    ordem: 0,
    link_musica: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isInitialLoading = isLoading && !evento;
  const isRefreshing = isLoading && !!evento;

  const loadEventoData = useCallback(async () => {
    if (!eventoId) return;

    const bandId = banda?.id ?? null;
    if (!bandId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const eventoData = await EventosService.getById(eventoId);

      if (!eventoData) {
        setEvento(null);
        setMusicos([]);
        setMusicas([]);
        setError('Evento não encontrado ou foi removido.');
        return;
      }

      // Validação de segurança: verificar se o evento pertence ao tenant atual
      if (!validateResourceOwnership(eventoData.band_id, bandId)) {
        setError('Você não tem permissão para acessar este evento. Este evento pertence a outro tenant.');
        setEvento(null);
        setMusicos([]);
        setMusicas([]);
        return;
      }

      setEvento(eventoData);

      const [musicosData, musicasData] = await Promise.all([
        MusicosService.list(eventoId),
        MusicasService.list(eventoId),
      ]);

      setMusicos(musicosData);
      setMusicas(musicasData.sort((a, b) => a.ordem - b.ordem));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao carregar dados do evento';
      setError(errorMessage);
      console.error('Erro ao carregar dados do evento:', error);

      // Se for erro 403 (Forbidden), o evento não pertence ao tenant
      if (errorMessage.includes('permissão') || errorMessage.includes('403')) {
        setEvento(null);
        setMusicos([]);
        setMusicas([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [eventoId, banda?.id]);

  useEffect(() => {
    if (!eventoId || authIsLoading) {
      return;
    }

    loadEventoData();
  }, [eventoId, authIsLoading, loadEventoData]);

  // Evento handlers
  const handleEditEvento = () => {
    if (!evento) return;
    setEventoForm({
      titulo: evento.titulo,
      data: evento.data,
      hora: evento.hora,
      local: evento.local || '',
    });
    setIsEditEventoModalOpen(true);
  };

  const handleSubmitEditEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventoId) return;
    setIsSubmitting(true);
    setError('');
    try {
      const updated = await EventosService.update(eventoId, eventoForm);
      setEvento(updated);
      setIsEditEventoModalOpen(false);
      setEventoForm({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar evento');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Musico handlers
  const handleAddMusico = () => {
    setMusicoForm({ nome_musico: '', funcao: '' });
    setEditingMusico(null);
    setIsAddMusicoModalOpen(true);
  };

  const handleEditMusico = (musico: Musico) => {
    setEditingMusico(musico);
    setMusicoForm({
      nome_musico: musico.nome_musico,
      funcao: musico.funcao,
    });
    setIsEditMusicoModalOpen(true);
  };

  const handleSubmitMusico = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventoId) return;
    setIsSubmitting(true);
    setError('');
    try {
      if (editingMusico) {
        await MusicosService.update(eventoId, editingMusico.id, musicoForm as UpdateMusicoRequest);
      } else {
        await MusicosService.create(eventoId, musicoForm as CreateMusicoRequest);
      }
      await loadEventoData();
      setIsAddMusicoModalOpen(false);
      setIsEditMusicoModalOpen(false);
      setEditingMusico(null);
      setMusicoForm({ nome_musico: '', funcao: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar músico');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMusico = async (musicoId: number) => {
    if (!confirm('Tem certeza que deseja remover este músico?')) return;
    if (!eventoId) return;
    try {
      await MusicosService.delete(eventoId, musicoId);
      await loadEventoData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover músico');
    }
  };

  // Musica handlers
  const handleAddMusica = () => {
    setMusicaForm({
      titulo_musica: '',
      artista_ou_tom: '',
      ordem: musicas.length,
      link_musica: '',
    });
    setEditingMusica(null);
    setIsAddMusicaModalOpen(true);
  };

  const handleEditMusica = (musica: Musica) => {
    setEditingMusica(musica);
    setMusicaForm({
      titulo_musica: musica.titulo_musica,
      artista_ou_tom: musica.artista_ou_tom || '',
      ordem: musica.ordem,
      link_musica: musica.link_musica || '',
    });
    setIsEditMusicaModalOpen(true);
  };

  const handleSubmitMusica = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventoId) return;
    setIsSubmitting(true);
    setError('');
    try {
      const payload = { ...musicaForm } as CreateMusicaRequest | UpdateMusicaRequest;
      if (typeof payload.link_musica === 'string') {
        const trimmedLink = payload.link_musica.trim();
        if (trimmedLink) {
          payload.link_musica = trimmedLink;
        } else {
          delete payload.link_musica;
        }
      }

      if (editingMusica) {
        await MusicasService.update(eventoId, editingMusica.id, payload as UpdateMusicaRequest);
      } else {
        await MusicasService.create(eventoId, payload as CreateMusicaRequest);
      }
      await loadEventoData();
      setIsAddMusicaModalOpen(false);
      setIsEditMusicaModalOpen(false);
      setEditingMusica(null);
      setMusicaForm({ titulo_musica: '', artista_ou_tom: '', ordem: 0, link_musica: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar música');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMusica = async (musicaId: number) => {
    if (!confirm('Tem certeza que deseja remover esta música?')) return;
    if (!eventoId) return;
    try {
      await MusicasService.delete(eventoId, musicaId);
      await loadEventoData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover música');
    }
  };

  const persistMusicasOrder = useCallback(
    async (normalized: Musica[], previous: Musica[]) => {
    if (!eventoId) return;
      setIsSavingOrder(true);
      try {
        await MusicasService.reorder(eventoId, {
          musicas: normalized.map((m) => ({ id: m.id, ordem: m.ordem })),
        });
      } catch (error) {
        console.error('Erro ao reordenar música:', error);
        setError(error instanceof Error ? error.message : 'Erro ao reordenar música');
        setMusicas(previous.map((m, index) => ({ ...m, ordem: index })));
      } finally {
        setIsSavingOrder(false);
      }
    },
    [eventoId]
  );

  const handleMusicaDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    musicaId: number
  ) => {
    event.dataTransfer.effectAllowed = 'move';
    setDraggedMusicaId(musicaId);
    setDragOverMusicaId(musicaId);
  };

  const handleMusicaDragOver = (
    event: React.DragEvent<HTMLDivElement>,
    targetId: number
  ) => {
    if (draggedMusicaId === null) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverMusicaId !== targetId) {
      setDragOverMusicaId(targetId);
    }
  };

  const handleMusicaDragLeave = (
    event: React.DragEvent<HTMLDivElement>,
    musicaId: number
  ) => {
    const related = event.relatedTarget as Node | null;
    if (related && event.currentTarget.contains(related)) {
      return;
    }
    if (dragOverMusicaId === musicaId) {
      setDragOverMusicaId(null);
    }
  };

  const handleMusicaDragEnd = () => {
    setDraggedMusicaId(null);
    setDragOverMusicaId(null);
  };

  const handleMusicaDrop = (
    event: React.DragEvent<HTMLDivElement>,
    targetId: number
  ) => {
    if (draggedMusicaId === null) return;
    if (targetId === draggedMusicaId) {
      handleMusicaDragEnd();
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const fromIndex = musicas.findIndex((m) => m.id === draggedMusicaId);
    if (fromIndex === -1) {
      handleMusicaDragEnd();
      return;
    }

    if (targetId === DROP_TARGET_END && fromIndex === musicas.length - 1) {
      handleMusicaDragEnd();
      return;
    }

    const previousNormalized = musicas.map((m, index) => ({ ...m, ordem: index }));

    const updated = [...musicas];
    const [moved] = updated.splice(fromIndex, 1);

    let insertionIndex: number;
    if (targetId === DROP_TARGET_END) {
      insertionIndex = updated.length;
    } else {
      const targetIndex = updated.findIndex((m) => m.id === targetId);
      if (targetIndex === -1) {
        handleMusicaDragEnd();
        return;
      }
      insertionIndex = targetIndex;
    }

    updated.splice(insertionIndex, 0, moved);

    const normalized = updated.map((m, index) => ({ ...m, ordem: index }));
    setMusicas(normalized);

    handleMusicaDragEnd();
    persistMusicasOrder(normalized, previousNormalized);
  };

  const handleQuickMove = (index: number, direction: 'up' | 'down') => {
    const delta = direction === 'up' ? -1 : 1;
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= musicas.length) return;

    const previousNormalized = musicas.map((m, idx) => ({ ...m, ordem: idx }));
    const updated = [...musicas];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    const normalized = updated.map((m, idx) => ({ ...m, ordem: idx }));
    setMusicas(normalized);
    persistMusicasOrder(normalized, previousNormalized);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (timeString: string) => {
    return timeString.substring(0, 5);
  };

  const getYoutubeEmbedUrl = (url: string): string | null => {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();

      if (host.includes('youtube.com')) {
        if (parsed.pathname === '/watch') {
          const v = parsed.searchParams.get('v');
          return v ? `https://www.youtube.com/embed/${v}` : null;
        }

        if (parsed.pathname.startsWith('/embed/')) {
          return `https://www.youtube.com${parsed.pathname}`;
        }

        if (parsed.pathname.startsWith('/shorts/')) {
          const id = parsed.pathname.split('/')[2];
          return id ? `https://www.youtube.com/embed/${id}` : null;
        }
      }

      if (host.includes('youtu.be')) {
        const id = parsed.pathname.replace('/', '');
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    } catch (error) {
      console.warn('Invalid YouTube URL:', error);
    }

    return null;
  };

  const handlePlayMusica = (musica: Musica) => {
    if (!musica.link_musica) {
      return;
    }

    const embedUrl = getYoutubeEmbedUrl(musica.link_musica);
    if (!embedUrl) {
      window.alert('Não foi possível abrir este link do YouTube. Verifique se o endereço é válido.');
      return;
    }

    setYoutubeVideo({ titulo: musica.titulo_musica, embedUrl });
  };

  const handleCloseYoutubeModal = () => {
    setYoutubeVideo(null);
  };

  if (!evento && !isInitialLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          {error ? (
            <>
              <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                Acesso Negado
              </p>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {error}
              </p>
            </>
          ) : (
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            Evento não encontrado
          </p>
          )}
          <button
            onClick={() => router.push('/dashboard')}
            className="mt-4 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Voltar ao Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-zinc-50 dark:bg-black">
        {/* Header */}
        <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-4">
                <button
                  onClick={() => router.push('/dashboard')}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-300 bg-white text-lg font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:border-zinc-400 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:border-zinc-500 sm:h-10 sm:w-10 sm:text-xl"
                  title="Voltar ao dashboard"
                >
                  ←
                </button>
                <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-2xl">
                  MusicOrg
                </h1>
              </div>
              <div className="flex items-center gap-2 sm:gap-4">
                <span className="text-xs text-zinc-600 dark:text-zinc-400 sm:text-sm">
                  {banda?.nome}
                </span>
                <button
                  onClick={() => setIsLogoutConfirmModalOpen(true)}
                  className="rounded-md px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 sm:px-3 sm:text-sm"
                >
                  Sair
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
          {isRefreshing && (
            <div className="mb-4 rounded-md bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-900/20 dark:text-blue-200">
              Atualizando dados...
            </div>
          )}

          {isInitialLoading ? (
            <div className="flex min-h-[40vh] items-center justify-center">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Carregando evento...
              </p>
            </div>
          ) : evento ? (
            <>
          {/* Evento Header */}
          <div className="mb-6 sm:mb-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-3xl">
                  {evento.titulo}
                </h2>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-zinc-600 dark:text-zinc-400 sm:mt-4 sm:gap-4 sm:text-sm">
                  <div className="flex items-center">
                    <svg
                      className="mr-1 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    {formatDate(evento.data)} às {formatTime(evento.hora)}
                  </div>
                  {evento.local && (
                    <div className="flex items-center">
                      <svg
                        className="mr-1 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      {evento.local}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-4 flex rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800 sm:mb-6">
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className={`flex-1 rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
                activeTab === 'info'
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'
              }`}
            >
              Info
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('musicos')}
              className={`flex-1 rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
                activeTab === 'musicos'
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'
              }`}
            >
              Músicos ({musicos.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('musicas')}
              className={`flex-1 rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
                activeTab === 'musicas'
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'
              }`}
            >
              Setlist ({musicas.length})
            </button>
          </div>

          {/* Tab Content */}
          <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            {activeTab === 'info' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50 sm:text-lg">
                    Informações do Evento
                  </h3>
                  <button
                    onClick={handleEditEvento}
                    className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:px-4 sm:text-sm"
                  >
                    Editar
                  </button>
                </div>
                <div className="mt-4 space-y-3">
                  <div>
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 sm:text-sm">
                      Título:
                    </span>
                    <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-50 sm:text-base">
                      {evento.titulo}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 sm:text-sm">
                      Data:
                    </span>
                    <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-50 sm:text-base">
                      {formatDate(evento.data)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 sm:text-sm">
                      Hora:
                    </span>
                    <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-50 sm:text-base">
                      {formatTime(evento.hora)}
                    </p>
                  </div>
                  {evento.local && (
                    <div>
                      <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 sm:text-sm">
                        Local:
                      </span>
                      <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-50 sm:text-base">
                        {evento.local}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'musicos' && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50 sm:text-lg">
                    Músicos
                  </h3>
                  <button
                    onClick={handleAddMusico}
                    className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:px-4 sm:text-sm"
                  >
                    + Adicionar
                  </button>
                </div>
                {musicos.length === 0 ? (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Nenhum músico cadastrado para este evento.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                    {musicos.map((musico) => (
                      <div
                        key={musico.id}
                        className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-800 sm:p-4"
                      >
                        <div className="flex-1">
                          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 sm:text-base">
                            {musico.nome_musico}
                          </h4>
                          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 sm:text-sm">
                            {musico.funcao}
                          </p>
                        </div>
                        <div className="ml-3 flex gap-2">
                          <button
                            onClick={() => handleEditMusico(musico)}
                            className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteMusico(musico.id)}
                            className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'musicas' && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50 sm:text-lg">
                    Setlist
                  </h3>
                  <button
                    onClick={handleAddMusica}
                    className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:px-4 sm:text-sm"
                  >
                    + Adicionar
                  </button>
                </div>
                {musicas.length === 0 ? (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Nenhuma música cadastrada para este evento.
                  </p>
                ) : (
                      <>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span>
                            Arraste o indicador à esquerda (ou use as setas no mobile) para alterar a ordem. Mudanças são salvas automaticamente.
                          </span>
                          {isSavingOrder && (
                            <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-300">
                              <span className="h-2 w-2 animate-pulse rounded-full bg-blue-500 dark:bg-blue-300" />
                              Salvando ordem...
                            </span>
                          )}
                        </div>
                        <div className="space-y-3">
                          {musicas.map((musica, index) => {
                            const isDragging = draggedMusicaId === musica.id;
                            const isDragOver = dragOverMusicaId === musica.id && draggedMusicaId !== musica.id;

                            return (
                      <div
                        key={musica.id}
                                onDragOver={(event) => handleMusicaDragOver(event, musica.id)}
                                onDrop={(event) => handleMusicaDrop(event, musica.id)}
                                onDragLeave={(event) => handleMusicaDragLeave(event, musica.id)}
                                className={`group flex items-stretch gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 transition-all dark:border-zinc-700 dark:bg-zinc-800 sm:gap-4 sm:p-4 ${
                                  isDragging ? 'opacity-60' : ''
                                } ${
                                  isDragOver ? 'ring-2 ring-zinc-300 dark:ring-zinc-500' : ''
                                }`}
                              >
                                <div className="flex w-12 flex-col items-center gap-2 border-r border-zinc-200 pr-2 dark:border-zinc-700 sm:w-16">
                                  <div
                                    draggable
                                    onDragStart={(event) => handleMusicaDragStart(event, musica.id)}
                                    onDragEnd={handleMusicaDragEnd}
                                    className="flex h-full cursor-grab select-none flex-col items-center justify-center gap-1 text-zinc-400 transition group-active:cursor-grabbing"
                                    title="Arraste para mover"
                                  >
                                    <span className="text-lg leading-none group-hover:text-zinc-600 dark:group-hover:text-zinc-300">
                                      ⋮⋮
                                    </span>
                                  </div>
                                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold text-white dark:bg-zinc-50 dark:text-zinc-900">
                                    {index + 1}
                                  </span>
                                  <div className="flex w-full items-center justify-center gap-2 sm:hidden">
                          <button
                                      onClick={() => handleQuickMove(index, 'up')}
                            disabled={index === 0}
                                      className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                      aria-label="Mover música para cima"
                          >
                                      ↑
                          </button>
                          <button
                                      onClick={() => handleQuickMove(index, 'down')}
                            disabled={index === musicas.length - 1}
                                      className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                      aria-label="Mover música para baixo"
                          >
                                      ↓
                          </button>
                        </div>
                                </div>
                                <div className="flex min-w-0 flex-1 flex-col gap-2">
                                  <div>
                          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 sm:text-base">
                            {musica.titulo_musica}
                          </h4>
                          {musica.artista_ou_tom && (
                            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 sm:text-sm">
                              {musica.artista_ou_tom}
                            </p>
                          )}
                        </div>
                                  {musica.link_musica && (
                                    <div className="flex flex-wrap items-center gap-2">
                                      {/* <a
                                        href={musica.link_musica}
                                      target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex max-w-full items-center gap-1 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-200 sm:text-sm"
                                      >
                                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 13a5 5 0 007.9 1.61l1.7-1.7a3 3 0 000-4.24l-.17-.17a3 3 0 00-4.24 0L13 10m1 1a5 5 0 00-7.9-1.61l-1.7 1.7a3 3 0 000 4.24l.17.17a3 3 0 004.24 0L11 14" />
                                        </svg>
                                        <span className="truncate">{musica.link_musica}</span>
                                      </a> */}
                                      <button
                                        onClick={() => handlePlayMusica(musica)}
                                        className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
                                        title="Assistir no YouTube"
                                      >
                                        <svg
                                          className="h-4 w-4"
                                          viewBox="0 0 24 24"
                                          fill="currentColor"
                                          aria-hidden="true"
                                        >
                                          <path d="M21.6 7.2a2.75 2.75 0 0 0-1.94-1.95C17.37 5 12 5 12 5s-5.37 0-7.66.25A2.75 2.75 0 0 0 2.4 7.2 29.6 29.6 0 0 0 2.14 12a29.6 29.6 0 0 0 .26 4.8 2.75 2.75 0 0 0 1.94 1.95C6.63 19 12 19 12 19s5.37 0 7.66-.25a2.75 2.75 0 0 0 1.94-1.95A29.6 29.6 0 0 0 21.86 12a29.6 29.6 0 0 0-.26-4.8ZM10.25 15.02V8.98L15.27 12Z" />
                                        </svg>
                                        Ouvir música
                                      </button>
                                    </div>
                                  )}
                                </div>
                                <div className="flex shrink-0 gap-2 sm:items-start">
                          <button
                            onClick={() => handleEditMusica(musica)}
                            className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteMusica(musica.id)}
                            className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                            );
                          })}
                          {draggedMusicaId !== null && musicas.length > 1 && (
                            <div
                              onDragOver={(event) => handleMusicaDragOver(event, DROP_TARGET_END)}
                              onDrop={(event) => handleMusicaDrop(event, DROP_TARGET_END)}
                              onDragEnter={(event) => handleMusicaDragOver(event, DROP_TARGET_END)}
                              onDragLeave={(event) => handleMusicaDragLeave(event, DROP_TARGET_END)}
                              className={`rounded-lg border border-dashed border-zinc-300 py-3 text-center text-xs text-zinc-500 transition dark:border-zinc-700 dark:text-zinc-400 ${
                                dragOverMusicaId === DROP_TARGET_END ? 'bg-zinc-100 dark:bg-zinc-800/60' : ''
                              }`}
                            >
                              Solte aqui para mover para o final
                  </div>
                )}
              </div>
                      </>
            )}
          </div>
                )}
              </div>
            </>
          ) : null}
        </main>
      </div>

      {/* Modals */}
      {/* Edit Evento Modal */}
      <Modal
        isOpen={isEditEventoModalOpen}
        onClose={() => {
          setIsEditEventoModalOpen(false);
          setEventoForm({});
          setError('');
        }}
        title="Editar Evento"
      >
        <form onSubmit={handleSubmitEditEvento} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Título
            </label>
            <input
              type="text"
              value={eventoForm.titulo || ''}
              onChange={(e) => setEventoForm({ ...eventoForm, titulo: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Data
            </label>
            <input
              type="date"
              value={eventoForm.data || ''}
              onChange={(e) => setEventoForm({ ...eventoForm, data: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Hora
            </label>
            <input
              type="time"
              value={eventoForm.hora || ''}
              onChange={(e) => setEventoForm({ ...eventoForm, hora: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Local (opcional)
            </label>
            <input
              type="text"
              value={eventoForm.local || ''}
              onChange={(e) => setEventoForm({ ...eventoForm, local: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsEditEventoModalOpen(false)}
              className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Musico Modal */}
      <Modal
        isOpen={isAddMusicoModalOpen || isEditMusicoModalOpen}
        onClose={() => {
          setIsAddMusicoModalOpen(false);
          setIsEditMusicoModalOpen(false);
          setEditingMusico(null);
          setMusicoForm({ nome_musico: '', funcao: '' });
          setError('');
        }}
        title={editingMusico ? 'Editar Músico' : 'Adicionar Músico'}
      >
        <form onSubmit={handleSubmitMusico} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Nome do Músico
            </label>
            <input
              type="text"
              value={musicoForm.nome_musico || ''}
              onChange={(e) => setMusicoForm({ ...musicoForm, nome_musico: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Função
            </label>
            <input
              type="text"
              value={musicoForm.funcao || ''}
              onChange={(e) => setMusicoForm({ ...musicoForm, funcao: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              placeholder="ex: Guitarrista, Vocalista, etc"
              required
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsAddMusicoModalOpen(false);
                setIsEditMusicoModalOpen(false);
                setEditingMusico(null);
                setMusicoForm({ nome_musico: '', funcao: '' });
              }}
              className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Musica Modal */}
      <Modal
        isOpen={isAddMusicaModalOpen || isEditMusicaModalOpen}
        onClose={() => {
          setIsAddMusicaModalOpen(false);
          setIsEditMusicaModalOpen(false);
          setEditingMusica(null);
          setMusicaForm({ titulo_musica: '', artista_ou_tom: '', ordem: 0, link_musica: '' });
          setError('');
        }}
        title={editingMusica ? 'Editar Música' : 'Adicionar Música'}
      >
        <form onSubmit={handleSubmitMusica} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Título da Música
            </label>
            <input
              type="text"
              value={musicaForm.titulo_musica || ''}
              onChange={(e) => setMusicaForm({ ...musicaForm, titulo_musica: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Artista ou Tom (opcional)
            </label>
            <input
              type="text"
              value={musicaForm.artista_ou_tom || ''}
              onChange={(e) => setMusicaForm({ ...musicaForm, artista_ou_tom: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              placeholder="ex: Fernandinho, Tom G, etc"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Link do YouTube (opcional)
            </label>
            <input
              type="url"
              value={musicaForm.link_musica || ''}
              onChange={(e) => setMusicaForm({ ...musicaForm, link_musica: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          {!editingMusica && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Ordem
              </label>
              <input
                type="number"
                min="0"
                value={musicaForm.ordem || 0}
                onChange={(e) => setMusicaForm({ ...musicaForm, ordem: parseInt(e.target.value) || 0 })}
                className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              />
            </div>
          )}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsAddMusicaModalOpen(false);
                setIsEditMusicaModalOpen(false);
                setEditingMusica(null);
                setMusicaForm({ titulo_musica: '', artista_ou_tom: '', ordem: 0, link_musica: '' });
              }}
              className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* YouTube Player Modal */}
      <Modal
        isOpen={!!youtubeVideo}
        onClose={handleCloseYoutubeModal}
        title={youtubeVideo ? `Assistir: ${youtubeVideo.titulo}` : 'Assistir música'}
      >
        {youtubeVideo && (
          <div className="space-y-4">
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
              <iframe
                src={youtubeVideo.embedUrl}
                title={youtubeVideo.titulo}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Clique em play para reproduzir a música diretamente pelo YouTube.
            </p>
          </div>
        )}
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        isOpen={isLogoutConfirmModalOpen}
        onClose={() => setIsLogoutConfirmModalOpen(false)}
        title="Confirmar Saída"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            Tem certeza que deseja sair? Você será deslogado e precisará fazer login novamente para acessar o sistema.
          </p>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsLogoutConfirmModalOpen(false)}
              className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={async () => {
                setIsLogoutConfirmModalOpen(false);
                await logout();
              }}
              className="flex-1 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600"
            >
              Sair
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export default function EventoDetailsPage() {
  return (
    <ProtectedRoute>
      <EventoDetailsContent />
    </ProtectedRoute>
  );
}