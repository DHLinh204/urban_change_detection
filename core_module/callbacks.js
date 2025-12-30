/**
 * HANDLERS & CALLBACKS - CALLBACKS.JS
 * Xử lý tất cả sự kiện từ UI checkboxes
 */

var config = require("users/22166045/NCKH_2025:urban_change_detection/core_module/config");
var imageProc = require("users/22166045/NCKH_2025:urban_change_detection/core_module/image_processing");
var classify = require("users/22166045/NCKH_2025:urban_change_detection/core_module/classification");
var timeH = require("users/22166045/NCKH_2025:urban_change_detection/core_module/time_handler");
var changeDet = require("users/22166045/NCKH_2025:urban_change_detection/core_module/change_detection");
var legendUI = require("users/22166045/NCKH_2025:urban_change_detection/core_module/legend_ui");
var statsExp = require("users/22166045/NCKH_2025:urban_change_detection/core_module/statistics_export");

/**
 * Callback khi checkbox "Ảnh tổng hợp"
 */
function onCompositeChecked(checked, checkboxControl, params) {
  if (!timeH.checkGeometryOrShowError()) {
    checkboxControl.setValue(false, false);
    return;
  }

  if (checked) {
    var timeSteps = timeH.getTimeSteps();
    timeSteps.forEach(function (step) {
      var img = imageProc.createCompositeWithNoData(
        step.start,
        step.end,
        config.selectedGeometry
      );
      var layer = ui.Map.Layer(
        img,
        { bands: ["B4", "B3", "B2"], min: 0, max: 0.3 },
        "Ảnh Sentinel-2 " + step.label
      );
      config.mapPanel.layers().add(layer);
      config.compositeLayers.push(layer);
    });
    legendUI.createNoDataLegend(config.mapPanel);
  } else {
    config.compositeLayers.forEach(function (layer) {
      config.mapPanel.layers().remove(layer);
    });
    config.compositeLayers = [];
  }
}

/**
 * Callback khi checkbox "Phân loại lớp phủ bề mặt"
 */
function onConstructionChecked(checked, checkboxControl, params) {
  if (!timeH.checkGeometryOrShowError()) {
    checkboxControl.setValue(false, false);
    return;
  }

  if (checked) {
    var timeSteps = timeH.getTimeSteps();
    var algo = params.classifierSelect.getValue();

    timeSteps.forEach(function (step) {
      var ThuDuc = ee.FeatureCollection("projects/ee-codeforrs/assets/ThuDuc");
      var img = imageProc.createComposite(step.start, step.end, ThuDuc);
      var classified = classify.classifyLandCover(
        img,
        algo,
        config.selectedGeometry,
        {
          rfTrees: params.rfTrees.getValue(),
          svmGamma: params.svmGamma.getValue(),
          svmCost: params.svmCost.getValue(),
          ndbiThreshold: params.ndbiThreshold.getValue(),
          bagFraction: params.bagFraction.getValue(),
        }
      );

      var isEmpty = img.bandNames().size().eq(0);
      var classifiedFixed = ee.Image(
        ee.Algorithms.If(
          isEmpty,
          ee.Image(0).clip(config.selectedGeometry),
          classified.unmask(0)
        )
      );

      config.classifiedStepImages.push({
        step: step.label,
        image: classifiedFixed,
      });

      var palette = ["black", "green", "red", "yellow", "blue"];
      var minMax = [0, 4];
      var layer = ui.Map.Layer(
        classifiedFixed,
        { min: minMax[0], max: minMax[1], palette: palette },
        algo + " - " + step.label
      );

      config.mapPanel.layers().add(layer);
      config.constructionLayers.push(layer);
    });

    legendUI.addLegendConstruction("Full");
  } else {
    config.constructionLayers.forEach(function (layer) {
      config.mapPanel.layers().remove(layer);
    });
    config.constructionLayers = [];
    config.classifiedStepImages = [];

    if (config.legendConstructionPanel) {
      config.mapPanel.remove(config.legendConstructionPanel);
      config.legendConstructionPanel = null;
    }
  }
}

