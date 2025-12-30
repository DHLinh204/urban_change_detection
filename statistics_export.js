/**
 * HÀM THỐNG KÊ VÀ EXPORT DỮ LIỆU - STATISTICS_EXPORT.JS
 * Tính toán thống kê, tạo biểu đồ, export GeoJSON và CSV
 */

function createDownloadLinkRow(content) {
  var row = ui.Panel({
    layout: ui.Panel.Layout.flow("horizontal"),
    style: { margin: "5px 0 0 32px" },
  });

  var csvWithBOM = "\uFEFF" + content;
  var dataUri = "data:text/csv;charset=utf-8," + encodeURIComponent(csvWithBOM);

  row.add(ui.Label("Tải CSV", { margin: "0 0 0 4px", color: "blue" }, dataUri));

  horizontalRows.push(row);
  return row;
}

function createGeoJSONLinkRow(label, featureCollection, filename) {
  var row = ui.Panel({
    layout: ui.Panel.Layout.flow("horizontal"),
    style: { margin: "2px 0 0 32px" },
  });

  var url = featureCollection.getDownloadURL({
    format: "json",
  });

  row.add(ui.Label(label, { margin: "0 4px 0 0" }));
  row.add(ui.Label("Tải về", { margin: "0 0 0 4px", color: "blue" }, url));

  return row;
}

// ========== THỐNG KÊ DIỆN TÍCH LỚP PHỦ BỀ MẶT ==========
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

    var areaClass0 = getArea(0);
    var areaClass1 = getArea(1);
    var areaClass2 = getArea(2);
    var areaClass3 = getArea(3);
    var areaClass4 = getArea(4);

    featureList.push(
      ee.Feature(null, {
        "system:time_start": new Date().getTime(),
        "Khu vực": selectedGeometry,
        Label: stepLabel,
        "Khuyết dữ liệu": areaClass0,
        "Thực vật": areaClass1,
        "Đất xây dựng": areaClass2,
        "Đất trống": areaClass3,
        "Mặt nước": areaClass4,
      })
    );
  });

  return ee.FeatureCollection(featureList);
}

// ========== THỐNG KÊ DIỆN TÍCH CÔNG TRÌNH XÂY DỰNG ==========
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

// ========== THỐNG KÊ BIẾN ĐỘNG DIỆN TÍCH ==========
function generateChangeStatistics(classifiedStepImages, selectedGeometry) {
  var featureList = [];

  for (var i = 0; i < classifiedStepImages.length - 1; i++) {
    var fromInfo = classifiedStepImages[i];
    var toInfo = classifiedStepImages[i + 1];

    var img1 = fromInfo.image;
    var img2 = toInfo.image;

    var step1 = fromInfo.step;
    var step2 = toInfo.step;

    var changeImg = calculateMatrixChange(img1, img2);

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

// ========== EXPORT GEOJSON CÔNG TRÌNH XÂY DỰNG ==========
function exportBuildingGeometry(
  classifiedImage,
  selectedGeometry,
  stepLabel,
  landClasses
) {
  var builtValue = landClasses.filter(function (c) {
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

// ========== EXPORT GEOJSON BIẾN ĐỘNG ==========
function exportChangeGeometry(changeImg, selectedGeometry, landClasses) {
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
