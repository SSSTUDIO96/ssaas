

import { PrintProduct } from '../../types';

export const initialPrintProducts: PrintProduct[] = [
  // FIX: Decomposed 'name' into 'size', 'material', and 'frame' to match the updated PrintProduct type.
  { id: 'PP01', group: 'Ảnh phóng', name: '60x90 8K mờ Bọc cạnh bạc', size: '60x90', material: '8K mờ', frame: 'Bọc cạnh bạc', costPrice: 200000, salePrice: 900000, imageUrl: 'https://picsum.photos/seed/PP01/400/300' },
  { id: 'PP02', group: 'Ảnh phóng', name: '60x90 8K siêu trong Bọc cạnh bạc', size: '60x90', material: '8K siêu trong', frame: 'Bọc cạnh bạc', costPrice: 200000, salePrice: 1200000, imageUrl: 'https://picsum.photos/seed/PP02/400/300' },
  { id: 'PP03', group: 'Ảnh để bàn', name: '15x21 8K siêu trong Bọc cạnh bạc', size: '15x21', material: '8K siêu trong', frame: 'Bọc cạnh bạc', costPrice: 30000, salePrice: 150000, imageUrl: 'https://picsum.photos/seed/PP03/400/300' },
  { id: 'PP04', group: 'Ảnh để bàn', name: '20x30 8K mờ Bọc cạnh bạc', size: '20x30', material: '8K mờ', frame: 'Bọc cạnh bạc', costPrice: 35000, salePrice: 200000, imageUrl: 'https://picsum.photos/seed/PP04/400/300' },
  { id: 'PP05', group: 'Ảnh treo tường', name: '15x21 8K siêu trong khung NK3(A,C)', size: '15x21', material: '8K siêu trong', frame: 'khung NK3(A,C)', costPrice: 40000, salePrice: 150000, imageUrl: 'https://picsum.photos/seed/PP05/400/300' },
  { id: 'PP06', group: 'Ảnh để bàn', name: '15x21 8K mờ Bọc cạnh bạc', size: '15x21', material: '8K mờ', frame: 'Bọc cạnh bạc', costPrice: 30000, salePrice: 120000, imageUrl: 'https://picsum.photos/seed/PP06/400/300' },
  { id: 'PP07', group: 'Ảnh phóng', name: '40x60 8K siêu trong Bọc cạnh bạc', size: '40x60', material: '8K siêu trong', frame: 'Bọc cạnh bạc', costPrice: 95000, salePrice: 550000, imageUrl: 'https://picsum.photos/seed/PP07/400/300' },
  { id: 'PP08', group: 'Ảnh để bàn', name: '20x30 8K siêu trong Bọc cạnh bạc', size: '20x30', material: '8K siêu trong', frame: 'Bọc cạnh bạc', costPrice: 35000, salePrice: 250000, imageUrl: 'https://picsum.photos/seed/PP08/400/300' },
  { id: 'PP09', group: 'Ảnh phóng', name: '50x75 8K siêu trong Bọc cạnh bạc', size: '50x75', material: '8K siêu trong', frame: 'Bọc cạnh bạc', costPrice: 125000, salePrice: 700000, imageUrl: 'https://picsum.photos/seed/PP09/400/300' },
  { id: 'PP10', group: 'Ảnh phóng', name: '50x75 8K Ultral Siêu phẳng khung AL5', size: '50x75', material: '8K Ultral Siêu phẳng', frame: 'khung AL5', costPrice: 200000, salePrice: 1000000, imageUrl: 'https://picsum.photos/seed/PP10/400/300' },
  { id: 'PP11', group: 'Ảnh phóng', name: '50x75 8K siêu trong khung AL1(A,B,C,D)', size: '50x75', material: '8K siêu trong', frame: 'khung AL1(A,B,C,D)', costPrice: 240000, salePrice: 1000000, imageUrl: 'https://picsum.photos/seed/PP11/400/300' },
  { id: 'PP12', group: 'Ảnh phóng', name: '70x110 8K siêu trong khung Q1', size: '70x110', material: '8K siêu trong', frame: 'khung Q1', costPrice: 580000, salePrice: 2500000, imageUrl: 'https://picsum.photos/seed/PP12/400/300' },
  { id: 'PP13', group: 'Ảnh để bàn', name: '20x30 8K siêu trong khung AL5(A,B,C,D)', size: '20x30', material: '8K siêu trong', frame: 'khung AL5(A,B,C,D)', costPrice: 50000, salePrice: 300000, imageUrl: 'https://picsum.photos/seed/PP13/400/300' },
  { id: 'PP14', group: 'Ảnh để bàn', name: '20x30 8K siêu trong khung AL1(A,B,C,D)', size: '20x30', material: '8K siêu trong', frame: 'khung AL1(A,B,C,D)', costPrice: 60000, salePrice: 300000, imageUrl: 'https://picsum.photos/seed/PP14/400/300' },
  { id: 'PP15', group: 'Ảnh phóng', name: '80x120 8K Ultra Siêu phẳng khung Q4(A,B,C,D)', size: '80x120', material: '8K Ultra Siêu phẳng', frame: 'khung Q4(A,B,C,D)', costPrice: 1150000, salePrice: 4000000, imageUrl: 'https://picsum.photos/seed/PP15/400/300' },
  { id: 'PP16', group: 'Ảnh phóng', name: '60x90 8K Ultra Siêu phẳng khung AL1(A,B,C,D)', size: '60x90', material: '8K Ultra Siêu phẳng', frame: 'khung AL1(A,B,C,D)', costPrice: 290000, salePrice: 1800000, imageUrl: 'https://picsum.photos/seed/PP16/400/300' },
  { id: 'PP17', group: 'Ảnh phóng', name: '100x150 8K Ultra Siêu phẳng khung Q4(A,B,C,D)', size: '100x150', material: '8K Ultra Siêu phẳng', frame: 'khung Q4(A,B,C,D)', costPrice: 1950000, salePrice: 6200000, imageUrl: 'https://picsum.photos/seed/PP17/400/300' },
  { id: 'PP18', group: 'Ảnh treo tường', name: '15x21 8K mờ khung NK3(A,C)', size: '15x21', material: '8K mờ', frame: 'khung NK3(A,C)', costPrice: 40000, salePrice: 180000, imageUrl: 'https://picsum.photos/seed/PP18/400/300' },
  { id: 'PP19', group: 'Ảnh phóng', name: '60x120 8K Ultra Siêu phẳng khung AL1(A,B,C,D)', size: '60x120', material: '8K Ultra Siêu phẳng', frame: 'khung AL1(A,B,C,D)', costPrice: 450000, salePrice: 2400000, imageUrl: 'https://picsum.photos/seed/PP19/400/300' },
];