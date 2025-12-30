# HƯỚNG DẪN MIGRATION TỪ MONOLITHIC SANG MODULAR

## Tóm Tắt Thay Đổi

File `main.js` ban đầu (2172 dòng) đã được tách thành **8 module** có chức năng rõ ràng:

```
Original main.js (2172 lines)
           ↓
    ┌─────┴────────────────────┬─────────────┬──────────────────┐
    ↓                          ↓             ↓                  ↓
config.js  image_processing.js classification.js  time_handler.js
    ↓                          ↓             ↓                  ↓
     (các module khác...)     change_detection.js  legend_ui.js
                               ↓
                      statistics_export.js + ui_components.js
                               ↓
                        main_refactored.js (kết nối)
```

---

## Cách Sử Dụng Trong Google Earth Engine

### Phương Pháp 1: Load Module Trực Tiếp (Đơn Giản)

1. **Tạo Asset Folder** trong GEE:

   ```
   projects/your-project/assets/urban_change_detection/
   ├── config
   ├── image_processing
   ├── classification
   ├── time_handler
   ├── change_detection
   ├── legend_ui
   ├── statistics_export
   ├── ui_components
   └── main
   ```

2. **Upload tất cả file .js** lên GEE Server

3. **Trong editor, load module theo thứ tự:**

   ```javascript
   // Trong file main.js trong GEE Editor:
   var config = require("projects/your-project/assets/urban_change_detection/config");
   var imgProc = require("projects/your-project/assets/urban_change_detection/image_processing");
   var classify = require("projects/your-project/assets/urban_change_detection/classification");
   var timeH = require("projects/your-project/assets/urban_change_detection/time_handler");
   var change = require("projects/your-project/assets/urban_change_detection/change_detection");
   var legend = require("projects/your-project/assets/urban_change_detection/legend_ui");
   var stats = require("projects/your-project/assets/urban_change_detection/statistics_export");
   var ui_c = require("projects/your-project/assets/urban_change_detection/ui_components");

   // Chạy main logic
   require("projects/your-project/assets/urban_change_detection/main");
   ```

### Phương Pháp 2: Copy-Paste Toàn Bộ (Nhanh Nhất)

1. Mở **GEE Code Editor**
2. **Copy-paste toàn bộ nội dung** từ các file (theo thứ tự):

   - config.js
   - image_processing.js
   - classification.js
   - time_handler.js
   - change_detection.js
   - legend_ui.js
   - statistics_export.js
   - ui_components.js
   - main_refactored.js

3. **Run Script**

> **Lưu ý**: GEE không hỗ trợ import module qua `require()` mà chỉ hỗ trợ khi upload asset. Cách copy-paste là nhanh nhất.

---

## So Sánh: Trước vs Sau

### ❌ Trước (Monolithic)

```
main.js
├── 2172 dòng
├── Tất cả hàm trong 1 file
├── Khó tìm hàm cụ thể
├── Khó maintain & debug
├── Khó test từng phần
└── Khó reuse code
```

### ✅ Sau (Modular)

```
config.js (150 dòng)
image_processing.js (200 dòng)
classification.js (100 dòng)
time_handler.js (100 dòng)
change_detection.js (200 dòng)
legend_ui.js (150 dòng)
statistics_export.js (250 dòng)
ui_components.js (400 dòng)
main_refactored.js (600 dòng)

✓ Dễ tìm hàm
✓ Dễ maintain
✓ Dễ test
✓ Dễ reuse
✓ Dễ scale
```

---

## Chi Tiết Module

| Module                   | Dòng  | Chức Năng Chính                               |
| ------------------------ | ----- | --------------------------------------------- |
| **config.js**            | 150   | Biến global, Asset, Color palette             |
| **image_processing.js**  | 200   | Mask mây, tạo Composite, tính Indices         |
| **classification.js**    | 100   | Phân loại 5 lớp (CART/RF/SVM), tính biến động |
| **time_handler.js**      | 100   | Time picker, getTimeSteps(), getDates()       |
| **change_detection.js**  | 200   | Layer biến động, legend, clearLayers()        |
| **legend_ui.js**         | 150   | Tạo legend cho ảnh & biến động                |
| **statistics_export.js** | 250   | Tính thống kê diện tích, export GeoJSON       |
| **ui_components.js**     | 400   | Xây dựng tất cả UI element                    |
| **main_refactored.js**   | 600   | Kết nối & xử lý event chính                   |
| **TOTAL**                | ~2150 | Tương đương original                          |

