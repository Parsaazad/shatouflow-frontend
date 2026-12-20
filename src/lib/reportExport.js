import { toPlain } from "./workReportHtml";

function faNum(n) {
  return String(n || 0).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

function faDuration(seconds) {
  const s = Number(seconds || 0);
  if (s <= 0) return '—';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0 && m > 0) return faNum(h) + ' ساعت و ' + faNum(m) + ' دقیقه';
  if (h > 0) return faNum(h) + ' ساعت';
  return faNum(m) + ' دقیقه';
}

function faDateTime(d) {
  if (!d) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    }).format(new Date(d));
  } catch { return d; }
}

function sanitizeFileName(name) {
  return String(name || 'گزارش').replace(/[\\/:*?"<>|]/g, '_').trim();
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "download";
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  // A file click can push or replace a history entry. Back then lands on the
  // login document and looks like a logout. Put the current page behind that
  // entry and drop the extra ones immediately after the click.
  const lengthBefore = window.history.length;
  try { window.history.pushState(window.history.state, "", window.location.href); } catch (e) {}
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    const extra = window.history.length - lengthBefore;
    if (extra > 0) window.history.go(-extra);
  }, 0);
  window.setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 5000);
}

export function exportMemberTxt(member, dateLabel) {
  const lines = [];
  const sep = '═'.repeat(50);
  lines.push(sep);
  lines.push('  گزارش فعالیت فردی — شاتوفلو');
  lines.push(sep);
  lines.push(`نام: ${member.full_name}`);
  lines.push(`واحد سازمانی: ${member.department || '—'}`);
  lines.push(`بازه گزارش: ${dateLabel || '—'}`);
  lines.push(`زمان فعال: ${faDuration(member.stats?.active_time_seconds)}`);
  const dailies = member.daily_reports?.length ? member.daily_reports : (member.daily_report ? [member.daily_report] : []);
  dailies.forEach((r) => {
    lines.push('');
    lines.push(r.report_date_fa || r.report_date || '');
    if (r.created_at_fa) lines.push(`ثبت: ${r.created_at_fa}`);
    if (r.work_report_text) lines.push(toPlain(r.work_report_text));
  });
  lines.push(sep);
  lines.push(`  تولید شده در: ${faDateTime(new Date().toISOString())}`);
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFileName(member.full_name)}.txt`);
}

export async function exportMemberExcel() {
  const res = await fetch("/api/v1/reports/excel", { credentials: "include" });
  if (!res.ok) throw new Error("خروجی اکسل در دسترس نیست");
  const blob = await res.blob();
  triggerDownload(blob, "shatouflow-report.xlsx");
}
