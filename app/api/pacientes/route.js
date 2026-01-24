import { NextResponse } from 'next/server';
import { getDb, initializeDb } from '@/lib/db';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

async function checkAuth() {
  const cookieStore = cookies();
  const token = cookieStore.get('auth-token')?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function GET(request) {
  const user = await checkAuth();
  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    await initializeDb();
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const id = searchParams.get('id');

    if (id) {
      const result = await db.execute({
        sql: 'SELECT * FROM patients WHERE id = ?',
        args: [id]
      });
      
      if (result.rows.length === 0) {
        return NextResponse.json({ error: 'Paciente no encontrado' }, { status: 404 });
      }
      
      const patient = { ...result.rows[0] };
      patient.antecedentes_personales = JSON.parse(patient.antecedentes_personales || '[]');
      patient.antecedentes_quirurgicos = JSON.parse(patient.antecedentes_quirurgicos || '[]');
      patient.alergias = JSON.parse(patient.alergias || '[]');
      patient.antecedentes_heredofamiliares = JSON.parse(patient.antecedentes_heredofamiliares || '[]');
      patient.medicacion_habitual = JSON.parse(patient.medicacion_habitual || '[]');
      
      const consultasResult = await db.execute({
        sql: 'SELECT * FROM consultations WHERE patient_id = ? ORDER BY fecha DESC',
        args: [id]
      });
      patient.consultas = consultasResult.rows;
      
      return NextResponse.json(patient);
    }

    let result;
    if (search) {
      result = await db.execute({
        sql: `SELECT * FROM patients WHERE nombre LIKE ? OR apellido LIKE ? OR dni LIKE ? ORDER BY apellido, nombre`,
        args: [`%${search}%`, `%${search}%`, `%${search}%`]
      });
    } else {
      result = await db.execute('SELECT * FROM patients ORDER BY apellido, nombre');
    }

    return NextResponse.json(result.rows);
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

  try {
    await initializeDb();
    const data = await request.json();
    const db = getDb();

    const result = await db.execute({
      sql: `INSERT INTO patients (dni, nombre, apellido, fecha_nac, telefono, email, obra_social, nro_afiliado, antecedentes_personales, antecedentes_quirurgicos, alergias, antecedentes_heredofamiliares, medicacion_habitual)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        data.dni,
        data.nombre,
        data.apellido,
        data.fecha_nac || null,
        data.telefono || null,
        data.email || null,
        data.obra_social || null,
        data.nro_afiliado || null,
        JSON.stringify(data.antecedentes_personales || []),
        JSON.stringify(data.antecedentes_quirurgicos || []),
        JSON.stringify(data.alergias || []),
        JSON.stringify(data.antecedentes_heredofamiliares || []),
        JSON.stringify(data.medicacion_habitual || [])
      ]
    });

    return NextResponse.json({ success: true, id: result.lastInsertRowid });
  } catch (error) {
    console.error('Error:', error);
    if (error.message?.includes('UNIQUE')) {
      return NextResponse.json({ error: 'Ya existe un paciente con ese DNI' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Error al crear paciente' }, { status: 500 });
  }
}

export async function PUT(request) {
  const user = await checkAuth();
  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    await initializeDb();
    const data = await request.json();
    const db = getDb();

    await db.execute({
      sql: `UPDATE patients SET 
            dni = ?, nombre = ?, apellido = ?, fecha_nac = ?, telefono = ?, email = ?, 
            obra_social = ?, nro_afiliado = ?, antecedentes_personales = ?, 
            antecedentes_quirurgicos = ?, alergias = ?, antecedentes_heredofamiliares = ?, 
            medicacion_habitual = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
      args: [
        data.dni,
        data.nombre,
        data.apellido,
        data.fecha_nac || null,
        data.telefono || null,
        data.email || null,
        data.obra_social || null,
        data.nro_afiliado || null,
        JSON.stringify(data.antecedentes_personales || []),
        JSON.stringify(data.antecedentes_quirurgicos || []),
        JSON.stringify(data.alergias || []),
        JSON.stringify(data.antecedentes_heredofamiliares || []),
        JSON.stringify(data.medicacion_habitual || []),
        data.id
      ]
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Error al actualizar paciente' }, { status: 500 });
  }
}
