/**
 * ỨNG DỤNG GIÁM SÁT BIẾN ĐỘNG CÔNG TRÌNH XÂY DỰNG TP. THỦ ĐỨC
 * Cấu trúc code: Dựa trên mẫu Giám sát đường bờ
 * Yêu cầu nghiệp vụ: Giao diện GEE_v2 & Chart & Export GeoJSON
 * Cập nhật: Phương pháp lọc mây Sentinel-2 Cloud Probability (S2_CLOUD_PROBABILITY)
 */

// ==============================================================
// 1. KHAI BÁO BIẾN & CẤU HÌNH
// ==============================================================

var mapPanel = ui.Map();
mapPanel.drawingTools().setShown(false);
mapPanel.setControlVisibility({
  drawingToolsControl: false,
  fullscreenControl: false,
  layerList: true 
});

var currentDate = ee.Date(Date.now());
var currentYear = currentDate.get('year').getInfo();
var startYearRange = 2017; 

var geometry = null;
var selectedGeometry = null;

var wardLayerOld = null;
var wardLayerNew = null;
var compositeLayers = []; 
var constructionLayers = []; 
var changeLayers = []; 

var legendConstructionPanel = null; 
var legendChangePanel = null;       

// Panel riêng cho từng Chart (Mục 7)
var chartAreaPanel = ui.Panel({style: {margin: '0 0 10px 32px', shown: false}}); 
var chartAreaBuildPanel = ui.Panel({style: {margin: '0 0 10px 32px', shown: false}}); 
var chartChangePanel = ui.Panel({style: {margin: '0 0 10px 32px', shown: false}});

// Panel riêng cho Export Links (Mục 8)
var exportAreaPanel = ui.Panel({style: {margin: '0 0 10px 32px', shown: false}});
var exportChangePanel = ui.Panel({style: {margin: '0 0 10px 32px', shown: false}});

// Biến quản lý link download (chung)
var horizontalRows = []; 

var MAX_CLOUD_PROBABILITY = 40; // Ngưỡng xác suất mây tối đa

var table_PhuongCu = ee.FeatureCollection("projects/ee-20166024/assets/DiaGioiPhuong_TPThuDuc");
var table_PhuongMoi = ee.FeatureCollection("projects/ee-codeforrs/assets/RanhGioiSauSapNhap");

var mainPanel = ui.Panel({
  layout: ui.Panel.Layout.flow('vertical'),
  style: { padding: '10px', width: '420px' } 
});

// ==============================================================
// 2. CÁC HÀM XỬ LÝ (CORE ENGINE)
// ==============================================================
// Xử lý mây trước 2019
// Mask QA60 Sentinel-2 (TOA)
function maskS2cloudsQA60(image) {
  var qa = image.select('QA60');
  var cloudBitMask = 1 << 10;
  var cirrusBitMask = 1 << 11;

  var mask = qa.bitwiseAnd(cloudBitMask).eq(0)
                .and(qa.bitwiseAnd(cirrusBitMask).eq(0));

  return image.updateMask(mask)
              .divide(10000)              
              .copyProperties(image, ["system:time_start"]);
}


// --- CẬP NHẬT: Hàm mask mây mới dựa trên S2_CLOUD_PROBABILITY ---
function maskClouds(img) {
  var clouds = ee.Image(img.get('cloud_mask')).select('probability');
  var isNotCloud = clouds.lt(MAX_CLOUD_PROBABILITY);
  return img.updateMask(isNotCloud).divide(10000).copyProperties(img, ["system:time_start"]);
}

// Hàm xử lý nhiễu viền ảnh (Mask Edges)
function maskEdges(s2_img) {
  return s2_img.updateMask(
      s2_img.select('B8A').mask().updateMask(s2_img.select('B9').mask()));
}



// --- CẬP NHẬT: Hàm tạo ảnh trung vị (Composite) sử dụng Join ---

function maskCloudsSCL_CloudProb(img, cloudProbCollection) {
  var cloudProbImg = cloudProbCollection
    .filter(ee.Filter.eq('system:index', img.get('system:index')))
    .first();
  var cloudMask = ee.Algorithms.If(
    cloudProbImg,
    ee.Image(cloudProbImg).select('probability').lt(40),
    ee.Image(1)
  );
  var scl = img.select('SCL');
  var sclMask = (scl.neq(3)).and(scl.neq(8)).and(scl.neq(9))
                   .and(scl.neq(10)).and(scl.neq(11));
  return img.updateMask(ee.Image(cloudMask).and(sclMask));
}

function createComposite(start, end, geom) {
  var startYear = ee.Date(start).get('year');
  var endYear   = ee.Date(end).get('year').getInfo();
  print(endYear)
  if (endYear < 2017) {
    var s2 = ee.ImageCollection("COPERNICUS/S2_HARMONIZED")
      .filterBounds(geom)
      .filterDate(start, end)
      .sort('CLOUDY_PIXEL_PERCENTAGE')
      .limit(100);
      // .select([
      //   'B1','B2','B3','B4','B5','B6','B7','B8',
      //   'B8A','B9','B11','B12','QA60']);
      
    var maskEges = s2.map(maskEdges);
    var masked = maskEges.map(maskS2cloudsQA60);
    print(s2.size(),'Sử dụng QA60 -S2')
    return masked.median().clip(geom);
    
  }
  else{
      var s2Sr = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
      .filterBounds(geom)
      .filterDate(start, end)
      .sort('CLOUDY_PIXEL_PERCENTAGE')
      .limit(50);
  
      print(s2Sr.size(),'Sử dụng Cloud_mask');
      
      var s2Clouds = ee.ImageCollection('COPERNICUS/S2_CLOUD_PROBABILITY')
          .filterBounds(geom)
          .filterDate(start, end);
      
      s2Sr = s2Sr.map(maskEdges);
      
      var s2SrWithCloudMask = ee.Join.saveFirst('cloud_mask').apply({
        primary: s2Sr,
        secondary: s2Clouds,
        condition: ee.Filter.equals({
          leftField: 'system:index',
          rightField: 'system:index'
        })
      });
    var collection = ee.ImageCollection(s2SrWithCloudMask)
                      .map(maskClouds)
                      .map(function(img){ return img.clip(geom) });
    return collection.median();
  }
}


