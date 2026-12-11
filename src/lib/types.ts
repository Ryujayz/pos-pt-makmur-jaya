export type Role = "admin" | "kasir";

export type SessionUser = {
  id: number;
  name: string;
  username: string;
  role: Role;
};

export type StoreInfo = {
  name: string;
  address: string;
  phone: string;
  footerNote: string;
};

export type Receipt = {
  invoiceNo: string;
  createdAt: string;
  cashier: string;
  customer: string;
  items: { name: string; qty: number; unit: string; price: number; subtotal: number }[];
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  changeAmount: number;
  paymentMethod: string;
  store: StoreInfo;
};

export type ProductRow = {
  id: number;
  sku: string;
  name: string;
  categoryId: number;
  categoryName: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  isActive: boolean;
};

export type CategoryRow = {
  id: number;
  name: string;
  description: string;
  productCount: number;
};

export type CustomerRow = {
  id: number;
  name: string;
  phone: string;
  address: string;
  isDefault: boolean;
  txCount: number;
  totalSpent: number;
};

export type UserRow = {
  id: number;
  name: string;
  username: string;
  role: Role;
  isActive: boolean;
};

export type TransactionRow = {
  id: number;
  invoiceNo: string;
  createdAt: string;
  cashier: string;
  customer: string | null;
  paymentMethod: string;
  total: number;
};

export function stockStatus(stock: number, minStock: number): "habis" | "menipis" | "aman" {
  if (stock <= 0) return "habis";
  if (stock <= minStock) return "menipis";
  return "aman";
}
