import type { Report } from '../../../types';
import { Card, SectionTitle } from '../components/ui';

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportJson(report: Report) {
  const clean = {
    url: report.url,
    analyzedAt: new Date(report.analyzedAt).toISOString(),
    keyword: report.keyword.keyword,
    score: report.scores.overall,
    categories: report.scores.categories,
    content: report.content,
    readability: report.readability,
    keywordAnalysis: report.keyword,
    technical: report.technical.checks.map((c) => ({ id: c.id, status: c.status, value: c.value })),
    schema: report.schema.entries.map((e) => ({ type: e.type })),
    recommendations: [...report.checklist.critical, ...report.checklist.improvements].map((r) => ({
      severity: r.severity,
      title: r.title,
      how: r.how
    }))
  };
  download('seo-content-report.json', JSON.stringify(clean, null, 2), 'application/json');
}

function exportCsv(report: Report) {
  const rows = [
    ['severity', 'check', 'what', 'why', 'how'],
    ...[...report.checklist.critical, ...report.checklist.improvements, ...report.checklist.passed].map((r) => [
      r.severity,
      r.title,
      r.what,
      r.why,
      r.how
    ])
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  download('seo-content-checklist.csv', csv, 'text/csv');
}

export function ExportView({ report }: { report: Report }) {
  const totals = {
    critical: report.checklist.critical.length,
    improvements: report.checklist.improvements.length,
    passed: report.checklist.passed.length
  };

  const printPdf = () => {
    const content = document.getElementById('print-report');
    if (!content) return;
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>SEO Content Report</title><style>
      body{font-family:system-ui,sans-serif;max-width:760px;margin:32px auto;color:#111;line-height:1.5}
      h1{font-size:22px}h2{font-size:15px;margin-top:24px;border-bottom:1px solid #ddd;padding-bottom:4px}
      .score{font-size:40px;font-weight:800}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
      .box{border:1px solid #ddd;border-radius:8px;padding:10px}
      .rec{margin:6px 0}.sev-c{color:#dc2626}.sev-i{color:#d97706}.sev-p{color:#16a34a}
      @media print{@page{margin:18mm}}
    </style></head><body>`);
    w.document.write(
      `<h1>SEO CONTENT REPORT</h1>
       <p>${report.url}</p>
       <p>Generated ${new Date(report.analyzedAt).toLocaleString()}</p>
       <div class="score">${report.scores.overall}/100 <small style="font-size:14px;font-weight:400">${report.scores.label}</small></div>
       <div class="grid">
         <div class="box">Critical Issues<br><b>${totals.critical}</b></div>
         <div class="box">Recommendations<br><b>${totals.improvements}</b></div>
         <div class="box">Passed Checks<br><b>${totals.passed}</b></div>
       </div>
       <h2>Recommendations</h2>`
    );
    [...report.checklist.critical, ...report.checklist.improvements].forEach((r) => {
      w.document.write(
        `<p class="rec sev-${r.severity[0]}"><b>${r.title}</b> — ${r.how}</p>`
      );
    });
    w.document.write('</body></html>');
    w.document.close();
    setTimeout(() => w.print(), 350);
  };

  return (
    <div className="space-y-3 pb-6">
      <Card>
        <SectionTitle title="Export Report" sub="Share or save the current analysis" />
        <div className="mb-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/[0.04] border border-white/8 py-2">
            <div className="text-lg font-bold text-rose-400">{totals.critical}</div>
            <div className="text-[9.5px] text-white/40">Critical</div>
          </div>
          <div className="rounded-xl bg-white/[0.04] border border-white/8 py-2">
            <div className="text-lg font-bold text-amber-400">{totals.improvements}</div>
            <div className="text-[9.5px] text-white/40">Recommendations</div>
          </div>
          <div className="rounded-xl bg-white/[0.04] border border-white/8 py-2">
            <div className="text-lg font-bold text-emerald-400">{totals.passed}</div>
            <div className="text-[9.5px] text-white/40">Passed</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={() => exportJson(report)} className="btn-accent px-2 py-2 text-[11.5px]">
            JSON
          </button>
          <button type="button" onClick={() => exportCsv(report)} className="btn-accent px-2 py-2 text-[11.5px]">
            CSV
          </button>
          <button type="button" onClick={printPdf} className="btn-accent px-2 py-2 text-[11.5px]">
            PDF
          </button>
        </div>
        <p className="mt-2 text-[10px] text-white/30">
          PDF opens a print-ready report and uses your browser's "Save as PDF" (no external service involved).
        </p>
      </Card>

      <div id="print-report" aria-hidden="true" className="hidden" />
    </div>
  );
}
