# Project Structure - Cấu Trúc Dự Án

## 📁 Cây Thư Mục

```
urban_change_detection/
├── 📄 main.js (file cũ - 2172 dòng, không được sửa)
├── 📄 main_refactored.js (file mới - tập hợp tất cả module)
│
├── 🔧 CORE MODULES (các module core)
│   ├── config.js                 # Cấu hình & biến global
│   ├── image_processing.js       # Xử lý ảnh (mask, composite)
│   ├── classification.js         # Phân loại (CART/RF/SVM)
│   ├── time_handler.js           # Xử lý thời gian (date picker)
│   ├── change_detection.js       # Phát hiện biến động
│   ├── legend_ui.js              # Legend & hỗ trợ UI
│   ├── statistics_export.js      # Thống kê & export
│   └── ui_components.js          # Xây dựng giao diện
│
├── 📚 DOCUMENTATION (Tài liệu)
│   ├── README.md                 # Hướng dẫn chi tiết từng module
│   ├── MIGRATION.md              # Hướng dẫn migrate từ monolithic
│   ├── STRUCTURE.md              # File này - cấu trúc dự án
│   └── API_REFERENCE.md          # Tham khảo API (coming soon)
│
└── 📋 PROJECT FILES
    └── urban_change_detection/
        └── main/
            └── main.js (original file)
```

---

## 📊 Thống Kê Code

| File                 | Dòng      | %        | Mục Đích                 |
| -------------------- | --------- | -------- | ------------------------ |
| config.js            | ~150      | 7%       | Biến & cấu hình toàn cục |
| image_processing.js  | ~200      | 9%       | Xử lý ảnh vệ tinh        |
| classification.js    | ~100      | 5%       | Phân loại đất            |
| time_handler.js      | ~100      | 5%       | Lấy & xử lý thời gian    |
| change_detection.js  | ~200      | 9%       | Phát hiện biến động      |
| legend_ui.js         | ~150      | 7%       | Legend visualization     |
| statistics_export.js | ~250      | 12%      | Tính toán & export       |
| ui_components.js     | ~400      | 19%      | Giao diện UI             |
| main_refactored.js   | ~600      | 28%      | Logic & event handlers   |
| **TOTAL**            | **~2150** | **100%** |                          |

---

## 🔄 Dependencies & Flow

### Load Order (thứ tự load module)

```
1. config.js
   ↓
2. image_processing.js (dùng config)
   ↓
3. classification.js (dùng image_processing, config)
   ↓
4. time_handler.js (dùng config)
   ↓
5. change_detection.js (dùng config, classification)
   ↓
6. legend_ui.js (dùng config, change_detection)
   ↓
7. statistics_export.js (dùng config, classification)
   ↓
8. ui_components.js (dùng tất cả)
   ↓
9. main_refactored.js (kết nối & run)
```

### Function Call Graph (một số hàm chính)

```
main_refactored.js
├── createMainPanel()
├── createAreaSelectionUI()
│   └── mapPanel.drawingTools()
├── createFrequencyUI()
│   └── renderTimeSelectors()
│       └── getDates() [from time_handler]
├── createClassifierUI()
├── createAlgorithmParamsUI()
│
├── [Checkbox Event] → checkComposite.onChange()
│   └── createCompositeWithNoData() [from image_processing]
│       └── createComposite()
│       └── maskClouds()
│
├── [Checkbox Event] → checkConstruction.onChange()
│   └── classifyLandCover() [from classification]
│       └── addIndices()
│
├── [Checkbox Event] → changeButton.onChange()
│   └── addChangeLayersSequential() [from change_detection]
│       └── calculateMatrixChange() [from classification]
│       └── buildLegend()
│
└── [Checkbox Event] → statAreaCheckbox.onChange()
    └── generateAreaStatistics() [from statistics_export]
        └── reduceRegion()
```

---

## 🎯 Module Breakdown

### 1. **config.js**

**Trách nhiệm**: Quản lý cấu hình toàn cục

**Export**:

- `mapPanel` - Bản đồ chính
- `selectedGeometry` - Khu vực được chọn
- `classifiedStepImages` - Danh sách ảnh phân loại
- `landClasses` - 4 lớp phủ
- `landPalette*` - Bảng màu cho visualization
- Constants: `MAX_CLOUD_PROBABILITY`, `startYearRange`, v.v.

**Sử dụng**: Được import bởi tất cả module khác

---

### 2. **image_processing.js**

**Trách nhiệm**: Xử lý ảnh vệ tinh Sentinel-2

**Hàm chính**:

