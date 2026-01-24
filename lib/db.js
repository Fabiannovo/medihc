import { createClient } from '@libsql/client';

let db = null;

export function getDb() {
  if (!db) {
    db = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return db;
}

export async function initializeDb() {
  const db = getDb();
  
  await db.executeMultiple(`
    -- Usuarios del sistema (médico, secretaria)
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'secretaria',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Pacientes
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dni TEXT UNIQUE NOT NULL,
      nombre TEXT NOT NULL,
      apellido TEXT NOT NULL,
      fecha_nac DATE,
      telefono TEXT,
      email TEXT,
      obra_social TEXT,
      nro_afiliado TEXT,
      antecedentes_personales TEXT DEFAULT '[]',
      antecedentes_quirurgicos TEXT DEFAULT '[]',
      alergias TEXT DEFAULT '[]',
      antecedentes_heredofamiliares TEXT DEFAULT '[]',
      medicacion_habitual TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Consultas
    CREATE TABLE IF NOT EXISTS consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL,
      fecha DATE NOT NULL,
      motivo TEXT,
      examen_fisico TEXT,
      diagnostico TEXT,
      tratamiento TEXT,
      observaciones TEXT,
      medico TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    -- Turnos
    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER,
      fecha DATE NOT NULL,
      hora TEXT NOT NULL,
      motivo TEXT,
      estado TEXT DEFAULT 'pendiente',
      nombre_temporal TEXT,
      telefono_temporal TEXT,
      dni_temporal TEXT,
      nota_interna TEXT,
      mensaje_paciente TEXT,
      sobreturno INTEGER DEFAULT 0,
      telemedicina INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    -- Configuración del consultorio
    CREATE TABLE IF NOT EXISTS config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // Insertar configuración por defecto si no existe
  const configExists = await db.execute("SELECT COUNT(*) as count FROM config");
  if (configExists.rows[0].count === 0) {
    await db.executeMultiple(`
      INSERT INTO config (key, value) VALUES ('dias_atencion', '["lunes","martes","miercoles","jueves","viernes"]');
      INSERT INTO config (key, value) VALUES ('horarios', '{"lunes":{"inicio":"09:00","fin":"13:00"},"martes":{"inicio":"09:00","fin":"13:00"},"miercoles":{"inicio":"09:00","fin":"13:00"},"jueves":{"inicio":"09:00","fin":"13:00"},"viernes":{"inicio":"09:00","fin":"13:00"}}');
      INSERT INTO config (key, value) VALUES ('duracion_turno', '30');
      INSERT INTO config (key, value) VALUES ('nombre_consultorio', 'Consultorio Dr. Fabián Novo');
      INSERT INTO config (key, value) VALUES ('direccion', '');
      INSERT INTO config (key, value) VALUES ('telefono', '');
    `);
  }

  // Insertar usuarios por defecto si no existen
  const usersExist = await db.execute("SELECT COUNT(*) as count FROM users");
  if (usersExist.rows[0].count === 0) {
    await db.executeMultiple(`
      INSERT INTO users (username, password, name, role) VALUES ('fabian', '1234', 'Dr. Fabián Novo', 'medico');
      INSERT INTO users (username, password, name, role) VALUES ('secretaria', '1234', 'Secretaria', 'secretaria');
    `);
  }
}

export async function getConfig(key) {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT value FROM config WHERE key = ?',
    args: [key]
  });
  if (result.rows.length === 0) return null;
  try {
    return JSON.parse(result.rows[0].value);
  } catch {
    return result.rows[0].value;
  }
}

export async function setConfig(key, value) {
  const db = getDb();
  await db.execute({
    sql: 'INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)',
    args: [key, JSON.stringify(value)]
  });
}

export async function getAllConfig() {
  const db = getDb();
  const result = await db.execute('SELECT key, value FROM config');
  const config = {};
  result.rows.forEach(row => {
    try {
      config[row.key] = JSON.parse(row.value);
    } catch {
      config[row.key] = row.value;
    }
  });
  return config;
}
