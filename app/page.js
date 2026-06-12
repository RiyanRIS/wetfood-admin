'use client'

import { useState, useEffect } from 'react'
import {
  createOrder,
  createCustomer,
  getCustomers,
  getProducts,
  getPaymentMethods,
  getDashboardStats,
  getOrders,
  setOrderPaymentMethod,
} from './actions'

export default function Dashboard() {
  const [stats, setStats] = useState({ yesterday: 0, today: 0, tomorrow: 0 })
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [paymentMethods, setPaymentMethods] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  // Modal states
  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false)
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState(null)

  const [formData, setFormData] = useState({
    customer_id: null,
    produk: '',
    jumlah_pesanan: 1,
    tanggal_kirim: new Date().toISOString().split('T')[0],
    notes: '',
  })

  const [newCustomerForm, setNewCustomerForm] = useState({
    nama: '',
    no_hp: '',
    alamat: '',
  })

  // Fetch all data on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, ordersData, customersData, productsData, paymentsData] = await Promise.all([
          getDashboardStats(),
          getOrders(),
          getCustomers(),
          getProducts(),
          getPaymentMethods(),
        ])
        setStats(statsData)
        setOrders(ordersData)
        setCustomers(customersData)
        setProducts(productsData)
        setPaymentMethods(paymentsData)
      } catch (error) {
        console.error('Error fetching data:', error)
        setMessage('Error loading data')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'jumlah_pesanan' ? parseInt(value) || 0 : value,
    }))
  }

  // Select customer
  const handleSelectCustomer = (customerId) => {
    setFormData((prev) => ({
      ...prev,
      customer_id: customerId,
    }))
    setShowCustomerModal(false)
  }

  // Create new customer
  const handleCreateCustomer = async () => {
    if (!newCustomerForm.nama || !newCustomerForm.no_hp) {
      alert('Nama dan No HP harus diisi')
      return
    }
    try {
      const result = await createCustomer(newCustomerForm)
      if (result.success) {
        // Add new customer to list and select it
        setCustomers((prev) => [...prev, result.customer])
        handleSelectCustomer(result.customer.id)
        setNewCustomerForm({ nama: '', no_hp: '', alamat: '' })
        setShowCreateCustomerModal(false)
      } else {
        alert(`Error: ${result.error}`)
      }
    } catch (error) {
      console.error('Error creating customer:', error)
      alert('Error creating customer')
    }
  }

  // Set payment for order
  const handleSetPayment = async (orderId, paymentMethodId) => {
    try {
      const result = await setOrderPaymentMethod(orderId, paymentMethodId)
      if (result.success) {
        const updatedOrders = await getOrders()
        setOrders(updatedOrders)
        setShowPaymentModal(false)
        setSelectedOrderForPayment(null)
      }
    } catch (error) {
      console.error('Error setting payment:', error)
    }
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.customer_id) {
      setMessage('✗ Pilih customer terlebih dahulu')
      return
    }
    setSubmitting(true)
    setMessage('')

    try {
      const result = await createOrder(formData)
      if (result.success) {
        setMessage('✓ Pesanan berhasil dibuat')
        // Reset form
        setFormData({
          customer_id: null,
          produk: '',
          jumlah_pesanan: 1,
          tanggal_kirim: new Date().toISOString().split('T')[0],
          notes: '',
        })
        // Refresh data
        const updatedOrders = await getOrders()
        const updatedStats = await getDashboardStats()
        setOrders(updatedOrders)
        setStats(updatedStats)
      } else {
        setMessage(`✗ Error: ${result.error}`)
      }
    } catch (error) {
      console.error('Error creating order:', error)
      setMessage('✗ Error creating order')
    } finally {
      setSubmitting(false)
    }
  }

  // Format date for display
  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  const getSelectedCustomerName = () => {
    const customer = customers.find((c) => c.id === formData.customer_id)
    return customer ? customer.nama : 'Pilih Customer'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Admin</h1>
          <p className="text-gray-600 mt-1">Manajemen Pesanan</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600 text-sm font-medium">Pesanan Kemarin</p>
            <p className="text-3xl font-bold text-blue-600 mt-2">{stats.yesterday}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600 text-sm font-medium">Pesanan Hari Ini</p>
            <p className="text-3xl font-bold text-green-600 mt-2">{stats.today}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600 text-sm font-medium">Pesanan Besok</p>
            <p className="text-3xl font-bold text-orange-600 mt-2">{stats.tomorrow}</p>
          </div>
        </div>

        {/* Form Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Buat Pesanan Baru</h2>
          {message && (
            <div className={`mb-4 p-3 rounded ${message.includes('✓') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {message}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Customer Button */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                <button
                  type="button"
                  onClick={() => setShowCustomerModal(true)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-left bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {getSelectedCustomerName()}
                </button>
              </div>

              {/* Produk with datalist */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Produk</label>
                <input
                  type="text"
                  name="produk"
                  value={formData.produk}
                  onChange={handleInputChange}
                  list="productList"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Pilih produk"
                />
                <datalist id="productList">
                  {products.map((product, index) => (
                    <option key={index} value={product.nama} />
                  ))}
                </datalist>
              </div>

              {/* Jumlah Pesanan */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah Pesanan</label>
                <input
                  type="number"
                  name="jumlah_pesanan"
                  value={formData.jumlah_pesanan}
                  onChange={handleInputChange}
                  min="1"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Tanggal Kirim */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Kirim</label>
                <input
                  type="date"
                  name="tanggal_kirim"
                  value={formData.tanggal_kirim}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Notes */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Catatan tambahan (opsional)"
                  rows="3"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg disabled:bg-gray-400 transition"
            >
              {submitting ? 'Memproses...' : 'Buat Pesanan'}
            </button>
          </form>
        </div>

        {/* Orders Table Section */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Daftar Pesanan</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b-2 border-gray-300">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Customer</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Produk</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Jumlah</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Total</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tanggal Kirim</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Pembayaran</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders && orders.length > 0 ? (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">{order.customers?.nama || '-'}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{order.products?.nama || '-'}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{order.jumlah_pesanan}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900">
                        Rp {(order.total_harga || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{formatDate(order.tanggal_kirim)}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => {
                            setSelectedOrderForPayment(order.id)
                            setShowPaymentModal(true)
                          }}
                          className="px-3 py-1 rounded text-sm font-medium text-white transition bg-blue-600 hover:bg-blue-700"
                        >
                          {order.payment_methods?.nama || 'Belum Bayar'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{order.notes || '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-gray-500">
                      Tidak ada pesanan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Customer Selection Modal */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-96 flex flex-col">
            <div className="p-4 border-b border-gray-300 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Pilih Customer</h3>
              <button
                onClick={() => setShowCustomerModal(false)}
                className="text-gray-600 hover:text-gray-900 text-xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="p-4 space-y-2">
                {customers.map((customer) => (
                  <button
                    key={customer.id}
                    onClick={() => handleSelectCustomer(customer.id)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-blue-100 text-gray-900 transition"
                  >
                    <div className="font-medium">{customer.nama}</div>
                    <div className="text-sm text-gray-600">{customer.no_hp}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="p-4 border-t border-gray-300">
              <button
                onClick={() => {
                  setShowCustomerModal(false)
                  setShowCreateCustomerModal(true)
                }}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition"
              >
                + Customer Baru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Customer Modal */}
      {showCreateCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-gray-300 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Customer Baru</h3>
              <button
                onClick={() => setShowCreateCustomerModal(false)}
                className="text-gray-600 hover:text-gray-900 text-xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-4 space-y-3">
              <input
                type="text"
                placeholder="Nama Customer"
                value={newCustomerForm.nama}
                onChange={(e) =>
                  setNewCustomerForm((prev) => ({
                    ...prev,
                    nama: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="tel"
                placeholder="No HP"
                value={newCustomerForm.no_hp}
                onChange={(e) =>
                  setNewCustomerForm((prev) => ({
                    ...prev,
                    no_hp: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Alamat"
                value={newCustomerForm.alamat}
                onChange={(e) =>
                  setNewCustomerForm((prev) => ({
                    ...prev,
                    alamat: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="p-4 border-t border-gray-300 flex gap-2">
              <button
                onClick={() => setShowCreateCustomerModal(false)}
                className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-medium py-2 px-4 rounded-lg transition"
              >
                Batal
              </button>
              <button
                onClick={handleCreateCustomer}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Method Selection Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-96 flex flex-col">
            <div className="p-4 border-b border-gray-300 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Pilih Pembayaran</h3>
              <button
                onClick={() => {
                  setShowPaymentModal(false)
                  setSelectedOrderForPayment(null)
                }}
                className="text-gray-600 hover:text-gray-900 text-xl font-bold"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="p-4 space-y-2">
                {paymentMethods.map((method) => (
                  <button
                    key={method.id}
                    onClick={() => handleSetPayment(selectedOrderForPayment, method.id)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-blue-100 text-gray-900 transition font-medium"
                  >
                    {method.nama}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
