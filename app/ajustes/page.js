'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const DIAS_SEMANA = [
  { id: 'lunes', label: 'Lunes' },
  { id: 'martes', label: 'Martes' },
  { id: 'miercoles', label: 'Miércoles' },
  { id: 'jueves', label: 'Jueves' },
  { id: 'viernes', label: 'Viernes' },
  { id: 'sabado', label: 'Sábado' },
  { id: 'domingo', label: 'Domingo' },
];

export default function Ajustes() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [config, setConfig] = useState({
    nombre_consultorio: 'Consultorio Dr. Fabián Novo',
    direccion: '',
    telefono: '',
    duracion_turno: 30,
    dias_atencion: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'],
    horarios: {
      lunes: { inicio: '09:00', fin: '13:00' },
      martes: { inicio: '09:00', fin: '13:00' },
      miercoles: { inicio: '09:00', fin: '13:00' },
      jueves: { inicio: '09:00', fin: '13:00' },
      viernes: { inicio: '09:00', fin: '13:00' },
      sabado: { inicio: '09:00', fin: '12:00' },
      domingo: { inicio: '09:00', fin: '12:00' },
    }
  });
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
        loadConfig();
      } else {
        router.push('/');
      }
    } catch {
      router.push('/');
    }
  };

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      if (data && !data.error) {
        setConfig(prev => ({ ...prev, ...data }));
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      if (res.ok) {
        setMessage('Configuración guardada correctamente');
        setTimeout(() => setMessage(''), 3000);
      } else {
        const data = await res.json();
        setMessage(data.error || 'Error al guardar');
      }
    } catch {
      setMessage('Error de conexión');
    } finally {
      setSaving(false);
    }
  };

  const toggleDia = (dia) => {
    setConfig(prev => ({
      ...prev,
      dias_atencion: prev.dias_atencion.includes(dia)
        ? prev.dias_atencion.filter(d => d !== dia)
        : [...prev.dias_atencion, dia]
    }));
  };

  const updateHorario = (dia, campo, valor) => {
    setConfig(prev => ({
      ...prev,
      horarios: {
        ...prev.horarios,
        [dia]: { ...prev.horarios[dia], [campo]: valor }
      }
    }));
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

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white px-4 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 z-50">
        <h1 className="text-xl font-bold text-gray-900">Ajustes</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{user?.name}</span>
          <button onClick={handleLogout} className="text-gray-400 hover:text-red-500">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </header>

      <main className="p-4 pb-24 max-w-2xl mx-auto">
        {message && (
          <div className={`p-3 rounded-xl mb-4 text-sm ${message.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
            {message}
          </div>
        )}

        {user?.role !== 'medico' && (
          <div className="bg-yellow-50 text-yellow-700 p-4 rounded-xl mb-4">
            Solo el médico puede modificar la configuración
          </div>
        )}

        {/* Datos del consultorio */}
        <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-900 mb-4">Datos del Consultorio</h3>
          
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre</label>
            <input
              type="text"
              value={config.nombre_consultorio}
              onChange={(e) => setConfig({ ...config, nombre_consultorio: e.target.value })}
              className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500"
              disabled={user?.role !== 'medico'}
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Dirección</label>
            <input
              type="text"
              value={config.direccion}
              onChange={(e) => setConfig({ ...config, direccion: e.target.value })}
              className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500"
              placeholder="Ej: Av. San Martín 1234, Carlos Casares"
              disabled={user?.role !== 'medico'}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Teléfono</label>
            <input
              type="tel"
              value={config.telefono}
              onChange={(e) => setConfig({ ...config, telefono: e.target.value })}
              className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500"
              disabled={user?.role !== 'medico'}
            />
          </div>
        </div>

        {/* Duración de turnos */}
        <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-900 mb-4">Duración de Turnos</h3>
          <select
            value={config.duracion_turno}
            onChange={(e) => setConfig({ ...config, duracion_turno: parseInt(e.target.value) })}
            className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500"
            disabled={user?.role !== 'medico'}
          >
            <option value={15}>15 minutos</option>
            <option value={20}>20 minutos</option>
            <option value={30}>30 minutos</option>
            <option value={45}>45 minutos</option>
            <option value={60}>60 minutos</option>
          </select>
        </div>

        {/* Días de atención */}
        <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-900 mb-4">Días de Atención</h3>
          <div className="flex flex-wrap gap-2">
            {DIAS_SEMANA.map(dia => (
              <button
                key={dia.id}
                onClick={() => user?.role === 'medico' && toggleDia(dia.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  config.dias_atencion.includes(dia.id)
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-500'
                } ${user?.role !== 'medico' ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {dia.label}
              </button>
            ))}
          </div>
        </div>

        {/* Horarios por día */}
        <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-900 mb-4">Horarios por Día</h3>
          
          {DIAS_SEMANA.filter(dia => config.dias_atencion.includes(dia.id)).map(dia => (
            <div key={dia.id} className="flex items-center gap-3 mb-3 pb-3 border-b border-gray-100 last:border-0 last:mb-0 last:pb-0">
              <span className="font-semibold text-gray-700 w-24">{dia.label}</span>
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="time"
                  value={config.horarios[dia.id]?.inicio || '09:00'}
                  onChange={(e) => updateHorario(dia.id, 'inicio', e.target.value)}
                  className="p-2 border-2 border-gray-200 rounded-lg focus:border-blue-500"
                  disabled={user?.role !== 'medico'}
                />
                <span className="text-gray-400">a</span>
                <input
                  type="time"
                  value={config.horarios[dia.id]?.fin || '13:00'}
                  onChange={(e) => updateHorario(dia.id, 'fin', e.target.value)}
                  className="p-2 border-2 border-gray-200 rounded-lg focus:border-blue-500"
                  disabled={user?.role !== 'medico'}
                />
              </div>
            </div>
          ))}

          {config.dias_atencion.length === 0 && (
            <p className="text-gray-400 text-center py-4">Seleccioná al menos un día de atención</p>
          )}
        </div>

        {/* Botón guardar */}
        {user?.role === 'medico' && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar Configuración'}
          </button>
        )}

        {/* Info del usuario */}
        <div className="bg-white rounded-2xl p-5 mt-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-900 mb-4">Información de Usuario</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-gray-500 uppercase">Nombre</span>
              <p className="font-semibold text-gray-800">{user?.name}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500 uppercase">Rol</span>
              <p className="font-semibold text-gray-800">{user?.role === 'medico' ? 'Médico' : 'Secretaria'}</p>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around py-2 pb-6">
        <Link href="/dashboard" className="flex flex-col items-center gap-1 px-4 py-2 text-gray-400">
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
        <Link href="/ajustes" className="flex flex-col items-center gap-1 px-4 py-2 text-blue-600">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3"/>
          </svg>
          <span className="text-xs font-semibold">Ajustes</span>
        </Link>
      </nav>
    </div>
  );
}
