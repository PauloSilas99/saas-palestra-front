'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Modal } from '@/components/Modal';
import { EventosService } from '@/lib/api/eventos.service';
import { Evento, CreateEventoRequest, UpdateEventoRequest } from '@/types';

function DashboardContent() {
  const { banda, logout } = useAuth();
  const router = useRouter();
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [isLoadingEventos, setIsLoadingEventos] = useState(true);
  const [isLogoutConfirmModalOpen, setIsLogoutConfirmModalOpen] = useState(false);
  
  // Modal states
  const [isCreateEventoModalOpen, setIsCreateEventoModalOpen] = useState(false);
  const [isEditEventoModalOpen, setIsEditEventoModalOpen] = useState(false);
  const [isDeleteEventoModalOpen, setIsDeleteEventoModalOpen] = useState(false);
  
  // Form states
  const [eventoForm, setEventoForm] = useState<CreateEventoRequest | UpdateEventoRequest>({
    titulo: '',
    data: '',
    hora: '',
    local: '',
  });
  const [editingEvento, setEditingEvento] = useState<Evento | null>(null);
  const [deletingEvento, setDeletingEvento] = useState<Evento | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadEventos = async () => {
    if (!banda) return;
    setIsLoadingEventos(true);
    try {
      // Carregar apenas lista de eventos (sem relacionamentos)
      // O backend deve retornar apenas dados básicos na listagem para melhor performance
      const eventosData = await EventosService.list();
      // Filtrar apenas campos necessários para a listagem (otimização)
      setEventos(eventosData);
    } catch (error) {
      console.error('Erro ao carregar eventos:', error);
    } finally {
      setIsLoadingEventos(false);
    }
  };

  // Evento handlers
  const handleCreateEvento = () => {
    setEventoForm({
      titulo: '',
      data: '',
      hora: '',
      local: '',
    });
    setEditingEvento(null);
    setError('');
    setIsCreateEventoModalOpen(true);
  };

  const handleEditEvento = (evento: Evento, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevenir navegação
    setEditingEvento(evento);
    setEventoForm({
      titulo: evento.titulo,
      data: evento.data,
      hora: evento.hora,
      local: evento.local || '',
    });
    setError('');
    setIsEditEventoModalOpen(true);
  };

  const handleDeleteEvento = (evento: Evento, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevenir navegação
    setDeletingEvento(evento);
    setIsDeleteEventoModalOpen(true);
  };

  const handleSubmitEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      if (editingEvento) {
        await EventosService.update(editingEvento.id, eventoForm as UpdateEventoRequest);
      } else {
        await EventosService.create(eventoForm as CreateEventoRequest);
      }
      await loadEventos();
      setIsCreateEventoModalOpen(false);
      setIsEditEventoModalOpen(false);
      setEditingEvento(null);
      setEventoForm({ titulo: '', data: '', hora: '', local: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar evento');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvento) return;
    setIsSubmitting(true);
    setError('');
    try {
      await EventosService.delete(deletingEvento.id);
      await loadEventos();
      setIsDeleteEventoModalOpen(false);
      setDeletingEvento(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao deletar evento');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (banda) {
      loadEventos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banda]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (timeString: string) => {
    // Formata hora no formato HH:MM
    return timeString.substring(0, 5);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                MusicOrg
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                {banda?.nome}
              </span>
              <button
                onClick={() => setIsLogoutConfirmModalOpen(true)}
                className="rounded-md px-3 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Banda Name */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            {banda?.nome || 'Banda'}
          </h2>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            Gerenciamento de eventos
          </p>
        </div>

        {/* Eventos List */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 sm:text-xl">
              Eventos
            </h3>
            <button
              onClick={handleCreateEvento}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:px-4 sm:text-sm"
            >
              + Novo Evento
            </button>
          </div>
          
          {isLoadingEventos ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando eventos...</p>
            </div>
          ) : eventos.length === 0 ? (
            <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Nenhum evento cadastrado ainda.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {eventos.map((evento) => (
                <div
                  key={evento.id}
                  className="group relative rounded-lg border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:shadow-lg hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 sm:p-6"
                >
                  {/* Actions overlay */}
                  <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 sm:right-3 sm:top-3">
                    <button
                      onClick={(e) => handleEditEvento(evento, e)}
                      className="rounded-md bg-white p-1.5 shadow-md text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:text-zinc-50"
                      title="Editar evento"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={(e) => handleDeleteEvento(evento, e)}
                      className="rounded-md bg-white p-1.5 shadow-md text-red-600 hover:bg-red-50 dark:bg-zinc-800 dark:text-red-400 dark:hover:bg-red-900/20"
                      title="Excluir evento"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>

                  {/* Clickable content */}
                  <div
                    onClick={() => router.push(`/dashboard/eventos/${evento.id}`)}
                    className="cursor-pointer"
                  >
                    <h4 className="pr-12 text-base font-semibold text-zinc-900 dark:text-zinc-50 sm:pr-16 sm:text-lg">
                      {evento.titulo}
                    </h4>
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-400 sm:text-sm">
                        <svg
                          className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4"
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
                        <div className="flex items-center text-xs text-zinc-600 dark:text-zinc-400 sm:text-sm">
                          <svg
                            className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4"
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
              ))}
            </div>
          )}
        </div>
      </main>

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

      {/* Create/Edit Evento Modal */}
      <Modal
        isOpen={isCreateEventoModalOpen || isEditEventoModalOpen}
        onClose={() => {
          setIsCreateEventoModalOpen(false);
          setIsEditEventoModalOpen(false);
          setEditingEvento(null);
          setEventoForm({ titulo: '', data: '', hora: '', local: '' });
          setError('');
        }}
        title={editingEvento ? 'Editar Evento' : 'Criar Novo Evento'}
      >
        <form onSubmit={handleSubmitEvento} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Título <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={eventoForm.titulo || ''}
              onChange={(e) => setEventoForm({ ...eventoForm, titulo: e.target.value })}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-50"
              placeholder="ex: Show de Rock, Concerto de Natal"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Data <span className="text-red-500">*</span>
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
              Hora <span className="text-red-500">*</span>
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
              placeholder="ex: Praça Central, Teatro Municipal"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsCreateEventoModalOpen(false);
                setIsEditEventoModalOpen(false);
                setEditingEvento(null);
                setEventoForm({ titulo: '', data: '', hora: '', local: '' });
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
              {isSubmitting ? 'Salvando...' : editingEvento ? 'Atualizar' : 'Criar Evento'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteEventoModalOpen}
        onClose={() => {
          setIsDeleteEventoModalOpen(false);
          setDeletingEvento(null);
          setError('');
        }}
        title="Confirmar Exclusão"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          )}
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            Tem certeza que deseja excluir o evento <strong>"{deletingEvento?.titulo}"</strong>?
            Esta ação não pode ser desfeita e todos os músicos e músicas relacionados também serão removidos.
          </p>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsDeleteEventoModalOpen(false);
                setDeletingEvento(null);
              }}
              className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isSubmitting}
              className="flex-1 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 dark:bg-red-700 dark:hover:bg-red-600"
            >
              {isSubmitting ? 'Excluindo...' : 'Excluir Evento'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
