import { toPlainReport } from "./workReportHtml";

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toFa(num) {
  return String(num || 0).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; });
}

function formatPersianDate(dateStr) {
  if (!dateStr) return '—';
  try {
    var iso = String(dateStr);
    var d = /^\d{4}-\d{2}-\d{2}$/.test(iso)
      ? new Date(iso + 'T12:00:00+03:30')
      : new Date(iso);
    return d.toLocaleDateString('fa-IR', { timeZone: 'Asia/Tehran', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) { return dateStr; }
}

function formatPersianDateTime(dateStr) {
  if (!dateStr) return '—';
  try {
    var d = dateStr instanceof Date ? dateStr : new Date(dateStr);
    var datePart = d.toLocaleDateString('fa-IR', { timeZone: 'Asia/Tehran', day: 'numeric', month: 'long', year: 'numeric' });
    var timePart = d.toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' });
    return datePart + ' - ساعت ' + timePart;
  } catch (e) { return dateStr; }
}

function dayBody(report) {
  var locked = report.is_historical_locked || report.status === "historical_locked";
  return (
    '<div class="section-title">' + formatPersianDate(report.report_date) +
      (report.created_date ? ' · ثبت ' + formatPersianDateTime(report.created_date) : '') +
      (locked ? '<span class="status-badge status-locked">فقط قابل مشاهده</span>' : '<span class="status-badge status-today">ثبت‌شده</span>') +
    '</div>' +
    '<div class="report-text plain">' + (escapeHtml(toPlainReport(report.work_report_text)) || '—') + '</div>'
  );
}

export function activeDailyReports(rows) {
  return (rows || [])
    .filter(function (r) { return r && r.status !== "archived"; })
    .sort(function (a, b) { return String(b.report_date || "").localeCompare(String(a.report_date || "")); });
}

export function buildReportHtml(report, allReports) {
  var reports = activeDailyReports(allReports && allReports.length ? allReports : (report ? [report] : []));
  var head = reports[0] || report || {};
  var days = reports.map(dayBody).join("") || dayBody(head);
  return '<!DOCTYPE html>' +
    '<html dir="rtl" lang="fa">' +
    '<head>' +
      '<meta charset="UTF-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<title>گزارش کار روزانه</title>' +
      '<style>' +
        '@import url("/fonts/vazirmatn.css");' +
        '* { margin: 0; padding: 0; box-sizing: border-box; }' +
        'body { font-family: Vazirmatn, Tahoma, Geneva, sans-serif; padding: 20px; color: #151C1F; line-height: 1.8; }' +
        '.header { text-align: center; border-bottom: 3px solid #32B8A6; padding-bottom: 20px; margin-bottom: 30px; }' +
        '.logo { display: inline-block; width: 56px; height: 56px; border-radius: 16px; overflow: hidden; margin-bottom: 10px; }' +
        '.title { font-size: 22px; font-weight: 800; color: #151C1F; }' +
        '.subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }' +
        '.info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 25px; }' +
        '@media (max-width: 600px) { .info-grid { grid-template-columns: 1fr; } body { padding: 12px; } .title { font-size: 18px; } }' +
        '.info-item { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; }' +
        '.info-label { font-size: 11px; color: #64748b; margin-bottom: 4px; }' +
        '.info-value { font-size: 14px; font-weight: 600; }' +
        '.section-title { font-size: 14px; font-weight: 700; color: #163a6a; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; }' +
        '.report-text { border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; font-size: 14px; word-break: break-word; line-height: 2.2; min-height: 120px; margin-bottom: 24px; }' +
        '.report-text.plain { white-space: pre-wrap; }' +
        '.report-text ul, .report-text ol { padding-inline-start: 1.4rem; margin: 0.4em 0 0.8em; }' +
        '.report-text ul { list-style: disc; } .report-text ol { list-style: decimal; }' +
        '.report-text p { margin: 0 0 0.6em; } .report-text h3 { font-size: 16px; margin: 0.8em 0 0.3em; }' +
        '.footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center; }' +
        '.status-badge { display: inline-block; font-size: 11px; padding: 3px 10px; border-radius: 20px; margin-right: 8px; }' +
        '.status-today { background: #fff7ed; color: #c2410c; }' +
        '.status-locked { background: #f1f5f9; color: #475569; }' +
        '.print-btn { display: block; width: 100%; max-width: 300px; margin: 24px auto 0; padding: 14px; background: #ff6b1a; color: #fff; border: none; border-radius: 12px; font-size: 15px; font-weight: 700; font-family: inherit; cursor: pointer; -webkit-appearance: none; }' +
        '@page { size: A4 portrait; margin: 1.5cm; }' +
        '@media print { body { padding: 0; } .no-print { display: none; } .print-btn { display: none; } }' +
      '</style>' +
    '</head>' +
    '<body>' +
      '<div class="header">' +
        '<div class="logo"><img src="/brand/shatouflow-logo.png" width="56" height="56" alt="شاتوفلو"></div>' +
        '<div class="title">گزارش کار روزانه</div>' +
        '<div class="subtitle">سامانه شاتوفلو</div>' +
      '</div>' +
      '<div class="info-grid">' +
        '<div class="info-item"><div class="info-label">نام و نام خانوادگی</div><div class="info-value">' + escapeHtml(head.user_name) + '</div></div>' +
        '<div class="info-item"><div class="info-label">واحد سازمانی</div><div class="info-value">' + escapeHtml(head.department || '—') + '</div></div>' +
        '<div class="info-item"><div class="info-label">تعداد روز ثبت‌شده</div><div class="info-value">' + toFa(reports.length || 1) + '</div></div>' +
        '<div class="info-item"><div class="info-label">آخرین ثبت</div><div class="info-value">' + formatPersianDate(head.report_date) + '</div></div>' +
      '</div>' +
      days +
      '<button class="print-btn no-print" onclick="window.print()">چاپ / ذخیره PDF</button>' +
      '<div class="footer">' +
        'این نسخه در تاریخ ' + formatPersianDateTime(new Date().toISOString()) + ' چاپ شده است.<br>' +
        '© سامانه شاتوفلو — تمامی حقوق محفوظ است.' +
      '</div>' +
    '</body>' +
    '</html>';
}

export function printReport(report) {
  if (!report) return;

  var html = buildReportHtml(report);
  var blob = new Blob([html], { type: 'text/html; charset=utf-8' });
  var url = URL.createObjectURL(blob);

  // Use a hidden iframe to avoid popup-blocker issues in Edge/Safari/mobile.
  try {
    var existing = document.getElementById('__report_print_frame');
    if (existing) existing.remove();
    var iframe = document.createElement('iframe');
    iframe.id = '__report_print_frame';
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(iframe);
    iframe.onload = function () {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (e) {
        // Cross-origin or security error — fall back to new tab
        try { window.open(url, '_blank'); } catch (e2) { window.location.href = url; }
      }
      setTimeout(function () {
        try { iframe.remove(); } catch (e) {}
        try { URL.revokeObjectURL(url); } catch (e) {}
      }, 2000);
    };
    iframe.src = url;
  } catch (e) {
    // Fallback: try new tab, then same-tab navigation
    var win = null;
    try { win = window.open(url, '_blank'); } catch (e2) { win = null; }
    if (win) {
      setTimeout(function () {
        try { win.focus(); win.print(); } catch (e3) {}
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e3) {} }, 1000);
      }, 800);
    } else {
      window.location.href = url;
    }
  }
}