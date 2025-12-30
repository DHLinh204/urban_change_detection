/**
 * HÀM GIAO DIỆN - UI_COMPONENTS.JS
 * Xây dựng các thành phần giao diện chính (panel, checkbox, select, button)
 */

function createMainPanel() {
  var mainPanel = ui.Panel({
    layout: ui.Panel.Layout.flow("vertical"),
    style: { padding: "10px", width: "420px" },
  });

  mainPanel.add(
    ui.Label("Giám sát biến động công trình xây dựng\n tại TP. Thủ Đức", {
      fontWeight: "bold",
      fontSize: "16px",
      whiteSpace: "pre",
      textAlign: "center",
      stretch: "horizontal",
    })
  );
  mainPanel.add(
    ui.Label("Mã số: CS-SV25-MTTN-01", {
      fontWeight: "bold",
      fontSize: "11px",
      textAlign: "center",
      margin: "5px 0 10px 0",
    })
  );

  return mainPanel;
}

// ========== PHẦN CHỌN KHU VỰC ==========
function createAreaSelectionUI(mainPanel, mapPanel) {
  mainPanel.add(
    ui.Label("1) Chọn khu vực quan tâm", {
      fontWeight: "bold",
      fontSize: "14px",
    })
  );

  var resetAreaButton = ui.Button({
    label: "Làm mới chọn khu vực",
    style: { margin: "4px 0 0 16px" },
    onClick: function () {
      mapPanel.drawingTools().setShown(false);
      selectedGeometry = null;
      mapPanel.layers().reset();
      mapPanel.drawingTools().layers().reset();

      if (legendConstructionPanel) {
        mapPanel.remove(legendConstructionPanel);
        legendConstructionPanel = null;
      }
      if (legendChangePanel) {
        mapPanel.remove(legendChangePanel);
        legendChangePanel = null;
      }

      checkComposite.setValue(false, false);
      checkConstruction.setValue(false, false);
      checkChange.setValue(false, false);

      chartAreaPanel.clear();
      chartAreaPanel.style().set("shown", false);
      chartAreaBuildPanel.clear();
      chartAreaBuildPanel.style().set("shown", false);
      chartChangePanel.clear();
      chartChangePanel.style().set("shown", false);

      exportAreaPanel.clear();
      exportAreaPanel.style().set("shown", false);
      exportChangePanel.clear();
      exportChangePanel.style().set("shown", false);

      horizontalRows.forEach(function (row) {
        mainPanel.remove(row);
      });
      horizontalRows = [];

      statAreaCheckbox.setValue(false, false);
      statChangeCheckbox.setValue(false, false);
      exportAreaCheckbox.setValue(false, false);
      exportChangeCheckbox.setValue(false, false);
    },
  });
  mainPanel.add(resetAreaButton);

  // ===== Chọn phường cũ
  var listPhuongCu = ["Chưa có dữ liệu"];
  try {
    listPhuongCu = table_PhuongCu
      .aggregate_array("Ten1")
      .distinct()
      .sort()
      .getInfo();
  } catch (e) {}

  var selectPhuongCu = ui.Select({
    items: listPhuongCu,
    placeholder: "Chọn phường (trước 1/7/2025)",
    style: { margin: "8px 0 8px 16px", width: "90%" },
    onChange: function (val) {
      selectPhuongMoi.setValue(null);
      if (val) {
        var feat = table_PhuongCu.filter(ee.Filter.eq("Ten1", val)).first();
        selectedGeometry = feat.geometry();
        mapPanel.centerObject(selectedGeometry, 14);
        mapPanel.addLayer(
          selectedGeometry,
          { color: "blue" },
          "Địa giới " + val + " (trước 01/7/2025)"
        );
      }
    },
  });

  // ===== Chọn phường mới
  var listPhuongMoi = ["Chưa có dữ liệu"];
  try {
    listPhuongMoi = table_PhuongMoi
      .aggregate_array("Ten")
      .distinct()
      .sort()
      .getInfo();
  } catch (e) {}

  var selectPhuongMoi = ui.Select({
    items: listPhuongMoi,
    placeholder: "Chọn phường (sau 1/7/2025)",
    style: { margin: "4px 0 8px 16px", width: "90%" },
    onChange: function (val) {
      selectPhuongCu.setValue(null);
      mapPanel.layers().reset();
      if (val) {
        var feat = table_PhuongMoi.filter(ee.Filter.eq("Ten", val)).first();
        selectedGeometry = feat.geometry();
        mapPanel.centerObject(selectedGeometry, 14);
        mapPanel.addLayer(
          selectedGeometry,
          { color: "black" },
          "Địa giới " + val + " (sau 01/7/2025)"
        );
      }
    },
  });

  mainPanel.add(selectPhuongCu);
  mainPanel.add(selectPhuongMoi);
  mainPanel.add(ui.Label("hoặc", { fontSize: "12px", margin: "0 0 0 150px" }));

  // ===== Vẽ đa giác
  var drawingTools = mapPanel.drawingTools();
  var drawnLayer = null;

  var stopDrawingButton = ui.Button({
    label: "Dừng vẽ",
    style: { margin: "8px 0 8px 4px" },
    onClick: function () {
      drawingTools.stop();

      var layers = drawingTools.layers();
      if (layers.length() === 0) return;
      selectedGeometry = layers.get(0).getEeObject();
      drawingTools.layers().reset();

      var fc = ee.FeatureCollection([ee.Feature(selectedGeometry)]);

      if (drawnLayer) {
        mapPanel.layers().remove(drawnLayer);
      }

      drawnLayer = ui.Map.Layer(
        fc,
        {
          color: "red",
          fillColor: "00000000",
          width: 2,
        },
        "Đa giác đã vẽ"
      );

      mapPanel.layers().add(drawnLayer);
      mapPanel.centerObject(selectedGeometry);
    },
  });

  var drawButton = ui.Button({
    label: "Vẽ đa giác",
    style: { margin: "8px 0 8px 16px" },
    onClick: function () {
      mapPanel.layers().reset();
      selectPhuongCu.setValue(null);
      selectPhuongMoi.setValue(null);

      drawingTools.setShape("polygon");
      drawingTools.draw();

      if (legendConstructionPanel) {
        mapPanel.remove(legendConstructionPanel);
        legendConstructionPanel = null;
      }
      if (legendChangePanel) {
        mapPanel.remove(legendChangePanel);
        legendChangePanel = null;
      }
    },
  });

  mainPanel.add(
    ui.Panel(
      [drawButton, stopDrawingButton],
      ui.Panel.Layout.flow("horizontal")
    )
  );

  mainPanel.add(ui.Label("Xem địa giới phường:"));
  mainPanel.add(
    ui.Checkbox({
      label: "Địa giới phường (trước 01/7/2025)",
      style: { margin: "4px 0 0 16px" },
      onChange: function (checked) {
        if (checked) {
          var painted = table_PhuongCu.style({
            color: "orange",
            width: 2,
            fillColor: "00000000",
          });
          wardLayerOld = ui.Map.Layer(
            painted,
            {},
            "Địa giới phường (trước 01/7/2025)"
          );
          mapPanel.layers().add(wardLayerOld);
        } else {
          if (wardLayerOld) mapPanel.layers().remove(wardLayerOld);
        }
      },
    })
  );

  mainPanel.add(
    ui.Checkbox({
      label: "Địa giới phường (sau 01/7/2025)",
      style: { margin: "4px 0 0 16px" },
      onChange: function (checked) {
        if (checked) {
          var painted = table_PhuongMoi.style({
            color: "red",
            width: 2,
            fillColor: "00000000",
          });
          wardLayerNew = ui.Map.Layer(
            painted,
            {},
            "Địa giới phường (sau 01/7/2025)"
          );
          mapPanel.layers().add(wardLayerNew);
        } else {
          if (wardLayerNew) mapPanel.layers().remove(wardLayerNew);
        }
      },
    })
  );
}

