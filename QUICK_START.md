# 🚀 QUICK START GUIDE

## Cách Chạy Ứng Dụng (2 Phút)

### 1️⃣ Chuẩn Bị

- ✅ Có tài khoản Google Earth Engine
- ✅ Mở Google Earth Engine Code Editor: https://code.earthengine.google.com/

### 2️⃣ Copy Code

```javascript
// Mở file main_refactored.js từ workspace
// Chọn toàn bộ (Ctrl+A hoặc Cmd+A)
// Copy (Ctrl+C hoặc Cmd+C)
```

### 3️⃣ Paste vào GEE

- Mở Code Editor
- Paste code vào (Ctrl+V hoặc Cmd+V)
- Click **Run**

### 4️⃣ Chờ Ứng Dụng Load

```
✓ Ứng dụng GIÁM SÁT BIẾN ĐỘNG CÔNG TRÌNH XÂY DỰNG sẵn sàng!
✓ Khu vực: TP. Thủ Đức
✓ Dữ liệu: Sentinel-2 (độ phân giải 10m)
```

---

## 📍 Sử Dụng Ứng Dụng

### Bước 1: Chọn Khu Vực

```
┌─ 1) Chọn khu vực quan tâm
├─ Chọn phường (select)
├─ Hoặc vẽ đa giác (draw button)
└─ Xem ranh giới (checkbox)
```

### Bước 2: Chọn Thời Gian

```
┌─ 2) Chọn tần suất, giai đoạn giám sát
├─ Năm (mặc định)
├─ Quý
└─ Tháng
```

### Bước 3: Chọn Ảnh Vệ Tinh

```
┌─ 3) Chọn ảnh vệ tinh
├─ Sentinel-2 (10m) ✓ (mặc định)
└─ PlanetScope (3m) ✗ (disabled)
```

### Bước 4: Chọn Thuật Toán

```
┌─ 4) Phân loại công trình xây dựng
├─ CART
├─ Random Forest
├─ Support Vector Machine (mặc định)
└─ Tùy chỉnh thông số (sliders)
```

### Bước 5: Phân Tích

```
┌─ 5) Phân tích dữ liệu
├─ Xem ảnh vệ tinh
│  └─ ☐ Ảnh tổng hợp (màu thật)
├─ Phân loại lớp phủ bề mặt
│  ├─ ☐ Phân loại đầy đủ (5 lớp)
│  └─ ☐ Phân loại công trình xây dựng
├─ Phát hiện biến động
│  └─ ☐ Biến động (Mở rộng/Thu hẹp)
├─ Thống kê
│  ├─ ☐ Diện tích theo lớp phủ
│  └─ ☐ Biến động diện tích
└─ Xuất dữ liệu
   ├─ ☐ Xuất GeoJSON diện tích
   └─ ☐ Xuất GeoJSON biến động
```

---

## 🎨 Giao Diện Kết Quả

### Ảnh Tổng Hợp

- **Màu**: RGB (B4, B3, B2)
- **Độ phân giải**: 10m
- **Múi màu**: Thực tế

### Phân Loại 5 Lớp

- 🟢 **Xanh**: Thực vật (1)
- 🔴 **Đỏ**: Công trình xây dựng (2)
- 🟡 **Vàng**: Đất trống (3)
- 🔵 **Xanh nước biển**: Mặt nước (4)
- ⚫ **Đen**: Khuyết dữ liệu (0)

### Phân Loại Công Trình

- 🔴 **Đỏ**: Công trình xây dựng
- ⚪ **Xám nhạt**: Các loại khác
- ⚫ **Đen**: Khuyết dữ liệu

### Biến Động

- 🔵 **Xanh nhạt**: Thu hẹp (-1)
- 🟠 **Cam**: Không đổi (0)
- 🔴 **Đỏ tươi**: Mở rộng (+1)
- ⚫ **Đen**: Khuyết dữ liệu (2)

---

