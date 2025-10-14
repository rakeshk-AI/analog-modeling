// src/AnalogResultsStep3.tsx
import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Check, X } from "lucide-react";

/** Props (unchanged) */
export type AnalogResultsStep3Props = {
  rows90: Array<Record<string, string>>;
  allColumns90: string[];
  onBack?: () => void;
  onNext?: () => void;
};

/* ---------- Buckets (same as Step-1/2) ---------- */
const COLUMN_BUCKETS: Record<string, string[]> = {
  "Product & Manufacturer Info": [
    "Brand Name",
    "Generic Name",
    "US Manufacturer (current)",
    "US Manufacturer (at launch)",
    "Market Capitalization of Manufacturer (at Launch)",
    "US Manufacturer Size (Small/Medium/Big)",
  ],
  "Regulatory & Indication Context": [
    "FDA Approval Date",
    "Type of Approval (Accelerated/Conditional)",
    "Pre/Post IRA",
    "Indication",
    "Tumor Type (Solid/Hematological)",
    "Biomarker Driven (Yes/No)",
    "FDA Breakthrough Therapy Designation (Yes/No)",
    "FDA Fast Track Designation (Yes/No)",
    "FDA Priority Review (Yes/No)",
    "Orphan Designation (Yes/No)",
    "Any Other Designation",
    "Class/Type of Drug",
    "Mechanism of Action",
    "Line of Therapy (LOT)",
    "Mode of Administration",
    "Type of Treatment Regimen",
    "Regimen Type (Based on FDA approved indication)",
    "Combination Therapy (Generic/Branded)",
  ],
  "Clinical Trial & Outcomes": [
    "Trial Phase at Approval",
    "Trial Comparator (Placebo/Active Controlled/None)",
    "Trial Comparator Name",
    "Primary Endpoint PFS (Yes/No)",
    "Primary Endpoint PFS (Data)",
    "Primary Endpoint PFS (Trial Comparator Data)",
    "PFS (HR) (Yes/No)",
    "PFS (HR vs Trial Comparator, Data)",
    "Primary Endpoint OS (Yes/No)",
    "Primary Endpoint OS (Data)",
    "Primary Endpoint OS (Trial Comparator Data)",
    "OS (HR) (Yes/No)",
    "OS (HR vs Trial Comparator, Data)",
    "Primary Endpoint ORR (Yes/No)",
    "Primary Endpoint ORR (Data)",
    "Primary Endpoint ORR (Trial Comparator Data)",
    "Primary Endpoint CR (Yes/No)",
    "Primary Endpoint CR (Data)",
    "Primary Endpoint CR (Trial Comparator Data)",
    "Other Primary Endpoint",
    "Other Primary Endpoint (Data)",
    "Other Primary Endpoint (Trial Comparator Data)",
    "Other Primary Endpoint (HR)",
    "Secondary Endpoint OS (Yes/No)",
    "Secondary Endpoint OS Data (median)",
    "Secondary Endpoint OS Data for trial comparator (median)",
    "OS (HR vs Trial Comparator)",
    "Key Secondary Endpoints",
    "Subgroup Analysis (Yes/No)",
    "Subgroup Name",
  ],
  "Safety, Dosing & Economics": [
    "Tolerability (% Discontinuation due to AE)",
    "Key Safety Metrics (Grade 3/4 AEs)",
    "Black Boxed Warnings (Yes/No)",
    "Black Boxed Warnings (Details)",
    "REMS",
    "Dosing Schedule",
    "Treatment Burden (Frequency of Dosing)",
    "Dosing Strategies [Body Surface Area-based Dosing]",
    "Dosing Strategies [Weight-based Dosing]",
    "Dosing Strategies [Step-Up (titration) Dosing]",
    "Dosing Strategies [Precision/Individualized Dosing]",
    "Est. Duration of Therapy (DoT)",
    "Price (Monthly)",
    "Annualized Cost of Therapy",
  ],
  "HTA & Market Access": [
    "Market Size at Launch",
    "Cancer/Tumor",
    "Launch Order within Indication (for patient segment)",
    "Other Approved Products in the Indication (patient segment)",
    "Launch Order within Class",
    "Other Approved Products with Same Indication and Class (if applicable)",
    "NCCN Guideline Inclusion (Current Recommendation Rating)",
    "FR Comparators",
    "FR Outcome",
    "SMR Score",
    "ASMR Score",
    "Additional FR Benefit Assessment",
    "FR HTA Source",
    "DE Comparators",
    "DE Outcome",
    "DE Additional Benefit Rating",
    "DE HTA Source",
    "DE Additional Benefit Assessment Resolution",
    "Level of Incremental Benefit",
    "Incremental Benefit Reasoning",
  ],
};

