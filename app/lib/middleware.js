import { NextResponse } from 'next/server'
import { verifyToken } from './lib/tokenJwt'

// Middleware untuk proteksi semua route yang butuh login token
export function middleware(req) {
  const { pathname } = req.nextUrl

  // Izinkan akses bebas untuk halaman login & public file
  if (pathname.startsWith('/_next') || pathname === '/login' || pathname.startsWith('/api/public')) {
    return NextResponse.next()
  }

  // Ambil token dari cookie atau header Authorization
  const token = req.cookies.get('token')?.value || req.headers.get('authorization')?.split(' ')[1]

  // Kalau nggak ada token, redirect ke halaman login
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Verifikasi token JWT
  const decoded = verifyToken(token)
  if (!decoded) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Token valid, lanjut ke halaman yang diminta
  return NextResponse.next()
}

// Tentuin route mana aja yang kena middleware
export const config = {
  matcher: [
    '/((?!_next|api/public|login).*)',
  ],
}