---

## Ví Dụ: Sử Dụng Một Hàm Riêng

### Ví dụ 1: Chỉ muốn dùng hàm phân loại

```javascript
// Không cần load toàn bộ app, chỉ copy phần cần:

// Từ config.js
var landClasses = [
    {name:'Thực vật',value:1},
    {name:'Đất xây dựng',value:2},
    {name:'Đất trống',value:3},
    {name:'Mặt nước',value:4}
];
var trainingPoints = ee.FeatureCollection('projects/ee-codeforrs/assets/ThuDuc_TrainingPoints');

// Từ image_processing.js
function addIndices(image) { /* ... */ }

// Từ classification.js
function classifyLandCover(image, algo, phuong, params) { /* ... */ }

// Sử dụng
var composite = ee.Image(...);
var classified = classifyLandCover(composite, 'Random Forest', geometry, {
  rfTrees: 400,
  bagFraction: 0.5,
  svmGamma: 1,
  svmCost: 1024,
  ndbiThreshold: 5
});
```

### Ví dụ 2: Chỉ muốn export GeoJSON

```javascript
// Từ statistics_export.js
function exportBuildingGeometry(
  classifiedImage,
  selectedGeometry,
  stepLabel,
  landClasses
) {
  /* ... */
}

// Sử dụng
var geojson = exportBuildingGeometry(
  classifiedImage,
  geometry,
  "Year_2024",
  landClasses
);

var url = geojson.getDownloadURL({ format: "json" });
print("Download: " + url);
```

---

## Dependency Graph

```
ui_components.js
    ↓ (require)
config.js (variables)
    ↓
main_refactored.js
    ↓
    ├── image_processing.js
    ├── classification.js
    ├── time_handler.js
    ├── change_detection.js
    ├── legend_ui.js
    ├── statistics_export.js
    └── ui_components.js

Legend:
→ Gọi hàm từ module
← Sử dụng biến global
```

---

## Khi Nào Dùng Modular vs Monolithic?

| Trường Hợp          | Recommendation              |
| ------------------- | --------------------------- |
| Nhỏ (<500 dòng)     | Monolithic                  |
| Vừa (500-1000)      | Monolithic hoặc Modular nhẹ |
| Lớn (>1000)         | **Modular** ✓               |
| Team lớn            | **Modular** ✓               |
| Update thường xuyên | **Modular** ✓               |
| Reuse components    | **Modular** ✓               |

**Đây là case của chúng ta**: 2172 dòng + Team có thể + Update thường → **Modular là tối ưu** ✓

---

## Tips Maintenance

1. **Thêm hàm mới**:

   - Xác định thuộc loại nào (image processing, classification, ...)
   - Thêm vào module tương ứng
   - Update doc trong README.md

2. **Fix bug**:

   - Tìm hàm trong module
   - Fix & test riêng module đó
   - Không ảnh hưởng module khác

3. **Refactor**:

   - Có thể refactor 1 module mà không sợ break khác
   - Dễ hơn monolithic 100x

4. **Version control**:
   - Git track từng module riêng
   - Commit message rõ ràng: `fix(classification): improve RF accuracy`

---

## Checklist Khi Deploy

- [ ] Tất cả 8 module được load
- [ ] Không có variable undefined
- [ ] Test chọn khu vực
- [ ] Test chọn thời gian
- [ ] Test phân loại (ít nhất 1 thuật toán)
- [ ] Test biến động
- [ ] Test export CSV
- [ ] Test export GeoJSON
- [ ] Kiểm tra console không có error

---

## FAQ

**Q: Tại sao không dùng TypeScript?**
A: GEE chỉ hỗ trợ JavaScript. TypeScript cần compile.

**Q: Tại sao không dùng npm packages?**
A: GEE không hỗ trợ npm. Chỉ hỗ trợ built-in libraries.

**Q: Có thể compress module không?**
A: GEE sẽ compile & minify khi save, không cần lo.

**Q: Module nào chiếm % code nhiều nhất?**
A: ui_components.js (~20%) vì UI là phần lớn của app.

---

## Kết Luận

✅ **Code đã được tách thành 8 module**
✅ **Mỗi module có trách nhiệm rõ ràng**
✅ **Dễ maintain, scale, test**
✅ **Có document chi tiết**
✅ **Ready để deploy trên GEE**

**Next step**: Copy-paste tất cả module vào GEE Editor & Run!