// ========== PHẦN CHỌN TẦN SUẤT ==========
function createFrequencyUI(mainPanel) {
  mainPanel.add(
    ui.Label("2) Chọn tần suất, giai đoạn giám sát", {
      fontWeight: "bold",
      fontSize: "14px",
      margin: "10px 0 5px 0",
    })
  );

  var timeSelectPanel = ui.Panel({ style: { margin: "0 0 0 16px" } });
  mainPanel.add(timeSelectPanel);

  var freqPanel = ui.Panel({
    layout: ui.Panel.Layout.flow("horizontal"),
    style: { margin: "0 0 0 16px" },
  });
  var checkMonth = ui.Checkbox("Tháng", false);
  var checkQuarter = ui.Checkbox("Quý", false);
  var checkYear = ui.Checkbox("Năm", true);

  function updateFreq(type) {
    checkMonth.setValue(type === "Tháng");
    checkQuarter.setValue(type === "Quý");
    checkYear.setValue(type === "Năm");
    renderTimeSelectors(type, timeSelectPanel);
  }

  checkMonth.onChange(function (c) {
    if (c) updateFreq("Tháng");
  });
  checkQuarter.onChange(function (c) {
    if (c) updateFreq("Quý");
  });
  checkYear.onChange(function (c) {
    if (c) updateFreq("Năm");
  });

  freqPanel.add(checkMonth).add(checkQuarter).add(checkYear);
  mainPanel.add(freqPanel);
  mainPanel.add(timeSelectPanel);

  renderTimeSelectors("Năm", timeSelectPanel);
}