/* ---------- Local Stepper (matches Steps 1/2) ---------- */
function Stepper({ step }: { step: number }) {
  const steps = [
    { id: 1, label: "Project define" },
    { id: 2, label: "View data & modeling" },
    { id: 3, label: "Review analogs" },
  ];
  return (
    <div className="w-full mb-6">
      <div className="flex items-center w-full px-2 sm:px-4 md:px-6">
        {steps.map((s, idx) => (
          <React.Fragment key={s.id}>
            {/* step pill (doesn't stretch) */}
            <div
              className={`shrink-0 relative flex items-center gap-2 px-4 py-2.5 rounded-full border
                ${step === s.id ? "bg-primary/10 border-primary" : "bg-muted border-border"}`}
            >
              <div
                className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold
                  ${step >= s.id ? "bg-primary text-primary-foreground" : "bg-muted-foreground/20 text-foreground"}`}
              >
                {step > s.id ? <Check className="h-4 w-4" /> : s.id}
              </div>
              <span className="text-sm font-medium whitespace-nowrap">{s.label}</span>
            </div>

            {/* connector stretches to use remaining space */}
            {idx < steps.length - 1 && (
              <div className="flex-1 h-px bg-border mx-2 sm:mx-4 md:mx-6" />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

/* ---------- Helper: build dummy target record across 90 cols ---------- */
const TARGET_DEFAULTS: Partial<Record<string, string>> = {
  Region: "US",
  Indication: "Lung Cancer",
  "Cancer/Tumor": "Lung Cancer",
  "Line of Therapy (LOT)": "1L",
  "Mechanism of Action": "EGFR TKI",
  "Mode of Administration": "Oral",
  "Class/Type of Drug": "Small Molecule",
  "Regimen Type (Based on FDA approved indication)": "Monotherapy",
  "Type of Treatment Regimen": "Monotherapy",
  "Biomarker Driven (Yes/No)": "Yes",
  "FDA Approval Date": "2019-01-01",
  "Type of Approval (Accelerated/Conditional)": "Standard",
  "Trial Phase at Approval": "Phase 3",
  "Trial Comparator (Placebo/Active Controlled/None)": "Active Controlled",
  "Primary Endpoint PFS (Yes/No)": "Yes",
  "Primary Endpoint OS (Yes/No)": "Yes",
  "Primary Endpoint ORR (Yes/No)": "Yes",
  "Primary Endpoint CR (Yes/No)": "No",
  "OS (HR) (Yes/No)": "Yes",
  "PFS (HR) (Yes/No)": "Yes",
  REMS: "No",
  "US Manufacturer Size (Small/Medium/Big)": "Big",
};

function buildTargetRecord(allCols: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of allCols) {
    if (TARGET_DEFAULTS[c] != null) {
      out[c] = String(TARGET_DEFAULTS[c]);
    } else if (/yes\/no/i.test(c)) {
      out[c] = "Yes";
    } else if (/date/i.test(c)) {
      out[c] = "2019-01-01";
    } else if (/price|cost/i.test(c)) {
      out[c] = "$12,000";
    } else if (/manufacturer/i.test(c)) {
      out[c] = "AcmeBio";
    } else if (/comparator/i.test(c)) {
      out[c] = "Placebo";
    } else if (/duration|DoT/i.test(c)) {
      out[c] = "8 mo";
    } else {
      out[c] = "—";
    }
  }
  return out;
}

function eq(a: any, b: any) {
  const na = String(a ?? "").trim().toLowerCase();
  const nb = String(b ?? "").trim().toLowerCase();
  return na === nb;
}

/* ---------- Component ---------- */
type Sort = { key: string; dir: "asc" | "desc" };

export default function AnalogResultsStep3({
  rows90,
  allColumns90,
  onBack,
  onNext,
}: AnalogResultsStep3Props) {
  const [threshold, setThreshold] = useState(32);
  const [showAnalogsOnly, setShowAnalogsOnly] = useState(false);
  const target90 = useMemo(() => buildTargetRecord(allColumns90), [allColumns90]);

  // FRONT + ALL + Action
  const FRONT = [
    "Drug Name",
    "col1",
    "col2",
    "col3",
    "Analog?",
    "Rationale",
    "Impacted Params",
    "Confidence %",
    "Similarity",
  ];
  const STEP3_COLS = useMemo(() => [...FRONT, ...allColumns90, "Action"], [allColumns90]);

  // Create table rows from the 90-col records
  const step3Rows = useMemo(() => {
    return rows90.map((r) => {
      const drug = r["Brand Name"] ?? r["Generic Name"] ?? r["ID Number"] ?? "—";
      const col1 = r["Cancer/Tumor"] ?? r["Indication"] ?? "—";
      const col2 = r["Region"] ?? "US";
      const col3 = r["Line of Therapy (LOT)"] ?? "—";
      const rationale = "Mechanistic match";
      const impacted = ["indication", "lot", "biomarker"];
      const confidence = 80 + Math.floor(Math.random() * 15);
      const similarity = 60 + Math.floor(Math.random() * 40);
      return {
        __drug: drug,
        __col1: col1,
        __col2: col2,
        __col3: col3,
        __analog: Math.random() < 0.5 ? "yes" : "no",
        __rationale: rationale,
        __impacted: impacted,
        __confidence: confidence,
        __similarity: similarity,
        __record: r,
      };
    });
  }, [rows90, threshold]);

  // Replace your existing `filtered` with this:
  const filtered = useMemo(() => {
    // keep only rows whose Similarity >= threshold
    let arr = step3Rows.filter((x) => (Number(x.__similarity) || 0) >= threshold);

    // optional extra filter: only rows marked analog
    if (showAnalogsOnly) arr = arr.filter((x) => x.__analog === "yes");

    return arr;
  }, [step3Rows, threshold, showAnalogsOnly]);


  const [sort, setSort] = useState<Sort>({ key: "Similarity", dir: "desc" });
  function toggleSort(key: string) {
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));
  }
  const sorted = useMemo(() => {
    const arr = [...filtered];
    const { key, dir } = sort;
    const isFront = FRONT.includes(key);
    arr.sort((a, b) => {
      const av = isFront ? valueFromFrontKey(a, key) : String(a.__record[key] ?? "");
      const bv = isFront ? valueFromFrontKey(b, key) : String(b.__record[key] ?? "");
      const na = Number(av);
      const nb = Number(bv);
      let cmp: number;
      if (!Number.isNaN(na) && !Number.isNaN(nb)) cmp = na - nb;
      else cmp = String(av).localeCompare(String(bv), undefined, { sensitivity: "base" });
      return dir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [filtered, sort]);

  function valueFromFrontKey(r: any, key: string) {
    switch (key) {
      case "Drug Name":
        return r.__drug;
      case "col1":
        return r.__col1;
      case "col2":
        return r.__col2;
      case "col3":
        return r.__col3;
      case "Analog?":
        return r.__analog;
      case "Rationale":
        return r.__rationale;
      case "Impacted Params":
        return Array.isArray(r.__impacted) ? r.__impacted.join(", ") : String(r.__impacted ?? "");
      case "Confidence %":
        return r.__confidence;
      case "Similarity":
        return r.__similarity;
      default:
        return "";
    }
  }

  /* ----- CSV export (unchanged) ----- */
  function exportCSV() {
    const headers = STEP3_COLS.filter((c) => c !== "Action");
    const rows = sorted.map((r) => {
      const out: Record<string, string> = {};
      headers.forEach((h) => {
        if (FRONT.includes(h)) out[h] = String(valueFromFrontKey(r, h) ?? "");
        else out[h] = String(r.__record[h] ?? "");
      });
      return out;
    });
    const csv = [
      headers.join(","),
      ...rows.map((row) =>
        headers.map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "analog-results.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ---------- Compare slide-over state ---------- */
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareRow, setCompareRow] = useState<any | null>(null);

  function openCompare(row: any) {
    setCompareRow(row);
    setCompareOpen(true);
    document.body.style.overflow = "hidden";
  }
  function closeCompare() {
    setCompareOpen(false);
    setCompareRow(null);
    document.body.style.overflow = "";
  }

  return (
    <div className="w-screen max-w-none px-4 md:px-6 py-6 md:py-8">
      {/* Header (logo + trail) to mirror Steps 1/2 */}
      {/* <div className="flex items-center justify-between mb-6">
        <div className="flex items-baseline gap-3 md:gap-4 text-sm">
          <span className="text-emerald-600 font-extrabold text-2xl leading-none">AssetNAV</span>
          <span className="text-muted-foreground">/</span>
          <span className="text-muted-foreground">Analog Project</span>
          <span className="text-muted-foreground">/</span>
          <span className="font-semibold text-lg">Run analog analysis</span>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div className="text-muted-foreground">
            Updated on: <span className="text-foreground font-medium">02 May 2025</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
              RK
            </div>
            <div className="leading-tight">
              <div className="font-medium">Rakesh Kumar</div>
              <div className="text-muted-foreground">rakesh.kumar@inizio.com</div>
            </div>
          </div>
        </div>
      </div> */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3 md:gap-4 text-sm">
          <img
            src="/asstenav.png"
            alt="AssetNAV logo"
            className="h-8 md:h-10 lg:h-12 w-auto select-none"
            draggable={false}
          />
          <span className="text-muted-foreground">/</span>
          <span className="text-muted-foreground text-lg">Analog Project</span>
          <span className="text-muted-foreground">/</span>
          <span className="font-semibold text-lg">Create Project</span>
        </div>

        {/* right side unchanged */}
        <div className="flex items-center gap-6 text-sm">
          <div className="text-muted-foreground">
            Updated on: <span className="text-foreground font-medium">13 Oct 2025</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
              RK
            </div>
            <div className="leading-tight">
              <div className="font-medium">Rakesh Kumar</div>
              <div className="text-muted-foreground">rakesh.kumar@inizio.com</div>
            </div>
          </div>
        </div>
      </div>

      <Stepper step={3} />

      {/* Top controls */}
      <Card>
        <CardContent className="pt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <label className="text-sm text-muted-foreground">Threshold</label>
            <input
              type="range"
              min={0}
              max={100}
              value={threshold}
              onChange={(e) => setThreshold(parseInt(e.target.value, 10))}
            />
            <span className="text-sm font-medium">{threshold}%</span>

            <label className="ml-6 flex items-center gap-2 text-sm">
              <Checkbox
                checked={showAnalogsOnly}
                onCheckedChange={(v: any) => setShowAnalogsOnly(!!v)}
              />
              Show analogs only
            </label>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={exportCSV}>
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="mt-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Analog Results <span className="text-muted-foreground font-normal">({sorted.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="h-[560px] sm:h-[520px] md:h-[580px] lg:h-[640px] overflow-y-auto">
              <table className="min-w-[220rem] w-full text-sm table-auto">
                <thead>
                  <tr className="text-left border-b">
                    {STEP3_COLS.map((c) => (
                      <th
                        key={c}
                        onClick={() => (c !== "Action" ? toggleSort(c) : undefined)}
                        className={[
                          "py-3 pr-4 whitespace-nowrap sticky top-0 bg-card z-20 text-xs font-semibold tracking-wide select-none",
                          c === "Drug Name" ? "left-0" : "",
                          c === "Action" ? "right-0" : "",
                          c === "Action" || c === "Drug Name" ? "bg-card" : "",
                          c !== "Action" ? "cursor-pointer" : "cursor-default",
                        ].join(" ")}
                        title={c !== "Action" ? "Sort" : ""}
                      >
                        {c}
                        {sort.key === c ? (sort.dir === "asc" ? " ▲" : " ▼") : ""}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {sorted.map((r, idx) => (
                    <tr
                      key={idx}
                      className="border-b last:border-0 align-top odd:bg-muted/30 hover:bg-muted/50"
                    >
                      {STEP3_COLS.map((c) => {
                        const isLeft = c === "Drug Name";
                        const isRight = c === "Action";
                        return (
                          <td
                            key={c}
                            className={[
                              "py-2.5 pr-4 whitespace-nowrap",
                              isLeft ? "sticky left-0 bg-card z-10" : "",
                              isRight ? "sticky right-0 bg-card z-10" : "",
                            ].join(" ")}
                          >
                            {c === "Drug Name" && r.__drug}
                            {c === "col1" && r.__col1}
                            {c === "col2" && r.__col2}
                            {c === "col3" && r.__col3}
                            {c === "Analog?" && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs ${r.__analog === "yes"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-red-100 text-red-700"
                                  }`}
                              >
                                {r.__analog}
                              </span>
                            )}
                            {c === "Rationale" && r.__rationale}
                            {c === "Impacted Params" &&
                              (Array.isArray(r.__impacted)
                                ? r.__impacted.join(", ")
                                : String(r.__impacted ?? ""))}
                            {c === "Confidence %" && `${r.__confidence}`}
                            {c === "Similarity" && `${r.__similarity}%`}
                            {allColumns90.includes(c) && (r.__record[c] ?? "—")}
                            {c === "Action" && (
                              <Button size="sm" variant="outline" onClick={() => openCompare(r)}>
                                Compare
                              </Button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer actions */}
          <div className="mt-4 flex items-center justify-between">
            <Button variant="secondary" onClick={onBack}>
              Back
            </Button>
            <Button onClick={onNext}>Next: Select & Finalize</Button>
          </div>
        </CardContent>
      </Card>

      {/* -------- Slide-over Compare Panel -------- */}
      {/* -------- Slide-over Compare Panel -------- */}
      {compareOpen && compareRow && (
        <div className="fixed inset-0 z-50">
          {/* backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={closeCompare}
            aria-hidden="true"
          />
          {/* panel */}
          <div
            role="dialog"
            aria-modal="true"
            className="absolute right-0 top-0 h-full w-full max-w-5xl bg-card border-l shadow-xl transform transition-transform duration-300 translate-x-0 flex flex-col"
          >
            {/* keep header outside the scroll area */}
            <div className="flex items-center justify-between p-4 border-b bg-card z-10 shrink-0">
              <div>
                <div className="text-xs text-muted-foreground">Side-by-side comparison</div>
                <div className="text-lg font-semibold">
                  Target Drug vs <span className="text-foreground">{compareRow.__drug}</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={closeCompare} aria-label="Close">
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* scrollable content */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 overscroll-contain">
              {Object.entries(COLUMN_BUCKETS).map(([bucket, fields]) => {
                const showFields = fields.filter((f) => allColumns90.includes(f));
                if (!showFields.length) return null;

                const matches = showFields.filter((f) => eq(target90[f], compareRow.__record[f]));
                const mismatches = showFields.filter((f) => !eq(target90[f], compareRow.__record[f]));
                const rationale = `${matches.length}/${showFields.length} fields match${mismatches.length ? `; differs: ${mismatches.slice(0, 5).join(", ")}${mismatches.length > 5 ? "…" : ""}` : ""
                  }`;

                return (
                  <div key={bucket} className="mb-6 border rounded-xl">
                    <div className="px-4 py-2.5 border-b bg-muted/40 text-sm font-semibold uppercase tracking-wide">
                      {bucket}
                    </div>

                    <div className="p-3">
                      <div className="grid grid-cols-[280px,1fr,1fr] gap-2 items-start text-sm">
                        <div className="text-[11px] uppercase text-muted-foreground tracking-wide" />
                        <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Target Drug</div>
                        <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Selected Row</div>

                        {showFields.map((f) => {
                          const t = target90[f];
                          const a = compareRow.__record[f];
                          const ok = eq(t, a);
                          const base = "rounded-md px-2 py-1";
                          const clsOk = ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700";
                          return (
                            <React.Fragment key={f}>
                              <div className="py-1 pr-2 text-muted-foreground">{f}</div>
                              <div className={`${base} ${clsOk}`}>{t ?? "—"}</div>
                              <div className={`${base} ${clsOk}`}>
                                <span className="inline-flex items-center gap-1">
                                  {ok ? (
                                    <Check className="h-3.5 w-3.5" />
                                  ) : (
                                    <span className="inline-block h-3.5 w-3.5 rounded-full bg-red-500" />
                                  )}
                                  {a ?? "—"}
                                </span>
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>

                      {/* Category rationale styled nicely */}
                      <div className="mt-3 text-xs">
                        <div className="rounded-md bg-muted/60 px-2 py-1.5">
                          <span className="font-medium">Category rationale:</span> {rationale}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
