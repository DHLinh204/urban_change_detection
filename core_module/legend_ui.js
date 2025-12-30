/**
 * HÀM LEGEND VÀ UI SUPPORT - LEGEND_UI.JS
 * Tạo legend, panel hiển thị, hỗ trợ giao diện
 */

// Load config
var config = require("users/22166045/NCKH_2025:urban_change_detection/core_module/config");

// users/22166045/NCKH_2025:urban_change_detection/core_module/

/**
 * Tạo legend cho dữ liệu khuyết (NoData)
 * @param {ui.Map} mapPanel - Bản đồ để add legend vào
 * @returns {ui.Panel} - Panel legend
 */
function createNoDataLegend(mapPanel) {
  var panel = ui.Panel({
    style: {
      position: "bottom-left",
      padding: "8px",
      backgroundColor: "white",
      shown: false,
      textAlign: "center",
    },
  });

  var title = ui.Label({
    value: "Chú giải ảnh",
    style: {
      fontWeight: "bold",
      whiteSpace: "pre",
      textAlign: "center",
      stretch: "horizontal",
    },
  });

  var row = ui.Panel({
    layout: ui.Panel.Layout.Flow("horizontal"),
    style: { margin: "2px 0" },
  });

  var colorBox = ui.Label("", {
    backgroundColor: "black",
    padding: "8px",
    margin: "4px",
    border: "1px solid black",
  });

  var desc = ui.Label("Khuyết dữ liệu");

  row.add(colorBox);
  row.add(desc);

  panel.add(title);
  panel.add(row);

  mapPanel.add(panel);
  return panel;
}

/**
 * Tạo legend cho biến động (khuyết dữ liệu)
 * @param {ui.Map} mapPanel - Bản đồ để add legend vào
 * @returns {ui.Panel} - Panel legend
 */
function createNoDataForChaneDetectLegend(mapPanel) {
  var panel = ui.Panel({
    style: {
      position: "bottom-left",
      padding: "8px",
      backgroundColor: "white",
      shown: false,
      textAlign: "center",
    },
  });

  var title = ui.Label({
    value: "Chú giải biến động",
    style: {
      fontWeight: "bold",
      whiteSpace: "pre",
      textAlign: "center",
      stretch: "horizontal",
    },
  });

  var row = ui.Panel({
    layout: ui.Panel.Layout.Flow("horizontal"),
    style: { margin: "2px 0" },
  });

  var colorBox = ui.Label("", {
    backgroundColor: "black",
    padding: "8px",
    margin: "4px",
    border: "1px solid black",
  });

  var desc = ui.Label("Khuyết dữ liệu");

  row.add(colorBox);
  row.add(desc);

  panel.add(title);
  panel.add(row);

  mapPanel.add(panel);
  return panel;
}

/**
 * Tạo dòng legend (màu + nhãn)
 * @param {string} color - Mã màu hex
 * @param {string} name - Tên label
 * @returns {ui.Panel} - Panel dòng legend
 */
function makeRow(color, name) {
  var box = ui.Label("", {
    backgroundColor: color,
    padding: "8px",
    margin: "4px",
    border: "1px solid black",
  });
  var lbl = ui.Label(name, { margin: "4px" });
  return ui.Panel([box, lbl], ui.Panel.Layout.Flow("horizontal"));
}

/**
 * Thêm legend phân loại lên bản đồ
 * @param {string} mode - 'Building' (2 lớp) hoặc 'Full' (5 lớp)
 */
function addLegendConstruction(mode) {
  if (config.legendConstructionPanel)
    config.mapPanel.remove(config.legendConstructionPanel);

  config.legendConstructionPanel = ui.Panel({
    style: {
      position: "bottom-right",
      padding: "8px",
      backgroundColor: "white",
    },
  });

  if (mode === "Building") {
    config.legendConstructionPanel.add(
      ui.Label("Chú giải\n Phân loại công trình ", {
        fontWeight: "bold",
        whiteSpace: "pre",
        textAlign: "center",
        stretch: "horizontal",
      })
    );
    config.legendConstructionPanel.add(makeRow("red", "Công trình xây dựng"));
    config.legendConstructionPanel.add(makeRow("#eeeeee", "Các loại khác"));
    config.legendConstructionPanel.add(makeRow("black", "Khuyết dữ liệu"));
  } else if (mode === "Full") {
    config.legendConstructionPanel.add(
      ui.Label("Chú giải\n Phân loại lớp phủ bề mặt ", {
        fontWeight: "bold",
        whiteSpace: "pre",
        textAlign: "center",
        stretch: "horizontal",
      })
    );
    config.legendConstructionPanel.add(makeRow("green", "Thực vật"));
    config.legendConstructionPanel.add(makeRow("red", " Công trình xây dựng"));
    config.legendConstructionPanel.add(makeRow("yellow", "Đất trống"));
    config.legendConstructionPanel.add(makeRow("blue", "Mặt nước"));
    config.legendConstructionPanel.add(makeRow("black", "Khuyết dữ liệu"));
  }

  config.mapPanel.add(config.legendConstructionPanel);
}

/**
 * Thêm legend biến động lên bản đồ
 */
function addLegendChange() {
  if (config.legendChangePanel)
    config.mapPanel.remove(config.legendChangePanel);

  config.legendChangePanel = ui.Panel({
    style: {
      position: "bottom-right",
      padding: "8px",
      backgroundColor: "rgba(255, 255, 255, 0.8)",
    },
  });

  config.legendChangePanel.add(
    ui.Label("Chú giải\n Biến động công trình xây dựng", {
      fontWeight: "bold",
      whiteSpace: "pre",
      textAlign: "center",
      stretch: "horizontal",
    })
  );

  config.legendChangePanel.add(makeRow("#fffacd", "Không đổi (0)"));
  config.legendChangePanel.add(makeRow("blue", "Thu hẹp (-1)"));
  config.legendChangePanel.add(makeRow("red", "Mở rộng (1)"));
  config.legendChangePanel.add(makeRow("gray", "Không xác định (2)"));

  config.mapPanel.add(config.legendChangePanel);
}

// Xuất các hàm
exports.createNoDataLegend = createNoDataLegend;
exports.createNoDataForChaneDetectLegend = createNoDataForChaneDetectLegend;
exports.makeRow = makeRow;
exports.addLegendConstruction = addLegendConstruction;
exports.addLegendChange = addLegendChange;
