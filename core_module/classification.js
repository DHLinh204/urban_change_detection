/**
 * HÀM PHÂN LOẠI - CLASSIFICATION.JS
 * Xử lý phân loại công trình xây dựng (CART, Random Forest, SVM)
 */

// Load các module phụ thuộc
var imageProc = require("users/22166045/NCKH_2025:urban_change_detection/core_module/image_processing");
var config = require("users/22166045/NCKH_2025:urban_change_detection/core_module/config");

// users/22166045/NCKH_2025:urban_change_detection/core_module/

/**
 * Phân loại lớp phủ bề mặt thành 5 lớp
 * @param {ee.Image} image - Ảnh đầu vào đã có band B2-B12
 * @param {string} algo - Thuật toán phân loại ('CART', 'Random Forest', 'Support Vector Machine')
 * @param {ee.Geometry} phuong - Khu vực phân loại
 * @param {object} params - Tham số thuật toán {rfTrees, bagFraction, svmGamma, svmCost, ndbiThreshold}
 * @returns {ee.Image} - Ảnh phân loại 5 lớp
 */
function classifyLandCover(image, algo, phuong, params) {
  var img = imageProc.addIndices(image);
  var bands = ["NDBI", "NDVI", "NDWI", "BSI"];
  var sample = config.trainingPoints;

  var training = img.select(bands).sampleRegions({
    collection: sample,
    properties: ["class"],
    scale: 10,
  });

  var classifier;

  if (algo === "CART") {
    classifier = ee.Classifier.smileCart(params.ndbiThreshold).train(
      training,
      "class",
      bands
    );
  } else if (algo === "Random Forest") {
    classifier = ee.Classifier.smileRandomForest({
      numberOfTrees: params.rfTrees,
      bagFraction: params.bagFraction,
    }).train(training, "class", bands);
  } else if (algo === "Support Vector Machine") {
    classifier = ee.Classifier.libsvm({
      kernelType: "RBF",
      gamma: params.svmGamma,
      cost: params.svmCost,
    }).train(training, "class", bands);
  } else {
    return image;
  }

  return img
    .select(bands)
    .classify(classifier)
    .clip(phuong)
    .rename("Classification")
    .select([0]);
}

/**
 * Tính ma trận thay đổi giữa hai thời điểm
 * @param {ee.Image} imgOlder - Ảnh phân loại thời điểm cũ
 * @param {ee.Image} imgNewer - Ảnh phân loại thời điểm mới
 * @returns {ee.Image} - Ảnh biến động (-1: thu hẹp, 0: không đổi, 1: mở rộng, 2: khuyết dữ liệu)
 */
function calculateMatrixChange(imgOlder, imgNewer) {
  var nodata = 0;
  var built = 2;

  var t1 = imgOlder.unmask(nodata);
  var t2 = imgNewer.unmask(nodata);

  var change = ee.Image(-99).rename("Change");

  change = change.where(t1.eq(built).and(t2.eq(built)), 0);

  change = change.where(t1.neq(built).and(t1.neq(nodata)).and(t2.eq(built)), 1);

  change = change.where(
    t1.eq(built).and(t2.neq(built)).and(t2.neq(nodata)),
    -1
  );

  change = change.where(t1.eq(nodata).or(t2.eq(nodata)), 2);

  return change.unmask(2).updateMask(change.neq(-99));
}

// Xuất các hàm để các module khác có thể gọi
exports.classifyLandCover = classifyLandCover;
exports.calculateMatrixChange = calculateMatrixChange;