function createCompositeWithNoData(start, end, geom) {
  var endYear = ee.Date(end).get('year').getInfo();
  
  print('Năm kết thúc:', endYear -1 );
  var emptyImg = ee.Image([
    ee.Image(0).rename('B2'),
    ee.Image(0).rename('B3'),
    ee.Image(0).rename('B4'),
    ee.Image(0).rename('B8'),
    ee.Image(0).rename('B11'),
    ee.Image(0).rename('B12')
  ]).clip(geom);
  
  if (endYear < 2017) {
    var s2 = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
        .filterBounds(geom)
        .filterDate(start, end)
        .sort('CLOUDY_PIXEL_PERCENTAGE')
        .limit(100);
    print(s2.size(), 'Sử dụng S2');
    
    var masked = s2
        .map(maskEdges)
        .map(maskS2cloudsQA60)
        .map(function(img){ return img.clip(geom); });
    var result = ee.Algorithms.If(
        masked.size().gt(0),
        masked.median(),
        emptyImg
    );
    return ee.Image(result);
  }
  else {
    var s2Sr = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
        .filterBounds(geom)
        .filterDate(start, end)
        .sort('CLOUDY_PIXEL_PERCENTAGE')
        .limit(50);
    print(s2Sr.size(),'Sử dụng S2_SR');
    var s2Clouds = ee.ImageCollection('COPERNICUS/S2_CLOUD_PROBABILITY')
        .filterBounds(geom)
        .filterDate(start, end);

    s2Sr = s2Sr.map(maskEdges);

    var s2SrWithCloudMask = ee.Join.saveFirst('cloud_mask').apply({
      primary: s2Sr,
      secondary: s2Clouds,
      condition: ee.Filter.equals({
        leftField:  'system:index',
        rightField: 'system:index'
      })
    });

    var collection = ee.ImageCollection(s2SrWithCloudMask)
        .map(maskClouds)
        .map(function(img){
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
  var ndbi = image.normalizedDifference(['B11', 'B8']).rename('NDBI');
  var ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI');
  var ndwi = image.normalizedDifference(['B3', 'B8']).rename('NDWI');
  var bsi = image.expression(
    '((B11 + B4) - (B8 + B2)) / ((B11 + B4) + (B8 + B2))', {
      'B11': image.select('B11'),
      'B4': image.select('B4'),
      'B8': image.select('B8'),
      'B2': image.select('B2')
    }
  ).rename('BSI');
  return image.addBands([ndbi, ndvi, ndwi, bsi]);
}



function classifyLandCover(image, algo, phuong, params) {
  var img = addIndices(image);
  var bands = ['NDBI', 'NDVI', 'NDWI', 'BSI'];
  // var sample = ee.FeatureCollection('projects/ee-codeforrs/assets/ThuDucTraining/TrainingMerged');
  var sample = ee.FeatureCollection('projects/ee-codeforrs/assets/ThuDuc_TrainingPoints');
  var training = img.select(bands).sampleRegions({
    collection: sample,
    properties: ['class'],
    scale: 10
  });
  var classifier;
  if (algo === 'CART') {
  classifier = ee.Classifier.smileCart(params.ndbiThreshold)
    .train(training, 'class', bands);

} else if (algo === 'Random Forest') {
  classifier = ee.Classifier.smileRandomForest({
    numberOfTrees: params.rfTrees,
    bagFraction: params.bagFraction
  }).train(training, 'class', bands);

} else if (algo === 'Support Vector Machine') {
  classifier = ee.Classifier.libsvm({
    kernelType: 'RBF',
    gamma: params.svmGamma,
    cost: params.svmCost
  }).train(training, 'class', bands);

} else {
  return image;
}

  return img.select(bands)
            .classify(classifier)

            .clip(phuong)
            .rename('Classification')
            .select([0]);
}

function calculateMatrixChange(imgOlder, imgNewer) {
  var nodata = 0;   // 0
  var built = 2; // 2

  var t1 = imgOlder.unmask(nodata);
  var t2 = imgNewer.unmask(nodata);

  var change = ee.Image(-99).rename('Change');


  change = change.where(t1.eq(built).and(t2.eq(built)), 0);

  change = change.where(
    t1.neq(built)
    .and(t1.neq(nodata))
    .and(t2.eq(built)),
    1
  );
  change = change.where(
    t1.eq(built)
    .and(t2.neq(built))
    .and(t2.neq(nodata)),
    -1
  );
  change = change.where(
    t1.eq(nodata)
    .or(t2.eq(nodata)),
    2);
    
  return change.unmask(2).updateMask(change.neq(-99));
}


function checkGeometryOrShowError() {
  if (!selectedGeometry) {
    alert('Vui lòng chọn khu vực hoặc vẽ đa giác trước!');
    return false;
  }
  var dates = getDates();
  if (!dates) {
    alert('Vui lòng chọn đầy đủ thông tin thời gian!');
    return false;
  }
  return true;
}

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
    
    if (type === 'Tháng') {
      nextStep = current.advance(1, 'month');
      var d = new Date(current.millis().getInfo());
      label = "Tháng " + (d.getMonth() + 1) + "/" + d.getFullYear();
      fileLabel = "Thang_" + (d.getMonth() + 1) + "_" + d.getFullYear();
    } else if (type === 'Quý') {
      nextStep = current.advance(3, 'month');
      var d = new Date(current.millis().getInfo());
      var q = Math.floor(d.getMonth() / 3) + 1;
      label = "Quý " + q + "/" + d.getFullYear();
      fileLabel = "Quy_" + q + "_" + d.getFullYear();
    } else { 
      nextStep = current.advance(1, 'year');
      var d = new Date(current.millis().getInfo());
      label = "Năm " + d.getFullYear();
      fileLabel = "Nam_" + d.getFullYear();
    }
    var stepEnd = nextStep.millis().getInfo() > end.advance(1, 'day').millis().getInfo() ? end.advance(1, 'day') : nextStep;
    steps.push({ start: current, end: stepEnd, label: label, fileLabel: fileLabel });
    current = nextStep;
  }
  return steps;
}

// ==============================================================
// 3. XÂY DỰNG GIAO DIỆN (UI)
// ==============================================================

mainPanel.add(ui.Label('Giám sát biến động công trình xây dựng\n tại TP. Thủ Đức', 
  {fontWeight: 'bold',
  fontSize: '16px',
  whiteSpace: 'pre',
  textAlign: 'center',
  stretch: 'horizontal'}));
mainPanel.add(ui.Label('Mã số: CS-SV25-MTTN-01', 
  { fontWeight: 'bold', fontSize: '11px', textAlign: 'center', margin:'5px 0 10px 0'}));
  




// --- MỤC 1: CHỌN KHU VỰC ---
mainPanel.add(ui.Label('1) Chọn khu vực quan tâm', { fontWeight: 'bold', fontSize: '14px' }));

var resetAreaButton = ui.Button({
  label: 'Làm mới chọn khu vực',
  style: { margin: '4px 0 0 16px' },
  onClick: function() {
    mapPanel.drawingTools().setShown(false);
    selectedGeometry = null;
    drawingTools.stop();
    selectPhuongCu.setValue(null);
    selectPhuongMoi.setValue(null);
    mapPanel.layers().reset();
    drawingTools.layers().reset();
    
    if(legendConstructionPanel) { mapPanel.remove(legendConstructionPanel); legendConstructionPanel = null; }
    if(legendChangePanel) { mapPanel.remove(legendChangePanel); legendChangePanel = null; }
    
    checkComposite.setValue(false, false);
    checkConstruction.setValue(false, false);
    checkChange.setValue(false, false);
    
    // Reset Chart Panels
    chartAreaPanel.clear(); chartAreaPanel.style().set('shown', false);
    chartAreaBuildPanel.clear(); chartAreaBuildPanel.style().set('shown', false);
    chartChangePanel.clear(); chartChangePanel.style().set('shown', false);
    
    // Reset Export Panels
    exportAreaPanel.clear(); exportAreaPanel.style().set('shown', false);
    exportChangePanel.clear(); exportChangePanel.style().set('shown', false);
    
    horizontalRows.forEach(function(row) { mainPanel.remove(row); });
    horizontalRows = [];
    statAreaCheckbox.setValue(false, false);
    statChangeCheckbox.setValue(false, false);
    
    // Reset Export Checkboxes
    exportAreaCheckbox.setValue(false, false);
    exportChangeCheckbox.setValue(false, false);
  }
});
mainPanel.add(resetAreaButton);

var listPhuongCu = ['Chưa có dữ liệu'];
try { listPhuongCu = table_PhuongCu.aggregate_array('Ten1').distinct().sort().getInfo(); } catch(e){}

var selectPhuongCu = ui.Select({
  items: listPhuongCu,
  placeholder: 'Chọn phường (trước 1/7/2025)',
  style: { margin: '8px 0 8px 16px', width: '90%' },
  onChange: function(val) {
    selectPhuongMoi.setValue(null);
    if(val) {
      var feat = table_PhuongCu.filter(ee.Filter.eq('Ten1', val)).first();
      selectedGeometry = feat.geometry();
      mapPanel.centerObject(selectedGeometry, 14);
      mapPanel.addLayer(selectedGeometry, {color: 'blue'}, 'Địa giới ' + val + ' (trước 01/7/2025)');
    }
  }
});

var listPhuongMoi = ['Chưa có dữ liệu'];
try { listPhuongMoi = table_PhuongMoi.aggregate_array('Ten').distinct().sort().getInfo(); } catch(e){}

var selectPhuongMoi = ui.Select({
  items: listPhuongMoi,
  placeholder: 'Chọn phường (sau 1/7/2025)',
  style: { margin: '4px 0 8px 16px', width: '90%' },
  onChange: function(val) {
    selectPhuongCu.setValue(null);
    mapPanel.layers().reset();
    if(val) {
      var feat = table_PhuongMoi.filter(ee.Filter.eq('Ten', val)).first();
      selectedGeometry = feat.geometry();
      mapPanel.centerObject(selectedGeometry, 14);
      mapPanel.addLayer(selectedGeometry, {color: 'black'}, 'Địa giới ' + val + ' (sau 01/7/2025)');
    }
  }
});

mainPanel.add(selectPhuongCu);
mainPanel.add(selectPhuongMoi);
mainPanel.add(ui.Label('hoặc', { fontSize: '12px', margin: '0 0 0 150px'}));

var drawingTools = mapPanel.drawingTools();
var drawnLayer = null;
var drawnLayerCheckbox = null;
var stopDrawingButton = ui.Button({
  label: 'Dừng vẽ',
  style: { margin: '8px 0 8px 4px' },
  onClick: function() {
    drawingTools.stop();

    var layers = drawingTools.layers();
    if (layers.length() === 0) return;
    selectedGeometry = layers.get(0).getEeObject();
    drawingTools.layers().reset();
    var fc = ee.FeatureCollection([
      ee.Feature(selectedGeometry)
    ]);
    if (drawnLayer) {
      mapPanel.layers().remove(drawnLayer);
    }
    drawnLayer = ui.Map.Layer(fc, {
      color: 'red',
      fillColor: '00000000',
      width: 2
    }, 'Đa giác đã vẽ');

    mapPanel.layers().add(drawnLayer);
    mapPanel.centerObject(selectedGeometry);
  }
});
var drawButton = ui.Button({
  label: 'Vẽ đa giác',
  style: { margin: '8px 0 8px 16px' },
  onClick: function() {
    mapPanel.layers().reset();
    selectPhuongCu.setValue(null);
    selectPhuongMoi.setValue(null);

    drawingTools.setShape('polygon');
    drawingTools.draw();

    if (legendConstructionPanel) {
      mapPanel.remove(legendConstructionPanel);
      legendConstructionPanel = null;
    }
    if (legendChangePanel) {
      mapPanel.remove(legendChangePanel);
      legendChangePanel = null;
    }
  }
});

mainPanel.add(ui.Panel([drawButton, stopDrawingButton], ui.Panel.Layout.flow('horizontal')));

mainPanel.add(ui.Label('Xem địa giới phường:'));
mainPanel.add(ui.Checkbox({
  label: 'Địa giới phường (trước 01/7/2025)',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (checked) {
       var painted = table_PhuongCu.style({color: 'orange', width: 2, fillColor: '00000000'});
       wardLayerOld = ui.Map.Layer(painted, {}, 'Địa giới phường (trước 01/7/2025)');
       mapPanel.layers().add(wardLayerOld);
    } else {
       if (wardLayerOld) mapPanel.layers().remove(wardLayerOld);
    }
  }
}));

