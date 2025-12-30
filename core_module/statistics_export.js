/**
 * HÀM THỐNG KÊ VÀ EXPORT DỮ LIỆU - STATISTICS_EXPORT.JS
 * Tính toán thống kê, tạo biểu đồ, export GeoJSON và CSV
 */

// Load config
var config = require("users/22166045/NCKH_2025:urban_change_detection/core_module/config");
var classify = require("users/22166045/NCKH_2025:urban_change_detection/core_module/classification");

// users/22166045/NCKH_2025:urban_change_detection/core_module/

/**
 * Tạo link download CSV
 * @param {string} content - Nội dung CSV
 * @returns {ui.Panel} - Panel chứa link download
 */
function createDownloadLinkRow(content) {
  var row = ui.Panel({
    layout: ui.Panel.Layout.flow("horizontal"),
    style: { margin: "5px 0 0 32px" },
  });

  var csvWithBOM = "\uFEFF" + content;
  var dataUri = "data:text/csv;charset=utf-8," + encodeURIComponent(csvWithBOM);

  row.add(ui.Label("Tải CSV", { margin: "0 0 0 4px", color: "blue" }, dataUri));

  config.horizontalRows.push(row);
  return row;
}

/**
 * Tạo link download GeoJSON
 * @param {string} label - Nhãn link
 * @param {ee.FeatureCollection} featureCollection - Dữ liệu GeoJSON
 * @returns {ui.Panel} - Panel chứa link download
 */
function createGeoJSONLinkRow(label, featureCollection) {
  var row = ui.Panel({
    layout: ui.Panel.Layout.flow("horizontal"),
    style: { margin: "2px 0 0 32px" },
  });

  var url = featureCollection.getDownloadURL({ format: "json" });

  row.add(ui.Label(label, { margin: "0 4px 0 0" }));
  row.add(ui.Label("Tải về", { margin: "0 0 0 4px", color: "blue" }, url));

  return row;
}

/**
 * Tính thống kê diện tích các lớp phủ bề mặt
 * @param {array} classifiedStepImages - Mảng ảnh phân loại
 * @param {ee.Geometry} selectedGeometry - Khu vực quan tâm
 * @returns {ee.FeatureCollection} - FeatureCollection chứa thống kê
 */
function generateAreaStatistics(classifiedStepImages, selectedGeometry) {
  var featureList = [];

  classifiedStepImages.forEach(function (item) {
    var stepLabel = item.step;
    var classified = item.image;

    var areaImage = ee.Image.pixelArea()
      .divide(10000)
      .rename("area")
      .addBands(classified.rename("class"));

    var stats = areaImage.reduceRegion({
      reducer: ee.Reducer.sum().group({
        groupField: 1,
        groupName: "class",
      }),
      geometry: selectedGeometry,
      scale: 10,
      maxPixels: 1e9,
      bestEffort: true,
    });

    var groups = ee.List(stats.get("groups"));

    var getArea = function (cls) {
      var fc = ee.FeatureCollection(
        groups.map(function (g) {
          return ee.Feature(null, g);
        })
      );

      var found = fc.filter(ee.Filter.eq("class", cls));

      return ee.Number(
        ee.Algorithms.If(found.size().gt(0), found.first().get("sum"), 0)
      );
    };

    featureList.push(
      ee.Feature(null, {
        Label: stepLabel,
        "Khuyết dữ liệu": getArea(0),
        "Thực vật": getArea(1),
        "Đất xây dựng": getArea(2),
        "Đất trống": getArea(3),
        "Mặt nước": getArea(4),
      })
    );
  });

  return ee.FeatureCollection(featureList);
}

/**
 * Tính thống kê diện tích công trình xây dựng
 * @param {array} classifiedStepImages - Mảng ảnh phân loại
 * @param {ee.Geometry} selectedGeometry - Khu vực quan tâm
 * @param {ee.Number} totalArea - Tổng diện tích khu vực
 * @returns {ee.FeatureCollection} - FeatureCollection chứa thống kê
 */
function generateBuildingAreaStatistics(
  classifiedStepImages,
  selectedGeometry,
  totalArea
) {
  var featureList = [];

  function getAreaByClass(groups, cls) {
    var fc = ee.FeatureCollection(
      ee.List(groups).map(function (g) {
        return ee.Feature(null, g);
      })
    );

    var found = fc.filter(ee.Filter.eq("class", cls));
    return ee.Algorithms.If(found.size().gt(0), found.first().get("sum"), 0);
  }

  classifiedStepImages.forEach(function (item) {
    var classified = ee.Image(item.image);
    var areaImg = ee.Image.pixelArea().divide(10000).addBands(classified);

    var stats = areaImg.reduceRegion({
      reducer: ee.Reducer.sum().group({
        groupField: 1,
        groupName: "class",
      }),
      geometry: selectedGeometry,
      scale: 10,
      maxPixels: 1e9,
      bestEffort: true,
    });

    var groups = ee.List(stats.get("groups"));

    var areaBuilt = ee.Number(getAreaByClass(groups, 2));
    var areaNull = ee.Number(getAreaByClass(groups, 0)).max(0);
    var areaOther = totalArea.subtract(areaBuilt).subtract(areaNull).max(0);

    featureList.push(
      ee.Feature(null, {
        Label: item.step,
        "Công trình xây dựng": areaBuilt,
        "Các loại khác": areaOther,
        "Khuyết dữ liệu": areaNull,
      })
    );
  });

  return ee.FeatureCollection(featureList);
}

