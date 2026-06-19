/**
 * Advanced Data Integrity & Dashboard Aggregation Engine
 * Automatically cleans raw telemetry/project rows, strips anomalies, 
 * and recalculates structural dashboard metrics.
 */

function runDataCleaningPipeline() {
  var SPREADSHEET_ID = "TARGET_SPREADSHEET_DATABASE_ID";
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  
  var rawDataSheet = ss.getSheetByName("RAW_DATA_INPUT");
  var dashboardSheet = ss.getSheetByName("OPERATIONAL_DASHBOARD");
  
  if (!rawDataSheet || !dashboardSheet) {
    Logger.log("Pipeline Failure: Target sheets are missing from schema blueprint.");
    return;
  }
  
  // 1. Ingest Data Matrix
  var lastRow = rawDataSheet.getLastRow();
  if (lastRow < 2) {
    Logger.log("Data Integrity: No raw execution rows detected.");
    return;
  }
  
  var dataRange = rawDataSheet.getRange(2, 1, lastRow - 1, 6); // Assumes 6 core metric columns
  var dataset = dataRange.getValues();
  
  // Storage arrays for cleaned/filtered profiles
  var sanitizedRows = [];
  var metricsSummary = {
    totalProcessed: 0,
    anomaliesDropped: 0,
    approvedTotal: 0,
    referredTotal: 0,
    totalVolumeAmount: 0
  };
  
  Logger.log("Initializing data parsing algorithms...");

  // 2. Data Cleaning Loop (Enforcing Technical Consistency)
  for (var i = 0; i < dataset.length; i++) {
    var row = dataset[i];
    
    var appId = row[0] ? row[0].toString().trim() : "";
    var firstName = row[1] ? row[1].toString().trim() : "";
    var email = row[2] ? row[2].toString().trim() : "";
    var status = row[3] ? row[3].toString().toUpperCase().trim() : "";
    var rawAmount = row[4];
    var trackingTicket = row[5] ? row[5].toString().trim() : "";
    
    // Rule A: Drop structural data rows completely missing identity variables
    if (!appId || !email || email.indexOf("@") === -1) {
      metricsSummary.anomaliesDropped++;
      continue; // Skip malformed row
    }
    
    // Rule B: Sanitize and force numerical types
    var cleanAmount = parseFloat(rawAmount);
    if (isNaN(cleanAmount)) {
      cleanAmount = 0;
    }
    
    // Rule C: Categorize data states for dashboard processing
    if (status === "AUTO-APPROVED" || status === "APPROVED") {
      metricsSummary.approvedTotal++;
    } else if (status.indexOf("REFER") !== -1 || status.indexOf("VERIFY") !== -1) {
      metricsSummary.referredTotal++;
    }
    
    metricsSummary.totalVolumeAmount += cleanAmount;
    metricsSummary.totalProcessed++;
    
    // Build array back with completely clean variables
    sanitizedRows.push([appId, firstName, email, status, cleanAmount, trackingTicket]);
  }
  
  // 3. Overwrite messy range with perfectly structured data rows
  dataRange.clearContent();
  rawDataSheet.getRange(2, 1, sanitizedRows.length, 6).setValues(sanitizedRows);
  
  // 4. Update the Real-Time Operational Dashboard UI View
  // We write directly to exact dashboard grid cells to build real-time metrics
  dashboardSheet.getRange("B4").setValue(metricsSummary.totalProcessed);
  dashboardSheet.getRange("B5").setValue(metricsSummary.anomaliesDropped);
  dashboardSheet.getRange("B6").setValue(metricsSummary.approvedTotal);
  dashboardSheet.getRange("B7").setValue(metricsSummary.referredTotal);
  dashboardSheet.getRange("B8").setValue(metricsSummary.totalVolumeAmount);
  dashboardSheet.getRange("B9").setValue(new Date()); // System last updated timestamp
  
  SpreadsheetApp.flush();
  Logger.log("Pipeline Complete. Dashboard sync layout executed successfully.");
}
