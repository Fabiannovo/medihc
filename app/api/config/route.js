import { NextResponse } from 'next/server';
import { getDb, getAllConfig, setConfig, initializeDb } from '@/lib/db';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

async function checkAuth() {
  const cookieStore = cookies();
  const token = cookieStore.get('auth-token')?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET(request) {
  try {
    await initializeDb();
    const { searchParams } = new URL(request.url);
    const publicOnly = searchParams.get('public');

    const config = await getAllConfig();

    if (publicOnly === 'true') {
      return NextResponse.json({
        nombre_consultorio: config.nombre_consultorio,
        dias_atencion: config.dias_atencion,
        horarios: config.horarios,
        duracion_turno: config.duracion_turno,
        direccion: config.direccion,
        telefono: config.telefono,
      });
    }

    const user = await checkAuth();
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    return NextResponse.json(config);
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = await checkAuth();
  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  if (user.role !== 'medico') {
    return NextResponse.json({ error: 'Solo el médico puede modificar la configuración' }, { status: 403 });
  }

  try {
    await initializeDb();
    const data = await request.json();

    for (const [key, value] of Object.entries(data)) {
      await setConfig(key, value);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Error al guardar configuración' }, { status: 500 });
  }
}
