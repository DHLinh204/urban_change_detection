/**
 * HÀM XỬ LÝ ẢNH - IMAGE_PROCESSING.JS
 * Xử lý mây, tạo composite, tính chỉ số
 */

// Chức năng: Cung cấp các hàm chuyên dụng để xử lý và che mây cho ảnh Sentinel-2

/**
 * Mask mây cho ảnh Sentinel-2 cũ (Level-1C) dựa trên band QA60
 * @param {ee.Image} image - Ảnh Sentinel-2 Level-1C
 * @returns {ee.Image} - Ảnh đã được mask mây
 */
function maskS2cloudsQA60(image) {
  var qa = image.select("QA60");
  var cloudBitMask = 1 << 10;
  var cirrusBitMask = 1 << 11;

  var mask = qa
    .bitwiseAnd(cloudBitMask)
    .eq(0)
    .and(qa.bitwiseAnd(cirrusBitMask).eq(0));

  return image
    .updateMask(mask)
    .divide(10000)
    .copyProperties(image, ["system:time_start"]);
}

/**
 * Mask mây cho ảnh Sentinel-2 mới (Level-2A) dựa trên S2_CLOUD_PROBABILITY
 * @param {ee.Image} img - Ảnh Sentinel-2 Level-2A
 * @returns {ee.Image} - Ảnh đã được mask mây
 */
function maskClouds(img) {
  var clouds = ee.Image(img.get("cloud_mask")).select("probability");
  var isNotCloud = clouds.lt(40);
  return img
    .updateMask(isNotCloud)
    .divide(10000)
    .copyProperties(img, ["system:time_start"]);
}

/**
 * Mask viền ảnh
 * @param {ee.Image} s2_img - Ảnh Sentinel-2
 * @returns {ee.Image} - Ảnh sau khi mask viền
 */
function maskEdges(s2_img) {
  return s2_img.updateMask(
    s2_img.select("B8A").mask().updateMask(s2_img.select("B9").mask())
  );
}

/**
 * Tạo ảnh tổng hợp (composite) trung vị
 * @param {ee.Date} start - Ngày bắt đầu
 * @param {ee.Date} end - Ngày kết thúc
 * @param {ee.Geometry} geom - Khu vực quan tâm
 * @returns {ee.Image} - Ảnh composite
 */
function createComposite(start, end, geom) {
  var startYear = ee.Date(start).get("year");
  var endYear = ee.Date(end).get("year").getInfo();

  if (endYear < 2017) {
    var s2 = ee
      .ImageCollection("COPERNICUS/S2_HARMONIZED")
      .filterBounds(geom)
      .filterDate(start, end)
      .sort("CLOUDY_PIXEL_PERCENTAGE")
      .limit(100);

    var maskEges = s2.map(maskEdges);
    var masked = maskEges.map(maskS2cloudsQA60);
    print(s2.size(), "Sử dụng QA60 -S2");
    return masked.median().clip(geom);
  } else {
    var s2Sr = ee
      .ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
      .filterBounds(geom)
      .filterDate(start, end)
      .sort("CLOUDY_PIXEL_PERCENTAGE")
      .limit(50);

    var s2Clouds = ee
      .ImageCollection("COPERNICUS/S2_CLOUD_PROBABILITY")
      .filterBounds(geom)
      .filterDate(start, end);

    s2Sr = s2Sr.map(maskEdges);

    var s2SrWithCloudMask = ee.Join.saveFirst("cloud_mask").apply({
      primary: s2Sr,
      secondary: s2Clouds,
      condition: ee.Filter.equals({
        leftField: "system:index",
        rightField: "system:index",
      }),
    });
    var collection = ee
      .ImageCollection(s2SrWithCloudMask)
      .map(maskClouds)
      .map(function (img) {
        return img.clip(geom);
      });
    return collection.median();
  }
}

/**
 * Tạo ảnh composite với xử lý dữ liệu khuyết
 * @param {ee.Date} start - Ngày bắt đầu
 * @param {ee.Date} end - Ngày kết thúc
 * @param {ee.Geometry} geom - Khu vực quan tâm
 * @returns {ee.Image} - Ảnh composite với nodata
 */
function createCompositeWithNoData(start, end, geom) {
  var endYear = ee.Date(end).get("year").getInfo();

  var emptyImg = ee
    .Image([
      ee.Image(0).rename("B2"),
      ee.Image(0).rename("B3"),
      ee.Image(0).rename("B4"),
      ee.Image(0).rename("B8"),
      ee.Image(0).rename("B11"),
      ee.Image(0).rename("B12"),
    ])
    .clip(geom);

  if (endYear < 2017) {
    var s2 = ee
      .ImageCollection("COPERNICUS/S2_HARMONIZED")
      .filterBounds(geom)
      .filterDate(start, end)
      .sort("CLOUDY_PIXEL_PERCENTAGE")
      .limit(100);

    var masked = s2
      .map(maskEdges)
      .map(maskS2cloudsQA60)
      .map(function (img) {
        return img.clip(geom);
      });
    var result = ee.Algorithms.If(
      masked.size().gt(0),
      masked.median(),
      emptyImg
    );
    return ee.Image(result);
  } else {
    var s2Sr = ee
      .ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
      .filterBounds(geom)
      .filterDate(start, end)
      .sort("CLOUDY_PIXEL_PERCENTAGE")
      .limit(50);
    var s2Clouds = ee
      .ImageCollection("COPERNICUS/S2_CLOUD_PROBABILITY")
      .filterBounds(geom)
      .filterDate(start, end);

    s2Sr = s2Sr.map(maskEdges);

    var s2SrWithCloudMask = ee.Join.saveFirst("cloud_mask").apply({
      primary: s2Sr,
      secondary: s2Clouds,
      condition: ee.Filter.equals({
        leftField: "system:index",
        rightField: "system:index",
      }),
    });

    var collection = ee
      .ImageCollection(s2SrWithCloudMask)
      .map(maskClouds)
      .map(function (img) {
        return img.clip(geom);
      });

    var result = ee.Algorithms.If(
      collection.size().gt(0),
      collection.median(),
      emptyImg
    );

    return ee.Image(result);
  }
}

/**
 * Tính các chỉ số spectral (NDBI, NDVI, NDWI, BSI)
 * @param {ee.Image} image - Ảnh đầu vào
 * @returns {ee.Image} - Ảnh với các chỉ số đã tính
 */
function addIndices(image) {
  var ndbi = image.normalizedDifference(["B11", "B8"]).rename("NDBI");
  var ndvi = image.normalizedDifference(["B8", "B4"]).rename("NDVI");
  var ndwi = image.normalizedDifference(["B3", "B8"]).rename("NDWI");
  var bsi = image
    .expression("((B11 + B4) - (B8 + B2)) / ((B11 + B4) + (B8 + B2))", {
      B11: image.select("B11"),
      B4: image.select("B4"),
      B8: image.select("B8"),
      B2: image.select("B2"),
    })
    .rename("BSI");
  return image.addBands([ndbi, ndvi, ndwi, bsi]);
}

// Xuất các hàm để các module khác có thể gọi
exports.maskS2cloudsQA60 = maskS2cloudsQA60;
exports.maskClouds = maskClouds;
exports.maskEdges = maskEdges;
exports.createComposite = createComposite;
exports.createCompositeWithNoData = createCompositeWithNoData;
exports.addIndices = addIndices;
