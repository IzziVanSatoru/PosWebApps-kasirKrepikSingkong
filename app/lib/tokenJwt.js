import jwt from 'jsonwebtoken'

// hanya untuk client: decode token tanpa secret
export function verifyToken(token) {
  try {
    return jwt.decode(token)
  } catch {
    return null
  }
}