mainPanel.add(ui.Checkbox({
  label: 'Địa giới phường (sau 01/7/2025)',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (checked) {
       var painted = table_PhuongMoi.style({color: 'red', width: 2, fillColor: '00000000'});
       wardLayerNew = ui.Map.Layer(painted, {}, 'Địa giới phường (sau 01/7/2025');
       mapPanel.layers().add(wardLayerNew);
    } else {
       if (wardLayerNew) mapPanel.layers().remove(wardLayerNew);
    }
  }
}));

// Chọn ảnh vệ tinh

var chkS2 = ui.Checkbox({
  label: 'Sentinel-2 (10m)',
  value: true,
  disabled: true,
  style: {margin: '0 0 0 16px'}
});

var chkPlanet = ui.Checkbox({
  label: 'PlanetScope (3m)',
  value: false,
  disabled: true,
  style: {margin: '0 0 0 16px'}
});

// --- MỤC 2 & 3: TẦN SUẤT ---
mainPanel.add(ui.Label('2) Chọn tần suất, giai đoạn giám sát', { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));

var freqPanel = ui.Panel({layout: ui.Panel.Layout.flow('horizontal'), style: {margin: '0 0 0 16px'}});
var checkMonth = ui.Checkbox('Tháng', false);
var checkQuarter = ui.Checkbox('Quý', false);
var checkYear = ui.Checkbox('Năm', true); 
function updateFreq(type) {
  checkMonth.setValue(type === 'Tháng');
  checkQuarter.setValue(type === 'Quý');
  checkYear.setValue(type === 'Năm');
  renderTimeSelectors(type);
}
checkMonth.onChange(function(c){ if(c) updateFreq('Tháng') });
checkQuarter.onChange(function(c){ if(c) updateFreq('Quý') });
checkYear.onChange(function(c){ if(c) updateFreq('Năm') });
freqPanel.add(checkMonth).add(checkQuarter).add(checkYear);
mainPanel.add(freqPanel);

var timeSelectPanel = ui.Panel({style: {margin: '0 0 0 16px'}});
mainPanel.add(timeSelectPanel);
var timeWidgets = {}; 

function renderTimeSelectors(type) {
  timeSelectPanel.clear();
  var years = [];
  for (var i = startYearRange; i <= currentYear; i++) years.push(i.toString());
  
  if (type === 'Năm') {
    chkPlanet.setDisabled(false); 
    chkPlanet.style().set('shown', true);
    // chkPlanet.setDisabled(false);
    var sY = ui.Select({items: years, placeholder: 'Năm đầu', style: {width: '90px'}});
    var eY = ui.Select({items: years, placeholder: 'Năm cuối', style: {width: '90px'}});
    timeSelectPanel.add(ui.Panel([ui.Label('Giai đoạn:'), sY, ui.Label('-'), eY], ui.Panel.Layout.flow('horizontal')));
    timeWidgets = {type: 'Năm', sY: sY, eY: eY};
  } 
  else if (type === 'Quý') {
    chkPlanet.setValue(false);      
    chkPlanet.setDisabled(true);    
    chkPlanet.style().set('shown', false);  
    var quarters = ['1','2','3','4'];
    var qS = ui.Select({items: quarters, placeholder: 'Quý', style: {width: '80px'}});
    var yS = ui.Select({items: years, placeholder: 'Năm', style: {width: '80px'}});
    var qE = ui.Select({items: quarters, placeholder: 'Quý', style: {width: '80px'}});
    var yE = ui.Select({items: years, placeholder: 'Năm', style: {width: '80px'}});
    timeSelectPanel.add(ui.Label('Từ Quý/Năm:'));
    timeSelectPanel.add(ui.Panel([qS, yS], ui.Panel.Layout.flow('horizontal')));
    timeSelectPanel.add(ui.Label('Đến Quý/Năm:'));
    timeSelectPanel.add(ui.Panel([qE, yE], ui.Panel.Layout.flow('horizontal')));
    timeWidgets = {type: 'Quý', qS: qS, yS: yS, qE: qE, yE: yE};
  }
  else if (type === 'Tháng') {
    chkPlanet.setValue(false);     
    chkPlanet.setDisabled(true);  
    chkPlanet.style().set('shown', false); 
    var months = []; for(var m=1; m<=12; m++) months.push(m.toString());
    var mS = ui.Select({items: months, placeholder: 'Tháng', style: {width: '80px'}});
    var yS = ui.Select({items: years, placeholder: 'Năm', style: {width: '80px'}});
    var mE = ui.Select({items: months, placeholder: 'Tháng', style: {width: '80px'}});
    var yE = ui.Select({items: years, placeholder: 'Năm', style: {width: '80px'}});
    timeSelectPanel.add(ui.Label('Từ Tháng/Năm:'));
    timeSelectPanel.add(ui.Panel([mS, yS], ui.Panel.Layout.flow('horizontal')));
    timeSelectPanel.add(ui.Label('Đến Tháng/Năm:'));
    timeSelectPanel.add(ui.Panel([mE, yE], ui.Panel.Layout.flow('horizontal')));
    timeWidgets = {type: 'Tháng', mS: mS, yS: yS, mE: mE, yE: yE};
  }
}
renderTimeSelectors('Năm');

function getDates() {
  try {
    var start, end;
    if (timeWidgets.type === 'Năm') {
      if(!timeWidgets.sY.getValue() || !timeWidgets.eY.getValue()) return null;
      start = ee.Date.fromYMD(parseInt(timeWidgets.sY.getValue()), 1, 1);
      end = ee.Date.fromYMD(parseInt(timeWidgets.eY.getValue()), 12, 31);
    } 
    else if (timeWidgets.type === 'Quý') {
      if(!timeWidgets.qS.getValue() || !timeWidgets.yS.getValue()) return null;
      var sm = (parseInt(timeWidgets.qS.getValue()) - 1) * 3 + 1;
      var em = (parseInt(timeWidgets.qE.getValue()) - 1) * 3 + 3;
      start = ee.Date.fromYMD(parseInt(timeWidgets.yS.getValue()), sm, 1);
      var nextM = em + 1; var nextY = parseInt(timeWidgets.yE.getValue());
      if(nextM>12){nextM=1; nextY++}
      end = ee.Date.fromYMD(nextY, nextM, 1).advance(-1, 'day');
    }
    else if (timeWidgets.type === 'Tháng') {
      if(!timeWidgets.mS.getValue() || !timeWidgets.yS.getValue()) return null;
      start = ee.Date.fromYMD(parseInt(timeWidgets.yS.getValue()), parseInt(timeWidgets.mS.getValue()), 1);
      var nextM = parseInt(timeWidgets.mE.getValue()) + 1; var nextY = parseInt(timeWidgets.yE.getValue());
      if(nextM>12){nextM=1; nextY++}
      end = ee.Date.fromYMD(nextY, nextM, 1).advance(-1, 'day');
    }
    return {start: start, end: end};
  } catch(e) { return null; }
}

// --- MỤC 4: CHỌN ẢNH VỆ TINH ---
mainPanel.add(ui.Label('3) Chọn ảnh vệ tinh', { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));
mainPanel.add(chkS2);
mainPanel.add(chkPlanet);

mainPanel.add(ui.Label('Xem ảnh vệ tinh:'));
//mainPanel.add(ui.Label('5) Xem ảnh vệ tinh', { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));
var noDataLegend = createNoDataLegend(mapPanel);

var checkComposite = ui.Checkbox({
  label: 'Ảnh tổng hợp (màu thật)',
  style: { margin: '4px 0 0 16px' },
  onChange: 
  function(checked) {
    if (!checkGeometryOrShowError())
    { checkComposite.setValue(false, false);
    return; }
    
    if (checked) {
      var timeSteps = getTimeSteps();
      timeSteps.forEach(function(step) {
        // var img = createComposite(step.start, step.end, selectedGeometry);
        var img = createCompositeWithNoData(step.start, step.end, selectedGeometry);
        var layer = ui.Map.Layer(img, {bands: ['B4', 'B3', 'B2'], min: 0, max: 0.3}, 'Ảnh ' + chkS2.getLabel() +' '+ step.label);
        mapPanel.layers().add(layer);
        compositeLayers.push(layer);
        noDataLegend.style().set('shown', true);
      });
    } 
    else{
      compositeLayers.forEach(function(layer) { mapPanel.layers().remove(layer); });
      compositeLayers = [];
      noDataLegend.style().set('shown', false);
      
    }
  }
});
mainPanel.add(checkComposite);
function createNoDataLegend(mapPanel) {

  var panel = ui.Panel({
    style: {
      position: 'bottom-left',
      padding: '8px',
      backgroundColor:"white",
      shown: false,
      textAlign: 'center'
    }
  });

  var title = ui.Label({
    value: 'Chú giải ảnh',
    style: { fontWeight: 'bold',
    whiteSpace: 'pre',
    textAlign: 'center',
    stretch: 'horizontal'}
  });

  var row = ui.Panel({
    layout: ui.Panel.Layout.Flow('horizontal'),
    style: { margin: '2px 0' }
  });

  var colorBox = ui.Label('', {
    backgroundColor: 'black',
    padding: '8px',
    margin: '4px',
    border: '1px solid black'
  });

  var desc = ui.Label('Khuyết dữ liệu');

  row.add(colorBox);
  row.add(desc);

  panel.add(title);
  panel.add(row);

  mapPanel.add(panel);

  return panel; 
}


var NoDataForChaneDetect = createNoDataForChaneDetectLegend(mapPanel)
function createNoDataForChaneDetectLegend(mapPanel) {

  var panel = ui.Panel({
    style: {
      position: 'bottom-left',
      padding: '8px',
      backgroundColor:"white",
      shown: false,
      textAlign: 'center'
    }
  });

  var title = ui.Label({
    value: 'Chú giải biến động',
    style: { fontWeight: 'bold',
    whiteSpace: 'pre',
    textAlign: 'center',
    stretch: 'horizontal'}
  });

  var row = ui.Panel({
    layout: ui.Panel.Layout.Flow('horizontal'),
    style: { margin: '2px 0' }
  });

  var colorBox = ui.Label('', {
    backgroundColor: 'black',
    padding: '8px',
    margin: '4px',
    border: '1px solid black'
  });

  var desc = ui.Label('Khuyết dữ liệu');

  row.add(colorBox);
  row.add(desc);

  panel.add(title);
  panel.add(row);

  mapPanel.add(panel);

  return panel; 
}

// --- MỤC 6: ĐIỀU CHỈNH THÔNG SỐ VÀ THUẬT TOÁN---
mainPanel.add(ui.Label('4) Phân loại công trình xây dựng', { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));
mainPanel.add(ui.Label('Chọn thuật toán phân loại:'));


// Chọn thuật toán
// var  = ui.Select({
//   items: ['algo', 'Random Rorest', 'Support Vector Machine'],
//   value: 'Support Vector Machine',
//   style:{ margin: '8px 0 8px 16px', width: '90%' },
// });
// mainPanel.add(ui.Label('Chọn thuật toán phân loại:'));
// mainPanel.add(classifierSelect);


// Checkbox
function createClassifierCheckboxGroup() {
  var cbThreshold = ui.Checkbox({label: 'CART', style: {margin: '0 0 0 16px'}, value:false});
  var cbRF = ui.Checkbox({label: 'Random Forest', style: {margin: '0 0 0 16px'}, value: false});
  var cbSVM = ui.Checkbox({label: 'Support Vector Machine', style: {margin: '0 0 0 16px'}, value: true});

  var all = [cbThreshold, cbRF, cbSVM];

  all.forEach(function(cb) {
    cb.onChange(function(state) {
      if (state) {
        all.forEach(function(other) {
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

    getValue: function() {
      if (cbThreshold.getValue()) return 'CART';
      if (cbRF.getValue()) return 'Random Forest';
      if (cbSVM.getValue()) return 'Support Vector Machine';
      return null;
    },
    onChange: function(callback) {
      group._callback = callback;
    },

    _callback: null
  };

  return group;
}

var classifierSelect = createClassifierCheckboxGroup();

mainPanel.add(classifierSelect.threshold);
mainPanel.add(classifierSelect.rf);
mainPanel.add(classifierSelect.svm);



// --- Random Forest Panel ---
var rfTreesSlider = ui.Slider({
  min: 10, max: 1000, value: 400, step: 10,
  style: { margin: '4px 0 0 16px', width: '300px' }
});
var bagFractionSlider = ui.Slider({
  min: 0, max: 1, value: 0.5, step: 0.02,
  style: { margin: '4px 0 0 16px', width: '300px' }
});
var rfPanel = ui.Panel([
  ui.Label('Số cây'), rfTreesSlider,
  ui.Label('Bag Fraction'), bagFractionSlider
]);
rfPanel.style().set('shown', false);

// --- SVM Panel ---
var svmGammaSlider = ui.Slider({
  min: -1, max: 1, value: 1, step: 0.05,
  style: { margin: '4px 0 0 16px', width: '300px' }
});
var svmCostSlider = ui.Slider({
  min: 2, max: 1024, value: 1024, step: 2,
  style: { margin: '4px 0 0 16px', width: '300px' }
});
var svmPanel = ui.Panel([
  ui.Label('Gamma'), svmGammaSlider,
  ui.Label('Cost'), svmCostSlider
]);
svmPanel.style().set('shown',true); // ẩn mặc định

// --- Ngưỡng Panel ---
var ndbiThresholdSlider = ui.Slider({
  min: 1, max: 10, value: 5, step: 1,
  style: { margin: '4px 0 0 16px', width: '300px' }
});
var thresholdPanel = ui.Panel([
  ui.Label('minLeafPopulation'), ndbiThresholdSlider
]);
thresholdPanel.style().set('shown',false);

// Thêm các panel vào mainPanel
mainPanel.add(ui.Label('Tùy chỉnh thông số thuật toán:'));
mainPanel.add(rfPanel);
mainPanel.add(svmPanel);
mainPanel.add(thresholdPanel);

// Xử lý hiển thị theo thuật toán được chọn
classifierSelect.onChange(function(selected) {
  rfPanel.style().set('shown', selected === 'Random Forest');
  svmPanel.style().set('shown', selected === 'Support Vector Machine');
  thresholdPanel.style().set('shown', selected === 'CART');
});

// // ------------------- Checkbox phân loại công trình -------------------
var constructionLayers = [];
var constructionLayers2 = []
var legendConstructionFull = null;       // Legend của phân loại đầy đủ
var legendConstructionHighlight = null;  // Legend của highlight công trình
var legendConstructionPanel = null;
var legendConstructionPanel2 = null;
var classifiedStepImages = [];

//         // Lấy giá trị từ UI
var rfTrees = rfTreesSlider.getValue();
var svmGamma = svmGammaSlider.getValue();
var svmCost = svmCostSlider.getValue();
var ndbiThreshold = ndbiThresholdSlider.getValue();
var bagFraction = bagFractionSlider.getValue();


function disableOtherCheckbox(active) {
  if (active === checkConstructionClass) {
    checkConstructionClass2.setDisabled(true);  // không cho click
  } else if (active === checkConstructionClass2) {
    checkConstructionClass.setDisabled(true);   // không cho click
  }
}

// Khi checkbox bị untick, mở lại checkbox khác
function enableAllCheckbox() {
  checkConstructionClass.setDisabled(false);
  checkConstructionClass2.setDisabled(false);
}

mainPanel.add(ui.Label('Xem kết quả phân loại:'));
var checkConstruction = ui.Checkbox({
  label: 'Phân loại lớp phủ bề mặt',
  //style:{ margin: '8px 0 8px 16px', width: '90%' },
  style: { margin: '4px 0 0 16px' },

  onChange: function(checked) {
    if (!checkGeometryOrShowError()) {
      checkConstructionClass.setValue(false, false);
      return;
    }
    if (checked) {
      disableOtherCheckbox(checkConstructionClass)
      var timeSteps = getTimeSteps();
      var algo = classifierSelect.getValue();
      timeSteps.forEach(function(step) {
        var ThuDuc = ee.FeatureCollection('projects/ee-codeforrs/assets/ThuDuc')
        var img = createComposite(step.start, step.end, ThuDuc);
        var classified = classifyLandCover(img,algo,selectedGeometry,{
          rfTrees: rfTrees,
          svmGamma: svmGamma,
          svmCost: svmCost,
          ndbiThreshold: ndbiThreshold,
          bagFraction:bagFraction
        });
        // 
        var isEmpty = img.bandNames().size().eq(0);
        var classifiedFixed = ee.Image(
          ee.Algorithms.If(
            isEmpty,
            ee.Image(0).clip(selectedGeometry),
            classified.unmask(0)
          )
        );
        
        classifiedStepImages.push({step: step.label,image: classifiedFixed});
          //

        // var classifiedWithNoData = classified.unmask(0);
        // classifiedStepImages.push({step: step.label, image: classifiedWithNoData});
        var palette = ['black','green','red','yellow','blue'];
        var minMax = [0,4];

        var layer = ui.Map.Layer(classifiedFixed, {min: minMax[0], max: minMax[1], palette: palette},algo + '-' + step.label);
        mapPanel.layers().add(layer);
        constructionLayers.push(layer);
      });
      addLegendConstruction("Full");
    } else {
      enableAllCheckbox()
      constructionLayers.forEach(function(layer) { mapPanel.layers().remove(layer); });
      constructionLayers = [];
      classifiedStepImages=[];
      if (legendConstructionPanel) { mapPanel.remove(legendConstructionPanel); legendConstructionPanel = null; }
    }
  }
});
var checkConstructionClass = checkConstruction;
mainPanel.add(checkConstructionClass);


//  2 lớp phân loại 
// Hàm test 

var checkConstruction2 = ui.Checkbox({
  label: 'Phân loại công trình xây dựng ',
  //style:{ margin: '8px 0 8px 16px', width: '90%' },
  style: { margin: '4px 0 0 16px' },

  onChange: function(checked) {
    if (!checkGeometryOrShowError()) {
      checkConstructionClass2.setValue(false, false);
      return;
    }
    if (checked) {
      disableOtherCheckbox(checkConstructionClass2)
      changeButton.style().set('shown', false)
      statAreaCheckbox.style().set('shown', false)
      var timeSteps = getTimeSteps();
      var algo = classifierSelect.getValue();
      timeSteps.forEach(function(step) {
        var ThuDuc = ee.FeatureCollection('projects/ee-codeforrs/assets/ThuDuc');
        var img = createComposite(step.start, step.end, ThuDuc);
        var classified = classifyLandCover(img, algo, selectedGeometry, {
          rfTrees: rfTrees,
          svmGamma: svmGamma,
          svmCost: svmCost,
          ndbiThreshold: ndbiThreshold,
          bagFraction: bagFraction
        });
        var builtValue = landClasses
          .filter(function(c){ return c.name === 'Đất xây dựng'; })[0].value;
        var displayImage = classified                           
            .where(classified.eq(1)
            .or(classified.eq(3))
            .or(classified.eq(4)),1)                                      
            .where(classified.eq(builtValue), 2)
            .clip(selectedGeometry);
        


        var isEmpty = img.bandNames().size().eq(0);
        var classifiedFixed = ee.Image(
          ee.Algorithms.If(
            isEmpty,
            ee.Image(0).clip(selectedGeometry),
            displayImage.unmask(0)
          )
        );

        var palette = ['black', 'eeeeee', 'red'];
        var minMax = [0, 2];
        var layer = ui.Map.Layer(
          classifiedFixed,
          { min: minMax[0], max: minMax[1], palette: palette },
          algo + ' - Công trình - ' + step.label
        );
        mapPanel.layers().add(layer);
        constructionLayers.push(layer);
        classifiedStepImages.push({
          step: step.label,
          image: classifiedFixed
        });

      });
      addLegendConstruction("Building");
    } else {
      enableAllCheckbox()
      changeButton.style().set('shown',true)
      statAreaCheckbox.style().set('shown',true)
      constructionLayers.forEach(function(layer) { mapPanel.layers().remove(layer); });
      constructionLayers = [];
      classifiedStepImages=[];
      if (legendConstructionPanel) { mapPanel.remove(legendConstructionPanel); legendConstructionPanel = null; }
    }
  }
});

var checkConstructionClass2 = checkConstruction2;
mainPanel.add(checkConstructionClass2);



// -----------------7: Biến động từ lớp - lớp----------------------------

var landPalette = {
    0:"000000",
    1: 'FF00FF', 
    2: '00FFFF',
    3: '8B4513',
    4: 'e7a6a6', 
};

//  Moi 
mainPanel.add(ui.Label('5) Xem biến động công trình xây dựng', { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));
var landClasses = [
    // {name:'Khuyết dữ liệu',value:0},
    {name:'Thực vật',value:1},
    {name:'Đất xây dựng',value:2},
    {name:'Đất trống',value:3},
    {name:'Mặt nước',value:4}  


];


var landPaletteDecrease = {
    // 0:"060505ff",
    1: 'A8E6A3', 
    2: 'FFB3B3',
    3: 'FFF3A0',
    4: 'ADD8E6', 
};

var landPaletteIncrease = {
    // 0:"000000",
    1: '006400', 
    2: '8B0000',
    3: 'C9A300',
    4: '00008B', 
};

// Legend
var legendIncreasePanel = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    width: '200px',
    textAlign: 'center'
  }
});
var legendNoDataImg = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    width: '200px',
    textAlign: 'center'
  }
});


var legendDecreasePanel = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px',
    backgroundColor: "white",
    width: '200px',
    textAlign: 'center'
  }
});

function buildLegend(panel, title, landClasses, landPalette) {
  panel.clear();
  panel.add(ui.Label(title, {
    fontWeight: 'bold',
    whiteSpace: 'pre',
    textAlign: 'center',
    stretch: 'horizontal'
  }));

  landClasses.forEach(function(c){
    var color = landPalette[c.value];
    var colorBox = ui.Label('', {backgroundColor:  '#' + color, padding: '8px', margin: '4px', border: '1px solid black'
    });
    var row = ui.Panel(
      [colorBox, ui.Label(c.name)],
      ui.Panel.Layout.Flow('horizontal')
    );
    panel.add(row);
  });
}
var grayValue = 99;

var ChangeIncreaseLayers=[];
var ChangeDecreaseLayers=[];

function clearChangeLayers(){

  ChangeDecreaseLayers.forEach(function(l){
    mapPanel.layers().remove(l);
  });

  ChangeIncreaseLayers.forEach(function(l){
    mapPanel.layers().remove(l);
  });
  ChangeNoDataLayers.forEach(function(layer) {
    mapPanel.layers().remove(layer);
  });
  ChangeNoDataLayers = []; 
  ChangeDecreaseLayers = [];
  ChangeIncreaseLayers = [];
}

// TEST
var ChangeNoDataLayers = [];

function addChangeLayersSequential(classifiedStepImages, landClasses, geometry) {

  for (var i = 0; i < classifiedStepImages.length - 1; i++) {

    (function(fromInfo, toInfo) {

      var img1 = ee.Image(fromInfo.image);
      var img2 = ee.Image(toInfo.image);

      var step1 = fromInfo.step;
      var step2 = toInfo.step;

      var any1 = img1.reduceRegion({
        reducer: ee.Reducer.anyNonZero(),
        geometry: geometry,
        scale: 10,
        maxPixels: 1e13
      }).values().get(0);

      var any2 = img2.reduceRegion({
        reducer: ee.Reducer.anyNonZero(),
        geometry: geometry,
        scale: 10,
        maxPixels: 1e13
      }).values().get(0);

      var has1 = ee.Algorithms.If(any1, 1, 0);
      var has2 = ee.Algorithms.If(any2, 1, 0);
      var pairHasData = ee.Number(has1).eq(1).and(ee.Number(has2).eq(1));

      pairHasData.evaluate(function(valid) {

        if (!valid) {
          var black = ee.Image(0).clip(geometry);
          var label = 'Thu hẹp - Mở rộng (' + step1 + ' - ' + step2 + ')';

          var blackLayer = ui.Map.Layer(
            black,
            {min: 0, max: 0, palette: ['black']},
            label
          );

          mapPanel.layers().add(blackLayer);
          ChangeNoDataLayers.push(blackLayer)
          NoDataForChaneDetect.style().set('shown', true);
          return;
        }

        // BIẾN ĐỘNG
        var builtUpValue = landClasses.filter(function(c){
          return c.name === 'Đất xây dựng';
        })[0].value;

        var decreaseMask = ee.Image(0);
        var increaseMask = ee.Image(0);

        landClasses.forEach(function(fromClass) {
          landClasses.forEach(function(toClass) {

            var mask = img1.eq(fromClass.value).and(img2.eq(toClass.value));

            if (fromClass.value === builtUpValue && toClass.value !== builtUpValue) {
              decreaseMask = decreaseMask.where(mask, toClass.value);
            }

            if (fromClass.value !== builtUpValue && toClass.value === builtUpValue) {
              increaseMask = increaseMask.where(mask, fromClass.value);
            }

          });
        });

        var classPaletteDecrease = landClasses.map(function(c){
          return landPaletteDecrease[c.value];
        });

        var classPaletteIncrease = landClasses.map(function(c){
          return landPaletteIncrease[c.value];
        });

        var decreaseLayer = ui.Map.Layer(
          decreaseMask.updateMask(decreaseMask),
          { min: 0, max: 4, palette: classPaletteDecrease },
          'Thu hẹp (' + step1 + ' - ' + step2 + ')'
        );

        mapPanel.layers().add(decreaseLayer);
        ChangeDecreaseLayers.push(decreaseLayer);

        buildLegend(
          legendDecreasePanel,
          'Thu hẹp\n[Công trình xây dựng → Lớp phủ bề mặt khác]',
          landClasses,
          landPaletteDecrease
        );

        var increaseLayer = ui.Map.Layer(
          increaseMask.updateMask(increaseMask),
          { min: 0, max: 4, palette: classPaletteIncrease },
          'Mở rộng (' + step1 + ' - ' + step2 + ')'
        );

        mapPanel.layers().add(increaseLayer);
        ChangeIncreaseLayers.push(increaseLayer);

        buildLegend(
          legendIncreasePanel,
          'Mở rộng\n[Lớp phủ bề mặt khác → Công trình xây dựng]',
          landClasses,
          landPaletteIncrease
        );

      }); // end evaluate

    })(classifiedStepImages[i], classifiedStepImages[i+1]); // ---- IIFE GIỮ ĐÚNG STEP ----

  } // end for

} // end function


// Ban OK 12/12
var changeButton = ui.Checkbox({
  label: 'Biến động lớp phủ bề mặt',
  style: { margin: '4px 0 0 16px' },
  onChange: function(v) {

    if (v) {
      if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        changeButton.setValue(false,false);
        return;
      }
      else if (classifiedStepImages.length === 1){
        alert('Thời điểm không hợp lệ !');
        changeButton.setValue(false,false);
        return;
        
      }
      clearChangeLayers();

      mapPanel.add(legendIncreasePanel);
      mapPanel.add(legendDecreasePanel);

      addChangeLayersSequential(classifiedStepImages, landClasses, selectedGeometry);

    } else {
      clearChangeLayers();
      mapPanel.remove(legendIncreasePanel);
      mapPanel.remove(legendDecreasePanel);
      NoDataForChaneDetect.style().set('shown', false)

      
    }
  }
});
mainPanel.add(changeButton);