- `maskS2cloudsQA60()` - Mask mây QA60 (trước 2019)
- `maskClouds()` - Mask mây dùng S2_CLOUD_PROBABILITY
- `maskEdges()` - Xóa viền ảnh
- `createComposite()` - Tạo ảnh trung vị
- `createCompositeWithNoData()` - Composite với xử lý khuyết
- `addIndices()` - Tính NDBI, NDVI, NDWI, BSI

**Input**: `ee.Image`, `ee.Geometry`, `ee.Date`
**Output**: `ee.Image` (processed)

---

### 3. **classification.js**

**Trách nhiệm**: Phân loại lớp phủ bề mặt

**Hàm chính**:

- `classifyLandCover()` - Phân loại 5 lớp

  - Algorithms: CART, Random Forest, SVM
  - Training: 4 chỉ số (NDBI, NDVI, NDWI, BSI)
  - Output: Raster 5 lớp

- `calculateMatrixChange()` - Ma trận thay đổi giữa 2 thời điểm
  - Input: 2 ảnh phân loại
  - Output: -1 (shrink), 0 (unchanged), 1 (expand), 2 (nodata)

**Dependency**: `image_processing`, `config`

---

### 4. **time_handler.js**

**Trách nhiệm**: Xử lý thời gian & date picker

**Hàm chính**:

- `getTimeSteps()` - Chia khoảng thời gian thành bước

  - Input: Type ('Tháng'/'Quý'/'Năm')
  - Output: `[{start, end, label, fileLabel}, ...]`

- `getDates()` - Lấy ngày từ UI widgets

  - Output: `{start: ee.Date, end: ee.Date}`

- `checkGeometryOrShowError()` - Validate geometry & date

**Dependency**: `config`

---

### 5. **change_detection.js**

**Trách nhiệm**: Phát hiện & hiển thị biến động

**Hàm chính**:

- `clearChangeLayers()` - Xóa tất cả layer biến động
- `addChangeLayersSequential()` - Thêm layer lên bản đồ
- `buildLegend()` - Xây dựng legend
- Panels: `legendIncreasePanel`, `legendDecreasePanel`

**Workflow**:

1. So sánh 2 ảnh → tìm pixels thay đổi
2. Phân loại: mở rộng vs thu hẹp
3. Vẽ layer + legend lên bản đồ

**Dependency**: `config`, `classification`

---

### 6. **legend_ui.js**

**Trách nhiệm**: Tạo legend & hỗ trợ UI

**Hàm chính**:

- `createNoDataLegend()` - Legend dữ liệu khuyết
- `createNoDataForChaneDetectLegend()` - Legend khuyết biến động
- `makeRow()` - Tạo dòng legend
- `addLegendConstruction()` - Legend phân loại
- `addLegendChange()` - Legend biến động

**Output**: `ui.Panel` (legend)

**Dependency**: `config`, `change_detection`

---

### 7. **statistics_export.js**

**Trách nhiệ**: Tính toán thống kê & export

**Hàm chính**:

- `generateAreaStatistics()` - Diện tích 5 lớp
- `generateBuildingAreaStatistics()` - Diện tích công trình xây dựng
- `generateChangeStatistics()` - Biến động diện tích
- `exportBuildingGeometry()` - Export GeoJSON công trình
- `exportChangeGeometry()` - Export GeoJSON biến động
- `createDownloadLinkRow()` - Link tải CSV
- `createGeoJSONLinkRow()` - Link tải GeoJSON

**Input**: `classifiedStepImages[]`, `ee.Geometry`
**Output**: `ee.FeatureCollection` (GeoJSON)

**Dependency**: `config`, `classification`

---

### 8. **ui_components.js**

**Trách nhiệm**: Xây dựng giao diện

**Hàm chính**:

- `createMainPanel()` - Panel chính
- `createAreaSelectionUI()` - UI chọn khu vực
- `createFrequencyUI()` - UI chọn tần suất
- `renderTimeSelectors()` - Time pickers
- `createSatelliteUI()` - UI ảnh vệ tinh
- `createClassifierUI()` - UI thuật toán
- `createAlgorithmParamsUI()` - UI tham số
- Helper functions

**Output**: `ui.Panel`, `ui.Checkbox`, `ui.Button`, etc.

**Dependency**: `config`, `time_handler`

---

### 9. **main_refactored.js**

**Trách nhiệm**: Kết nối module & logic chính

**Nội dung**:

- Build giao diện (sử dụng ui_components)
- Event handlers (onChange, onClick)
- Biểu đồ (Chart)
- Xuất dữ liệu (export)
- Initialize & show UI

**Workflow**:

```
1. Xây dựng UI
2. User chọn khu vực + thời gian
3. User click checkbox
4. Xử lý:
   - Tính composite
   - Phân loại
   - Tính thống kê
   - Vẽ layer
5. Export kết quả
```

**Dependency**: Tất cả module

---

## 🚀 Execution Flow

