/**
 * HÀM TIME PICKER - TIME_HANDLER.JS
 * Xử lý các hàm liên quan đến thời gian, thời điểm, tần suất
 */

function getTimeSteps() {
  var range = getDates();
  if (!range) return [];
  var start = range.start;
  var end = range.end;
  var type = timeWidgets.type;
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

function getDates() {
  try {
    var start, end;

    if (timeWidgets.type === "Năm") {
      if (!timeWidgets.sY.getValue() || !timeWidgets.eY.getValue()) return null;
      start = ee.Date.fromYMD(parseInt(timeWidgets.sY.getValue()), 1, 1);
      end = ee.Date.fromYMD(parseInt(timeWidgets.eY.getValue()), 12, 31);
    } else if (timeWidgets.type === "Quý") {
      if (!timeWidgets.qS.getValue() || !timeWidgets.yS.getValue()) return null;
      var sm = (parseInt(timeWidgets.qS.getValue()) - 1) * 3 + 1;
      var em = (parseInt(timeWidgets.qE.getValue()) - 1) * 3 + 3;
      start = ee.Date.fromYMD(parseInt(timeWidgets.yS.getValue()), sm, 1);
      var nextM = em + 1;
      var nextY = parseInt(timeWidgets.yE.getValue());
      if (nextM > 12) {
        nextM = 1;
        nextY++;
      }
      end = ee.Date.fromYMD(nextY, nextM, 1).advance(-1, "day");
    } else if (timeWidgets.type === "Tháng") {
      if (!timeWidgets.mS.getValue() || !timeWidgets.yS.getValue()) return null;
      start = ee.Date.fromYMD(
        parseInt(timeWidgets.yS.getValue()),
        parseInt(timeWidgets.mS.getValue()),
        1
      );
      var nextM = parseInt(timeWidgets.mE.getValue()) + 1;
      var nextY = parseInt(timeWidgets.yE.getValue());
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

function checkGeometryOrShowError() {
  if (!selectedGeometry) {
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
