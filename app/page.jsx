'use client'

import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { verifyToken } from './lib/tokenJwt'
import './App.css'

export default function Page() {
  const [barang, setBarang] = useState([])
  const [keranjang, setKeranjang] = useState([])
  const [total, setTotal] = useState(0)
  const [kasir, setKasir] = useState(null)
  const [loading, setLoading] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [namaPelanggan, setNamaPelanggan] = useState('')
  const [transaksiTerakhir, setTransaksiTerakhir] = useState([])

  const [namaBarangBaru, setNamaBarangBaru] = useState('')
  const [hargaBarangBaru, setHargaBarangBaru] = useState('')

  // cek token
  useEffect(() => {
    const cookieToken = document.cookie
      .split('; ')
      .find(row => row.startsWith('token='))
      ?.split('=')[1]
    if (cookieToken) {
      const decoded = verifyToken(cookieToken)
      if (decoded) setKasir(decoded)
    }
  }, [])

  // ambil data barang dan transaksi
  const getBarang = async () => {
    setLoading(true)
    const { data, error } = await supabase.from('barang').select('*')
    if (error) console.error(error)
    else setBarang(data || [])
    setLoading(false)
  }

  const getTransaksiTerakhir = async () => {
    const { data, error } = await supabase
      .from('transaksi')
      .select('id, note, total, created_at')
      .order('created_at', { ascending: false })
      .limit(10)
    if (!error) setTransaksiTerakhir(data)
  }

  useEffect(() => {
    getBarang()
    getTransaksiTerakhir()
  }, [])

  // keranjang
  const tambahKeKeranjang = (item) => {
    const ada = keranjang.find(b => b.id === item.id)
    if (ada) setKeranjang(keranjang.map(b => b.id === item.id ? { ...b, qty: b.qty + 1 } : b))
    else setKeranjang([...keranjang, { ...item, qty: 1 }])
  }

  const kurangiQty = (id) => {
    const item = keranjang.find(b => b.id === id)
    if (!item) return
    if (item.qty === 1) setKeranjang(keranjang.filter(b => b.id !== id))
    else setKeranjang(keranjang.map(b => b.id === id ? { ...b, qty: b.qty - 1 } : b))
  }

  useEffect(() => {
    const totalHarga = keranjang.reduce((sum, item) => sum + item.harga * item.qty, 0)
    setTotal(totalHarga)
  }, [keranjang])

  // transaksi
  const simpanTransaksi = async () => {
    if (!kasir) return alert('Kamu belum login!')
    if (keranjang.length === 0) return alert('Keranjang kosong!')

    const { data: trx, error: trxError } = await supabase
      .from('transaksi')
      .insert([{
        kasir_id: kasir.id,
        total,
        metode_bayar: 'cash',
        jumlah_pelanggan: keranjang.length,
        note: namaPelanggan || null
      }])
      .select()
      .single()

    if (trxError) return alert('Gagal menyimpan transaksi.')

    const items = keranjang.map(item => ({
      transaksi_id: trx.id,
      barang_id: item.id,
      qty: item.qty,
      subtotal: item.harga * item.qty
    }))

    const { error: itemError } = await supabase.from('transaksi_item').insert(items)
    if (itemError) return alert('Gagal menyimpan detail transaksi.')

    alert('Transaksi berhasil disimpan!')
    setKeranjang([])
    setTotal(0)
    setNamaPelanggan('')
    getTransaksiTerakhir()
  }

  // login/logout
  const handleLogin = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = await res.json()
      if (res.status !== 200) return alert(data.error)
      document.cookie = `token=${data.token}; path=/; max-age=86400`
      setKasir({ id: 1, nama: username })
    } catch {
      alert('Login gagal')
    }
  }

  const handleLogout = () => {
    document.cookie = 'token=; path=/; max-age=0'
    setKasir(null)
    setKeranjang([])
  }

  // tambah/edit/hapus barang
  const tambahBarangManual = async () => {
    if (!namaBarangBaru || !hargaBarangBaru) return alert('Isi nama dan harga barang')
    const { data, error } = await supabase.from('barang').insert([{ nama: namaBarangBaru, harga: parseInt(hargaBarangBaru) }]).select().single()
    if (error) return alert('Gagal tambah barang')
    setBarang([...barang, data])
    setNamaBarangBaru('')
    setHargaBarangBaru('')
  }

  const hapusBarang = async (id) => {
    const { error } = await supabase.from('barang').delete().eq('id', id)
    if (error) return alert('Gagal hapus barang')
    setBarang(barang.filter(b => b.id !== id))
  }

  const editBarang = async (id) => {
    const namaBaru = prompt('Nama baru:')
    const hargaBaru = prompt('Harga baru:')
    if (!namaBaru || !hargaBaru) return
    const { data, error } = await supabase.from('barang').update({ nama: namaBaru, harga: parseInt(hargaBaru) }).eq('id', id).select().single()
    if (error) return alert('Gagal update barang')
    setBarang(barang.map(b => b.id === id ? data : b))
  }

  const hapusTransaksi = async (id) => {
    const { error } = await supabase.from('transaksi').delete().eq('id', id)
    if (error) return alert('Gagal hapus transaksi')
    setTransaksiTerakhir(transaksiTerakhir.filter(t => t.id !== id))
  }

  // loading
  if (loading) return <p className="text-center text-white mt-10">Loading data...</p>

  // login
  if (!kasir) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-white px-4" style={{ background: 'var(--gradient-main)' }}>
        <h1 className="text-3xl font-bold mb-6">Login Kasir</h1>
        <form onSubmit={handleLogin} className="flex flex-col gap-3 w-full max-w-sm">
          <input className="p-2 rounded text-black" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} required />
          <input className="p-2 rounded text-black" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="submit" className="bg-white text-black font-semibold py-2 rounded hover:scale-105 transition-transform">Masuk</button>
        </form>
      </div>
    )
  }

  // dashboard
  return (
    <div className="min-h-screen text-white p-5 md:p-10" style={{ background: 'var(--gradient-main)' }}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 md:gap-0">
        <h1 className="text-3xl font-bold">Kasir Kripik Singkong</h1>
        <div className="flex items-center gap-3">
          <p className="opacity-90">👩‍💼 {kasir.nama}</p>
          <button onClick={handleLogout} className="bg-white text-black font-semibold px-3 py-1 rounded hover:scale-105 transition-transform">Logout</button>
        </div>
      </div>

      {/* Tambah barang */}
      <div className="mb-6 flex flex-col sm:flex-row gap-2">
        <input className="p-2 rounded text-black flex-1" placeholder="Nama Barang" value={namaBarangBaru} onChange={e => setNamaBarangBaru(e.target.value)} />
        <input className="p-2 rounded text-black w-32" placeholder="Harga" type="number" value={hargaBarangBaru} onChange={e => setHargaBarangBaru(e.target.value)} />
        <button onClick={tambahBarangManual} className="bg-green-500 px-3 py-1 rounded hover:scale-105 transition-transform">Tambah</button>
      </div>

      {/* Layout responsive: barang + keranjang */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Daftar Barang */}
        <div className="flex-1">
          <h2 className="text-2xl font-semibold mb-3">Daftar Barang</h2>
          <ul className="list-none p-0 space-y-3">
            {barang.map(b => (
              <li key={b.id} className="bg-white/10 p-3 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0">
                <span>{b.nama} — <span className="font-semibold">Rp {b.harga}</span></span>
                <div className="flex gap-1">
                  <button onClick={() => editBarang(b.id)} className="bg-yellow-500 px-2 py-1 rounded hover:scale-105 transition-transform">Edit</button>
                  <button onClick={() => hapusBarang(b.id)} className="bg-red-500 px-2 py-1 rounded hover:scale-105 transition-transform">Hapus</button>
                  <button onClick={() => tambahKeKeranjang(b)} className="bg-white text-black px-2 py-1 rounded hover:scale-105 transition-transform">+</button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Keranjang */}
        <div className="flex-1">
          <h2 className="text-2xl font-semibold mb-3">Keranjang</h2>
          {keranjang.length === 0 ? <p className="opacity-90">Belum ada barang.</p> :
            <>
              <input className="p-2 rounded text-black w-full mb-3" placeholder="Nama Pelanggan" value={namaPelanggan} onChange={e => setNamaPelanggan(e.target.value)} />
              <ul className="list-none p-0 space-y-2">
                {keranjang.map(b => (
                  <li key={b.id} className="bg-white/10 p-3 rounded-lg flex justify-between items-center">
                    <span>{b.nama} — {b.qty} x Rp {b.harga} = <span className="font-semibold">Rp {b.harga * b.qty}</span></span>
                    <button onClick={() => kurangiQty(b.id)} className="bg-white text-black font-bold px-4 py-1 rounded-md hover:scale-105 transition-transform">-</button>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <h3 className="text-xl mb-2 font-semibold">Total: <span className="font-bold">Rp {total}</span></h3>
                <button onClick={simpanTransaksi} className="bg-white text-black font-bold px-5 py-2 rounded-lg hover:scale-105 transition-transform w-full sm:w-auto">Simpan Transaksi</button>
              </div>
            </>
          }
        </div>
      </div>

      {/* Tabel transaksi terakhir */}
      <div className="mt-10 overflow-x-auto">
        <h2 className="text-2xl font-semibold mb-3">Transaksi Terakhir</h2>
        <table className="w-full text-white border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-white/30">
              <th className="p-2 text-left">ID</th>
              <th className="p-2 text-left">Nama Pelanggan</th>
              <th className="p-2 text-left">Total</th>
              <th className="p-2 text-left">Tanggal</th>
              <th className="p-2 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {transaksiTerakhir.map(t => (
              <tr key={t.id} className="border-b border-white/20">
                <td className="p-2">{t.id}</td>
                <td className="p-2">{t.note || '-'}</td>
                <td className="p-2">Rp {t.total}</td>
                <td className="p-2">{new Date(t.created_at).toLocaleString()}</td>
                <td className="p-2">
                  <button onClick={() => hapusTransaksi(t.id)} className="bg-red-500 px-2 py-1 rounded hover:scale-105 transition-transform">Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
