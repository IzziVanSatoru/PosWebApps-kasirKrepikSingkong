import jwt from 'jsonwebtoken'

export async function POST(req) {
  try {
    const { username, password } = await req.json()

    if (
      username === process.env.LOGIN_USERNAME &&
      password === process.env.LOGIN_PASSWORD
    ) {
      const token = jwt.sign(
        { id: 1, nama: process.env.LOGIN_NAMA, username },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      )

      return new Response(JSON.stringify({ token }), { status: 200 })
    }

    return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 })
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Login failed' }), { status: 500 })
  }
}
