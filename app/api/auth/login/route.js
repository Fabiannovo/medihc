import { NextResponse } from 'next/server';
import { getDb, initializeDb } from '@/lib/db';
import { createToken } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function POST(request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Usuario y contraseña requeridos' }, { status: 400 });
    }

    // Inicializar DB si es necesario
    await initializeDb();

    const db = getDb();
    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE username = ?',
      args: [username]
    });

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 401 });
    }

    const user = result.rows[0];

    // Verificar contraseña (simple o hasheada)
    let validPassword = false;
    if (user.password.startsWith('$2')) {
      validPassword = await bcrypt.compare(password, user.password);
    } else {
      validPassword = password === user.password;
      // Si es correcta y no está hasheada, hashearla
      if (validPassword) {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.execute({
          sql: 'UPDATE users SET password = ? WHERE id = ?',
          args: [hashedPassword, user.id]
        });
      }
    }

    if (!validPassword) {
      return NextResponse.json({ error: 'Contraseña incorrecta' }, { status: 401 });
    }

    const token = await createToken({
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({ 
      success: true, 
      user: { id: user.id, name: user.name, role: user.role } 
    });

    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
