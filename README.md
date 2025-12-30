# Giám Sát Biến Động Công Trình Xây Dựng TP. Thủ Đức

## 📋 Mô Tả Dự Án

Ứng dụng GEE JavaScript giám sát biến động diện tích xây dựng tại TP. Thủ Đức sử dụng dữ liệu Sentinel-2.

## 📂 Cấu Trúc Thư Mục

```
urban_change_detection/
├── main_refactored.js           # File chính - Orchestrator
├── main_1file/
│   └── main.js                  # File gốc (tham khảo)
└── core_module/                 # Các module chức năng
    ├── config.js                # Cấu hình toàn cục
    ├── image_processing.js      # Xử lý ảnh vệ tinh
    ├── classification.js        # Phân loại lớp phủ
    ├── time_handler.js          # Xử lý thời gian
    ├── change_detection.js      # Phát hiện biến động
    ├── legend_ui.js             # Hiển thị legend
    ├── statistics_export.js     # Thống kê & xuất dữ liệu
    ├── ui_components.js         # Các thành phần giao diện
    └── callbacks.js             # Xử lý sự kiện checkbox
```

## 🔧 Các Module Chính

### 1. **config.js**

- Cấu hình bản đồ, thời gian, cloud masking
- Khai báo asset (FeatureCollection, layer)
- Quản lý biến toàn cục (selectedGeometry, classifiedStepImages, etc.)
- Khởi tạo các panel UI
- **Export**: 42 biến/đối tượng

### 2. **image_processing.js**

- `maskS2cloudsQA60()` - Mặt nạ mây cho dữ liệu cũ
- `maskClouds()` - Mặt nạ mây cho dữ liệu mới (S2_CLOUD_PROBABILITY)
- `maskEdges()` - Loại bỏ các cạnh
- `createComposite()` - Tạo composite trung bình
- `createCompositeWithNoData()` - Composite với NoData handling
- `addIndices()` - Tính các chỉ số phổ (NDBI, NDVI, NDWI, BSI)
- **Export**: 6 hàm

### 3. **classification.js**

- `classifyLandCover()` - Phân loại (CART, Random Forest, SVM)
- `calculateMatrixChange()` - Ma trận biến động
- **Dependency**: config, image_processing
- **Export**: 2 hàm

### 4. **time_handler.js**

- `getDates()` - Lấy ngày bắt đầu/kết thúc
- `getTimeSteps()` - Tạo danh sách khoảng thời gian
- `checkGeometryOrShowError()` - Kiểm tra dữ liệu đầu vào
- **Dependency**: config
- **Export**: 3 hàm

### 5. **change_detection.js**

- `clearChangeLayers()` - Xóa layer biến động
- `addChangeLayersSequential()` - Thêm layer biến động
- **Dependency**: config
- **Export**: 2 hàm

### 6. **legend_ui.js**

- `createNoDataLegend()` - Chú giải NoData cho ảnh
- `createNoDataForChaneDetectLegend()` - Chú giải NoData cho biến động
- `makeRow()` - Helper tạo hàng màu+nhãn
- `addLegendConstruction()` - Chú giải phân loại
- `addLegendChange()` - Chú giải biến động
- **Dependency**: config
- **Export**: 5 hàm

### 7. **statistics_export.js**

- `createDownloadLinkRow()` - Tạo link download CSV
- `createGeoJSONLinkRow()` - Tạo link download GeoJSON
- `generateAreaStatistics()` - Thống kê diện tích
- `generateBuildingAreaStatistics()` - Thống kê công trình
- `generateChangeStatistics()` - Thống kê biến động
- `exportBuildingGeometry()` - Xuất GeoJSON diện tích
- `exportChangeGeometry()` - Xuất GeoJSON biến động
- **Dependency**: config, classification
- **Export**: 7 hàm

### 8. **ui_components.js**

