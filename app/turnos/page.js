'use client';

import { useState, useEffect } from 'react';

export default function TurnosPublico() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('menu'); // menu, nuevo, consultar
  const [selectedDate, setSelectedDate] = useState('');
  const [horariosDisponibles, setHorariosDisponibles] = useState([]);
  const [selectedHora, setSelectedHora] = useState('');
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ nombre: '', telefono: '', dni: '', motivo: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [turnoCreado, setTurnoCreado] = useState(null);
  
  // Para consultar turno
  const [consultaDni, setConsultaDni] = useState('');
  const [misTurnos, setMisTurnos] = useState([]);
  const [turnoSeleccionado, setTurnoSeleccionado] = useState(null);
  const [showCancelarModal, setShowCancelarModal] = useState(false);
  const [showReprogramarModal, setShowReprogramarModal] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadHorarios();
    }
  }, [selectedDate]);

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/config?public=true');
      const data = await res.json();
      setConfig(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadHorarios = async () => {
    try {
      const res = await fetch(`/api/turnos?fecha=${selectedDate}&disponibles=true`);
      const data = await res.json();
      setHorariosDisponibles(data.disponibles || []);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const buscarMisTurnos = async () => {
    if (!consultaDni) {
      setError('Ingresá tu DNI');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/turnos/paciente?dni=${consultaDni}`);
      const data = await res.json();
      setMisTurnos(Array.isArray(data) ? data : []);
      if (data.length === 0) {
        setError('No se encontraron turnos con ese DNI');
      }
    } catch (error) {
      setError('Error al buscar turnos');
    } finally {
      setLoading(false);
    }
  };

  const cancelarTurno = async () => {
    if (!turnoSeleccionado) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/turnos/paciente', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: turnoSeleccionado.id, dni: consultaDni, accion: 'cancelar' })
      });
      if (res.ok) {
        setShowCancelarModal(false);
        setTurnoSeleccionado(null);
        buscarMisTurnos();
      } else {
        const data = await res.json();
        setError(data.error || 'Error al cancelar');
      }
    } catch {
      setError('Error de conexión');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.nombre || !form.telefono) {
      setError('Nombre y teléfono son obligatorios');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/turnos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: selectedDate,
          hora: selectedHora,
          nombre: form.nombre,
          telefono: form.telefono,
          dni: form.dni,
          motivo: form.motivo,
          estado: 'pendiente'
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setTurnoCreado({ fecha: selectedDate, hora: selectedHora, nombre: form.nombre });
        setSuccess(true);
      } else {
        setError(data.error || 'Error al reservar el turno');
      }
    } catch {
      setError('Error de conexión');
    } finally {
      setSubmitting(false);
    }
  };

  const getProximosDias = () => {
    if (!config?.dias_atencion) return [];
    
    const dias = [];
    const diasSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    const today = new Date();
    
    for (let i = 1; i <= 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const diaSemana = diasSemana[date.getDay()];
      
      if (config.dias_atencion.includes(diaSemana)) {
        dias.push({
          date: date.toISOString().split('T')[0],
          label: date.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
        });
      }
    }
    
    return dias.slice(0, 14);
  };

  const resetForm = () => {
    setView('menu');
    setSelectedDate('');
    setSelectedHora('');
    setStep(1);
    setForm({ nombre: '', telefono: '', dni: '', motivo: '' });
    setSuccess(false);
    setTurnoCreado(null);
    setError('');
    setConsultaDni('');
    setMisTurnos([]);
    setTurnoSeleccionado(null);
  };

  if (loading && !config) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  // Pantalla de éxito
  if (success && turnoCreado) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-500 to-green-700 flex flex-col items-center justify-center p-6">
        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-6 shadow-lg">
          <svg className="w-10 h-10 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h1 className="text-3xl font-bold text-white mb-2 text-center">¡Turno Reservado!</h1>
        <p className="text-green-100 text-center mb-8">Tu turno ha sido registrado correctamente</p>
        
        <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl">
          <div className="text-center mb-4">
            <p className="text-gray-500 text-sm">Fecha</p>
            <p className="text-xl font-bold text-gray-900 capitalize">
              {new Date(turnoCreado.fecha + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <div className="text-center mb-4">
            <p className="text-gray-500 text-sm">Hora</p>
            <p className="text-3xl font-bold text-blue-600">{turnoCreado.hora}</p>
          </div>
          <div className="text-center mb-6">
            <p className="text-gray-500 text-sm">Paciente</p>
            <p className="text-lg font-semibold text-gray-900">{turnoCreado.nombre}</p>
          </div>
          
          <div className="bg-yellow-50 p-4 rounded-xl text-sm text-yellow-800 mb-4">
            <p className="font-semibold mb-1">Importante:</p>
            <p>El consultorio confirmará tu turno por teléfono o WhatsApp.</p>
          </div>

          <div className="bg-blue-50 p-4 rounded-xl text-sm text-blue-800">
            <p>Si necesitás cancelar o reprogramar, ingresá con tu DNI en "Consultar mi turno".</p>
          </div>

          <button onClick={resetForm} className="w-full mt-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold">
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white p-6 pb-12">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold">{config?.nombre_consultorio || 'Consultorio Médico'}</h1>
              <p className="text-blue-200 text-sm">Turnos Online</p>
            </div>
          </div>
          {config?.direccion && <p className="text-blue-200 text-sm">{config.direccion}</p>}
          {config?.telefono && <p className="text-blue-200 text-sm">Tel: {config.telefono}</p>}
        </div>
      </div>

      {/* Contenido */}
      <div className="max-w-lg mx-auto px-4 -mt-6">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          
          {/* MENÚ PRINCIPAL */}
          {view === 'menu' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900 text-center mb-6">¿Qué querés hacer?</h2>
              
              <button
                onClick={() => setView('nuevo')}
                className="w-full p-4 bg-blue-50 border-2 border-blue-200 rounded-xl text-left hover:border-blue-400 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">Sacar turno nuevo</p>
                    <p className="text-sm text-gray-500">Reservá un turno disponible</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setView('consultar')}
                className="w-full p-4 bg-gray-50 border-2 border-gray-200 rounded-xl text-left hover:border-gray-400 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-600 rounded-xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">Consultar mi turno</p>
                    <p className="text-sm text-gray-500">Ver, cancelar o reprogramar</p>
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* CONSULTAR TURNO */}
          {view === 'consultar' && (
            <div>
              <button onClick={resetForm} className="text-blue-600 font-semibold mb-4 flex items-center gap-1">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
                </svg>
                Volver
              </button>

              <h2 className="text-lg font-bold text-gray-900 mb-4">Consultar mi turno</h2>

              {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-sm">{error}</div>}

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Ingresá tu DNI</label>
                <input
                  type="text"
                  value={consultaDni}
                  onChange={(e) => setConsultaDni(e.target.value)}
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  placeholder="Tu número de documento"
                />
              </div>

              <button
                onClick={buscarMisTurnos}
                disabled={loading}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold disabled:opacity-50"
              >
                {loading ? 'Buscando...' : 'Buscar mis turnos'}
              </button>

              {/* Lista de turnos encontrados */}
              {misTurnos.length > 0 && (
                <div className="mt-6 space-y-3">
                  <h3 className="font-semibold text-gray-900">Tus turnos:</h3>
                  {misTurnos.map(turno => (
                    <div
                      key={turno.id}
                      className={`p-4 border-2 rounded-xl ${
                        turno.estado === 'cancelado' ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-gray-900">{turno.hora}</p>
                          <p className="text-sm text-gray-600 capitalize">
                            {new Date(turno.fecha + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">{turno.motivo || 'Consulta'}</p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          turno.estado === 'confirmado' ? 'bg-green-100 text-green-700' :
                          turno.estado === 'cancelado' ? 'bg-red-100 text-red-700' :
                          turno.estado === 'atendido' ? 'bg-blue-100 text-blue-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {turno.estado === 'confirmado' ? 'Confirmado' :
                           turno.estado === 'cancelado' ? 'Cancelado' :
                           turno.estado === 'atendido' ? 'Atendido' : 'Pendiente'}
                        </span>
                      </div>

                      {turno.estado !== 'cancelado' && turno.estado !== 'atendido' && (
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => { setTurnoSeleccionado(turno); setShowCancelarModal(true); }}
                            className="flex-1 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-medium"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}

                      {turno.mensaje_paciente && (
                        <div className="mt-3 p-2 bg-blue-50 rounded-lg">
                          <p className="text-xs text-blue-600 font-semibold">Mensaje del consultorio:</p>
                          <p className="text-sm text-blue-800">{turno.mensaje_paciente}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* NUEVO TURNO */}
          {view === 'nuevo' && !success && (
            <>
              {/* Indicador de pasos */}
              <div className="flex items-center justify-between mb-6">
                {[1, 2, 3].map(s => (
                  <div key={s} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      step >= s ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                    }`}>
                      {s}
                    </div>
                    {s < 3 && <div className={`w-12 h-1 mx-2 ${step > s ? 'bg-blue-600' : 'bg-gray-200'}`}></div>}
                  </div>
                ))}
              </div>

              {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-sm">{error}</div>}

              {/* Paso 1: Fecha */}
              {step === 1 && (
                <>
                  <button onClick={resetForm} className="text-blue-600 font-semibold mb-4 flex items-center gap-1">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
                    </svg>
                    Volver
                  </button>
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Seleccioná una fecha</h2>
                  <div className="space-y-2 max-h-[400px] overflow-y-auto">
                    {getProximosDias().map(dia => (
                      <button
                        key={dia.date}
                        onClick={() => { setSelectedDate(dia.date); setStep(2); }}
                        className="w-full p-4 text-left border-2 border-gray-200 rounded-xl hover:border-blue-500 transition-all capitalize"
                      >
                        {dia.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Paso 2: Hora */}
              {step === 2 && (
                <>
                  <button onClick={() => setStep(1)} className="text-blue-600 font-semibold mb-4 flex items-center gap-1">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
                    </svg>
                    Cambiar fecha
                  </button>
                  <h2 className="text-lg font-bold text-gray-900 mb-2">Seleccioná un horario</h2>
                  <p className="text-gray-500 text-sm mb-4 capitalize">
                    {new Date(selectedDate + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </p>
                  
                  {horariosDisponibles.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                      {horariosDisponibles.map(hora => (
                        <button
                          key={hora}
                          onClick={() => { setSelectedHora(hora); setStep(3); }}
                          className="p-3 text-center border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all font-semibold"
                        >
                          {hora}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p>No hay horarios disponibles para este día</p>
                      <button onClick={() => setStep(1)} className="mt-4 text-blue-600 font-semibold">
                        Elegir otra fecha
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Paso 3: Datos */}
              {step === 3 && (
                <>
                  <button onClick={() => setStep(2)} className="text-blue-600 font-semibold mb-4 flex items-center gap-1">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
                    </svg>
                    Cambiar horario
                  </button>
                  
                  <div className="bg-blue-50 p-3 rounded-xl mb-4">
                    <p className="text-sm text-blue-800">
                      <strong>{selectedHora}</strong> - {new Date(selectedDate + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </p>
                  </div>

                  <h2 className="text-lg font-bold text-gray-900 mb-4">Completá tus datos</h2>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre completo *</label>
                      <input
                        type="text"
                        value={form.nombre}
                        onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                        className="w-full p-3 border-2 border-gray-200 rounded-xl"
                        placeholder="Tu nombre y apellido"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Teléfono *</label>
                      <input
                        type="tel"
                        value={form.telefono}
                        onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                        className="w-full p-3 border-2 border-gray-200 rounded-xl"
                        placeholder="Tu número de teléfono"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">DNI (para consultar tu turno después)</label>
                      <input
                        type="text"
                        value={form.dni}
                        onChange={(e) => setForm({ ...form, dni: e.target.value })}
                        className="w-full p-3 border-2 border-gray-200 rounded-xl"
                        placeholder="Tu número de documento"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Motivo de consulta (opcional)</label>
                      <textarea
                        value={form.motivo}
                        onChange={(e) => setForm({ ...form, motivo: e.target.value })}
                        className="w-full p-3 border-2 border-gray-200 rounded-xl resize-none"
                        rows="3"
                        placeholder="Brevemente, ¿por qué consultás?"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="w-full mt-6 py-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting ? 'Reservando...' : 'Confirmar Turno'}
                  </button>
                </>
              )}
            </>
          )}
        </div>

        <p className="text-center text-gray-400 text-sm mt-6 mb-8">
          Sistema de turnos online · MediHC
        </p>
      </div>

      {/* Modal Cancelar */}
      {showCancelarModal && turnoSeleccionado && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-4">¿Cancelar turno?</h3>
            <p className="text-gray-600 mb-4">
              Vas a cancelar el turno del <strong>{turnoSeleccionado.fecha}</strong> a las <strong>{turnoSeleccionado.hora}</strong>
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancelarModal(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold"
              >
                No, volver
              </button>
              <button
                onClick={cancelarTurno}
                disabled={submitting}
                className="flex-1 py-3 bg-red-600 text-white rounded-xl font-semibold disabled:opacity-50"
              >
                {submitting ? 'Cancelando...' : 'Sí, cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
