'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Agenda() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [turnos, setTurnos] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [pacientes, setPacientes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredPacientes, setFilteredPacientes] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    patient_id: null,
    fecha: new Date().toISOString().split('T')[0],
    hora: '',
    sobreturno: false,
    telemedicina: false,
    nombre_temporal: '',
    telefono_temporal: '',
    dni_temporal: ''
  });

  const router = useRouter();

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (user) {
      loadTurnos();
      loadPacientes();
    }
  }, [selectedDate, user]);

  useEffect(() => {
    if (searchTerm.length > 0) {
      const filtered = pacientes.filter(p => 
        `${p.apellido} ${p.nombre}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.dni.includes(searchTerm)
      );
      setFilteredPacientes(filtered);
    } else {
      setFilteredPacientes([]);
    }
  }, [searchTerm, pacientes]);

  const checkSession = async () => {
    try {
      const res = await fetch('/api/auth/session');
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
      } else {
        router.push('/');
      }
    } catch {
      router.push('/');
    }
  };

  const loadPacientes = async () => {
    try {
      const res = await fetch('/api/pacientes');
      const data = await res.json();
      setPacientes(data);
    } catch (error) {
      console.error('Error loading patients:', error);
    }
  };

  const loadTurnos = async () => {
    try {
      const res = await fetch(`/api/turnos?fecha=${selectedDate}`);
      const data = await res.json();
      setTurnos(data);
      generateHorarios(data);
    } catch (error) {
      console.error('Error loading turnos:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateHorarios = async (turnosExistentes) => {
    try {
      const res = await fetch('/api/config');
      const config = await res.json();
      
      const fecha = new Date(selectedDate + 'T00:00:00');
      const diaSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'][fecha.getDay()];
      
      if (!config.dias_atencion?.includes(diaSemana)) {
        setHorarios([]);
        return;
      }

      const horarioDia = config.horarios?.[diaSemana];
      if (!horarioDia) {
        setHorarios([]);
        return;
      }

      const [horaInicio, minInicio] = horarioDia.inicio.split(':').map(Number);
      const [horaFin, minFin] = horarioDia.fin.split(':').map(Number);
      const duracion = config.duracion_turno || 30;

      const slots = [];
      let currentTime = horaInicio * 60 + minInicio;
      const endTime = horaFin * 60 + minFin;

      while (currentTime < endTime) {
        const hora = Math.floor(currentTime / 60);
        const min = currentTime % 60;
        const timeStr = `${hora.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
        
        const turnoExistente = turnosExistentes.find(t => t.hora === timeStr);
        
        slots.push({
          hora: timeStr,
          disponible: !turnoExistente,
          turno: turnoExistente || null
        });

        currentTime += duracion;
      }

      setHorarios(slots);
    } catch (error) {
      console.error('Error generating horarios:', error);
    }
  };

  const handleSlotClick = (hora) => {
    const slot = horarios.find(h => h.hora === hora);
    if (slot && !slot.disponible) {
      // Ver detalle del turno existente
      return;
    }
    
    setFormData({
      ...formData,
      fecha: selectedDate,
      hora: hora
    });
    setShowModal(true);
    setError('');
  };

  const selectPaciente = (paciente) => {
    setFormData({
      ...formData,
      patient_id: paciente.id,
      nombre_temporal: `${paciente.apellido}, ${paciente.nombre}`,
      telefono_temporal: paciente.telefono || '',
      dni_temporal: paciente.dni
    });
    setSearchTerm(`${paciente.apellido}, ${paciente.nombre}`);
    setFilteredPacientes([]);
  };

  const handleSave = async () => {
    if (!formData.patient_id && !formData.nombre_temporal) {
      setError('Debes seleccionar o ingresar un paciente');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const res = await fetch('/api/turnos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: formData.patient_id,
          fecha: formData.fecha,
          hora: formData.hora,
          sobreturno: formData.sobreturno ? 1 : 0,
          telemedicina: formData.telemedicina ? 1 : 0,
          nombre_temporal: formData.nombre_temporal,
          telefono_temporal: formData.telefono_temporal,
          dni_temporal: formData.dni_temporal,
          estado: 'pendiente'
        }),
      });

      if (res.ok) {
        setShowModal(false);
        loadTurnos();
        setFormData({
          patient_id: null,
          fecha: selectedDate,
          hora: '',
          sobreturno: false,
          telemedicina: false,
          nombre_temporal: '',
          telefono_temporal: '',
          dni_temporal: ''
        });
        setSearchTerm('');
      } else {
        const data = await res.json();
        setError(data.error || 'Error al crear turno');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };

  const changeDate = (days) => {
    const date = new Date(selectedDate + 'T00:00:00');
    date.setDate(date.getDate() + days);
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr + 'T00:00:00');
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${days[date.getDay()]} ${date.getDate()} de ${months[date.getMonth()]}`;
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
        <h1 className="text-xl font-bold text-gray-900">Agenda</h1>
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
        {/* Date selector */}
        <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <button onClick={() => changeDate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
              <svg className="w-6 h-6 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            
            <div className="text-center">
              <p className="text-lg font-bold text-gray-900">{formatDate(selectedDate)}</p>
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-sm text-gray-500 border-none bg-transparent text-center cursor-pointer"
              />
            </div>

            <button onClick={() => changeDate(1)} className="p-2 hover:bg-gray-100 rounded-lg">
              <svg className="w-6 h-6 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Turnos */}
        {horarios.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center text-gray-500">
            No hay atención este día
          </div>
        ) : (
          <div className="space-y-2">
            {horarios.map(slot => (
              <div 
                key={slot.hora}
                onClick={() => handleSlotClick(slot.hora)}
                className={`bg-white p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  slot.disponible 
                    ? 'border-gray-200 hover:border-blue-400' 
                    : 'border-blue-200 bg-blue-50'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="bg-gray-100 px-3 py-2 rounded-lg text-center min-w-[60px]">
                    <p className="font-bold text-gray-900">{slot.hora}</p>
                  </div>
                  
                  {slot.disponible ? (
                    <p className="text-gray-400">Disponible</p>
                  ) : (
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">
                        {slot.turno.paciente_apellido 
                          ? `${slot.turno.paciente_apellido}, ${slot.turno.paciente_nombre}` 
                          : slot.turno.nombre_temporal || 'Sin nombre'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          slot.turno.estado === 'confirmado' 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-yellow-100 text-yellow-600'
                        }`}>
                          {slot.turno.estado === 'confirmado' ? 'Confirmado' : 'Pendiente'}
                        </span>
                        {slot.turno.sobreturno === 1 && (
                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-600">
                            Sobreturno
                          </span>
                        )}
                        {slot.turno.telemedicina === 1 && (
                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-600">
                            Telemedicina
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Nuevo Turno */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Nuevo Turno</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-sm">
                {error}
              </div>
            )}

            {/* Búsqueda de paciente */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Paciente</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre o DNI"
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500"
              />
              
              {filteredPacientes.length > 0 && (
                <div className="mt-2 border border-gray-200 rounded-xl max-h-48 overflow-y-auto">
                  {filteredPacientes.map(paciente => (
                    <div
                      key={paciente.id}
                      onClick={() => selectPaciente(paciente)}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0"
                    >
                      <p className="font-semibold text-gray-900">{paciente.apellido}, {paciente.nombre}</p>
                      <p className="text-sm text-gray-500">DNI: {paciente.dni}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Fecha y Hora */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Fecha *</label>
                <input
                  type="date"
                  value={formData.fecha}
                  onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Hora *</label>
                <input
                  type="time"
                  value={formData.hora}
                  onChange={(e) => setFormData({ ...formData, hora: e.target.value })}
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500"
                />
              </div>
            </div>

            {/* Opciones */}
            <div className="flex gap-4 mb-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.sobreturno}
                  onChange={(e) => setFormData({ ...formData, sobreturno: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Sobreturno</span>
              </label>
              
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.telemedicina}
                  onChange={(e) => setFormData({ ...formData, telemedicina: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Telemedicina</span>
              </label>
            </div>

            {/* Botones */}
            <div className="flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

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
        <Link href="/agenda" className="flex flex-col items-center gap-1 px-4 py-2 text-blue-600">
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