var algo = classifierSelect.getValue(); 

var checkChange = ui.Checkbox({
  label: 'Biến động công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {

    if (!checkGeometryOrShowError()) { 
      checkChangeClass.setValue(false, false); 
      return; 
    }
    if (checked) {
      var timeSteps = getTimeSteps();
      var algo = classifierSelect.getValue(); 
      if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        statAreaCheckbox.setValue(false,false);
        return;}
      for (var i = 0; i < classifiedStepImages.length - 1; i++) {
        var fromInfo = classifiedStepImages[i];
        var toInfo   = classifiedStepImages[i+1];
        var img1 = fromInfo.image;
        var img2 = toInfo.image;
        var step1 = fromInfo.step;
        var step2 = toInfo.step;
        var changeImg = calculateMatrixChange(img1, img2);
        // var visImg = changeImg.remap([-1, 0, 1, 2], [0, 1, 2, 3]);
        var layer = ui.Map.Layer(changeImg, {
          min: -1, max:2,
          palette: ['blue', 'fffacd', 'red', 'gray']
        }, 'Biến động: ' + step1 + ' - ' + step2);

        mapPanel.layers().add(layer);
        changeLayers.push(layer);
      }

      addLegendChange();

    } else {

      changeLayers.forEach(function(layer) { 
        mapPanel.layers().remove(layer); 
      });
      changeLayers = [];

      if (legendChangePanel) { 
        mapPanel.remove(legendChangePanel); 
        legendChangePanel = null; 
      }
    }
  }
});

