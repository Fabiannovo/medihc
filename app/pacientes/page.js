'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

function PacientesContent() {
  const [user, setUser] = useState(null);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState('antecedentes');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (searchParams.get('nuevo') === 'true') {
      setShowModal(true);
    }
  }, [searchParams]);

  const checkSession = async () => {
    try {
      const res = await fetch('/api/auth/session');
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        loadPatients();
      } else {
        router.push('/');
      }
    } catch {
      router.push('/');
    }
  };

  const loadPatients = async (searchTerm = '') => {
    try {
      const url = searchTerm ? `/api/pacientes?search=${encodeURIComponent(searchTerm)}` : '/api/pacientes';
      const res = await fetch(url);
      const data = await res.json();
      setPatients(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPatientDetail = async (id) => {
    try {
      const res = await fetch(`/api/pacientes?id=${id}`);
      const data = await res.json();
      setSelectedPatient(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearch(value);
    loadPatients(value);
  };

  const calcAge = (dateStr) => {
    if (!dateStr) return '';
    const today = new Date();
    const birth = new Date(dateStr);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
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

  if (selectedPatient) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white px-4 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 z-50">
          <button onClick={() => setSelectedPatient(null)} className="flex items-center gap-2 text-blue-600 font-semibold">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
            </svg>
            Volver
          </button>
          <span className="text-sm text-gray-500">{user?.name}</span>
        </header>

        <main className="p-4 pb-24 max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-xl font-bold">
                {selectedPatient.nombre?.[0]}{selectedPatient.apellido?.[0]}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{selectedPatient.apellido}, {selectedPatient.nombre}</h2>
                <p className="text-gray-500">{calcAge(selectedPatient.fecha_nac)} años · {selectedPatient.obra_social || 'Sin OS'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><span className="text-xs text-gray-500 uppercase">DNI</span><p className="font-semibold text-gray-800">{selectedPatient.dni}</p></div>
              <div><span className="text-xs text-gray-500 uppercase">Teléfono</span><p className="font-semibold text-gray-800">{selectedPatient.telefono || '-'}</p></div>
              <div><span className="text-xs text-gray-500 uppercase">Obra Social</span><p className="font-semibold text-gray-800">{selectedPatient.obra_social || '-'}</p></div>
              <div><span className="text-xs text-gray-500 uppercase">Nº Afiliado</span><p className="font-semibold text-gray-800">{selectedPatient.nro_afiliado || '-'}</p></div>
            </div>
          </div>

          <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
            {['antecedentes', 'consultas'].map(tab => (
              <button key={tab} onClick={() => setSelectedTab(tab)} className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${selectedTab === tab ? 'bg-blue-600 text-white' : 'bg-white text-gray-500 border border-gray-200'}`}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {selectedTab === 'antecedentes' && (
            <>
              <Section title="Antecedentes Personales" items={selectedPatient.antecedentes_personales || []} />
              <Section title="Antecedentes Quirúrgicos" items={selectedPatient.antecedentes_quirurgicos || []} />
              <Section title="Alergias" items={selectedPatient.alergias || []} danger />
              <Section title="Heredofamiliares" items={selectedPatient.antecedentes_heredofamiliares || []} warning />
              <Section title="Medicación Habitual" items={selectedPatient.medicacion_habitual || []} />
            </>
          )}

          {selectedTab === 'consultas' && (
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 mb-4">Historial de Consultas</h3>
              {selectedPatient.consultas?.length > 0 ? (
                selectedPatient.consultas.map((c, i) => (
                  <div key={i} className="py-3 border-b border-gray-100 last:border-0">
                    <p className="text-sm text-gray-500">{c.fecha} · {c.medico}</p>
                    <p className="font-semibold text-gray-800">{c.motivo}</p>
                    {c.diagnostico && <p className="text-gray-600">Dx: {c.diagnostico}</p>}
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-center py-4">Sin consultas registradas</p>
              )}
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white px-4 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 z-50">
        <h1 className="text-xl font-bold text-gray-900">Pacientes</h1>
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
        <div className="flex gap-3 mb-4">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="text"
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 transition-colors"
              placeholder="Buscar por nombre o DNI..."
              value={search}
              onChange={handleSearch}
            />
          </div>
          <button onClick={() => setShowModal(true)} className="w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        </div>

        {patients.map(p => (
          <div key={p.id} onClick={() => loadPatientDetail(p.id)} className="bg-white p-4 rounded-xl border border-gray-200 mb-3 flex items-center gap-4 cursor-pointer hover:border-blue-400 transition-all">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
              {p.nombre?.[0]}{p.apellido?.[0]}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{p.apellido}, {p.nombre}</p>
              <p className="text-sm text-gray-500">DNI: {p.dni} · {calcAge(p.fecha_nac)} años{p.obra_social ? ` · ${p.obra_social}` : ''}</p>
            </div>
            <svg className="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </div>
        ))}

        {patients.length === 0 && !loading && (
          <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-500">
            {search ? 'No se encontraron pacientes' : 'No hay pacientes registrados'}
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around py-2 pb-6">
        <Link href="/dashboard" className="flex flex-col items-center gap-1 px-4 py-2 text-gray-400">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          <span className="text-xs font-semibold">Inicio</span>
        </Link>
        <Link href="/pacientes" className="flex flex-col items-center gap-1 px-4 py-2 text-blue-600">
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
            <circle cx="12" cy="12" r="3"/>
          </svg>
          <span className="text-xs font-semibold">Ajustes</span>
        </Link>
      </nav>

      {showModal && <NewPatientModal onClose={() => { setShowModal(false); router.replace('/pacientes'); }} onSave={() => { setShowModal(false); router.replace('/pacientes'); loadPatients(); }} />}
    </div>
  );
}

function Section({ title, items, danger, warning }) {
  return (
    <div className="bg-white rounded-2xl p-5 mb-3 shadow-sm border border-gray-100">
      <h3 className="font-bold text-gray-900 mb-3">{title}</h3>
      {items.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {items.map((item, i) => (
            <span key={i} className={`px-3 py-1 rounded-full text-sm ${danger ? 'bg-red-100 text-red-600' : warning ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'}`}>
              {item}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-gray-400 text-center py-2">Sin registros</p>
      )}
    </div>
  );
}

function NewPatientModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    dni: '', nombre: '', apellido: '', fecha_nac: '', telefono: '', email: '', obra_social: '', nro_afiliado: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.dni || !form.nombre || !form.apellido) {
      setError('DNI, nombre y apellido son obligatorios');
      return;
    }
    setSaving(true);
    setError('');

    try {
      const res = await fetch('/api/pacientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        onSave();
      } else {
        setError(data.error || 'Error al guardar');
      }
    } catch {
      setError('Error de conexión');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-t-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-bold">Nuevo Paciente</h2>
          <button onClick={onClose} className="text-gray-400 text-2xl">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4">
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-sm">{error}</div>}
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">DNI *</label>
              <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500" value={form.dni} onChange={e => setForm({...form, dni: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Fecha Nac.</label>
              <input type="date" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500" value={form.fecha_nac} onChange={e => setForm({...form, fecha_nac: e.target.value})} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre *</label>
              <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500" value={form.nombre} onChange={e => setForm({...form, nombre: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Apellido *</label>
              <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500" value={form.apellido} onChange={e => setForm({...form, apellido: e.target.value})} />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Teléfono</label>
            <input type="tel" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500" value={form.telefono} onChange={e => setForm({...form, telefono: e.target.value})} />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Obra Social</label>
              <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500" value={form.obra_social} onChange={e => setForm({...form, obra_social: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Nº Afiliado</label>
              <input type="text" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500" value={form.nro_afiliado} onChange={e => setForm({...form, nro_afiliado: e.target.value})} />
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button type="button" onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold disabled:opacity-50">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Pacientes() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    }>
      <PacientesContent />
    </Suspense>
  );
}
