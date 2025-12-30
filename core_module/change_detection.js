/**
 * HÀM BIẾN ĐỘNG - CHANGE_DETECTION.JS
 * Xử lý phát hiện và phân tích biến động công trình xây dựng
 */

// Load config
var config = require("users/22166045/NCKH_2025:urban_change_detection/core_module/config");
// users/22166045/NCKH_2025:urban_change_detection/core_module/

/**
 * Xóa tất cả layer biến động từ bản đồ
 */
function clearChangeLayers() {
  config.ChangeDecreaseLayers.forEach(function (l) {
    config.mapPanel.layers().remove(l);
  });

  config.ChangeIncreaseLayers.forEach(function (l) {
    config.mapPanel.layers().remove(l);
  });

  config.ChangeNoDataLayers.forEach(function (layer) {
    config.mapPanel.layers().remove(layer);
  });

  config.ChangeNoDataLayers = [];
  config.ChangeDecreaseLayers = [];
  config.ChangeIncreaseLayers = [];
}

/**
 * Thêm layer biến động lên bản đồ (mở rộng/thu hẹp)
 * @param {array} classifiedStepImages - Mảng ảnh phân loại từ các thời điểm
 * @param {array} landClasses - Danh sách các lớp phủ
 * @param {ee.Geometry} geometry - Khu vực quan tâm
 */
function addChangeLayersSequential(
  classifiedStepImages,
  landClasses,
  geometry
) {
  for (var i = 0; i < classifiedStepImages.length - 1; i++) {
    (function (fromInfo, toInfo) {
      var img1 = ee.Image(fromInfo.image);
      var img2 = ee.Image(toInfo.image);

      var step1 = fromInfo.step;
      var step2 = toInfo.step;

      var any1 = img1
        .reduceRegion({
          reducer: ee.Reducer.anyNonZero(),
          geometry: geometry,
          scale: 10,
          maxPixels: 1e13,
        })
        .values()
        .get(0);

      var any2 = img2
        .reduceRegion({
          reducer: ee.Reducer.anyNonZero(),
          geometry: geometry,
          scale: 10,
          maxPixels: 1e13,
        })
        .values()
        .get(0);

      var has1 = ee.Algorithms.If(any1, 1, 0);
      var has2 = ee.Algorithms.If(any2, 1, 0);
      var pairHasData = ee.Number(has1).eq(1).and(ee.Number(has2).eq(1));

      pairHasData.evaluate(function (valid) {
        if (!valid) {
          var black = ee.Image(0).clip(geometry);
          var label = "Thu hẹp - Mở rộng (" + step1 + " - " + step2 + ")";

          var blackLayer = ui.Map.Layer(
            black,
            { min: 0, max: 0, palette: ["black"] },
            label
          );

          config.mapPanel.layers().add(blackLayer);
          config.ChangeNoDataLayers.push(blackLayer);
          config.NoDataForChaneDetect.style().set("shown", true);
          return;
        }

        var builtUpValue = landClasses.filter(function (c) {
          return c.name === "Đất xây dựng";
        })[0].value;

        var decreaseMask = ee.Image(0);
        var increaseMask = ee.Image(0);

        landClasses.forEach(function (fromClass) {
          landClasses.forEach(function (toClass) {
            var mask = img1.eq(fromClass.value).and(img2.eq(toClass.value));

            if (
              fromClass.value === builtUpValue &&
              toClass.value !== builtUpValue
            ) {
              decreaseMask = decreaseMask.where(mask, toClass.value);
            }

            if (
              fromClass.value !== builtUpValue &&
              toClass.value === builtUpValue
            ) {
              increaseMask = increaseMask.where(mask, fromClass.value);
            }
          });
        });

        var classPaletteDecrease = landClasses.map(function (c) {
          return config.landPaletteDecrease[c.value];
        });

        var classPaletteIncrease = landClasses.map(function (c) {
          return config.landPaletteIncrease[c.value];
        });

        var decreaseLayer = ui.Map.Layer(
          decreaseMask.updateMask(decreaseMask),
          { min: 0, max: 4, palette: classPaletteDecrease },
          "Thu hẹp (" + step1 + " - " + step2 + ")"
        );

        config.mapPanel.layers().add(decreaseLayer);
        config.ChangeDecreaseLayers.push(decreaseLayer);

        var increaseLayer = ui.Map.Layer(
          increaseMask.updateMask(increaseMask),
          { min: 0, max: 4, palette: classPaletteIncrease },
          "Mở rộng (" + step1 + " - " + step2 + ")"
        );

        config.mapPanel.layers().add(increaseLayer);
        config.ChangeIncreaseLayers.push(increaseLayer);
      });
    })(classifiedStepImages[i], classifiedStepImages[i + 1]);
  }
}

// Xuất các hàm
exports.clearChangeLayers = clearChangeLayers;
exports.addChangeLayersSequential = addChangeLayersSequential;