/**
 * Callback khi checkbox "Phân loại công trình"
 */
function onConstructionBuildingChecked(checked, checkboxControl, params) {
  if (!timeH.checkGeometryOrShowError()) {
    checkboxControl.setValue(false, false);
    return;
  }

  if (checked) {
    var timeSteps = timeH.getTimeSteps();
    var algo = params.classifierSelect.getValue();

    timeSteps.forEach(function (step) {
      var ThuDuc = ee.FeatureCollection("projects/ee-codeforrs/assets/ThuDuc");
      var img = imageProc.createComposite(step.start, step.end, ThuDuc);
      var classified = classify.classifyLandCover(
        img,
        algo,
        config.selectedGeometry,
        {
          rfTrees: params.rfTrees.getValue(),
          svmGamma: params.svmGamma.getValue(),
          svmCost: params.svmCost.getValue(),
          ndbiThreshold: params.ndbiThreshold.getValue(),
          bagFraction: params.bagFraction.getValue(),
        }
      );

      var builtValue = config.landClasses.filter(function (c) {
        return c.name === "Đất xây dựng";
      })[0].value;

      var displayImage = classified
        .where(classified.eq(1).or(classified.eq(3)).or(classified.eq(4)), 1)
        .where(classified.eq(builtValue), 2)
        .clip(config.selectedGeometry);

      var isEmpty = img.bandNames().size().eq(0);
      var classifiedFixed = ee.Image(
        ee.Algorithms.If(
          isEmpty,
          ee.Image(0).clip(config.selectedGeometry),
          displayImage.unmask(0)
        )
      );

      config.classifiedStepImages.push({
        step: step.label,
        image: classifiedFixed,
      });

      var palette = ["black", "eeeeee", "red"];
      var minMax = [0, 2];
      var layer = ui.Map.Layer(
        classifiedFixed,
        { min: minMax[0], max: minMax[1], palette: palette },
        algo + " - Công trình - " + step.label
      );

      config.mapPanel.layers().add(layer);
      config.constructionLayers.push(layer);
    });

    legendUI.addLegendConstruction("Building");
  } else {
    config.constructionLayers.forEach(function (layer) {
      config.mapPanel.layers().remove(layer);
    });
    config.constructionLayers = [];
    config.classifiedStepImages = [];

    if (config.legendConstructionPanel) {
      config.mapPanel.remove(config.legendConstructionPanel);
      config.legendConstructionPanel = null;
    }
  }
}

/**
 * Callback khi checkbox "Biến động"
 */
function onChangeDetectionChecked(checked, checkboxControl, params) {
  if (!timeH.checkGeometryOrShowError()) {
    checkboxControl.setValue(false, false);
    return;
  }

  if (checked) {
    if (config.classifiedStepImages.length === 0) {
      alert("Vui lòng chạy phân loại trước!");
      checkboxControl.setValue(false, false);
      return;
    }

    changeDet.clearChangeLayers();
    changeDet.addChangeLayersSequential(params.classifierSelect);
    legendUI.addLegendChange();
  } else {
    changeDet.clearChangeLayers();

    if (config.legendChangePanel) {
      config.mapPanel.remove(config.legendChangePanel);
      config.legendChangePanel = null;
    }
  }
}

/**
 * Callback khi checkbox "Thống kê diện tích"
 */
function onStatAreaChecked(checked, checkboxControl, params) {
  if (checked) {
    if (config.classifiedStepImages.length === 0) {
      alert("Vui lòng chạy phân loại trước!");
      checkboxControl.setValue(false, false);
      return;
    }

    config.chartAreaPanel.clear();
    config.chartAreaPanel.style().set("shown", true);

    var data = statsExp.generateAreaStatistics(config.classifiedStepImages);
    config.chartAreaPanel.add(ui.Chart.table.Table(data, "Diện tích theo lớp"));
  } else {
    config.chartAreaPanel.clear();
    config.chartAreaPanel.style().set("shown", false);
  }
}

/**
 * Callback khi checkbox "Thống kê công trình"
 */
