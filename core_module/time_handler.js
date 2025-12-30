/**
 * HÀM TIME PICKER - TIME_HANDLER.JS
 * Xử lý các hàm liên quan đến thời gian, thời điểm, tần suất
 */

// Load config
var config = require("users/22166045/NCKH_2025:urban_change_detection/core_module/config");

// users/22166045/NCKH_2025:urban_change_detection/core_module/

/**
 * Lấy danh sách các bước thời gian
 * @returns {array} - Mảng các bước thời gian [{start, end, label, fileLabel}, ...]
 */
function getTimeSteps() {
  var range = getDates();
  if (!range) return [];
  var start = range.start;
  var end = range.end;
  var type = config.timeWidgets.type;
  var steps = [];
  var current = start;

  while (current.millis().getInfo() < end.millis().getInfo()) {
    var nextStep;
    var label = "";
    var fileLabel = "";

    if (type === "Tháng") {
      nextStep = current.advance(1, "month");
      var d = new Date(current.millis().getInfo());
      label = "Tháng " + (d.getMonth() + 1) + "/" + d.getFullYear();
      fileLabel = "Thang_" + (d.getMonth() + 1) + "_" + d.getFullYear();
    } else if (type === "Quý") {
      nextStep = current.advance(3, "month");
      var d = new Date(current.millis().getInfo());
      var q = Math.floor(d.getMonth() / 3) + 1;
      label = "Quý " + q + "/" + d.getFullYear();
      fileLabel = "Quy_" + q + "_" + d.getFullYear();
    } else {
      nextStep = current.advance(1, "year");
      var d = new Date(current.millis().getInfo());
      label = "Năm " + d.getFullYear();
      fileLabel = "Nam_" + d.getFullYear();
    }

    var stepEnd =
      nextStep.millis().getInfo() > end.advance(1, "day").millis().getInfo()
        ? end.advance(1, "day")
        : nextStep;
    steps.push({
      start: current,
      end: stepEnd,
      label: label,
      fileLabel: fileLabel,
    });
    current = nextStep;
  }
  return steps;
}

/**
 * Lấy ngày bắt đầu và kết thúc từ UI widgets
 * @returns {object} - {start: ee.Date, end: ee.Date}
 */
function getDates() {
  try {
    var start, end;
    var tw = config.timeWidgets;

    if (tw.type === "Năm") {
      if (!tw.sY.getValue() || !tw.eY.getValue()) return null;
      start = ee.Date.fromYMD(parseInt(tw.sY.getValue()), 1, 1);
      end = ee.Date.fromYMD(parseInt(tw.eY.getValue()), 12, 31);
    } else if (tw.type === "Quý") {
      if (!tw.qS.getValue() || !tw.yS.getValue()) return null;
      var sm = (parseInt(tw.qS.getValue()) - 1) * 3 + 1;
      var em = (parseInt(tw.qE.getValue()) - 1) * 3 + 3;
      start = ee.Date.fromYMD(parseInt(tw.yS.getValue()), sm, 1);
      var nextM = em + 1;
      var nextY = parseInt(tw.yE.getValue());
      if (nextM > 12) {
        nextM = 1;
        nextY++;
      }
      end = ee.Date.fromYMD(nextY, nextM, 1).advance(-1, "day");
    } else if (tw.type === "Tháng") {
      if (!tw.mS.getValue() || !tw.yS.getValue()) return null;
      start = ee.Date.fromYMD(
        parseInt(tw.yS.getValue()),
        parseInt(tw.mS.getValue()),
        1
      );
      var nextM = parseInt(tw.mE.getValue()) + 1;
      var nextY = parseInt(tw.yE.getValue());
      if (nextM > 12) {
        nextM = 1;
        nextY++;
      }
      end = ee.Date.fromYMD(nextY, nextM, 1).advance(-1, "day");
    }
    return { start: start, end: end };
  } catch (e) {
    return null;
  }
}

/**
 * Kiểm tra geometry và ngày hợp lệ
 * @returns {boolean} - true nếu hợp lệ, false nếu không
 */
function checkGeometryOrShowError() {
  if (!config.selectedGeometry) {
    alert("Vui lòng chọn khu vực hoặc vẽ đa giác trước!");
    return false;
  }
  var dates = getDates();
  if (!dates) {
    alert("Vui lòng chọn đầy đủ thông tin thời gian!");
    return false;
  }
  return true;
}

// Xuất các hàm để các module khác có thể gọi
exports.getTimeSteps = getTimeSteps;
exports.getDates = getDates;
exports.checkGeometryOrShowError = checkGeometryOrShowError;
