import React, { useLayoutEffect, useRef, useMemo, useState, useEffect } from "react";
import { useSpring, motion } from "framer-motion";
import { Check, ChevronRight, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import * as XLSX from "xlsx";
import { ProgressOverlay } from "./ProgressOverlay";
/**
 * FILE 1 of 2
 * ----------------------------------------------
 * This file implements Step 1 (Project define) and Step 2 (View data & modeling).
 * Step 3 (Analog results & finalize) lives in a separate file you will create at:
 *   ./AnalogResultsStep3.tsx
 * From Step 2 we call `onGoToStep3()` (prop) or fallback to window.location.hash.
 */

// ========= Column Model (your buckets) =========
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

// required basics to allow Next on step 1
const REQUIRED_FIELDS = [
    "Indication",
    "Line of Therapy (LOT)",
    "Mechanism of Action",
    "Mode of Administration",
    "Biomarker Driven (Yes/No)",
    "Region",
];

// dropdown option sets
const YES_NO = ["Yes", "No"];
const REGIONS = ["US", "EU", "JP", "CN", "Global"];
const LOTS = ["1L", "2L", "3L+", "Adjuvant", "Maintenance"];
const MODES = ["Oral", "IV", "SC", "IM", "Inhalation", "Topical"];
const REGIMEN_TYPES = ["Monotherapy", "Combination Therapy"];
const INDICATIONS = [
    "Prostate Cancer",
    "Breast Cancer",
    "Lung Cancer",
    "Melanoma",
    "CRC",
    "Ovarian Cancer",
];
const MOAS = [
    "PARP inhibitor",
    "PSMA radioligand",
    "PD-1 inhibitor",
    "CTLA-4 inhibitor",
    "CDK4/6 inhibitor",
    "EGFR TKI",
    "HER2 ADC",
    "BRAF inhibitor",
    "ALK inhibitor",
    "BTK inhibitor",
    "CAR-T",
];
const DRUG_CLASSES = [
    "Small Molecule",
    "Monoclonal Antibody",
    "Antibody-Drug Conjugate (ADC)",
    "Cell Therapy",
    "Gene Therapy",
    "Radioligand",
    "Therapeutic Vaccine",
];

const FIELD_OPTIONS: Record<string, string[]> = {
    Indication: INDICATIONS,
    "Mechanism of Action": MOAS,
    "Line of Therapy (LOT)": LOTS,
    "Mode of Administration": MODES,
    "Regimen Type (Based on FDA approved indication)": REGIMEN_TYPES,
    "Class/Type of Drug": DRUG_CLASSES,
};

// simple NL parser used by chat intake
function parseOneLine(text: string) {
    const out: Record<string, string> = {};
    const lower = text.toLowerCase();
    const indications = ["prostate cancer", "breast cancer", "lung cancer", "melanoma", "crc"];
    const ind = indications.find((i) => lower.includes(i));
    if (ind) out["Indication"] = ind.split(" ").map((s) => s[0].toUpperCase() + s.slice(1)).join(" ");
    if (lower.includes(" 1l") || lower.startsWith("1l") || lower.includes(" 1l ") || lower.endsWith(" 1l")) out["Line of Therapy (LOT)"] = "1L";
    if (lower.includes(" 2l") || lower.startsWith("2l") || lower.includes(" 2l ") || lower.endsWith(" 2l")) out["Line of Therapy (LOT)"] = "2L";
    if (lower.includes(" 3l") || lower.startsWith("3l") || lower.includes(" 3l ") || lower.endsWith(" 3l")) out["Line of Therapy (LOT)"] = "3L";
    if (lower.includes(" us ") || lower.endsWith(" us") || lower.startsWith("us ") || lower.includes(" in us")) out["Region"] = "US";
    if (lower.includes(" eu ") || lower.includes(" europe")) out["Region"] = "EU";
    if (lower.includes("psma+") || lower.includes("her2+") || lower.includes("braf+") || lower.includes("alk+")) out["Biomarker Driven (Yes/No)"] = "Yes";
    if (lower.includes("oral")) out["Mode of Administration"] = "Oral";
    if (lower.includes("iv") || lower.includes("intravenous")) out["Mode of Administration"] = "IV";
    if (lower.includes("subcutaneous") || lower.includes(" sc ")) out["Mode of Administration"] = "SC";
    return out;
}

// ---------- Small UI pieces ----------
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


// function IntakeModeSwitch({ mode, onChange }: { mode: "chat" | "filters"; onChange: (m: "chat" | "filters") => void }) {
//     const options: Array<{ key: "chat" | "filters"; label: string; sub: string }> = [
//         { key: "chat", label: "Chat-driven intake", sub: "Type natural language" },
//         { key: "filters", label: "Filters only", sub: "Fill every column" },
//     ];
//     const idx = options.findIndex((o) => o.key === mode);
//     return (
//         <div className="relative bg-muted rounded-2xl p-1 flex gap-1">
//             {options.map((o) => (
//                 <button
//                     key={o.key}
//                     className={`relative z-10 flex-1 text-left px-4 py-3 rounded-xl transition-colors ${mode === o.key ? "text-foreground" : "text-muted-foreground"
//                         }`}
//                     onClick={() => onChange(o.key)}
//                 >
//                     <div className="text-sm font-semibold">{o.label}</div>
//                     <div className="text-xs opacity-80">{o.sub}</div>
//                 </button>
//             ))}
//             <motion.div
//                 layout
//                 className="absolute top-1 bottom-1 rounded-xl bg-background shadow-sm"
//                 initial={false}
//                 animate={{ left: `${idx * 50}%`, width: "50%" }}
//                 transition={{ type: "spring", stiffness: 400, damping: 35 }}
//             />
//         </div>
//     );
// }
type Mode = "chat" | "filters";

export function IntakeModeSwitch({
    mode,
    onChange,
}: {
    mode: Mode;
    onChange: (m: Mode) => void;
}) {
    const options: Array<{ key: Mode; label: string; sub: string }> = [
        { key: "chat", label: "Chat-driven intake", sub: "Type natural language" },
        { key: "filters", label: "Filters only", sub: "Fill every column" },
    ];
    const idx = mode === "chat" ? 0 : 1;

    // measure exact pill width (no % jitter)
    const trackRef = useRef<HTMLDivElement>(null);
    const [pillW, setPillW] = useState(0);

    useLayoutEffect(() => {
        const update = () => {
            if (!trackRef.current) return;
            setPillW(trackRef.current.clientWidth / options.length);
        };
        update();
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
        ro?.observe(trackRef.current!);
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("resize", update);
            ro?.disconnect();
        };
    }, []);

    // ultra smooth spring
    const x = useSpring(0, { stiffness: 520, damping: 38, mass: 0.6 });
    useEffect(() => {
        x.set(idx * pillW);
    }, [idx, pillW, x]);

    // keyboard a11y
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowLeft" || e.key === "Home") onChange("chat");
        if (e.key === "ArrowRight" || e.key === "End") onChange("filters");
    };

    return (
        <div
            className="relative isolate overflow-hidden rounded-full border bg-muted p-1 shadow-sm"
            role="tablist"
            aria-label="Intake mode"
            onKeyDown={onKeyDown}
        >
            <div ref={trackRef} className="relative flex h-14 w-full items-stretch">
                {/* SLIDING PILL — above track, below text */}
                <motion.div
                    className="absolute inset-y-0 left-0 z-20 rounded-full bg-background shadow-sm pointer-events-none transform-gpu will-change-transform"
                    style={{ x, width: pillW }}
                />

                {options.map((o) => {
                    const active = mode === o.key;
                    return (
                        <button
                            key={o.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => onChange(o.key)}
                            // important: keep background transparent so pill isn't hidden
                            //   className="relative z-30 flex-1 bg-transparent rounded-full px-6 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20 focus-visible:ring-offset-2 focus-visible:ring-offset-muted active:scale-[.99] transition-transform"
                            className="
                    relative z-30 flex-1 rounded-full px-6 text-center
                    bg-transparent
                    border-0 hover:border-0 focus:border-0 active:border-0
                    ring-0 hover:ring-0 focus:ring-0 focus-visible:ring-0
                    outline-none focus:outline-none focus-visible:outline-none
                    shadow-none hover:shadow-none
                    transition-transform active:scale-[.99]
                "
                        >
                            <span
                                className={`block text-[15px] font-semibold leading-tight transition-colors ${active ? "text-foreground" : "text-muted-foreground"
                                    }`}
                            >
                                {o.label}
                            </span>
                            <span
                                className={`block text-xs leading-tight transition-colors ${active ? "text-muted-foreground" : "text-muted-foreground/70"
                                    }`}
                            >
                                {o.sub}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function CapturedPanel({ data }: { data: Record<string, string> }) {
    return (
        <Card className="sticky top-4 h-[calc(100vh-176px)] overflow-y-auto">
            <CardHeader className="pb-2">
                <CardTitle className="text-base">Captured Attributes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
                {Object.entries(COLUMN_BUCKETS).map(([bucket, fields]) => (
                    <div key={bucket} className="border rounded-xl p-3">
                        <div className="text-sm font-bold tracking-wide mb-2 text-foreground uppercase">{bucket}</div>
                        <div className="space-y-2">
                            {fields.map((k) => (
                                <div key={k} className="flex justify-between gap-4 pb-2 border-b last:border-b-0">
                                    <span className="text-muted-foreground">{k}</span>
                                    <span className="font-medium text-right max-w-[55%] truncate" title={data[k] || "—"}>
                                        {data[k] ?? "—"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}

function CategoryDropdowns() {
    const categories = Object.keys(COLUMN_BUCKETS);
    const [sel, setSel] = useState<Record<string, Set<string>>>(() =>
        Object.fromEntries(categories.map((k) => [k, new Set<string>()])) as Record<string, Set<string>>
    );
    const toggle = (cat: string, val: string) =>
        setSel((prev) => {
            const copy = new Set(prev[cat]);
            copy.has(val) ? copy.delete(val) : copy.add(val);
            return { ...prev, [cat]: copy };
        });

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
                <Popover key={cat}>
                    <PopoverTrigger asChild>
                        <button className="w-full text-left rounded-xl border px-5 py-4 hover:bg-muted/50 transition shadow-sm">
                            <div className="text-sm text-muted-foreground">{cat}</div>
                            <div className="text-base font-semibold">{sel[cat].size} selected</div>
                        </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-3">
                        <div className="text-xs font-medium text-muted-foreground mb-2">Select {cat}</div>
                        <div className="max-h-64 overflow-y-auto pr-1 space-y-1">
                            {COLUMN_BUCKETS[cat].map((field) => (
                                <label key={field} className="flex items-center gap-2 px-2 py-2 rounded hover:bg-muted cursor-pointer">
                                    <Checkbox checked={sel[cat].has(field)} onCheckedChange={() => toggle(cat, field)}
                                        className="h-4 w-2" />
                                    <span className="text-sm">{field}</span>
                                </label>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>
            ))}
        </div>
    );
}

// ---------- Main Component (Steps 1 & 2) ----------
type GoToStep3Payload = {
    rows: Array<Record<string, string>>;
    allColumns: string[];
};

// change your component signature to accept the callback
export default function AssetNAVSteps1And2({
    onGoToStep3,
}: {
    onGoToStep3?: (payload: GoToStep3Payload) => void;
}) {
    const [step, setStep] = useState(1);
    const [mode, setMode] = useState<"chat" | "filters">("chat");
    const [showProgress, setShowProgress] = useState<null | "p1p2" | "p2p3">(null);

    // Excel / data-for-step-2 (if you already declared these, keep your version)
    const [uploadedRows, setUploadedRows] = useState<Record<string, string>[]>([]);
    const [uploadedCols, setUploadedCols] = useState<string[]>([]);


    // Build the flat list of all columns (prepend ID + Region)
    const ALL_COLUMNS: string[] = useMemo(() => {
        const base = ["ID Number", "Region"];
        return base.concat(Object.values(COLUMN_BUCKETS).flat());
    }, []);

    // Step 1 form state (prefilled requireds so Next works straight away if desired)
    const [form, setForm] = useState<Record<string, string>>(() => {
        const init: Record<string, string> = {};
        ALL_COLUMNS.forEach((f) => (init[f] = ""));
        init["Region"] = "US";
        init["Indication"] = "Lung Cancer";
        init["Line of Therapy (LOT)"] = "1L";
        init["Mechanism of Action"] = "EGFR TKI";
        init["Mode of Administration"] = "Oral";
        init["Biomarker Driven (Yes/No)"] = "No";
        return init;
    });

    const canNext = REQUIRED_FIELDS.every((f) => (form[f] || "").trim().length > 0);

    // Chat bits
    const [oneLine, setOneLine] = useState("");
    const chips = ["Prostate Cancer", "1L", "US", "PSMA+"];

    const setField = (name: string, v: string) => setForm((p) => ({ ...p, [name]: v }));

    // Step transitions with progress overlays (5s)
    function next() {
        if (step === 1) {
            if (!canNext) return;
            setShowProgress("p1p2");
            window.setTimeout(() => {
                setShowProgress(null);
                setStep(2);
            }, 4000);
            return;
        }
        if (step === 2) {
            setShowProgress("p2p3"); // keep your popup
            window.setTimeout(() => {
                setShowProgress(null);

                // Use uploaded data if present, otherwise the step-2 demo rows/columns
                const rowsForStep3 =
                    uploadedRows && uploadedRows.length ? uploadedRows : sortedStep2;
                const colsForStep3 =
                    uploadedCols && uploadedCols.length ? uploadedCols : ALL_COLUMNS;

                if (onGoToStep3) {
                    // IMPORTANT: use the original keys defined in your GoToStep3Payload
                    onGoToStep3({ rows: rowsForStep3, allColumns: colsForStep3 });
                } else {
                    setStep(3);
                }
            }, 4000); // keep your 1s or whatever you use
            return;
        }

    }
    function back() {
        if (!showProgress) setStep((s) => Math.max(1, s - 1));
    }

    // ---------- Step 2 demo data (exactly Lung Cancer, 1L; 10 rows) ----------

    // Excel-backed rows for Step 2 table
    const [lungRows, setLungRows] = useState<Array<Record<string, string>>>([]);

    useEffect(() => {
        let cancelled = false;

        async function loadExcel() {
            try {
                // file lives in /public
                const resp = await fetch("/assetnav_synthetic_dataset_30rows.xlsx");
                const buf = await resp.arrayBuffer();

                const wb = XLSX.read(buf, { type: "array" });
                const sheet = wb.Sheets[wb.SheetNames[0]];
                const json = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });

                // Normalize rows to string maps using the ALL_COLUMNS you already build
                const normalized: Array<Record<string, string>> = json.map((obj) => {
                    const r: Record<string, string> = {};
                    // keep any column present in file; prefer your ALL_COLUMNS order later
                    Object.keys(obj).forEach((k) => (r[k] = obj[k] == null ? "" : String(obj[k])));
                    return r;
                });

                if (!cancelled) setLungRows(normalized);
            } catch (e) {
                console.error("Failed to load Excel:", e);
                if (!cancelled) setLungRows([]); // fail-safe
            }
        }

        loadExcel();
        return () => { cancelled = true; };
    }, []);

    // Step 2 sorting
    const [sort2, setSort2] = useState<{ key: string; dir: "asc" | "desc" }>({ key: "ID Number", dir: "asc" });
    const sortedStep2 = useMemo(() => {
        const arr = [...lungRows];
        const { key, dir } = sort2;
        arr.sort((a, b) => {
            const av = (a[key] ?? "").toString();
            const bv = (b[key] ?? "").toString();
            return dir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
        });
        return arr;
    }, [lungRows, sort2]);
    const headerSortIcon2 = (col: string) =>
        sort2.key === col ? (sort2.dir === "asc" ? " ▲" : " ▼") : "";

    return (
        <div className="w-screen max-w-none px-4 md:px-6 py-6 md:py-8 relative">
            {/* Top bar */}
            {/* <div className="flex items-center justify-between mb-6">
                <div className="flex items-baseline gap-3 md:gap-4 text-sm">
                    <span className="text-emerald-600 font-extrabold text-3xl leading-none">AssetNAV</span>
                    <span className="text-muted-foreground">/</span>
                    <span className="text-muted-foreground text-lg">Analog Project</span>
                    <span className="text-muted-foreground">/</span>
                    <span className="font-semibold text-lg">Create Project</span>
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
            <div className="flex items-center justify-between mb-4">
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


            <Stepper step={step} />

            {step === 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Left */}
                    <div className="lg:col-span-2 space-y-4">
                        <IntakeModeSwitch mode={mode} onChange={setMode} />

                        {mode === "chat" ? (
                            <Card className="h-[calc(100vh-306px)] flex flex-col">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-base">
                                        Assistant will extract required info and confirm before proceeding.
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="flex-1 flex flex-col gap-3">
                                    <div className="inline-block bg-muted rounded-2xl px-4 py-2 text-m">
                                        <span className="font-semibold">Hi!</span> Could you briefly describe the target use case or key information for your analog drug?
                                        <br/>
                                            <span className="ml-4 italic text-sm text-gray-500">
                                                For example: ‘Prostate Cancer, first-line treatment in the US, PSMA positive patients.’
                                            </span>
                                    </div>

                                    <div className="flex-1 border rounded-xl bg-background p-3 overflow-y-auto" />
                                    {/* <div className="flex flex-wrap gap-2">
                                        {chips.map((c) => (
                                            <Badge key={c} variant="secondary" className="rounded-full">
                                                {c}
                                            </Badge>
                                        ))}
                                    </div> */}
                                    <div className="flex items-center gap-2">
                                        <Input
                                            className="flex-1"
                                            placeholder="Type here … e.g., Prostate Cancer, first-line treatment in the US, PSMA positive patients.’"
                                            value={oneLine}
                                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOneLine(e.target.value)}
                                            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                                                if (e.key === "Enter" && !e.shiftKey) {
                                                    e.preventDefault();
                                                    const parsed = parseOneLine(oneLine);
                                                    setForm((p) => ({ ...p, ...parsed }));
                                                    setOneLine("");
                                                }
                                            }}
                                        />
                                        <Button
                                            onClick={() => {
                                                const parsed = parseOneLine(oneLine);
                                                setForm((p) => ({ ...p, ...parsed }));
                                                setOneLine("");
                                            }}
                                        >
                                            <Send className="h-4 w-4 mr-1" />
                                            Send
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card className="h-[calc(100vh-300px)] overflow-hidden">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-base">All Filters</CardTitle>
                                </CardHeader>
                                <CardContent className="h-full overflow-y-auto space-y-4 pt-2">
                                    {Object.entries(COLUMN_BUCKETS).map(([bucket, fields]) => (
                                        <Card key={bucket}>
                                            <CardHeader className="pb-2">
                                                <CardTitle className="text-base">{bucket}</CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {fields.map((name) => (
                                                        <div key={name}>
                                                            <div className="text-xs mb-1 flex items-center gap-1">
                                                                <span>{name}</span>
                                                                {REQUIRED_FIELDS.includes(name) && (
                                                                    <span className="text-destructive">*</span>
                                                                )}
                                                            </div>
                                                            {FIELD_OPTIONS[name] ? (
                                                                <Select
                                                                    value={form[name] || ""}
                                                                    onValueChange={(v: string) => setField(name, v)}
                                                                >
                                                                    <SelectTrigger className="w-full">
                                                                        <SelectValue placeholder="Select" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {FIELD_OPTIONS[name]!.map((x) => (
                                                                            <SelectItem key={x} value={x}>
                                                                                {x}
                                                                            </SelectItem>
                                                                        ))}
                                                                    </SelectContent>
                                                                </Select>
                                                            ) : name === "Region" ? (
                                                                <Select
                                                                    value={form[name] || ""}
                                                                    onValueChange={(v: string) => setField(name, v)}
                                                                >
                                                                    <SelectTrigger className="w-full">
                                                                        <SelectValue />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {REGIONS.map((x) => (
                                                                            <SelectItem key={x} value={x}>
                                                                                {x}
                                                                            </SelectItem>
                                                                        ))}
                                                                    </SelectContent>
                                                                </Select>
                                                            ) : (
                                                                <Input
                                                                    value={form[name] || ""}
                                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setField(name, e.target.value)}
                                                                    placeholder={`Enter ${name}`}
                                                                />
                                                            )}
                                                        </div>
                                                    ))}
                                                    <div>
                                                        <div className="text-xs mb-1 flex items-center gap-1">
                                                            <span>Region</span>
                                                            {REQUIRED_FIELDS.includes("Region") && (
                                                                <span className="text-destructive">*</span>
                                                            )}
                                                        </div>
                                                        <Select
                                                            value={form["Region"] || ""}
                                                            onValueChange={(v: string) => setField("Region", v)}
                                                        >
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {REGIONS.map((x) => (
                                                                    <SelectItem key={x} value={x}>
                                                                        {x}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </CardContent>
                            </Card>
                        )}

                        <div className="flex items-center justify-between">
                            <Button variant="secondary" onClick={back} disabled={step === 1 || showProgress !== null}>
                                Back
                            </Button>
                            <Button onClick={next} disabled={!canNext || showProgress !== null}>
                                Next <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </div>
                    </div>
                    {/* Right captured column */}
                    <div className="lg:col-span-1">
                        <CapturedPanel data={form} />
                    </div>
                </div>
            )}

            {step === 2 && (
                <div className="space-y-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">Attribute selection by category</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <CategoryDropdowns />
                        </CardContent>
                    </Card>

                    <Card className="h-[calc(100vh-500px)] overflow-hidden">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base">
                                Parsed & Normalized Table
                            </CardTitle>
                        </CardHeader>

                        {/* Make the content fill the card height and allow scrolling inside */}
                        <CardContent className="h-full flex flex-col">
                            <div className="text-xs text-muted-foreground mb-3">
                                Columns shown are the full attribute set (~90). Scroll horizontally to view all fields.
                            </div>

                            {/* This min-h-0/container combo enables vertical scrolling within the card */}
                            <div className="flex-1 min-h-0">
                                {/* Both axes scroll here */}
                                <div className="h-full w-full overflow-auto">
                                    <table className="w-full min-w-[120rem] text-sm table-auto">
                                        <thead>
                                            <tr className="text-left border-b">
                                                {ALL_COLUMNS.map((col) => (
                                                    <th
                                                        key={col}
                                                        onClick={() =>
                                                            setSort2((s) => ({
                                                                key: col,
                                                                dir: s.key === col && s.dir === "asc" ? "desc" : "asc",
                                                            }))
                                                        }
                                                        className="py-3 pr-4 whitespace-nowrap sticky top-0 bg-card z-10 text-xs font-semibold tracking-wide cursor-pointer select-none"
                                                        title="Sort"
                                                    >
                                                        <span>{col}</span>
                                                        {headerSortIcon2(col)}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {sortedStep2.map((row) => (
                                                <tr
                                                    key={row["ID Number"]}
                                                    className="border-b last:border-0 align-top odd:bg-muted/30 hover:bg-muted/50"
                                                >
                                                    {ALL_COLUMNS.map((col) => (
                                                        <td key={col} className="py-2.5 pr-4 whitespace-nowrap">
                                                            {row[col] ?? "—"}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </CardContent>
                    </Card>


                    <div className="flex items-center justify-between">
                        <Button variant="secondary" onClick={back}>Back</Button>
                        <Button onClick={next}>Next: Review <ChevronRight className="h-4 w-4 ml-1" /></Button>
                    </div>
                </div>
            )}

            {/* progress overlays */}
            {/* {showProgress === "p1p2" && (
                <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-card border rounded-2xl p-6 w-full max-w-md text-center shadow-lg">
                        <div className="animate-spin h-10 w-10 rounded-full border-2 border-muted-foreground border-t-transparent mx-auto mb-4" />
                        <div className="text-base font-semibold mb-1">Parsing & Fetching</div>
                        <p className="text-sm text-muted-foreground">
                            For selected data points, data parsing and fetching are in progress. Please wait until we prepare the final set of records. Then you can run analogs.
                        </p>
                    </div>
                </div>
            )}

            {showProgress === "p2p3" && (
                <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-card border rounded-2xl p-6 w-full max-w-md text-center shadow-lg">
                        <div className="animate-spin h-10 w-10 rounded-full border-2 border-muted-foreground border-t-transparent mx-auto mb-4" />
                        <div className="text-base font-semibold mb-1">Generating analog data…</div>
                        <p className="text-sm text-muted-foreground">Analog design is working. Please wait.</p>
                    </div>
                </div>
            )} */}

            {/* progress overlays */}
            <ProgressOverlay
                stage={
                    showProgress === 'p1p2'
                        ? 'p1p2'
                        : showProgress === 'p2p3'
                            ? 'p2p3'
                            : null
                }
            />
        </div>
    );
}
