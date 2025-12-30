/**
 * ỨNG DỤNG GIÁM SÁT BIẾN ĐỘNG CÔNG TRÌNH XÂY DỰNG TP. THỦ ĐỨC
 * Version 2.0 - Modular Architecture
 * 
 * Cấu trúc:
 * - config.js: Cấu hình toàn cục
 * - image_processing.js: Xử lý ảnh vệ tinh
 * - classification.js: Phân loại đất
 * - time_handler.js: Xử lý thời gian
 * - change_detection.js: Phát hiện biến động
 * - legend_ui.js: Legend và hỗ trợ UI
 * - statistics_export.js: Thống kê & export dữ liệu
 * - ui_components.js: Xây dựng giao diện
 * - main.js (file này): Tập hợp & khởi tạo
 */

// ============================================================================
// 1. XÂY DỰNG GIAO DIỆN CHÍNH
// ============================================================================

var mainPanel = createMainPanel();

// Phần 1: Chọn khu vực
createAreaSelectionUI(mainPanel, mapPanel);

// Phần 2: Chọn tần suất & thời gian
createFrequencyUI(mainPanel);

// Phần 3: Chọn ảnh vệ tinh
var satUIWidgets = createSatelliteUI(mainPanel);

// Tạo legend
noDataLegend = createNoDataLegend(mapPanel);
NoDataForChaneDetect = createNoDataForChaneDetectLegend(mapPanel);

// Phần 4 & 5: Checkbox xem ảnh composite
mainPanel.add(ui.Label('Xem ảnh vệ tinh:'));

var checkComposite = ui.Checkbox({
  label: 'Ảnh tổng hợp (màu thật)',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) {
      checkComposite.setValue(false, false);
      return;
    }
    
    if (checked) {
      var timeSteps = getTimeSteps();
      timeSteps.forEach(function(step) {
        var img = createCompositeWithNoData(step.start, step.end, selectedGeometry);
        var layer = ui.Map.Layer(img, {bands: ['B4', 'B3', 'B2'], min: 0, max: 0.3}, 'Ảnh Sentinel-2 '+ step.label);
        mapPanel.layers().add(layer);
        compositeLayers.push(layer);
        noDataLegend.style().set('shown', true);
      });
    } 
    else {
      compositeLayers.forEach(function(layer) { mapPanel.layers().remove(layer); });
      compositeLayers = [];
      noDataLegend.style().set('shown', false);
    }
  }
});

mainPanel.add(checkComposite);

// ============================================================================
// 2. PHẦN PHÂN LOẠI CÔNG TRÌNH XÂY DỰNG
// ============================================================================

var classifierSelect = createClassifierUI(mainPanel);
var algoParams = createAlgorithmParamsUI(mainPanel, classifierSelect);

// Lấy giá trị từ UI
function getAlgoParams() {
  return {
    rfTrees: algoParams.rfTrees.getValue(),
    bagFraction: algoParams.bagFraction.getValue(),
    svmGamma: algoParams.svmGamma.getValue(),
    svmCost: algoParams.svmCost.getValue(),
    ndbiThreshold: algoParams.ndbiThreshold.getValue()
  };
}

// ============================================================================
// 3. CHECKBOX PHÂN LOẠI LỚP PHỦ BỀ MẶT
// ============================================================================

mainPanel.add(ui.Label('Xem kết quả phân loại:'));

var checkConstruction = ui.Checkbox({
  label: 'Phân loại lớp phủ bề mặt',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) {
      checkConstruction.setValue(false, false);
      return;
    }
    
    if (checked) {
      checkConstructionClass2.setDisabled(true);
      var timeSteps = getTimeSteps();
      var algo = classifierSelect.getValue();
      var params = getAlgoParams();
      
      timeSteps.forEach(function(step) {
        var img = createComposite(step.start, step.end, table_ThuDuc);
        var classified = classifyLandCover(img, algo, selectedGeometry, params);
        
        var isEmpty = img.bandNames().size().eq(0);
        var classifiedFixed = ee.Image(
          ee.Algorithms.If(
            isEmpty,
            ee.Image(0).clip(selectedGeometry),
            classified.unmask(0)
          )
        );
        
        classifiedStepImages.push({step: step.label, image: classifiedFixed});

        var palette = ['black','green','red','yellow','blue'];
        var minMax = [0,4];

        var layer = ui.Map.Layer(classifiedFixed, {min: minMax[0], max: minMax[1], palette: palette}, 'Phân loại lớp phủ - ' + step.label);
        mapPanel.layers().add(layer);
        constructionLayers.push(layer);
      });
      addLegendConstruction("Full");
    } 
    else {
      checkConstructionClass2.setDisabled(false);
      constructionLayers.forEach(function(layer) { mapPanel.layers().remove(layer); });
      constructionLayers = [];
      classifiedStepImages = [];
      if (legendConstructionPanel) { mapPanel.remove(legendConstructionPanel); legendConstructionPanel = null; }
    }
  }
});

