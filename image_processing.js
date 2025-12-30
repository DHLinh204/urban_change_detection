/**
 * HÀM XỬ LÝ ẢNH - IMAGE_PROCESSING.JS
 * Xử lý mây, tạo composite, tính chỉ số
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

function maskClouds(img) {
  var clouds = ee.Image(img.get("cloud_mask")).select("probability");
  var isNotCloud = clouds.lt(MAX_CLOUD_PROBABILITY);
  return img
    .updateMask(isNotCloud)
    .divide(10000)
    .copyProperties(img, ["system:time_start"]);
}

function maskEdges(s2_img) {
  return s2_img.updateMask(
    s2_img.select("B8A").mask().updateMask(s2_img.select("B9").mask())
  );
}

function maskCloudsSCL_CloudProb(img, cloudProbCollection) {
  var cloudProbImg = cloudProbCollection
    .filter(ee.Filter.eq("system:index", img.get("system:index")))
    .first();
  var cloudMask = ee.Algorithms.If(
    cloudProbImg,
    ee.Image(cloudProbImg).select("probability").lt(40),
    ee.Image(1)
  );
  var scl = img.select("SCL");
  var sclMask = scl
    .neq(3)
    .and(scl.neq(8))
    .and(scl.neq(9))
    .and(scl.neq(10))
    .and(scl.neq(11));
  return img.updateMask(ee.Image(cloudMask).and(sclMask));
}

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
