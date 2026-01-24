import './globals.css'

export const metadata = {
  title: 'MediHC - Dr. Fabián Novo',
  description: 'Sistema de Historia Clínica Electrónica',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
