# WFC Admin Dashboard - Setup Guide

## What's Been Created

### 1. **Server Actions** (`app/actions.js`)
- ✅ `getDashboardStats()` - Counts orders for Yesterday, Today, and Tomorrow
- ✅ `getOrders()` - Fetches all orders with joined customer, product, and payment method data
- ✅ `getCustomers()` - Fetches customer list for datalist autocomplete
- ✅ `getProducts()` - Fetches product list for datalist autocomplete
- ✅ `getPaymentMethods()` - Fetches payment method list for datalist autocomplete
- ✅ `togglePaymentStatus(orderId, currentStatus)` - Toggles order payment status
- ✅ `createOrder(formData)` - Handles complete order creation with auto-insert of customers, products, and payment methods

### 2. **Dashboard UI** (`app/page.js`)
- ✅ Stats cards showing "Pesanan Kemarin", "Pesanan Hari Ini", "Pesanan Besok"
- ✅ Order form with autocomplete datalists for Customer, Product, and Payment Method
- ✅ Responsive table displaying all orders with sortable data
- ✅ Payment status toggle button (Terbayar/Belum Bayar)
- ✅ Success/error messaging
- ✅ Real-time data refresh after order creation
- ✅ Indonesian localization (dates, labels, currency formatting)

### 3. **Environment Configuration**
- `.env.local.example` - Template for your environment variables

## Setup Instructions

### Step 1: Configure Environment Variables
1. Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```

2. Add your Supabase credentials to `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   ```
   
   > Get these from your Supabase project dashboard: Settings > API

### Step 2: Verify Database Setup
Ensure your PostgreSQL database in Supabase has the following tables:

```sql
-- Customers Table
CREATE TABLE customers (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  nama TEXT NOT NULL,
  alamat TEXT,
  no_hp TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products Table
CREATE TABLE products (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  nama TEXT NOT NULL,
  harga DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payment Methods Table
CREATE TABLE payment_methods (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  nama TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE orders (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  customer_id BIGINT NOT NULL REFERENCES customers(id),
  product_id BIGINT NOT NULL REFERENCES products(id),
  payment_method_id BIGINT NOT NULL REFERENCES payment_methods(id),
  jumlah_pesanan INTEGER NOT NULL,
  total_harga DECIMAL(10, 2) NOT NULL,
  tanggal_kirim DATE NOT NULL,
  is_paid BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Step 3: Run the Development Server
```bash
npm run dev
```
Visit `http://localhost:3000` in your browser.

## Features Overview

### Dashboard Stats
- **Pesanan Kemarin (Yesterday)**: Count of orders with `tanggal_kirim` = yesterday
- **Pesanan Hari Ini (Today)**: Count of orders with `tanggal_kirim` = today
- **Pesanan Besok (Tomorrow)**: Count of orders with `tanggal_kirim` = tomorrow

### Order Form
All fields are required except "Catatan" (Notes):
- **Nama Customer**: Autocomplete from existing customers
- **No HP**: Must be unique (validated at DB level)
- **Alamat**: Full address
- **Produk**: Autocomplete from existing products; if not found, creates new with price 0
- **Jumlah Pesanan**: Integer quantity
- **Pembayaran**: Autocomplete from payment methods; if not found, creates new entry
- **Tanggal Kirim**: Date picker (default: today)
- **Catatan**: Optional notes

### Automatic Data Handling
When creating an order:
1. **New Customer**: Automatically inserted if phone number doesn't exist
2. **New Product**: Automatically inserted with default price 0 if name doesn't exist
3. **New Payment Method**: Automatically inserted if name doesn't exist
4. **Total Calculation**: `total_harga = jumlah_pesanan × product.harga`

### Order Table
- Displays all orders sorted by `tanggal_kirim` (newest first)
- Shows related customer, product, and payment method data
- **Payment Status Toggle**: Click button to toggle between "Terbayar" and "Belum Bayar"
- Date formatting in Indonesian locale (dd/mm/yyyy)
- Currency formatting (Rp)
- Responsive design (horizontal scroll on mobile)

## Styling
- Tailwind CSS v4 for all styling
- Responsive grid layout (1 column on mobile, adjusts on larger screens)
- Color-coded stats cards (blue, green, orange)
- Hover effects on table rows and buttons
- Loading state for form submission and payment toggle

## Notes
- Uses Next.js App Router with Server Components and Client Components
- Server Actions for secure database operations
- Supabase RLS (Row Level Security) recommended for production
- All dates handled in UTC via ISO strings
- Indonesian language throughout UI
