

import { Supplier, PurchaseOrder, InventoryItem, ProcessingItem } from '../types';
import { initialSuppliers as realSuppliers } from './supplierData';

// 1. DANH SÁCH NHÀ CUNG CẤP
export const initialSuppliers: Supplier[] = realSuppliers;

// 2. KHO HÀNG
export const initialInventoryItems: InventoryItem[] = [];

// 3. LỊCH SỬ ĐẶT HÀNG (Dữ liệu Demo phong phú để test giao diện)
export const initialPurchaseOrders: PurchaseOrder[] = [];

// 4. ĐỒ ĐANG XỬ LÝ (Trống)
export const initialProcessingItems: ProcessingItem[] = [];