## 📊 Dữ Liệu Xuất Ra

### Bảng Thống Kê Diện Tích

```
Thời điểm | Thực vật | Công trình | Đất trống | Nước | NoData
---------|---------|-----------|----------|------|-------
2023 | 1234.5 | 5678.9 | 234.5 | 567.8 | 89.2
2024 | 1200.3 | 5720.1 | 240.2 | 560.4 | 79.0
```

### File Xuất GeoJSON

- **Format**: GeoJSON
- **Thông tin**: ID, Diện tích, Loại lớp phủ
- **Download**: Link trong panel Export

### File Xuất CSV

- **Format**: CSV with BOM (UTF-8)
- **Nội dung**: Diện tích theo lớp phủ
- **Sử dụng**: Excel, Google Sheets

---

## 🔧 Khắc Phục Sự Cố

### Lỗi: "Vui lòng chọn khu vực hoặc vẽ đa giác"

**Nguyên nhân**: Chưa chọn khu vực
**Giải pháp**:

- Chọn phường từ dropdown, HOẶC
- Click "Vẽ đa giác" → vẽ → "Dừng vẽ"

### Lỗi: "Vui lòng chọn đầy đủ thông tin thời gian"

**Nguyên nhân**: Chưa chọn thời gian bắt đầu/kết thúc
**Giải pháp**: Chọn đầy đủ năm bắt đầu & kết thúc

### Lỗi: "Vui lòng chạy phân loại trước"

**Nguyên nhân**: Chưa phân loại trước khi xem biến động/thống kê
**Giải pháp**: Tích checkbox phân loại → chờ xong → tích biến động/thống kê

### Lỗi Module Not Found

**Nguyên nhân**: Path asset hoặc require sai
**Giải pháp**:

- Kiểm tra GEE console (Ctrl+Alt+J)
- Xem error message chi tiết
- Kiểm tra asset path có đúng không

---

## 💡 Mẹo Sử Dụng

### ⏱️ Tối Ưu Tốc Độ

- Chọn khoảng thời gian ngắn (tối đa 2-3 năm)
- Dùng CART nếu cần kết quả nhanh
- Dùng Random Forest nếu cần độ chính xác cao

### 🎯 Chọn Thuật Toán

- **CART**: Nhanh, đơn giản, kém chính xác
- **Random Forest**: Cân bằng tốc độ & chính xác
- **SVM**: Chậm nhất nhưng chính xác nhất

### 🔄 Làm Lại Phân Tích

- Bỏ tích checkbox phân loại
- Chọn khu vực khác
- Bỏ tích "Làm mới chọn khu vực" (reset all)

### 📸 Lưu Kết Quả

- **Screenshot**: Dùng tính năng capture bản đồ
- **Export**: Tải GeoJSON hoặc CSV
- **Console**: Copy log từ GEE Console

---

## 📚 Tài Liệu Thêm

- **README.md**: Mô tả chi tiết cấu trúc project
- **REFACTORING_SUMMARY.txt**: Tóm tắt refactoring
- **main_1file/main.js**: File gốc (tham khảo)
- **core_module/**: Các module chi tiết

---

## ❓ FAQ

**Q: Có thể chọn nhiều phường cùng lúc?**
A: Hiện tại chỉ 1 phường/polygon. Để chọn nhiều, vẽ polygon khi gộp.

**Q: Dữ liệu có real-time không?**
A: Không. Sentinel-2 có latency ~5-10 ngày.

**Q: Có thể export lại layer?**
A: Có, download GeoJSON từ panel Export.

**Q: Support khác ảnh vệ tinh không?**
A: Hiện tại chỉ Sentinel-2. Planet deprecated.

**Q: Bao lâu hoàn thành 1 phân tích?**
A: 30 giây - 5 phút tùy khu vực & thuật toán.

---

**Chúc bạn sử dụng vui vẻ! 🎉**

Thắc mắc? Kiểm tra README.md hoặc GEE Console logs.