function renderTimeSelectors(type, timeSelectPanel) {
  timeSelectPanel.clear();
  var years = [];
  for (var i = startYearRange; i <= currentYear; i++) years.push(i.toString());

  if (type === "Năm") {
    var sY = ui.Select({
      items: years,
      placeholder: "Năm đầu",
      style: { width: "90px" },
    });
    var eY = ui.Select({
      items: years,
      placeholder: "Năm cuối",
      style: { width: "90px" },
    });
    timeSelectPanel.add(
      ui.Panel(
        [ui.Label("Giai đoạn:"), sY, ui.Label("-"), eY],
        ui.Panel.Layout.flow("horizontal")
      )
    );
    timeWidgets = { type: "Năm", sY: sY, eY: eY };
  } else if (type === "Quý") {
    var quarters = ["1", "2", "3", "4"];
    var qS = ui.Select({
      items: quarters,
      placeholder: "Quý",
      style: { width: "80px" },
    });
    var yS = ui.Select({
      items: years,
      placeholder: "Năm",
      style: { width: "80px" },
    });
    var qE = ui.Select({
      items: quarters,
      placeholder: "Quý",
      style: { width: "80px" },
    });
    var yE = ui.Select({
      items: years,
      placeholder: "Năm",
      style: { width: "80px" },
    });
    timeSelectPanel.add(ui.Label("Từ Quý/Năm:"));
    timeSelectPanel.add(ui.Panel([qS, yS], ui.Panel.Layout.flow("horizontal")));
    timeSelectPanel.add(ui.Label("Đến Quý/Năm:"));
    timeSelectPanel.add(ui.Panel([qE, yE], ui.Panel.Layout.flow("horizontal")));
    timeWidgets = { type: "Quý", qS: qS, yS: yS, qE: qE, yE: yE };
  } else if (type === "Tháng") {
    var months = [];
    for (var m = 1; m <= 12; m++) months.push(m.toString());
    var mS = ui.Select({
      items: months,
      placeholder: "Tháng",
      style: { width: "80px" },
    });
    var yS = ui.Select({
      items: years,
      placeholder: "Năm",
      style: { width: "80px" },
    });
    var mE = ui.Select({
      items: months,
      placeholder: "Tháng",
      style: { width: "80px" },
    });
    var yE = ui.Select({
      items: years,
      placeholder: "Năm",
      style: { width: "80px" },
    });
    timeSelectPanel.add(ui.Label("Từ Tháng/Năm:"));
    timeSelectPanel.add(ui.Panel([mS, yS], ui.Panel.Layout.flow("horizontal")));
    timeSelectPanel.add(ui.Label("Đến Tháng/Năm:"));
    timeSelectPanel.add(ui.Panel([mE, yE], ui.Panel.Layout.flow("horizontal")));
    timeWidgets = { type: "Tháng", mS: mS, yS: yS, mE: mE, yE: yE };
  }
}

// ========== PHẦN CHỌN ẢNH VỆ TINH ==========
function createSatelliteUI(mainPanel) {
  mainPanel.add(
    ui.Label("3) Chọn ảnh vệ tinh", {
      fontWeight: "bold",
      fontSize: "14px",
      margin: "10px 0 5px 0",
    })
  );

  var chkS2 = ui.Checkbox({
    label: "Sentinel-2 (10m)",
    value: true,
    disabled: true,
    style: { margin: "0 0 0 16px" },
  });

  var chkPlanet = ui.Checkbox({
    label: "PlanetScope (3m)",
    value: false,
    disabled: true,
    style: { margin: "0 0 0 16px" },
  });

  mainPanel.add(chkS2);
  mainPanel.add(chkPlanet);

  return { chkS2: chkS2, chkPlanet: chkPlanet };
}

