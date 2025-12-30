# Urban Change Detection - Google Earth Engine

## Giới thiệu

Ứng dụng giám sát biến động công trình xây dựng tại TP. Thủ Đức sử dụng Google Earth Engine API.

## Cấu trúc File (Modular Architecture)

### 1. **config.js** - Cấu hình chung

Quản lý:

- Biến toàn cục (selectedGeometry, classifiedStepImages, ...)
- Thông số hệ thống (MAX_CLOUD_PROBABILITY, startYearRange, ...)
- Asset locations (bảng dữ liệu, training points)
- Bảng màu (palettes) cho visualization
- Panel UI chính

**Import trong main.js**: `// <load src="config.js"></load>`

---

### 2. **image_processing.js** - Xử lý ảnh

Các hàm chính:

- `maskS2cloudsQA60()` - Mask mây cho Sentinel-2 trước 2019
- `maskClouds()` - Mask mây dựa trên S2_CLOUD_PROBABILITY
- `maskEdges()` - Xóa viền ảnh
- `createComposite()` - Tạo ảnh tổng hợp trung vị
- `createCompositeWithNoData()` - Composite với xử lý dữ liệu khuyết
- `addIndices()` - Tính NDBI, NDVI, NDWI, BSI indices

**Sử dụng**:

```javascript
var composite = createComposite(startDate, endDate, geometry);
var indexed = addIndices(composite);
```

---

### 3. **classification.js** - Phân loại đất

Các hàm chính:

- `classifyLandCover()` - Phân loại 5 lớp (Thực vật, Xây dựng, Đất trống, Mặt nước, Khuyết dữ liệu)
  - Hỗ trợ 3 thuật toán: CART, Random Forest, SVM
  - Tham số: `{rfTrees, bagFraction, svmGamma, svmCost, ndbiThreshold}`
- `calculateMatrixChange()` - Tính ma trận thay đổi giữa 2 thời điểm

**Sử dụng**:

```javascript
var classified = classifyLandCover(image, "Random Forest", geometry, params);
var changeMatrix = calculateMatrixChange(img1, img2);
```

---

### 4. **time_handler.js** - Xử lý thời gian

Các hàm chính:

- `getTimeSteps()` - Chia khoảng thời gian thành các bước (Tháng/Quý/Năm)
- `getDates()` - Lấy ngày bắt đầu/kết thúc từ UI widgets
- `checkGeometryOrShowError()` - Kiểm tra geometry và ngày hợp lệ

**Sử dụng**:

```javascript
var timeSteps = getTimeSteps(); // [{start, end, label, fileLabel}, ...]
var dates = getDates(); // {start: ee.Date, end: ee.Date}
```

---

### 5. **change_detection.js** - Phát hiện biến động

Các hàm chính:

- `clearChangeLayers()` - Xóa tất cả layer biến động
- `addChangeLayersSequential()` - Thêm layer biến động lên bản đồ
- `buildLegend()` - Xây dựng legend cho biến động
- `legendIncreasePanel`, `legendDecreasePanel` - Panel legend

**Sử dụng**:

```javascript
clearChangeLayers();
addChangeLayersSequential(classifiedStepImages, landClasses, geometry);
```

---

### 6. **legend_ui.js** - Legend và hỗ trợ UI

Các hàm chính:

- `createNoDataLegend()` - Legend dữ liệu khuyết
- `createNoDataForChaneDetectLegend()` - Legend khuyết dữ liệu cho biến động
- `makeRow()` - Tạo dòng legend (màu + nhãn)
- `addLegendConstruction()` - Thêm legend phân loại
- `addLegendChange()` - Thêm legend biến động

**Sử dụng**:

```javascript
noDataLegend = createNoDataLegend(mapPanel);
addLegendConstruction("Building"); // hoặc 'Full'
```

---

### 7. **statistics_export.js** - Thống kê & Export

Các hàm chính:

- `generateAreaStatistics()` - Tính diện tích lớp phủ bề mặt
- `generateBuildingAreaStatistics()` - Tính diện tích công trình xây dựng
- `generateChangeStatistics()` - Tính biến động diện tích
- `exportBuildingGeometry()` - Export GeoJSON công trình
- `exportChangeGeometry()` - Export GeoJSON biến động
- `createDownloadLinkRow()` - Tạo link tải CSV
- `createGeoJSONLinkRow()` - Tạo link tải GeoJSON

**Sử dụng**:

```javascript
var stats = generateAreaStatistics(classifiedStepImages, geometry);
stats.evaluate(function (result) {
  /* xử lý dữ liệu */
});

var fc = exportBuildingGeometry(classImage, geometry, label, landClasses);
var url = fc.getDownloadURL({ format: "json" });
```

---

### 8. **ui_components.js** - Thành phần giao diện

Các hàm chính:

- `createMainPanel()` - Panel chính
- `createAreaSelectionUI()` - UI chọn khu vực
- `createFrequencyUI()` - UI chọn tần suất
- `renderTimeSelectors()` - Render time pickers
- `createSatelliteUI()` - UI chọn ảnh vệ tinh
- `createClassifierUI()` - UI chọn thuật toán
- `createAlgorithmParamsUI()` - UI tham số thuật toán
- `disableOtherCheckbox()`, `enableAllCheckbox()` - Quản lý checkbox

**Sử dụng**:

```javascript
var mainPanel = createMainPanel();
createAreaSelectionUI(mainPanel, mapPanel);
createFrequencyUI(mainPanel);
var params = createAlgorithmParamsUI(mainPanel, classifierSelect);
```

---

### 9. **main.js** - Tập tin chính (kết nối tất cả module)

Chứa:

- Load tất cả module
- Xây dựng giao diện hoàn chỉnh
- Sự kiện checkbox & button handlers
- Biểu đồ (Chart) & xuất dữ liệu
- Khởi tạo bản đồ và UI

---

## Biến Toàn Cục Chính

| Biến                   | Loại        | Mô tả                             |
| ---------------------- | ----------- | --------------------------------- |
| `selectedGeometry`     | ee.Geometry | Khu vực được chọn                 |
| `classifiedStepImages` | Array       | Ảnh phân loại từng bước thời gian |
| `compositeLayers`      | Array       | Layer ảnh tổng hợp trên bản đồ    |
| `constructionLayers`   | Array       | Layer phân loại trên bản đồ       |
| `changeLayers`         | Array       | Layer biến động trên bản đồ       |
| `timeWidgets`          | Object      | Các widget chọn thời gian         |
| `landClasses`          | Array       | Danh sách lớp phủ bề mặt          |

---

## Flow Thực Thi Chính

1. **Chọn khu vực** → `selectedGeometry` được set
2. **Chọn thời gian** → `getDates()` trả về khoảng thời gian
3. **Tính composite** → `createComposite()` tạo ảnh trung vị
4. **Phân loại** → `classifyLandCover()` phân loại 5 lớp
5. **Lưu kết quả** → `classifiedStepImages.push({step, image})`
6. **Tính biến động** → `calculateMatrixChange()` so sánh 2 thời điểm
7. **Thống kê** → `generateAreaStatistics()` tính diện tích
8. **Export** → `exportBuildingGeometry()` tạo GeoJSON

---

## Ghi Chú Kỹ Thuật

- **Kích thước scale**: 10m (Sentinel-2)
- **Mây tối đa**: 40% (MAX_CLOUD_PROBABILITY)
- **Số ảnh tối đa**: 50-100 ảnh/khoảng thời gian
- **Hàm callback**: Sử dụng `.evaluate()` để đọc kết quả từ server-side
- **IIFE pattern**: Dùng trong `addChangeLayersSequential()` để giữ scope

---

## Cách Sử Dụng Cơ Bản

```javascript
// 1. Load tất cả module (sẽ thực hiện trong main.js)

// 2. Chọn khu vực
selectedGeometry = table_PhuongMoi.filter(ee.Filter.eq('Ten', 'Tên phường')).first().geometry();

// 3. Chọn thời gian
var startYear = 2020;
var endYear = 2024;
var timeSteps = getTimeSteps();

// 4. Tính composite
timeSteps.forEach(function(step) {
  var composite = createComposite(step.start, step.end, selectedGeometry);
  var classified = classifyLandCover(composite, 'Random Forest', selectedGeometry, params);
  classifiedStepImages.push({step: step.label, image: classified});
});

// 5. Thống kê
var stats = generateAreaStatistics(classifiedStepImages, selectedGeometry);
var buildingStats = generateBuildingAreaStatistics(classifiedStepImages, selectedGeometry, totalArea);

// 6. Vẽ biểu đồ
var chart = ui.Chart.feature.byFeature(stats, 'Label', ['Thực vật', 'Đất xây dựng', ...])
  .setChartType('ColumnChart');

// 7. Export
var geojson = exportBuildingGeometry(classifiedStepImages[0].image, selectedGeometry, 'Year 2020', landClasses);
```

---

## Công Nghệ & Thư Viện

- **Google Earth Engine API** (JavaScript API)
- **UI Module**: `ui.Map`, `ui.Panel`, `ui.Checkbox`, `ui.Button`, etc.
- **Chart API**: `ui.Chart.feature.byFeature()`
- **Feature Collection Operations**: `.map()`, `.filter()`, `.reduceRegion()`

---

## Lưu Ý

1. File này được tách từ một monolithic file 2172 dòng
2. Mỗi module độc lập nhưng phụ thuộc vào `config.js`
3. Cần load module theo thứ tự: config → các module xử lý → ui → main
4. Tất cả hàm GEE là server-side, cần `.evaluate()` hoặc `.getInfo()` để lấy giá trị
5. Panel UI phải add vào `mainPanel` trước khi khởi tạo `ui.root`
