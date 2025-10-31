

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <title>Kasir Kripik Singkong</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body style={{ margin: 0, fontFamily: 'sans-serif' }}>
        {children}
      </body>
    </html>
  )
}