// ========== PHẦN PHÂN LOẠI ==========
function createClassifierUI(mainPanel) {
  mainPanel.add(
    ui.Label("4) Phân loại công trình xây dựng", {
      fontWeight: "bold",
      fontSize: "14px",
      margin: "10px 0 5px 0",
    })
  );
  mainPanel.add(ui.Label("Chọn thuật toán phân loại:"));

  var cbThreshold = ui.Checkbox({
    label: "CART",
    style: { margin: "0 0 0 16px" },
    value: false,
  });
  var cbRF = ui.Checkbox({
    label: "Random Forest",
    style: { margin: "0 0 0 16px" },
    value: false,
  });
  var cbSVM = ui.Checkbox({
    label: "Support Vector Machine",
    style: { margin: "0 0 0 16px" },
    value: true,
  });

  var all = [cbThreshold, cbRF, cbSVM];

  all.forEach(function (cb) {
    cb.onChange(function (state) {
      if (state) {
        all.forEach(function (other) {
          if (other !== cb) other.setValue(false, false);
        });
        if (group._callback) {
          group._callback(group.getValue());
        }
      }
    });
  });

  var group = {
    threshold: cbThreshold,
    rf: cbRF,
    svm: cbSVM,

    getValue: function () {
      if (cbThreshold.getValue()) return "CART";
      if (cbRF.getValue()) return "Random Forest";
      if (cbSVM.getValue()) return "Support Vector Machine";
      return null;
    },

    onChange: function (callback) {
      group._callback = callback;
    },

    _callback: null,
  };

  mainPanel.add(cbThreshold);
  mainPanel.add(cbRF);
  mainPanel.add(cbSVM);

  return group;
}

// ========== PHẦN THAM SỐ THUẬT TOÁN ==========
function createAlgorithmParamsUI(mainPanel, classifierSelect) {
  var rfTreesSlider = ui.Slider({
    min: 10,
    max: 1000,
    value: 400,
    step: 10,
    style: { margin: "4px 0 0 16px", width: "300px" },
  });
  var bagFractionSlider = ui.Slider({
    min: 0,
    max: 1,
    value: 0.5,
    step: 0.02,
    style: { margin: "4px 0 0 16px", width: "300px" },
  });
  var rfPanel = ui.Panel([
    ui.Label("Số cây"),
    rfTreesSlider,
    ui.Label("Bag Fraction"),
    bagFractionSlider,
  ]);
  rfPanel.style().set("shown", false);

  var svmGammaSlider = ui.Slider({
    min: -1,
    max: 1,
    value: 1,
    step: 0.05,
    style: { margin: "4px 0 0 16px", width: "300px" },
  });
  var svmCostSlider = ui.Slider({
    min: 2,
    max: 1024,
    value: 1024,
    step: 2,
    style: { margin: "4px 0 0 16px", width: "300px" },
  });
  var svmPanel = ui.Panel([
    ui.Label("Gamma"),
    svmGammaSlider,
    ui.Label("Cost"),
    svmCostSlider,
  ]);
  svmPanel.style().set("shown", true);

  var ndbiThresholdSlider = ui.Slider({
    min: 1,
    max: 10,
    value: 5,
    step: 1,
    style: { margin: "4px 0 0 16px", width: "300px" },
  });
  var thresholdPanel = ui.Panel([
    ui.Label("minLeafPopulation"),
    ndbiThresholdSlider,
  ]);
  thresholdPanel.style().set("shown", false);

  mainPanel.add(ui.Label("Tùy chỉnh thông số thuật toán:"));
  mainPanel.add(rfPanel);
  mainPanel.add(svmPanel);
  mainPanel.add(thresholdPanel);

  classifierSelect.onChange(function (selected) {
    rfPanel.style().set("shown", selected === "Random Forest");
    svmPanel.style().set("shown", selected === "Support Vector Machine");
    thresholdPanel.style().set("shown", selected === "CART");
  });

  return {
    rfTrees: rfTreesSlider,
    bagFraction: bagFractionSlider,
    svmGamma: svmGammaSlider,
    svmCost: svmCostSlider,
    ndbiThreshold: ndbiThresholdSlider,
  };
}

// ========== EXPORT ĐỊA CHỈ HÀNG ==========
function disableOtherCheckbox(active, checkA, checkB) {
  if (active === checkA) {
    checkB.setDisabled(true);
  } else if (active === checkB) {
    checkA.setDisabled(true);
  }
}

function enableAllCheckbox(checkA, checkB) {
  checkA.setDisabled(false);
  checkB.setDisabled(false);
}
