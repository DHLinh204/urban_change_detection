/**
 * CẤU HÌNH CHUNG - CONFIG.JS
 * Quản lý các biến cấu hình, asset, và thông số toàn cục
 */

// ============ CẤU HÌNH BẢN ĐỒ ============
var mapPanel = ui.Map();
mapPanel.drawingTools().setShown(false);
mapPanel.setControlVisibility({
  drawingToolsControl: false,
  fullscreenControl: false,
  layerList: true,
});

// ============ CẤU HÌNH THỜI GIAN ============
var currentDate = ee.Date(Date.now());
var currentYear = currentDate.get("year").getInfo();
var startYearRange = 2017;

// ============ CẤU HÌNH MÂY ============
var MAX_CLOUD_PROBABILITY = 40;

// ============ ASSET LOCATION ============
var table_PhuongCu = ee.FeatureCollection(
  "projects/ee-20166024/assets/DiaGioiPhuong_TPThuDuc"
);
var table_PhuongMoi = ee.FeatureCollection(
  "projects/ee-codeforrs/assets/RanhGioiSauSapNhap"
);
var table_ThuDuc = ee.FeatureCollection("projects/ee-codeforrs/assets/ThuDuc");
var trainingPoints = ee.FeatureCollection(
  "projects/ee-codeforrs/assets/ThuDuc_TrainingPoints"
);

// ============ TRẠNG THÁI BIẾN ============
var selectedGeometry = null;
var classifiedStepImages = [];
var compositeLayers = [];
var constructionLayers = [];
var changeLayers = [];
var ChangeIncreaseLayers = [];
var ChangeDecreaseLayers = [];
var ChangeNoDataLayers = [];
var horizontalRows = [];

// ============ HÌNH ẢNH & LEGEND ============
var wardLayerOld = null;
var wardLayerNew = null;
var legendConstructionPanel = null;
var legendChangePanel = null;
var noDataLegend = null;
var NoDataForChaneDetect = null;

// ============ PANEL UI ============
var chartAreaPanel = ui.Panel({
  style: { margin: "0 0 10px 32px", shown: false },
});
var chartAreaBuildPanel = ui.Panel({
  style: { margin: "0 0 10px 32px", shown: false },
});
var chartChangePanel = ui.Panel({
  style: { margin: "0 0 10px 32px", shown: false },
});
var exportAreaPanel = ui.Panel({
  style: { margin: "0 0 10px 32px", shown: false },
});
var exportChangePanel = ui.Panel({
  style: { margin: "0 0 10px 32px", shown: false },
});

// ============ LỚP PHỦ BỀ MẶT PHÂN LOẠI ============
var landClasses = [
  { name: "Thực vật", value: 1 },
  { name: "Đất xây dựng", value: 2 },
  { name: "Đất trống", value: 3 },
  { name: "Mặt nước", value: 4 },
];

// ============ BẢNG MÀU PALETTES ============
var landPalette = {
  0: "000000",
  1: "FF00FF",
  2: "00FFFF",
  3: "8B4513",
  4: "e7a6a6",
};

var landPaletteDecrease = {
  1: "A8E6A3",
  2: "FFB3B3",
  3: "FFF3A0",
  4: "ADD8E6",
};

var landPaletteIncrease = {
  1: "006400",
  2: "8B0000",
  3: "C9A300",
  4: "00008B",
};

// ============ STUDY AREA (Khu vực khảo sát) ============
var studyArea = table_ThuDuc;

// ============ WIDGETS ============
var timeWidgets = {};

// Xuất các biến để module khác có thể sử dụng
exports.mapPanel = mapPanel;
exports.selectedGeometry = selectedGeometry;
exports.classifiedStepImages = classifiedStepImages;
exports.landClasses = landClasses;
exports.landPalette = landPalette;
exports.landPaletteDecrease = landPaletteDecrease;
exports.landPaletteIncrease = landPaletteIncrease;
exports.MAX_CLOUD_PROBABILITY = MAX_CLOUD_PROBABILITY;
exports.table_PhuongCu = table_PhuongCu;
exports.table_PhuongMoi = table_PhuongMoi;
exports.table_ThuDuc = table_ThuDuc;
exports.trainingPoints = trainingPoints;
exports.currentYear = currentYear;
exports.startYearRange = startYearRange;
exports.chartAreaPanel = chartAreaPanel;
exports.chartAreaBuildPanel = chartAreaBuildPanel;
exports.chartChangePanel = chartChangePanel;
exports.exportAreaPanel = exportAreaPanel;
exports.exportChangePanel = exportChangePanel;
exports.timeWidgets = timeWidgets;
exports.wardLayerOld = wardLayerOld;
exports.wardLayerNew = wardLayerNew;
exports.legendConstructionPanel = legendConstructionPanel;
exports.legendChangePanel = legendChangePanel;
exports.noDataLegend = noDataLegend;
exports.NoDataForChaneDetect = NoDataForChaneDetect;
exports.compositeLayers = compositeLayers;
exports.constructionLayers = constructionLayers;
exports.changeLayers = changeLayers;
exports.ChangeIncreaseLayers = ChangeIncreaseLayers;
exports.ChangeDecreaseLayers = ChangeDecreaseLayers;
exports.ChangeNoDataLayers = ChangeNoDataLayers;
exports.horizontalRows = horizontalRows;
exports.studyArea = studyArea;