```
main_refactored.js starts
├── 1. Build Main UI (using ui_components)
│   ├── createMainPanel()
│   ├── createAreaSelectionUI() → chọn geometry
│   ├── createFrequencyUI() → chọn thời gian
│   └── createClassifierUI() → chọn thuật toán
│
├── 2. Wait for User Input
│   ├── Select geometry (phường hoặc vẽ)
│   ├── Select time range
│   └── Select algorithm
│
├── 3. User Checks "Ảnh tổng hợp"
│   ├── getTimeSteps() [time_handler]
│   ├── For each step:
│   │   └── createComposite() [image_processing]
│   └── Display on map
│
├── 4. User Checks "Phân loại công trình"
│   ├── For each step:
│   │   ├── createComposite() [image_processing]
│   │   └── classifyLandCover() [classification]
│   ├── Store in classifiedStepImages
│   └── Display + Legend
│
├── 5. User Checks "Biến động"
│   ├── For each pair of steps:
│   │   └── calculateMatrixChange() [classification]
│   ├── addChangeLayersSequential() [change_detection]
│   └── Display + Legend
│
├── 6. User Checks "Diện tích"
│   ├── generateAreaStatistics() [statistics_export]
│   ├── Create Chart
│   ├── Generate CSV
│   └── Display
│
└── 7. User Clicks "Export GeoJSON"
    ├── exportBuildingGeometry() [statistics_export]
    ├── Generate GeoJSON URL
    └── User downloads
```

---

## 📝 Variable Scope

### Global (config.js)

- `selectedGeometry` - Được set khi user chọn khu vực
- `classifiedStepImages` - Array lưu kết quả phân loại từng thời điểm
- `constructionLayers` - Layer hiển thị trên bản đồ
- `changeLayers`, `ChangeIncreaseLayers`, `ChangeDecreaseLayers`
- `landClasses` - Danh sách 4 lớp phủ
- `timeWidgets` - Lưu các UI widget chọn thời gian

### Local (trong function)

- Biến temp trong loop
- Result từ `reduceRegion()`, `evaluate()`
- Layer, Chart tạm thời

---

## 🔗 Module Interaction Example

### Scenario: User phân loại công trình

```javascript
// main_refactored.js
checkConstruction.onChange(function(checked) {
  if (checked) {
    // 1. Lấy thời gian từ UI
    var timeSteps = getTimeSteps();  // [time_handler.js]

    // 2. Mỗi thời điểm:
    timeSteps.forEach(function(step) {
      // 2a. Tạo ảnh
      var img = createComposite(step.start, step.end, selectedGeometry);
      // ↑ [image_processing.js] + [config.js]

      // 2b. Phân loại
      var classified = classifyLandCover(img, algo, selectedGeometry, params);
      // ↑ [classification.js] + [image_processing.js]

      // 2c. Lưu kết quả
      classifiedStepImages.push({step: step.label, image: classified});
      // ↑ [config.js]

      // 2d. Vẽ lên bản đồ
      var layer = ui.Map.Layer(classified, {...}, label);
      mapPanel.layers().add(layer);
      constructionLayers.push(layer);
      // ↑ [config.js] + mapPanel
    });

    // 3. Thêm legend
    addLegendConstruction("Full");
    // ↑ [legend_ui.js]
  }
});
```

---

## ✅ Checklist Integration

Khi integrate các module:

- [ ] Tất cả biến global từ config được define
- [ ] Hàm được gọi theo dependencies đúng
- [ ] Event handler gọi hàm từ module chính xác
- [ ] Chart tạo được từ statistics
- [ ] Export link được tạo đúng format
- [ ] Legend hiển thị đúng vị trí
- [ ] Không có variable undefined

---

## 📞 Support

Nếu có lỗi:

1. Kiểm tra trong README.md định nghĩa function
2. Xem MIGRATION.md hướng dẫn
3. Kiểm tra dependency graph trên
4. Debug từng module riêng lẻ

---

## 🎓 Learning Path

**Để hiểu codebase này:**

1. Đọc `README.md` - Biết từng module làm gì
2. Đọc `MIGRATION.md` - Hiểu tại sao tách module
3. Đọc file theo thứ tự:

   - config.js (biến)
   - image_processing.js (xử lý)
   - classification.js (phân loại)
   - time_handler.js (thời gian)
   - change_detection.js (biến động)
   - legend_ui.js (trực quan)
   - statistics_export.js (xuất)
   - ui_components.js (giao diện)
   - main_refactored.js (logic chính)

4. Chạy trên GEE & thử tùng feature

**Total learning time**: ~2-3 giờ

---

**Created**: 2025-12-30
**Version**: 2.0 (Modular)
**Status**: Ready for deployment ✅