var checkConstructionClass = checkConstruction;
mainPanel.add(checkConstructionClass);

// ============================================================================
// 4. CHECKBOX PHÂN LOẠI CÔNG TRÌNH XÂY DỰNG (2 LỚP)
// ============================================================================

var checkConstruction2 = ui.Checkbox({
  label: 'Phân loại công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) {
      checkConstruction2.setValue(false, false);
      return;
    }
    
    if (checked) {
      checkConstructionClass.setDisabled(true);
      changeButton.style().set('shown', false);
      statAreaCheckbox.style().set('shown', false);
      
      var timeSteps = getTimeSteps();
      var algo = classifierSelect.getValue();
      var params = getAlgoParams();
      
      timeSteps.forEach(function(step) {
        var img = createComposite(step.start, step.end, table_ThuDuc);
        var classified = classifyLandCover(img, algo, selectedGeometry, params);
        
        var builtValue = landClasses
          .filter(function(c){ return c.name === 'Đất xây dựng'; })[0].value;
        var displayImage = classified                           
          .where(classified.eq(1).or(classified.eq(3)).or(classified.eq(4)), 1)                                      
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
          'Phân loại công trình - ' + step.label
        );
        mapPanel.layers().add(layer);
        constructionLayers.push(layer);
        classifiedStepImages.push({
          step: step.label,
          image: classifiedFixed
        });
      });
      addLegendConstruction("Building");
    } 
    else {
      checkConstructionClass.setDisabled(false);
      changeButton.style().set('shown', true);
      statAreaCheckbox.style().set('shown', true);
      
      constructionLayers.forEach(function(layer) { mapPanel.layers().remove(layer); });
      constructionLayers = [];
      classifiedStepImages = [];
      if (legendConstructionPanel) { mapPanel.remove(legendConstructionPanel); legendConstructionPanel = null; }
    }
  }
});

var checkConstructionClass2 = checkConstruction2;
mainPanel.add(checkConstructionClass2);

// ============================================================================
// 5. BIẾN ĐỘNG LỚP PHỦ BỀ MẶT
// ============================================================================

mainPanel.add(ui.Label('5) Xem biến động công trình xây dựng', 
  { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));

var changeButton = ui.Checkbox({
  label: 'Biến động lớp phủ bề mặt',
  style: { margin: '4px 0 0 16px' },
  onChange: function(v) {
    if (v) {
      if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        changeButton.setValue(false, false);
        return;
      }
      else if (classifiedStepImages.length === 1) {
        alert('Thời điểm không hợp lệ!');
        changeButton.setValue(false, false);
        return;
      }
      
      clearChangeLayers();
      mapPanel.add(legendIncreasePanel);
      mapPanel.add(legendDecreasePanel);
      addChangeLayersSequential(classifiedStepImages, landClasses, selectedGeometry);
    } 
    else {
      clearChangeLayers();
      mapPanel.remove(legendIncreasePanel);
      mapPanel.remove(legendDecreasePanel);
      NoDataForChaneDetect.style().set('shown', false);
    }
  }
});
mainPanel.add(changeButton);

// ============================================================================
// 6. BIẾN ĐỘNG CÔNG TRÌNH XÂY DỰNG
// ============================================================================

