import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const fecha = searchParams.get('fecha');
    const db = getDb();

    let query = `
      SELECT 
        a.*,
        p.nombre as paciente_nombre,
        p.apellido as paciente_apellido,
        p.telefono as paciente_telefono,
        p.dni as paciente_dni
      FROM appointments a
      LEFT JOIN patients p ON a.patient_id = p.id
    `;

    const params = [];
    
    if (fecha) {
      query += ' WHERE a.fecha = ?';
      params.push(fecha);
    }

    query += ' ORDER BY a.fecha, a.hora';

    const result = await db.execute({
      sql: query,
      args: params
    });

    return NextResponse.json(result.rows);
  } catch (error) {
    console.error('Error fetching appointments:', error);
    return NextResponse.json({ error: 'Error al cargar turnos' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const body = await request.json();
    const db = getDb();

    // Validar campos requeridos
    if (!body.fecha || !body.hora) {
      return NextResponse.json({ error: 'Fecha y hora son requeridos' }, { status: 400 });
    }

    // Verificar si ya existe un turno en ese horario (excepto sobreturnos)
    if (!body.sobreturno) {
      const existing = await db.execute({
        sql: 'SELECT id FROM appointments WHERE fecha = ? AND hora = ?',
        args: [body.fecha, body.hora]
      });

      if (existing.rows.length > 0) {
        return NextResponse.json({ error: 'Ya existe un turno en ese horario' }, { status: 400 });
      }
    }

    // Insertar el turno
    const result = await db.execute({
      sql: `INSERT INTO appointments (
        patient_id, fecha, hora, estado, 
        nombre_temporal, telefono_temporal, dni_temporal,
        sobreturno, telemedicina
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        body.patient_id || null,
        body.fecha,
        body.hora,
        body.estado || 'pendiente',
        body.nombre_temporal || '',
        body.telefono_temporal || '',
        body.dni_temporal || '',
        body.sobreturno || 0,
        body.telemedicina || 0
      ]
    });

    return NextResponse.json({ 
      success: true, 
      id: result.lastInsertRowid 
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating appointment:', error);
    return NextResponse.json({ error: 'Error al crear turno' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const body = await request.json();
    const db = getDb();

    if (!body.id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 });
    }

    const updates = [];
    const args = [];

    if (body.estado !== undefined) {
      updates.push('estado = ?');
      args.push(body.estado);
    }

    if (body.nota_interna !== undefined) {
      updates.push('nota_interna = ?');
      args.push(body.nota_interna);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No hay campos para actualizar' }, { status: 400 });
    }

    args.push(body.id);

    await db.execute({
      sql: `UPDATE appointments SET ${updates.join(', ')} WHERE id = ?`,
      args: args
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating appointment:', error);
    return NextResponse.json({ error: 'Error al actualizar turno' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 });
    }

    const db = getDb();
    await db.execute({
      sql: 'DELETE FROM appointments WHERE id = ?',
      args: [id]
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting appointment:', error);
    return NextResponse.json({ error: 'Error al eliminar turno' }, { status: 500 });
  }
}