function onStatBuildingChecked(checked, checkboxControl, params) {
  if (checked) {
    if (config.classifiedStepImages.length === 0) {
      alert("Vui lòng chạy phân loại trước!");
      checkboxControl.setValue(false, false);
      return;
    }

    config.chartAreaBuildPanel.clear();
    config.chartAreaBuildPanel.style().set("shown", true);

    var data = statsExp.generateBuildingAreaStatistics(
      config.classifiedStepImages
    );
    config.chartAreaBuildPanel.add(
      ui.Chart.table.Table(data, "Diện tích công trình")
    );
  } else {
    config.chartAreaBuildPanel.clear();
    config.chartAreaBuildPanel.style().set("shown", false);
  }
}

/**
 * Callback khi checkbox "Thống kê biến động"
 */
function onStatChangeChecked(checked, checkboxControl, params) {
  if (checked) {
    if (config.classifiedStepImages.length < 2) {
      alert("Cần ít nhất 2 thời điểm để tính biến động!");
      checkboxControl.setValue(false, false);
      return;
    }

    config.chartChangePanel.clear();
    config.chartChangePanel.style().set("shown", true);

    var data = statsExp.generateChangeStatistics(config.classifiedStepImages);
    config.chartChangePanel.add(
      ui.Chart.table.Table(data, "Biến động diện tích")
    );
  } else {
    config.chartChangePanel.clear();
    config.chartChangePanel.style().set("shown", false);
  }
}

/**
 * Callback khi checkbox "Export diện tích"
 */
function onExportAreaChecked(checked, checkboxControl, params) {
  if (checked) {
    if (config.classifiedStepImages.length === 0) {
      alert("Vui lòng chạy phân loại trước!");
      checkboxControl.setValue(false, false);
      return;
    }

    config.exportAreaPanel.clear();
    config.exportAreaPanel.style().set("shown", true);

    config.classifiedStepImages.forEach(function (item) {
      config.exportAreaPanel.add(ui.Label(item.step));
      var geom = statsExp.exportBuildingGeometry(item.image, item.step);
      config.exportAreaPanel.add(
        statsExp.createGeoJSONLinkRow(geom, "Export_" + item.fileLabel)
      );
      config.exportAreaPanel.add(
        statsExp.createDownloadLinkRow(item.image, "CSV_" + item.fileLabel)
      );
    });
  } else {
    config.exportAreaPanel.clear();
    config.exportAreaPanel.style().set("shown", false);
  }
}

/**
 * Callback khi checkbox "Export biến động"
 */
function onExportChangeChecked(checked, checkboxControl, params) {
  if (checked) {
    if (config.classifiedStepImages.length < 2) {
      alert("Cần ít nhất 2 thời điểm để xuất biến động!");
      checkboxControl.setValue(false, false);
      return;
    }

    config.exportChangePanel.clear();
    config.exportChangePanel.style().set("shown", true);

    for (var i = 0; i < config.classifiedStepImages.length - 1; i++) {
      var step1 = config.classifiedStepImages[i];
      var step2 = config.classifiedStepImages[i + 1];
      var label = step1.step + " → " + step2.step;

      config.exportChangePanel.add(ui.Label(label));
      var changeGeom = statsExp.exportChangeGeometry(
        step1.image,
        step2.image,
        label
      );
      config.exportChangePanel.add(
        statsExp.createGeoJSONLinkRow(changeGeom, "Change_" + label)
      );
    }
  } else {
    config.exportChangePanel.clear();
    config.exportChangePanel.style().set("shown", false);
  }
}

/**
 * Xuất tất cả callback functions
 */
exports.onCompositeChecked = onCompositeChecked;
exports.onConstructionChecked = onConstructionChecked;
exports.onConstructionBuildingChecked = onConstructionBuildingChecked;
exports.onChangeDetectionChecked = onChangeDetectionChecked;
exports.onStatAreaChecked = onStatAreaChecked;
exports.onStatBuildingChecked = onStatBuildingChecked;
exports.onStatChangeChecked = onStatChangeChecked;
exports.onExportAreaChecked = onExportAreaChecked;
exports.onExportChangeChecked = onExportChangeChecked;
