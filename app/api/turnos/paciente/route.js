import { NextResponse } from 'next/server';
import { getDb, initializeDb } from '@/lib/db';

// GET: Buscar turnos por DNI del paciente
export async function GET(request) {
  try {
    await initializeDb();
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const dni = searchParams.get('dni');

    if (!dni) {
      return NextResponse.json({ error: 'DNI requerido' }, { status: 400 });
    }

    // Buscar turnos por DNI (tanto de pacientes registrados como temporales)
    const result = await db.execute({
      sql: `SELECT a.*, p.nombre as paciente_nombre, p.apellido as paciente_apellido
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.id
            WHERE (p.dni = ? OR a.dni_temporal = ?)
            AND a.fecha >= date('now', '-7 days')
            ORDER BY a.fecha DESC, a.hora DESC
            LIMIT 20`,
      args: [dni, dni]
    });

    return NextResponse.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// PUT: Cancelar o reprogramar turno
export async function PUT(request) {
  try {
    await initializeDb();
    const data = await request.json();
    const db = getDb();

    const { id, dni, accion, nuevaFecha, nuevaHora } = data;

    if (!id || !dni) {
      return NextResponse.json({ error: 'ID y DNI requeridos' }, { status: 400 });
    }

    // Verificar que el turno pertenece al paciente
    const turno = await db.execute({
      sql: `SELECT a.*, p.dni as patient_dni
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.id
            WHERE a.id = ? AND (p.dni = ? OR a.dni_temporal = ?)`,
      args: [id, dni, dni]
    });

    if (turno.rows.length === 0) {
      return NextResponse.json({ error: 'Turno no encontrado o DNI incorrecto' }, { status: 404 });
    }

    if (accion === 'cancelar') {
      await db.execute({
        sql: 'UPDATE appointments SET estado = ? WHERE id = ?',
        args: ['cancelado', id]
      });
      return NextResponse.json({ success: true, message: 'Turno cancelado' });
    }

    if (accion === 'reprogramar' && nuevaFecha && nuevaHora) {
      // Verificar disponibilidad del nuevo horario
      const existente = await db.execute({
        sql: 'SELECT id FROM appointments WHERE fecha = ? AND hora = ? AND sobreturno = 0 AND id != ?',
        args: [nuevaFecha, nuevaHora, id]
      });

      if (existente.rows.length > 0) {
        return NextResponse.json({ error: 'El nuevo horario no está disponible' }, { status: 400 });
      }

      await db.execute({
        sql: 'UPDATE appointments SET fecha = ?, hora = ? WHERE id = ?',
        args: [nuevaFecha, nuevaHora, id]
      });
      return NextResponse.json({ success: true, message: 'Turno reprogramado' });
    }

    return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
