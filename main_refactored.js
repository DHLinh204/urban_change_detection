/**
 * GIÁM SÁT BIẾN ĐỘNG CÔNG TRÌNH XÂY DỰNG TP. THỦ ĐỨC
 * Main.js - Orchestrator chính
 *
 * Chiến lược: Load các module, tạo giao diện, gắn callback xử lý
 */

// ============================================================================
// 1. LOAD TẤT CẢ CÁC MODULE
// ============================================================================
var config = require("users/22166045/NCKH_2025:urban_change_detection/core_module/config");
var imageProc = require("users/22166045/NCKH_2025:urban_change_detection/core_module/image_processing");
var classify = require("users/22166045/NCKH_2025:urban_change_detection/core_module/classification");
var timeH = require("users/22166045/NCKH_2025:urban_change_detection/core_module/time_handler");
var changeDet = require("users/22166045/NCKH_2025:urban_change_detection/core_module/change_detection");
var legendUI = require("users/22166045/NCKH_2025:urban_change_detection/core_module/legend_ui");
var statsExp = require("users/22166045/NCKH_2025:urban_change_detection/core_module/statistics_export");
var uiComp = require("users/22166045/NCKH_2025:urban_change_detection/core_module/ui_components");
var callbacks = require("users/22166045/NCKH_2025:urban_change_detection/core_module/callbacks");

// ============================================================================
// 2. KHỞI TẠO BẢN ĐỒ VÀ GIAO DIỆN CƠ BẢN
// ============================================================================
config.mapPanel.clear();
config.mapPanel.centerObject(config.studyArea, 11);
config.mapPanel.addLayer(
  config.studyArea,
  { color: "white", fillColor: "00000000" },
  "Khu vực khảo sát"
);

var mainUI = uiComp.createMainPanel();

// ============================================================================
// 3. XÂY DỰNG GIAO DIỆN
// ============================================================================
uiComp.createAreaSelectionUI(mainUI, config.mapPanel);
uiComp.createFrequencyUI(mainUI);
uiComp.createSatelliteUI(mainUI);

var classifierGroup = uiComp.createClassifierUI(mainUI);
var paramSliders = uiComp.createAlgorithmParamsUI(mainUI, classifierGroup);
var analysisCheckboxes = uiComp.createAnalysisUI(mainUI, classifierGroup);

// ============================================================================
// 4. GẮN CALLBACK CHO CÁC CHECKBOX PHÂN TÍCH
// ============================================================================

// Callback cho checkbox "Ảnh tổng hợp"
analysisCheckboxes.checkComposite.onChange(function (checked) {
  var params = {};
  callbacks.onCompositeChecked(
    checked,
    analysisCheckboxes.checkComposite,
    params
  );
});

// Callback cho checkbox "Phân loại lớp phủ bề mặt"
analysisCheckboxes.checkConstruction.onChange(function (checked) {
  var params = {
    classifierSelect: classifierGroup,
    rfTrees: paramSliders.rfTrees,
    svmGamma: paramSliders.svmGamma,
    svmCost: paramSliders.svmCost,
    ndbiThreshold: paramSliders.ndbiThreshold,
    bagFraction: paramSliders.bagFraction,
  };
  callbacks.onConstructionChecked(
    checked,
    analysisCheckboxes.checkConstruction,
    params
  );
});

// Callback cho checkbox "Phân loại công trình xây dựng"
analysisCheckboxes.checkConstructionBuilding.onChange(function (checked) {
  var params = {
    classifierSelect: classifierGroup,
    rfTrees: paramSliders.rfTrees,
    svmGamma: paramSliders.svmGamma,
    svmCost: paramSliders.svmCost,
    ndbiThreshold: paramSliders.ndbiThreshold,
    bagFraction: paramSliders.bagFraction,
  };
  callbacks.onConstructionBuildingChecked(
    checked,
    analysisCheckboxes.checkConstructionBuilding,
    params
  );
});

// Callback cho checkbox "Biến động"
analysisCheckboxes.checkChange.onChange(function (checked) {
  var params = {
    classifierSelect: classifierGroup,
  };
  callbacks.onChangeDetectionChecked(
    checked,
    analysisCheckboxes.checkChange,
    params
  );
});

// Callback cho checkbox "Thống kê diện tích"
analysisCheckboxes.statAreaCheckbox.onChange(function (checked) {
  var params = {};
  callbacks.onStatAreaChecked(
    checked,
    analysisCheckboxes.statAreaCheckbox,
    params
  );
});

// Callback cho checkbox "Thống kê biến động"
analysisCheckboxes.statChangeCheckbox.onChange(function (checked) {
  var params = {};
  callbacks.onStatChangeChecked(
    checked,
    analysisCheckboxes.statChangeCheckbox,
    params
  );
});

// Callback cho checkbox "Export diện tích"
analysisCheckboxes.exportAreaCheckbox.onChange(function (checked) {
  var params = {};
  callbacks.onExportAreaChecked(
    checked,
    analysisCheckboxes.exportAreaCheckbox,
    params
  );
});

// Callback cho checkbox "Export biến động"
analysisCheckboxes.exportChangeCheckbox.onChange(function (checked) {
  var params = {};
  callbacks.onExportChangeChecked(
    checked,
    analysisCheckboxes.exportChangeCheckbox,
    params
  );
});

// ============================================================================
// 5. KHỞI ĐỘNG GIAO DIỆN
// ============================================================================
ui.root.clear();
ui.root.add(ui.SplitPanel(mainUI, config.mapPanel));

config.mapPanel.add(config.chartAreaPanel);
config.mapPanel.add(config.chartAreaBuildPanel);
config.mapPanel.add(config.chartChangePanel);
config.mapPanel.add(config.exportAreaPanel);
config.mapPanel.add(config.exportChangePanel);

print("=================================================================");
print("✓ Ứng dụng GIÁM SÁT BIẾN ĐỘNG CÔNG TRÌNH XÂY DỰNG sẵn sàng!");
print("✓ Khu vực: TP. Thủ Đức");
print("✓ Dữ liệu: Sentinel-2 (độ phân giải 10m)");