/**
 * Tính thống kê biến động diện tích công trình xây dựng
 * @param {array} classifiedStepImages - Mảng ảnh phân loại
 * @param {ee.Geometry} selectedGeometry - Khu vực quan tâm
 * @returns {ee.FeatureCollection} - FeatureCollection chứa thống kê biến động
 */
function generateChangeStatistics(classifiedStepImages, selectedGeometry) {
  var featureList = [];

  for (var i = 0; i < classifiedStepImages.length - 1; i++) {
    var fromInfo = classifiedStepImages[i];
    var toInfo = classifiedStepImages[i + 1];

    var img1 = fromInfo.image;
    var img2 = toInfo.image;
    var step1 = fromInfo.step;
    var step2 = toInfo.step;

    var changeImg = classify.calculateMatrixChange(img1, img2);

    var areaImage = ee.Image.pixelArea()
      .divide(10000)
      .rename("area")
      .addBands(changeImg.rename("class"));

    var stats = areaImage.reduceRegion({
      reducer: ee.Reducer.sum().group({
        groupField: 1,
        groupName: "class",
      }),
      geometry: selectedGeometry,
      scale: 10,
      maxPixels: 1e9,
      bestEffort: true,
    });

    var groups = ee.List(stats.get("groups"));

    var getArea = function (cls) {
      var fcGroups = ee.FeatureCollection(
        groups.map(function (g) {
          return ee.Feature(null, g);
        })
      );

      var found = fcGroups.filter(ee.Filter.eq("class", cls));

      return ee.Number(
        ee.Algorithms.If(found.size().gt(0), found.first().get("sum"), 0)
      );
    };

    featureList.push(
      ee.Feature(null, {
        Label: step1 + " - " + step2,
        "Không đổi": getArea(0),
        "Thu hẹp": getArea(-1),
        "Mở rộng": getArea(1),
        "Không xác định": getArea(2),
      })
    );
  }

  return ee.FeatureCollection(featureList);
}

/**
 * Export geometry công trình xây dựng ra GeoJSON
 * @param {ee.Image} classifiedImage - Ảnh phân loại
 * @param {ee.Geometry} selectedGeometry - Khu vực quan tâm
 * @param {string} stepLabel - Nhãn bước thời gian
 * @returns {ee.FeatureCollection} - GeoJSON của công trình
 */
function exportBuildingGeometry(classifiedImage, selectedGeometry, stepLabel) {
  var builtValue = config.landClasses.filter(function (c) {
    return c.name === "Đất xây dựng";
  })[0].value;
  var builtUp = classifiedImage.eq(builtValue).selfMask();

  var vector = builtUp.reduceToVectors({
    geometry: selectedGeometry,
    scale: 10,
    geometryType: "polygon",
    eightConnected: false,
    bestEffort: true,
    maxPixels: 1e9,
  });

  var list = vector.toList(vector.size());
  var indexedList = list.map(function (feature) {
    feature = ee.Feature(feature);
    var index = list.indexOf(feature);
    var area = feature.geometry().area({ maxError: 1 });

    return ee.Feature(feature.geometry(), {
      ID: index,
      DienTich_m2: area,
    });
  });

  return ee.FeatureCollection(indexedList);
}

/**
 * Export geometry biến động ra GeoJSON
 * @param {ee.Image} changeImg - Ảnh biến động
 * @param {ee.Geometry} selectedGeometry - Khu vực quan tâm
 * @returns {ee.FeatureCollection} - GeoJSON của biến động
 */
function exportChangeGeometry(changeImg, selectedGeometry) {
  var change1Band = changeImg
    .select("Change")
    .updateMask(changeImg.select("Change").neq(2));

  var vector = change1Band.reduceToVectors({
    geometry: selectedGeometry,
    scale: 10,
    geometryType: "polygon",
    eightConnected: false,
    bestEffort: true,
    maxPixels: 1e9,
  });

  var list = vector.toList(vector.size());
  var indexedList = list.map(function (feature) {
    feature = ee.Feature(feature);
    var index = list.indexOf(feature);
    var area = feature.geometry().area({ maxError: 1 });
    var labelVal = feature.get("label");

    var statusStr = ee.Algorithms.If(
      ee.Number(labelVal).eq(0),
      "Không đổi",
      ee.Algorithms.If(
        ee.Number(labelVal).eq(-1),
        "Thu hẹp",
        ee.Algorithms.If(ee.Number(labelVal).eq(1), "Mở rộng", "Không xác định")
      )
    );

    return ee.Feature(feature.geometry(), {
      ID: index,
      TrangThai: statusStr,
      DienTich_m2: area,
    });
  });

  return ee.FeatureCollection(indexedList);
}

// Xuất các hàm
exports.createDownloadLinkRow = createDownloadLinkRow;
exports.createGeoJSONLinkRow = createGeoJSONLinkRow;
exports.generateAreaStatistics = generateAreaStatistics;
exports.generateBuildingAreaStatistics = generateBuildingAreaStatistics;
exports.generateChangeStatistics = generateChangeStatistics;
exports.exportBuildingGeometry = exportBuildingGeometry;
exports.exportChangeGeometry = exportChangeGeometry;