var checkChange = ui.Checkbox({
  label: 'Biến động công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) { 
      checkChange.setValue(false, false); 
      return; 
    }
    
    if (checked) {
      if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        checkChange.setValue(false, false);
        return;
      }
      
      for (var i = 0; i < classifiedStepImages.length - 1; i++) {
        var fromInfo = classifiedStepImages[i];
        var toInfo   = classifiedStepImages[i+1];
        var img1 = fromInfo.image;
        var img2 = toInfo.image;
        var step1 = fromInfo.step;
        var step2 = toInfo.step;
        var changeImg = calculateMatrixChange(img1, img2);
        
        var layer = ui.Map.Layer(changeImg, {
          min: -1, max: 2,
          palette: ['blue', 'fffacd', 'red', 'gray']
        }, 'Biến động: ' + step1 + ' - ' + step2);

        mapPanel.layers().add(layer);
        changeLayers.push(layer);
      }

      addLegendChange();
    } 
    else {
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

mainPanel.add(checkChange);

// ============================================================================
// 7. THỐNG KÊ DỮ LIỆU
// ============================================================================

mainPanel.add(ui.Label('6) Thống kê biến động công trình xây dựng', 
  { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));

// 7.1 Thống kê diện tích lớp phủ bề mặt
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
        statAreaCheckbox.setValue(false, false);
        return;
      }

      chartAreaPanel.style().set('shown', true);
      chartAreaPanel.clear();
      chartAreaPanel.add(ui.Label('Đang tính toán...', {color:'gray'}));
      
      var fc = generateAreaStatistics(classifiedStepImages, selectedGeometry);
      
      var chart = ui.Chart.feature.byFeature(fc, 'Label', [
        'Khuyết dữ liệu',
        'Thực vật',
        'Đất xây dựng',
        'Đất trống',
        'Mặt nước'
      ])
        .setChartType('ColumnChart')
        .setOptions({
          title: 'Diện tích các lớp phủ bề mặt (ha)',
          hAxis: { title: 'Thời điểm' },
          vAxis: { title: 'Diện tích (ha)' },
          colors: ['black', 'green', 'red', 'yellow', 'blue'],
          lineWidth: 2,
          pointSize: 4
        });

      chartAreaPanel.clear();
      chartAreaPanel.add(chart);

      // Export CSV
      fc.evaluate(function(result){
        if (!result) return;
        var csvHeader = "Thoi_diem,Khuyet_du_lieu(ha),Thuc_vat(ha),Dat_xay_dung(ha),Dat_trong(ha),Mat_nuoc(ha)\n";

        var csvBody = result.features.map(function(f){
          var p = f.properties;
          return p['Label'] + "," +
            p['Khuyết dữ liệu'].toFixed(2) + "," +
            p['Thực vật'].toFixed(2) + "," +
            p['Đất xây dựng'].toFixed(2) + "," +
            p['Đất trống'].toFixed(2) + "," +
            p['Mặt nước'].toFixed(2);
        }).join("\n");

        chartAreaPanel.add(createDownloadLinkRow(csvHeader + csvBody));
      });
    }
    else {
      chartAreaPanel.clear();
      chartAreaPanel.style().set('shown', false);
    }
  }
});

mainPanel.add(statAreaCheckbox);
mainPanel.add(chartAreaPanel);

// 7.2 Thống kê diện tích công trình xây dựng
var statAreaBuildCheckbox = ui.Checkbox({
  label: 'Diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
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

    var totalArea = selectedGeometry.area({ maxError: 1 }).divide(10000);
    var fc = generateBuildingAreaStatistics(classifiedStepImages, selectedGeometry, totalArea);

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

    fc.evaluate(function(result) {
      if (!result) return;

      var csv = "Thoi_Diem,Cong_Trinh_XD(ha),Cac_Loai_Khac(ha),Khuyet_Du_Lieu(ha)\n";

      csv += result.features.map(function(f) {
        var p = f.properties;
        return [
          p.Label,
          p['Công trình xây dựng'].toFixed(2),
          p['Các loại khác'].toFixed(2),
          p['Khuyết dữ liệu'].toFixed(2)
        ].join(',');
      }).join('\n');

      chartAreaBuildPanel.add(createDownloadLinkRow(csv));
    });
  }
});

mainPanel.add(statAreaBuildCheckbox);
mainPanel.add(chartAreaBuildPanel);