var checkChangeClass = checkChange;
mainPanel.add(checkChangeClass);

// --- MỤC 7: THỐNG KÊ DỮ LIỆU ---
mainPanel.add(ui.Label('6) Thống kê biến động công trình xây dựng', { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));

function createDownloadLinkRow(content) {
  var row = ui.Panel({
    layout: ui.Panel.Layout.flow('horizontal'),
    style: { margin: '5px 0 0 32px' }
  });
  
  var csvWithBOM = '\uFEFF' + content;
  var dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvWithBOM);

  // row.add(ui.Label(label, { margin: '0 4px 0 0', fontWeight: 'bold' }));
  row.add(ui.Label('Tải CSV', { margin: '0 0 0 4px', color: 'blue' }, dataUri));
  
  horizontalRows.push(row);
  return row; 
}

// 8.1 THỐNG KÊ DIỆN TÍCH

var statAreaCheckbox = ui.Checkbox({
  label: 'Diện tích lớp phủ bề mặt',
  style: { margin: '4px 0 0 16px' },

  onChange: function(checked) {

    if (!checkGeometryOrShowError()) {
      statAreaCheckbox.setValue(false, false);
      return;
    }
    if (checked) {
        if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        statAreaCheckbox.setValue(false,false);
        return;}

      chartAreaPanel.style().set('shown', true);
      chartAreaPanel.clear();
      chartAreaPanel.add(ui.Label('Đang tính toán...', {color:'gray'}));
      var totalArea = selectedGeometry.area({maxError:1}).divide(10000);
      var featureList = [];
      classifiedStepImages.forEach(function(item) {
        var stepLabel = item.step;
        var classified = item.image;

        var areaImage = ee.Image.pixelArea().divide(10000).rename('area')
                          .addBands(classified.rename('class'));

        var stats = areaImage.reduceRegion({
          reducer: ee.Reducer.sum().group({
            groupField: 1,
            groupName: 'class'
          }),
          geometry: selectedGeometry,
          scale: 10,
          maxPixels: 1e9,
          bestEffort: true
        });

        var groups = ee.List(stats.get('groups'));

        var getArea = function(cls) {
          var fc = ee.FeatureCollection(
            groups.map(function(g){
              return ee.Feature(null, g);
            })
          );

          var found = fc.filter(ee.Filter.eq('class', cls));

          return ee.Number(
            ee.Algorithms.If(
              found.size().gt(0),
              found.first().get('sum'),
              0
            )
          );
        };

        var areaClass0 = getArea(0); // Khuyết
        var areaClass1 = getArea(1); // Thực vật
        var areaClass2 = getArea(2); // Xây dựng
        var areaClass3 = getArea(3); // Đất trống
        var areaClass4 = getArea(4); // Mặt nước



        featureList.push(ee.Feature(null, {
          'system:time_start': new Date().getTime(),
          "Khu vực":selectedGeometry,
          'Label': stepLabel,
          'Khuyết dữ liệu': areaClass0,
          'Thực vật': areaClass1,
          'Đất xây dựng': areaClass2,
          'Đất trống': areaClass3,
          'Mặt nước': areaClass4
        }));

      }); 


      var fc = ee.FeatureCollection(featureList);
      
      // CHART
      var chart = ui.Chart.feature.byFeature(fc, 'Label', [
        // "Khu vực",
        'Khuyết dữ liệu',
        'Thực vật',
        'Đất xây dựng',
        'Đất trống',
        'Mặt nước'
      ])
      .setChartType('ColumnChart')
      .setOptions({
        title: 'Diện tích các lớp phủ bề mặt (ha) ',
        hAxis: { title: 'Thời điểm' },
        vAxis: { title: 'Diện tích (ha)' },

        colors: [
          'black',   // 0
          'green',   // 1
          'red',     // 2
          'yellow',  // 3
          'blue'     // 4
        ],

        lineWidth: 2,
        pointSize: 4
      });

      chartAreaPanel.clear();
      chartAreaPanel.add(chart);


      // EXPORT CSV
      fc.evaluate(function(result){
        if (!result) return;
        var csvHeader =
          "Thoi_diem," +
          "Khuyet_du_lieu(ha)," +
          "Thuc_vat(ha)," +
          "Dat_xay_dung(ha)," +
          "Dat_trong(ha)," +
          "Mat_nuoc(ha)\n";

        var csvBody = result.features.map(function(f){

          var p = f.properties;

          return  p['Label'] + "," +
                  p['Khuyết dữ liệu'].toFixed(2) + "," +
                  p['Thực vật'].toFixed(2) + "," +
                  p['Đất xây dựng'].toFixed(2) + "," +
                  p['Đất trống'].toFixed(2) + "," +
                  p['Mặt nước'].toFixed(2);

        }).join("\n");

        chartAreaPanel.add(
          createDownloadLinkRow(
            // 'Tải CSV:',
            csvHeader + csvBody
          )
        );
      });
    }

    else {

      chartAreaPanel.clear();
      chartAreaPanel.style().set('shown', false);

      constructionLayers.forEach(function(layer){
        mapPanel.layers().remove(layer);
      });

      constructionLayers = [];
    }

  }
});

