# ⚡ QUICK START GUIDE - Hướng Dẫn Nhanh

## 🎯 30 Giây Setup

1. **Mở GEE**: https://code.earthengine.google.com/
2. **Copy-Paste** 9 file .js (theo thứ tự từ config.js → main_refactored.js)
3. **Run** ✅

---

## 📋 File Order (Thứ Tự Copy)

```
1. config.js
2. image_processing.js
3. classification.js
4. time_handler.js
5. change_detection.js
6. legend_ui.js
7. statistics_export.js
8. ui_components.js
9. main_refactored.js ← Click "Run"
```

---

## 🔥 Main Functions Cheat Sheet

### Image Processing

```javascript
createComposite(start, end, geom); // Tạo ảnh
addIndices(image); // Tính chỉ số
maskClouds(img); // Xóa mây
```

### Classification

```javascript
classifyLandCover(img, algo, geom, params); // Phân loại
calculateMatrixChange(img1, img2); // Biến động
```

### Time Handling

```javascript
getTimeSteps(); // [{ start, end, label, fileLabel }, ...]
getDates(); // { start: ee.Date, end: ee.Date }
```

### UI Building

```javascript
createMainPanel(); // Panel chính
createAreaSelectionUI(); // Chọn khu vực
createClassifierUI(); // Chọn thuật toán
```

### Statistics & Export

```javascript
generateAreaStatistics(); // Diện tích
exportBuildingGeometry(); // Export GeoJSON
createGeoJSONLinkRow(); // Tạo download link
```

---

## 🚀 Workflow Típico

```
1. User chọn khu vực (phường hoặc vẽ)
   ↓
2. User chọn thời gian
   ↓
3. User chọn thuật toán
   ↓
4. User check "Ảnh tổng hợp"
   → createComposite() → vẽ lên bản đồ
   ↓
5. User check "Phân loại"
   → classifyLandCover() → lưu vào classifiedStepImages
   ↓
6. User check "Biến động"
   → calculateMatrixChange() → vẽ lên bản đồ
   ↓
7. User check "Thống kê"
   → generateAreaStatistics() → chart + CSV
   ↓
8. User export GeoJSON
   → exportBuildingGeometry() → download link
```

---

## 💾 Key Variables

| Variable               | Type        | Mô Tả                        |
| ---------------------- | ----------- | ---------------------------- |
| `selectedGeometry`     | ee.Geometry | Khu vực được chọn            |
| `classifiedStepImages` | Array       | Ảnh phân loại từng thời điểm |
| `mapPanel`             | ui.Map      | Bản đồ chính                 |
| `landClasses`          | Array       | 5 lớp phủ                    |
| `timeWidgets`          | Object      | UI time pickers              |

---

## 🔧 Algorithms

### CART

```
params: { ndbiThreshold: 1-10 }
```

### Random Forest

```
params: {
  rfTrees: 10-1000,
  bagFraction: 0-1
}
```

### SVM

```
params: {
  svmGamma: -1 to 1,
  svmCost: 2-1024
}
```

---

## 📊 Classes

```javascript
landClasses = [
  { name: "Thực vật", value: 1 },
  { name: "Đất xây dựng", value: 2 },
  { name: "Đất trống", value: 3 },
  { name: "Mặt nước", value: 4 },
];
```

---

## 🎨 Colors

```
Vegetation: green
Built-up: red
Bare soil: yellow
Water: blue
No-data: black
```

---

## 📖 Doc Quick Links

| Mục Đích         | File                 |
| ---------------- | -------------------- |
| Overview         | SUMMARY.md           |
| Function Details | README.md            |
| Why Refactored   | MIGRATION.md         |
| Architecture     | STRUCTURE.md         |
| All Files        | INDEX.md             |
| Quick Ref        | QUICKSTART.md (this) |

---

## ❌ Common Issues

| Issue                     | Solution                                |
| ------------------------- | --------------------------------------- |
| Error: undefined variable | Copy all 9 files in order               |
| Map not showing           | Check geometry is selected              |
| No chart data             | Click classify first                    |
| Export link broken        | Check classifiedStepImages not empty    |
| Slow processing           | Reduce area or increase cloud threshold |

---

## ✅ Quick Checklist

After pasting all code:

- [ ] No red errors in console
- [ ] Map panel visible
- [ ] Control panel visible
- [ ] Can select area
- [ ] Can select date
- [ ] Can click checkboxes
- [ ] Composite image shows
- [ ] Classification works
- [ ] Charts display
- [ ] Export links work

---

## 📱 Mobile Tips

⚠️ GEE works best on desktop, but you can:

- [ ] Use landscape mode
- [ ] Zoom in/out with pinch
- [ ] Pan with 2 fingers
- [ ] Long-press for menu

---

## 🆘 If Stuck

1. **Read SUMMARY.md** - 5 min, tahu overall
2. **Read README.md** - 10 min, tahu functions
3. **Check console** - error message clear
4. **Search code** - Ctrl+F untuk find
5. **Read STRUCTURE.md** - understand flow

---

## 🎓 Learning Time

| Activity               | Time      |
| ---------------------- | --------- |
| Read docs              | 30 min    |
| Copy code              | 5 min     |
| First run              | 2 min     |
| Testing all features   | 15 min    |
| Understanding all code | 2-3 hours |
| Modifying code         | 1 hour+   |

---

## 🌟 Pro Tips

1. **Multiple areas**: Run script multiple times with different areas
2. **Export all**: Check all export boxes to get all GeoJSON
3. **CSV for Excel**: Export CSV for easy analysis in Excel
4. **Legend**: Legends show automatically when features visible
5. **Performance**: Use smaller area for faster processing

---

## 📞 Emergency Help

**Error traceback?**
→ Check console (F12 in browser)

**Code not working?**
→ Make sure all 9 files pasted in order

**Feature not showing?**
→ Check relevant checkbox is checked

**Can't export?**
→ Make sure classification ran first

**Slow process?**
→ GEE is processing server-side, wait patiently

---

## 🎉 Success Indicators

You'll know it's working when:

✅ Bản đồ hiện lên  
✅ Có thể chọn khu vực  
✅ Có thể chọn thời gian  
✅ Composite image vẽ lên  
✅ Phân loại hiển thị đúng  
✅ Biểu đồ xuất hiện  
✅ Export link có sẵn

---

**Version**: 2.0 | **Status**: Production Ready ✅

**Start now! →** Copy files → Paste → Run → Enjoy! 🚀
