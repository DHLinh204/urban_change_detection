/**
 * HÀM BIẾN ĐỘNG - CHANGE_DETECTION.JS
 * Xử lý phát hiện và phân tích biến động công trình xây dựng
 */

function clearChangeLayers() {
  ChangeDecreaseLayers.forEach(function (l) {
    mapPanel.layers().remove(l);
  });

  ChangeIncreaseLayers.forEach(function (l) {
    mapPanel.layers().remove(l);
  });

  ChangeNoDataLayers.forEach(function (layer) {
    mapPanel.layers().remove(layer);
  });

  ChangeNoDataLayers = [];
  ChangeDecreaseLayers = [];
  ChangeIncreaseLayers = [];
}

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

          mapPanel.layers().add(blackLayer);
          ChangeNoDataLayers.push(blackLayer);
          NoDataForChaneDetect.style().set("shown", true);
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
          return landPaletteDecrease[c.value];
        });

        var classPaletteIncrease = landClasses.map(function (c) {
          return landPaletteIncrease[c.value];
        });

        var decreaseLayer = ui.Map.Layer(
          decreaseMask.updateMask(decreaseMask),
          { min: 0, max: 4, palette: classPaletteDecrease },
          "Thu hẹp (" + step1 + " - " + step2 + ")"
        );

        mapPanel.layers().add(decreaseLayer);
        ChangeDecreaseLayers.push(decreaseLayer);

        buildLegend(
          legendDecreasePanel,
          "Thu hẹp\n[Công trình xây dựng → Lớp phủ bề mặt khác]",
          landClasses,
          landPaletteDecrease
        );

        var increaseLayer = ui.Map.Layer(
          increaseMask.updateMask(increaseMask),
          { min: 0, max: 4, palette: classPaletteIncrease },
          "Mở rộng (" + step1 + " - " + step2 + ")"
        );

        mapPanel.layers().add(increaseLayer);
        ChangeIncreaseLayers.push(increaseLayer);

        buildLegend(
          legendIncreasePanel,
          "Mở rộng\n[Lớp phủ bề mặt khác → Công trình xây dựng]",
          landClasses,
          landPaletteIncrease
        );
      });
    })(classifiedStepImages[i], classifiedStepImages[i + 1]);
  }
}

var legendIncreasePanel = ui.Panel({
  style: {
    position: "bottom-left",
    padding: "8px",
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    width: "200px",
    textAlign: "center",
  },
});

var legendDecreasePanel = ui.Panel({
  style: {
    position: "bottom-left",
    padding: "8px",
    backgroundColor: "white",
    width: "200px",
    textAlign: "center",
  },
});

function buildLegend(panel, title, landClasses, landPalette) {
  panel.clear();
  panel.add(
    ui.Label(title, {
      fontWeight: "bold",
      whiteSpace: "pre",
      textAlign: "center",
      stretch: "horizontal",
    })
  );

  landClasses.forEach(function (c) {
    var color = landPalette[c.value];
    var colorBox = ui.Label("", {
      backgroundColor: "#" + color,
      padding: "8px",
      margin: "4px",
      border: "1px solid black",
    });
    var row = ui.Panel(
      [colorBox, ui.Label(c.name)],
      ui.Panel.Layout.Flow("horizontal")
    );
    panel.add(row);
  });
}