// ADD UI
mainPanel.add(statAreaCheckbox);
mainPanel.add(chartAreaPanel);
//  7.2 Checkbox diện tích công trình xây dựng 
var statAreaBuildCheckbox = ui.Checkbox({
  label: 'Diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },

  onChange: function (checked) {

    if (!checkGeometryOrShowError()) {
      statAreaBuildCheckbox.setValue(false, false);
      return;
    }

    if (!checked) {
      chartAreaBuildPanel.clear();
      chartAreaBuildPanel.style().set('shown', false);
      return;
    }

    chartAreaBuildPanel.style().set('shown', true);
    chartAreaBuildPanel.clear();
    chartAreaBuildPanel.add(ui.Label('Đang tính toán...', { color: 'gray' }));

    var totalArea = selectedGeometry.area({ maxError: 1 }).divide(10000); // ha
    var featureList = [];

    function getAreaByClass(groups, cls) {
      var fc = ee.FeatureCollection(
        ee.List(groups).map(function (g) {
          return ee.Feature(null, g);
        })
      );

      var found = fc.filter(ee.Filter.eq('class', cls));
      return ee.Algorithms.If(found.size().gt(0), found.first().get('sum'), 0);
    }

    classifiedStepImages.forEach(function (item) {
      var classified = ee.Image(item.image);
      var areaImg = ee.Image.pixelArea()
        .divide(10000)
        .addBands(classified);

      var stats = areaImg.reduceRegion({
        reducer: ee.Reducer.sum().group({
          groupField: 1,
          groupName: 'class'
        }),
        geometry: selectedGeometry,
        scale: 10,
        maxPixels: 1e9,
        bestEffort: true
      });

      var groups = ee.List(stats.get('groups'));

      var areaBuilt = ee.Number(getAreaByClass(groups, 2)); // Công trình XD
      var areaNull  = ee.Number(getAreaByClass(groups, 0)).max(0); // Khuyết dữ liệu
      var areaOther = totalArea.subtract(areaBuilt).subtract(areaNull).max(0);

      featureList.push(
        ee.Feature(null, {
          'Label': item.step,
          'Công trình xây dựng': areaBuilt,
          'Các loại khác': areaOther,
          'Khuyết dữ liệu': areaNull
        })
      );
    });
    var fc = ee.FeatureCollection(featureList);

    var chart = ui.Chart.feature.byFeature(
      fc,
      'Label',
      ['Công trình xây dựng', 'Các loại khác', 'Khuyết dữ liệu']
    )
      .setChartType('ColumnChart')
      .setOptions({
        title: 'Diện tích công trình xây dựng (ha)',
        hAxis: { title: 'Thời điểm' },
        vAxis: { title: 'Diện tích (ha)' },
        colors: ['red', 'gray', 'black'],
        lineWidth: 2,
        pointSize: 4
      });

    chartAreaBuildPanel.clear();
    chartAreaBuildPanel.add(chart);
    // CSV


    fc.evaluate(function (result) {
      if (!result) return;

      var csv = "Thoi_Diem,Cong_Trinh_XD(ha),Cac_Loai_Khac(ha),Khuyet_Du_Lieu(ha)\n";

      csv += result.features.map(function (f) {
        var p = f.properties;
        return [
          p.Label,
          p['Công trình xây dựng'].toFixed(2),
          p['Các loại khác'].toFixed(2),
          p['Khuyết dữ liệu'].toFixed(2)
        ].join(',');
      }).join('\n');

      chartAreaBuildPanel.add(
        createDownloadLinkRow(csv)
      );
    });
  }
});
mainPanel.add(statAreaBuildCheckbox);
mainPanel.add(chartAreaBuildPanel);