- `createMainPanel()` - Tạo panel chính
- `createAreaSelectionUI()` - UI chọn khu vực
- `createFrequencyUI()` - UI chọn tần suất (năm/quý/tháng)
- `renderTimeSelectors()` - Render chọn thời gian
- `createSatelliteUI()` - UI chọn ảnh vệ tinh
- `createClassifierUI()` - UI chọn thuật toán
- `createAlgorithmParamsUI()` - UI tham số thuật toán
- `createAnalysisUI()` - UI 8 checkbox phân tích
- **Dependency**: config
- **Export**: 8 hàm

### 9. **callbacks.js** (MỚI)

- `onCompositeChecked()` - Xem ảnh tổng hợp
- `onConstructionChecked()` - Phân loại 5 lớp
- `onConstructionBuildingChecked()` - Phân loại công trình
- `onChangeDetectionChecked()` - Phát hiện biến động
- `onStatAreaChecked()` - Thống kê diện tích
- `onStatBuildingChecked()` - Thống kê công trình
- `onStatChangeChecked()` - Thống kê biến động
- `onExportAreaChecked()` - Xuất GeoJSON diện tích
- `onExportChangeChecked()` - Xuất GeoJSON biến động
- **Dependency**: config, imageProc, classify, timeH, changeDet, legendUI, statsExp
- **Export**: 9 hàm

### 10. **main_refactored.js** (ORCHESTRATOR)

1. Load tất cả 9 module
2. Khởi tạo bản đồ & giao diện cơ bản
3. Tạo giao diện từ ui_components
4. Gắn callback cho 8 checkbox phân tích
5. Khởi động UI với SplitPanel

## 🚀 Cách Chạy

### Trên Google Earth Engine Code Editor:

```javascript
// Copy nội dung main_refactored.js vào Code Editor
// Run!
```

### Yêu cầu:

- Tài khoản Google Earth Engine
- Quyền truy cập asset:
  - `projects/ee-20166024/assets/DiaGioiPhuong_TPThuDuc`
  - `projects/ee-codeforrs/assets/RanhGioiSauSapNhap`
  - `projects/ee-codeforrs/assets/ThuDuc`
  - `projects/ee-codeforrs/assets/ThuDuc_TrainingPoints`

## 📊 Các Bước Sử Dụng Ứng Dụng

1. **Chọn Khu Vực**: Chọn phường hoặc vẽ đa giác
2. **Chọn Tần Suất**: Chọn năm, quý, hoặc tháng
3. **Chọn Thuật Toán**: CART, Random Forest, hoặc SVM
4. **Xem Ảnh**: Tích checkbox "Ảnh tổng hợp"
5. **Phân Loại**: Tích checkbox "Phân loại lớp phủ"
6. **Phát Hiện Biến Động**: Tích checkbox "Biến động"
7. **Thống Kê & Xuất**: Tích các checkbox thống kê/xuất tương ứng

## 💡 Lợi Ích Tách Module

✅ **Dễ bảo trì** - Mỗi module có trách nhiệm riêng
✅ **Dễ mở rộng** - Thêm chức năng mới mà không ảnh hưởng module khác
✅ **Dễ kiểm tra** - Mỗi module có thể test độc lập
✅ **Code sạch** - Tách biệt logic, giao diện, callback
✅ **Tái sử dụng** - Các hàm dùng được ở nhiều chỗ

## 📝 Ghi Chú

- Module được tách từ file gốc `main_1file/main.js` (2172 dòng)
- Tất cả logic giữ nguyên, không thay đổi
- Callbacks được tổ chức trong `callbacks.js` để dễ quản lý
- Config là trung tâm để quản lý state toàn cục

## 🔍 Kiểm Tra Lỗi

Nếu gặp lỗi:

1. Kiểm tra console GEE (Ctrl+Alt+J hoặc Cmd+Option+J)
2. Kiểm tra asset paths có truy cập được không
3. Kiểm tra tất cả require paths đúng chứa không
4. Chắc chắn tất cả exports trong module đầu

## 📞 Hỗ Trợ

Báo cáo lỗi hoặc góp ý thông qua commit message.

---

**Status**: ✅ Clean Code - Refactored & Functional
**Last Updated**: 2025-12-30
