'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ turnosHoy: 0, pacientes: 0, confirmados: 0, pendientes: 0 });
  const [turnosHoy, setTurnosHoy] = useState([]);
  const router = useRouter();

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const res = await fetch('/api/auth/session');
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        loadData();
      } else {
        router.push('/');
      }
    } catch {
      router.push('/');
    }
  };

  const loadData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const [turnosRes, pacientesRes] = await Promise.all([
        fetch(`/api/turnos?fecha=${today}`),
        fetch('/api/pacientes')
      ]);

      const turnos = await turnosRes.json();
      const pacientes = await pacientesRes.json();

      setTurnosHoy(turnos);
      setStats({
        turnosHoy: turnos.length,
        pacientes: pacientes.length,
        confirmados: turnos.filter(t => t.estado === 'confirmado').length,
        pendientes: turnos.filter(t => t.estado === 'pendiente').length,
      });
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white px-4 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 z-50">
        <h1 className="text-xl font-bold text-gray-900">Inicio</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{user?.name}</span>
          <button onClick={handleLogout} className="text-gray-400 hover:text-red-500">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="p-4 pb-24 max-w-2xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{saludo}, {user?.name?.split(' ')[0]}</h2>
          <p className="text-gray-500">Tenés {stats.turnosHoy} turnos hoy</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-blue-600 text-white p-4 rounded-2xl">
            <p className="text-3xl font-bold">{stats.turnosHoy}</p>
            <p className="text-blue-200 text-sm">Turnos hoy</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200">
            <p className="text-3xl font-bold text-gray-900">{stats.pacientes}</p>
            <p className="text-gray-500 text-sm">Pacientes</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200">
            <p className="text-3xl font-bold text-green-600">{stats.confirmados}</p>
            <p className="text-gray-500 text-sm">Confirmados</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200">
            <p className="text-3xl font-bold text-yellow-600">{stats.pendientes}</p>
            <p className="text-gray-500 text-sm">Pendientes</p>
          </div>
        </div>

        {/* Quick Actions */}
        <h3 className="font-bold text-gray-900 mb-3">Accesos rápidos</h3>
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Link href="/pacientes?nuevo=true" className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col items-center gap-3 hover:border-blue-400 transition-all">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-blue-100 text-blue-600">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-700">Nuevo Paciente</span>
          </Link>
          <Link href="/agenda" className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col items-center gap-3 hover:border-blue-400 transition-all">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-green-100 text-green-600">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-700">Agenda</span>
          </Link>
          <Link href="/pacientes" className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col items-center gap-3 hover:border-blue-400 transition-all">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-orange-100 text-orange-600">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-700">Pacientes</span>
          </Link>
          <Link href="/ajustes" className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col items-center gap-3 hover:border-blue-400 transition-all">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gray-100 text-gray-600">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-700">Ajustes</span>
          </Link>
        </div>

        {/* Today's appointments */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-900">Turnos de hoy</h3>
          <Link href="/agenda" className="text-blue-600 text-sm font-semibold">Ver todos</Link>
        </div>

        {turnosHoy.length > 0 ? (
          turnosHoy.slice(0, 5).map(turno => (
            <div key={turno.id} className="bg-white p-4 rounded-xl border border-gray-200 mb-3 flex items-center gap-4">
              <div className="bg-gray-100 px-3 py-2 rounded-lg text-center min-w-[60px]">
                <p className="font-bold text-gray-900">{turno.hora}</p>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">
                  {turno.paciente_apellido ? `${turno.paciente_apellido}, ${turno.paciente_nombre}` : turno.nombre_temporal || 'Sin nombre'}
                </p>
                <p className="text-sm text-gray-500">{turno.motivo || 'Consulta'}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                turno.estado === 'confirmado' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'
              }`}>
                {turno.estado === 'confirmado' ? 'Confirmado' : 'Pendiente'}
              </span>
            </div>
          ))
        ) : (
          <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500">
            No hay turnos para hoy
          </div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around py-2 pb-6">
        <Link href="/dashboard" className="flex flex-col items-center gap-1 px-4 py-2 text-blue-600">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          <span className="text-xs font-semibold">Inicio</span>
        </Link>
        <Link href="/pacientes" className="flex flex-col items-center gap-1 px-4 py-2 text-gray-400">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
          </svg>
          <span className="text-xs font-semibold">Pacientes</span>
        </Link>
        <Link href="/agenda" className="flex flex-col items-center gap-1 px-4 py-2 text-gray-400">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span className="text-xs font-semibold">Agenda</span>
        </Link>
        <Link href="/ajustes" className="flex flex-col items-center gap-1 px-4 py-2 text-gray-400">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
          <span className="text-xs font-semibold">Ajustes</span>
        </Link>
      </nav>
    </div>
  );
}