// 7.3 Checkbox Biến động
var statChangeCheckbox = ui.Checkbox({
  label: 'Biến động diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },

  onChange: function (checked) {

    if (!checkGeometryOrShowError()) {
      statChangeCheckbox.setValue(false, false);
      return;
    }

    if (checked) {

      if (!classifiedStepImages || classifiedStepImages.length < 2) {
        alert('Cần ít nhất 2 mốc thời gian để tính biến động!');
        statChangeCheckbox.setValue(false, false);
        return;
      }

      chartChangePanel.style().set('shown', true);
      chartChangePanel.clear();
      chartChangePanel.add(ui.Label('Đang tính toán biến động...', { color: 'gray' }));

      var featureList = [];

      for (var i = 0; i < classifiedStepImages.length - 1; i++) {

        var fromInfo = classifiedStepImages[i];
        var toInfo   = classifiedStepImages[i + 1];

        var img1 = fromInfo.image;
        var img2 = toInfo.image;

        var step1 = fromInfo.step;
        var step2 = toInfo.step;

        var changeImg = calculateMatrixChange(img1, img2);

        var areaImage = ee.Image.pixelArea()
          .divide(10000)
          .rename('area')
          .addBands(changeImg.rename('class'));

        var stats = areaImage.reduceRegion({
          reducer: ee.Reducer.sum().group({
            groupField: 1,
            groupName: 'class'
          }),
          geometry: selectedGeometry,
          scale: 10,
          maxPixels: 1e9,
          bestEffort: true
        });

        var groups = ee.List(stats.get('groups'));

        var getArea = function (cls) {
          var fcGroups = ee.FeatureCollection(
            groups.map(function (g) {
              return ee.Feature(null, g);
            })
          );

          var found = fcGroups.filter(ee.Filter.eq('class', cls));

          return ee.Number(
            ee.Algorithms.If(
              found.size().gt(0),
              found.first().get('sum'),
              0
            )
          );
        };

        featureList.push(
          ee.Feature(null, {
            'Label': step1 + ' - ' + step2,
            'Không đổi': getArea(0),
            'Thu hẹp': getArea(-1),
            'Mở rộng': getArea(1),
            'Không xác định': getArea(2)
          })
        );
      }

      var fc = ee.FeatureCollection(featureList);

      // Chart
      var chart = ui.Chart.feature.byFeature(
        fc,
        'Label',
        ['Không đổi', 'Thu hẹp', 'Mở rộng', 'Không xác định']
      )
        .setChartType('ColumnChart')
        .setOptions({
          title: 'Biến động diện tích công trình xây dựng (ha)',
          hAxis: { title: 'Giai đoạn' },
          vAxis: { title: 'Diện tích (ha)' },
          colors: ['#fffacd', 'blue', 'red', 'gray'],
          isStacked: false
        });

      chartChangePanel.clear();
      chartChangePanel.add(chart);

      //CSV 
      fc.evaluate(function (result) {
        if (!result || !result.features) return;

        var csvHeader =
          "Giai_Doan," +
          "Khong_Doi(ha)," +
          "Thu_Hep(ha)," +
          "Mo_Rong(ha)," +
          "Khong_Xac_Dinh(ha)\n";

        function num(v) {
          return (v !== undefined && v !== null && !isNaN(v))
            ? Number(v).toFixed(2)
            : "0.00";
        }

        var csvBody = result.features.map(function (f) {
          var p = f.properties || {};

          return (p['Label'] || '') + "," +
            num(p['Không đổi']) + "," +
            num(p['Thu hẹp']) + "," +
            num(p['Mở rộng']) + "," +
            num(p['Không xác định']);
        }).join("\n");

        chartChangePanel.add(
          createDownloadLinkRow(
            csvHeader + csvBody
          )
        );
      });

    } else {
      chartChangePanel.clear();
      chartChangePanel.style().set('shown', false);
    }
  }
});

mainPanel.add(statChangeCheckbox);
mainPanel.add(chartChangePanel); 