// 7.3 Thống kê biến động diện tích
var statChangeCheckbox = ui.Checkbox({
  label: 'Biến động diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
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

      var fc = generateChangeStatistics(classifiedStepImages, selectedGeometry);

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

      fc.evaluate(function(result) {
        if (!result || !result.features) return;

        var csvHeader = "Giai_Doan,Khong_Doi(ha),Thu_Hep(ha),Mo_Rong(ha),Khong_Xac_Dinh(ha)\n";

        function num(v) {
          return (v !== undefined && v !== null && !isNaN(v))
            ? Number(v).toFixed(2)
            : "0.00";
        }

        var csvBody = result.features.map(function(f) {
          var p = f.properties || {};
          return (p['Label'] || '') + "," +
            num(p['Không đổi']) + "," +
            num(p['Thu hẹp']) + "," +
            num(p['Mở rộng']) + "," +
            num(p['Không xác định']);
        }).join("\n");

        chartChangePanel.add(createDownloadLinkRow(csvHeader + csvBody));
      });
    } 
    else {
      chartChangePanel.clear();
      chartChangePanel.style().set('shown', false);
    }
  }
});

mainPanel.add(statChangeCheckbox);
mainPanel.add(chartChangePanel);

// ============================================================================
// 8. XUẤT DỮ LIỆU GEOJSON
// ============================================================================

mainPanel.add(ui.Label('7) Xuất dữ liệu biến động công trình xây dựng (GeoJSON)', 
  { fontWeight: 'bold', fontSize: '14px', margin: '10px 0 5px 0' }));

// 8.1 Export diện tích công trình
var exportAreaCheckbox = ui.Checkbox({
  label: 'Diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) { 
      exportAreaCheckbox.setValue(false, false); 
      return; 
    }
    
    if (checked) {
      exportAreaPanel.style().set('shown', true);
      exportAreaPanel.clear();
      exportAreaPanel.add(ui.Label('Đang tạo link tải...', {color: 'gray'}));
      
      var timeSteps = getTimeSteps();
      exportAreaPanel.clear();
      
      if (timeSteps.length < 2) {
        alert('Cần ít nhất 2 mốc thời gian!');
        exportAreaCheckbox.setValue(false, false);
        return;
      }
      
      if (!classifiedStepImages || classifiedStepImages.length === 0) {
        alert('Vui lòng chạy phân loại trước!');
        exportAreaCheckbox.setValue(false, false);
        return;
      }
      
      classifiedStepImages.forEach(function(item) {
        var stepLabel = item.step;         
        var cls = ee.Image(item.image);
        
        var finalVector = exportBuildingGeometry(cls, selectedGeometry, stepLabel, landClasses);
        var label = stepLabel + ": ";
        
        exportAreaPanel.add(createGeoJSONLinkRow(label, finalVector));
      });
    } 
    else {
      exportAreaPanel.clear();
      exportAreaPanel.style().set('shown', false);
    }
  }
});

mainPanel.add(exportAreaCheckbox);
mainPanel.add(exportAreaPanel);

// 8.2 Export biến động
var exportChangeCheckbox = ui.Checkbox({
  label: 'Biến động diện tích công trình xây dựng',
  style: { margin: '4px 0 0 16px' },
  onChange: function(checked) {
    if (!checkGeometryOrShowError()) { 
      exportChangeCheckbox.setValue(false, false); 
      return; 
    }
    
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
        exportChangeCheckbox.setValue(false, false);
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

        var finalVector = exportChangeGeometry(changeImg, selectedGeometry, landClasses);
        var labelRow = labelStep + ": ";
        
        exportChangePanel.add(createGeoJSONLinkRow(labelRow, finalVector));
      }
    } 
    else {
      exportChangePanel.clear();
      exportChangePanel.style().set('shown', false);
    }
  }
});

mainPanel.add(exportChangeCheckbox);
mainPanel.add(exportChangePanel);

// ============================================================================
// 9. KHỞI TẠO GỌI CẬP NHẬT UI
// ============================================================================

// Reset UI theo tần suất mặc định
renderTimeSelectors('Năm', timeSelectPanel);

// ============================================================================
// 10. HIỂN THỊ GIAO DIỆN CUỐI CÙNG
// ============================================================================

ui.root.clear();
ui.root.add(ui.SplitPanel(mainPanel, mapPanel));
