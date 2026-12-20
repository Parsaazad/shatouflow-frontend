import { Link } from "react-router-dom";
import { Building2, Phone, MapPin, Download } from "lucide-react";
import { useState } from "react";
import ReportViewer from "@/components/reports/ReportViewer";

export default function CustomerReportCard({ data }) {
  const customer = data?.customer || {};
  const follows = customer.follow_ups || [];
  const [viewer, setViewer] = useState(false);

  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3 mt-2">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
          <Building2 className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold">{customer.name}</p>
          <p className="text-xs text-muted-foreground">{customer.kind_label} · {customer.status_label}</p>
        </div>
      </div>
      <p className="text-sm leading-7 whitespace-pre-wrap">{data?.summary}</p>
      <p className="text-xs text-muted-foreground flex flex-wrap gap-3">
        <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{customer.phone || "—"}</span>
        <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{[customer.city, customer.neighborhood].filter(Boolean).join("، ") || "—"}</span>
      </p>
      {follows.length > 0 && (
        <div className="space-y-2">
          {follows.slice(0, 5).map((f) => (
            <div key={f.id || f.title} className="rounded-xl bg-muted/40 p-3 text-xs leading-6">
              <p className="font-medium">{f.title}</p>
              <p className="text-muted-foreground">{f.channel_label || f.channel} · {f.status}</p>
              {f.happened ? <p className="mt-1">{f.happened}</p> : null}
              {f.remaining ? <p className="mt-1 text-warning">باقی‌مانده: {f.remaining}</p> : null}
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {customer.id && (
          <Link to={`/customers/${customer.id}`} className="inline-flex min-h-11 items-center text-sm text-primary font-medium">
            باز کردن پرونده کامل
          </Link>
        )}
        {(data?.html || data?.file_url) && (
          <button
            type="button"
            onClick={() => setViewer(true)}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium neu-raised px-3 rounded-xl btn-press"
          >
            <Download className="w-4 h-4" /> گزارش HTML
          </button>
        )}
      </div>
      {viewer && (
        <ReportViewer
          html={data.html}
          fileUrl={data.file_url}
          title={`گزارش ${customer.name || ""}`}
          downloadName="customer-report.html"
          onClose={() => setViewer(false)}
        />
      )}
    </div>
  );
}