// --- MỤC 8: XUẤT DỮ LIỆU (MỚI - Có thêm ID, Diện tích, Trạng thái) ---
mainPanel.add(ui.Label('7) Xuất dữ liệu biến động công trình xây dựng (GeoJSON)', { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));

function createGeoJSONLinkRow(label, featureCollection, filename) {
  var row = ui.Panel({
    layout: ui.Panel.Layout.flow('horizontal'),
    style: { margin: '2px 0 0 32px' }
  });
  
  var url = featureCollection.getDownloadURL({
    format: 'json',
    // filename: filename
  });
  
  row.add(ui.Label(label, { margin: '0 4px 0 0' })); 
  row.add(ui.Label('Tải về', { margin: '0 0 0 4px', color: 'blue' }, url));
  
  return row;
}

// 8.1 Checkbox Diện tích công trình (GeoJSON + ID + DienTich_m2)

var exportAreaCheckbox = ui.Checkbox({
  label: 'Diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) { exportAreaCheckbox.setValue(false, false); return; }
    
    if (checked) {
      exportAreaPanel.style().set('shown', true);
      exportAreaPanel.clear();
      exportAreaPanel.add(ui.Label('Đang tạo link tải...', {color: 'gray'}));
      var timeSteps = getTimeSteps();
      exportAreaPanel.clear();
      if (timeSteps.length < 2) {
        alert('Cần ít nhất 2 mốc thời gian!');
        exportAreaCheckbox.setValue(false,false);
        return;
      }
      
      if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        exportAreaCheckbox.setValue(false,false);
        return;
      }
      
      classifiedStepImages.forEach(function(item) {
      
        var stepLabel = item.step;         
        var cls = ee.Image(item.image); 
        var builtValue = landClasses
          .filter(function(c){ return c.name === 'Đất xây dựng'; })[0].value;
        var builtUp = cls.eq(builtValue).selfMask();
        
        
        // Vector hóa
        var vector = builtUp.reduceToVectors({
          geometry: selectedGeometry,
          scale: 10,
          geometryType: 'polygon',
          eightConnected: false,
          bestEffort: true,
          maxPixels: 1e9
        });
        
        //PROPERTIES
        var list = vector.toList(vector.size());
        var indexedList = list.map(function(feature) {
            feature = ee.Feature(feature);
            var index = list.indexOf(feature); // Lấy index (0->n)
            var area = feature.geometry().area({maxError: 1}); 
            
            //ID VÀ DIỆN TÍCH
            return ee.Feature(feature.geometry(), {
                'ID': index,
                'DienTich_m2': area
            });
        });
        
        var finalVector = ee.FeatureCollection(indexedList);
        
        var label = stepLabel + ": ";
        var filename = "DienTichCongTrinhXayDung_" + label;
        
        exportAreaPanel.add(createGeoJSONLinkRow(label, finalVector));
      });
      
    } else {
      exportAreaPanel.clear();
      exportAreaPanel.style().set('shown', false);
    }
  }
});
mainPanel.add(exportAreaCheckbox);
mainPanel.add(exportAreaPanel);


// 8.2 Checkbox Biến động diện tích - (GeoJSON + ID + TrangThai + DienTich_m2)
var exportChangeCheckbox = ui.Checkbox({
  label: 'Biến động diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) { exportChangeCheckbox.setValue(false, false); return; }
    
    if (checked) {
      exportChangePanel.style().set('shown', true);
      exportChangePanel.clear();
      exportChangePanel.add(ui.Label('Đang tạo link tải...', {color: 'gray'}));
      
      var timeSteps = getTimeSteps();
      if (timeSteps.length < 2) {
        exportChangePanel.clear();
        exportChangePanel.add(ui.Label('Cần ít nhất 2 mốc thời gian!'));
        return;
      }
      
      if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        exportChangeCheckbox.setValue(false,false);
        return;
      }
      
      exportChangePanel.clear();
      
      for (var i = 0; i < classifiedStepImages.length - 1; i++) {
        var fromInfo = classifiedStepImages[i];
        var toInfo   = classifiedStepImages[i+1];
        var img1 = fromInfo.image;
        var img2 = toInfo.image;
        var step1 = fromInfo.step;
        var step2 = toInfo.step;
        var labelStep = step1 + "-" + step2;
        var changeImg = calculateMatrixChange(img1, img2);

        var change1Band = changeImg
              .select('Change')
              .updateMask(changeImg.select('Change').neq(2));
        var vector = change1Band.reduceToVectors({
          geometry: selectedGeometry,
          scale: 10,
          geometryType: 'polygon',
          eightConnected: false,
          bestEffort: true,
          maxPixels: 1e9
        });
        
        //PROPERTIES CHO BIẾN ĐỘNG
        var list = vector.toList(vector.size());
        var indexedList = list.map(function(feature) {
            feature = ee.Feature(feature);
            var index = list.indexOf(feature);
            var area = feature.geometry().area({maxError: 1});
            var labelVal = feature.get('label');
            
            var statusStr = ee.Algorithms.If(ee.Number(labelVal).eq(0), 'Không đổi',
                ee.Algorithms.If(ee.Number(labelVal).eq(-1), 'Thu hẹp',
                    ee.Algorithms.If(ee.Number(labelVal).eq(1), 'Mở rộng',
                        'Không xác định'
                    )
                )
            );
            
            // ID, TRẠNG THÁI VÀ DIỆN TÍCH
            return ee.Feature(feature.geometry(), {
                'ID': index,
                'TrangThai': statusStr,
                'DienTich_m2': area
            });
        });
        
        var finalVector = ee.FeatureCollection(indexedList);

        var labelRow = labelStep + ": ";
        var filename = "BienDongDienTichCongTrinhXayDung_";
        
        exportChangePanel.add(createGeoJSONLinkRow(labelRow, finalVector));
      }
      
    } else {
      exportChangePanel.clear();
      exportChangePanel.style().set('shown', false);
    }
  }
});

mainPanel.add(exportChangeCheckbox);
mainPanel.add(exportChangePanel);


// Legend Functions
function makeRow(color, name) {
  var box = ui.Label('', {backgroundColor: color, padding: '8px', margin: '4px', border: '1px solid black'});
  var lbl = ui.Label(name, {margin: '4px'});
  return ui.Panel([box, lbl], ui.Panel.Layout.Flow('horizontal'));
}


function addLegendConstruction(mode) {
  if (legendConstructionPanel) mapPanel.remove(legendConstructionPanel);

  legendConstructionPanel = ui.Panel({
    style: {
      position: 'bottom-right',
      padding: '8px',
      backgroundColor: 'white'
    }
  });
  // legendConstructionPanel.add(ui.Label('Chú giải phân loại', {fontWeight: 'bold'}));

  if (mode === 'Building') {
    legendConstructionPanel.add(ui.Label('Chú giải\n Phân loại công trình ',
    {fontWeight: 'bold',
    whiteSpace: 'pre',
    textAlign: 'center',
    stretch: 'horizontal'}));
    legendConstructionPanel.add(makeRow('red', 'Công trình xây dựng'));
    legendConstructionPanel.add(makeRow('#eeeeee', 'Các loại khác'));
    legendConstructionPanel.add(makeRow('black', 'Khuyết dữ liệu'));

  }
  else if (mode === 'Full') {
    legendConstructionPanel.add(ui.Label('Chú giải\n Phân loại lớp phủ bề mặt ',
    {fontWeight: 'bold',
    whiteSpace: 'pre',
    textAlign: 'center',
    stretch: 'horizontal'}));
    legendConstructionPanel.add(makeRow('green', 'Thực vật'));
    legendConstructionPanel.add(makeRow('red', ' Công trình xây dựng'));
    legendConstructionPanel.add(makeRow('yellow', 'Đất trống'));
    legendConstructionPanel.add(makeRow('blue', 'Mặt nước'));
    legendConstructionPanel.add(makeRow('black', 'Khuyết dữ liệu'));
  }


  mapPanel.add(legendConstructionPanel);
  return legendConstructionPanel
}

// //LẤY TỌA ĐỘ – THÊM MỚI
// var clickInfo;
// var marker;
// mapPanel.onClick(function(coords) {

//   var lon = coords.lon;
//   var lat = coords.lat;

//   if (marker) mapPanel.layers().remove(marker);

//   var point = ee.Geometry.Point([lon, lat]);

//   marker = ui.Map.Layer(
//     ee.Image().paint(point, 1, 6),
//     {palette: 'red'},
//     'Điểm đã chọn'
//   );

//   mapPanel.layers().add(marker);

//   if (clickInfo) mapPanel.remove(clickInfo);

//   clickInfo = ui.Panel({
//     widgets: [
     
//       ui.Label({
//         value:lat.toFixed(6) + ', ' + lon.toFixed(6),
//         style: {color: 'blue', textDecoration: 'underline'},
//         targetUrl: 'https://www.google.com/maps?q=' +
//                     lat.toFixed(6) + ',' + lon.toFixed(6)
//       })
//     ],
//     style: {
//       backgroundColor: 'white',
//       padding: '6px',
//       position: 'bottom-left'
//     }
//   });

//   mapPanel.add(clickInfo);
// });


function addLegendChange() {
  if (legendChangePanel) mapPanel.remove(legendChangePanel);
  legendChangePanel = ui.Panel({
    style: {position: 'bottom-right', padding: '8px', backgroundColor: 'rgba(255, 255, 255, 0.8)'}
  });
  legendChangePanel.add(ui.Label('Chú giải\n Biến động công trình xây dựng', {fontWeight: 'bold',
    whiteSpace: 'pre',
    textAlign: 'center',
    stretch: 'horizontal'}));
  legendChangePanel.add(makeRow('#fffacd', 'Không đổi (0)')); 
  legendChangePanel.add(makeRow('blue', 'Thu hẹp (-1)'));
  legendChangePanel.add(makeRow('red', 'Mở rộng (1)'));
  legendChangePanel.add(makeRow('gray', 'Không xác định (2)'));
  mapPanel.add(legendChangePanel);
}

// Khởi tạo
ui.root.clear();
ui.root.add(ui.SplitPanel(mainPanel, mapPanel));