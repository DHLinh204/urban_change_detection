/**
 * HÀM PHÂN LOẠI - CLASSIFICATION.JS
 * Xử lý phân loại công trình xây dựng (CART, Random Forest, SVM)
 */

function classifyLandCover(image, algo, phuong, params) {
  var img = addIndices(image);
  var bands = ["NDBI", "NDVI", "NDWI", "BSI"];
  var sample = trainingPoints;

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
