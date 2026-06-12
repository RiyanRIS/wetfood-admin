'use server'

import { supabase } from './utils/supabase'

// Helper function to get date strings (YYYY-MM-DD format)
function getDateString(date) {
  return date.toISOString().split('T')[0]
}

export async function getDashboardStats() {
  try {
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const yesterdayStr = getDateString(yesterday)
    const todayStr = getDateString(today)
    const tomorrowStr = getDateString(tomorrow)

    const [yesterdayResult, todayResult, tomorrowResult] = await Promise.all([
      supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('tanggal_kirim', yesterdayStr),
      supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('tanggal_kirim', todayStr),
      supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('tanggal_kirim', tomorrowStr),
    ])

    return {
      yesterday: yesterdayResult.count || 0,
      today: todayResult.count || 0,
      tomorrow: tomorrowResult.count || 0,
    }
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return { yesterday: 0, today: 0, tomorrow: 0, error: error.message }
  }
}

export async function getOrders() {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id,
        customer_id,
        product_id,
        payment_method_id,
        jumlah_pesanan,
        total_harga,
        tanggal_kirim,
        is_paid,
        notes,
        created_at,
        customers (nama, no_hp, alamat),
        products (nama, harga),
        payment_methods (nama)
      `)
      .order('tanggal_kirim', { ascending: false })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching orders:', error)
    return []
  }
}

export async function getCustomers() {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('id, nama, no_hp')
      .order('nama', { ascending: true })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching customers:', error)
    return []
  }
}

export async function getProducts() {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('id, nama, harga')
      .order('nama', { ascending: true })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching products:', error)
    return []
  }
}

export async function getPaymentMethods() {
  try {
    const { data, error } = await supabase
      .from('payment_methods')
      .select('id, nama')
      .order('nama', { ascending: true })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching payment methods:', error)
    return []
  }
}

export async function setOrderPaymentMethod(orderId, paymentMethodId) {
  try {
    const { error } = await supabase
      .from('orders')
      .update({ payment_method_id: paymentMethodId })
      .eq('id', orderId)

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error('Error setting payment method:', error)
    return { success: false, error: error.message }
  }
}

export async function createCustomer(customerData) {
  try {
    const { data: newCustomer, error } = await supabase
      .from('customers')
      .insert([
        {
          nama: customerData.nama,
          no_hp: customerData.no_hp,
          alamat: customerData.alamat || '',
        },
      ])
      .select('id, nama, no_hp')
      .single()

    if (error) throw error
    return { success: true, customer: newCustomer }
  } catch (error) {
    console.error('Error creating customer:', error)
    return { success: false, error: error.message }
  }
}

export async function createOrder(formData) {
  try {
    // formData.customer_id should already be set from the UI
    const customerId = formData.customer_id

    if (!customerId) {
      throw new Error('Customer ID is required')
    }

    // Check if product exists, if not create one with default price 0
    let productId
    const { data: existingProduct } = await supabase
      .from('products')
      .select('id')
      .eq('nama', formData.produk)
      .single()

    if (existingProduct) {
      productId = existingProduct.id
    } else {
      const { data: newProduct, error: productError } = await supabase
        .from('products')
        .insert([{ nama: formData.produk, harga: 0 }])
        .select('id')
        .single()

      if (productError) throw new Error(`Product error: ${productError.message}`)
      productId = newProduct.id
    }

    // Get product price and calculate total
    const { data: product, error: priceError } = await supabase
      .from('products')
      .select('harga')
      .eq('id', productId)
      .single()

    if (priceError) throw new Error(`Price error: ${priceError.message}`)

    const totalHarga = formData.jumlah_pesanan * product.harga

    // Insert order with payment_method_id as null (default)
    const { data: newOrder, error: orderError } = await supabase
      .from('orders')
      .insert([
        {
          customer_id: customerId,
          product_id: productId,
          payment_method_id: null,
          jumlah_pesanan: formData.jumlah_pesanan,
          total_harga: totalHarga,
          tanggal_kirim: formData.tanggal_kirim,
          is_paid: false,
          notes: formData.notes || '',
        },
      ])
      .select()
      .single()

    if (orderError) throw new Error(`Order error: ${orderError.message}`)
    return { success: true, order: newOrder }
  } catch (error) {
    console.error('Error creating order:', error)
    return { success: false, error: error.message }
  }
}
