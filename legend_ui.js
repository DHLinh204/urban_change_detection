/**
 * HÀM LEGEND VÀ UI SUPPORT - LEGEND_UI.JS
 * Tạo legend, panel hiển thị, hỗ trợ giao diện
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

function addLegendConstruction(mode) {
  if (legendConstructionPanel) mapPanel.remove(legendConstructionPanel);

  legendConstructionPanel = ui.Panel({
    style: {
      position: "bottom-right",
      padding: "8px",
      backgroundColor: "white",
    },
  });

  if (mode === "Building") {
    legendConstructionPanel.add(
      ui.Label("Chú giải\n Phân loại công trình ", {
        fontWeight: "bold",
        whiteSpace: "pre",
        textAlign: "center",
        stretch: "horizontal",
      })
    );
    legendConstructionPanel.add(makeRow("red", "Công trình xây dựng"));
    legendConstructionPanel.add(makeRow("#eeeeee", "Các loại khác"));
    legendConstructionPanel.add(makeRow("black", "Khuyết dữ liệu"));
  } else if (mode === "Full") {
    legendConstructionPanel.add(
      ui.Label("Chú giải\n Phân loại lớp phủ bề mặt ", {
        fontWeight: "bold",
        whiteSpace: "pre",
        textAlign: "center",
        stretch: "horizontal",
      })
    );
    legendConstructionPanel.add(makeRow("green", "Thực vật"));
    legendConstructionPanel.add(makeRow("red", " Công trình xây dựng"));
    legendConstructionPanel.add(makeRow("yellow", "Đất trống"));
    legendConstructionPanel.add(makeRow("blue", "Mặt nước"));
    legendConstructionPanel.add(makeRow("black", "Khuyết dữ liệu"));
  }

  mapPanel.add(legendConstructionPanel);
  return legendConstructionPanel;
}

function addLegendChange() {
  if (legendChangePanel) mapPanel.remove(legendChangePanel);

  legendChangePanel = ui.Panel({
    style: {
      position: "bottom-right",
      padding: "8px",
      backgroundColor: "rgba(255, 255, 255, 0.8)",
    },
  });

  legendChangePanel.add(
    ui.Label("Chú giải\n Biến động công trình xây dựng", {
      fontWeight: "bold",
      whiteSpace: "pre",
      textAlign: "center",
      stretch: "horizontal",
    })
  );

  legendChangePanel.add(makeRow("#fffacd", "Không đổi (0)"));
  legendChangePanel.add(makeRow("blue", "Thu hẹp (-1)"));
  legendChangePanel.add(makeRow("red", "Mở rộng (1)"));
  legendChangePanel.add(makeRow("gray", "Không xác định (2)"));

  mapPanel.add(legendChangePanel);
}
