# HƯỚNG DẪN TRIỂN KHAI PRODUCTION

## 📋 Các bước chuẩn bị khi Deploy lên Production

### 1. ⚙️ Thay đổi Cấu hình Ảnh (QUAN TRỌNG)

**File cần sửa:** `config/imageConfig.ts`

```typescript
// TRƯỚC (Development - 1MB):
MAX_FILE_SIZE: 1 * 1024 * 1024, // 1MB

// SAU (Production - 2MB):
MAX_FILE_SIZE: 2 * 1024 * 1024, // 2MB ✅
```

### 2. 📝 Các thay đổi khác (Tùy chọn)

Nếu muốn tăng chất lượng ảnh cao hơn:
```typescript
INITIAL_QUALITY: 0.8,  // Từ 0.7 → 0.8 (80% chất lượng)
```

---

## ⚠️ LƯU Ý QUAN TRỌNG

### LocalStorage Limits
- **Chrome/Edge**: ~10MB tổng
- **Firefox/Safari**: ~5-10MB tổng

### Ước tính với 2MB/ảnh:
```
Tổng 10MB ÷ 2MB/ảnh = ~5-10 ảnh tối đa
```

**Khuyến nghị:**
- Giới hạn số album: 10-15 albums
- Cảnh báo user khi gần đầy (đã có trong code)
- Khuyến khích xóa album cũ

---

## 🚀 Nâng cấp lên Backend/Cloud (Dài hạn)

Nếu muốn không giới hạn số lượng ảnh, xem xét:

### Option 1: Firebase Storage (Dễ nhất)
- 1GB miễn phí/tháng
- Setup trong 1-2 giờ
- [Hướng dẫn tích hợp](https://firebase.google.com/docs/storage/web/start)

### Option 2: Backend API + VPS
- Chi phí: 50-100k VNĐ/tháng
- Toàn quyền kiểm soát
- Cần kiến thức Backend

---

## ✅ Checklist Deploy

- [ ] Đổi `MAX_FILE_SIZE` từ 1MB → 2MB
- [ ] Test upload ảnh trên môi trường staging
- [ ] Kiểm tra localStorage usage (DevTools → Application → Local Storage)
- [ ] Backup dữ liệu hiện tại
- [ ] Chuẩn bị hướng dẫn cho user về giới hạn storage

---

**Hỗ trợ:** Nếu cần thêm hướng dẫn, liên hệ dev team.
