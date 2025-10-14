// src/App.tsx
import { useState } from "react";
import AssetNAVSteps1And2 from "./AssetNAVSteps1And2";
import AnalogResultsStep3 from "./AnalogResultsStep3";

export default function App() {
  const [view, setView] = useState<"steps12" | "step3">("steps12");

  // Step-3 expects the ~90-column rows + headers
  const [rows90, setRows90] = useState<Array<Record<string, string>>>([]);
  const [allColumns90, setAllColumns90] = useState<string[]>([]);

  return view === "steps12" ? (
    <AssetNAVSteps1And2
      onGoToStep3={(payload: any) => {
        // Accept both shapes: {rows, allColumns} or {rows90, allColumns90}
        const rows =
          "rows90" in payload ? payload.rows90 : payload.rows;
        const cols =
          "allColumns90" in payload ? payload.allColumns90 : payload.allColumns;

        setRows90(rows ?? []);
        setAllColumns90(cols ?? []);
        setView("step3");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    />
  ) : (
    <AnalogResultsStep3
      rows90={rows90}
      allColumns90={allColumns90}
      onBack={() => setView("steps12")}
      onNext={() => alert("Finished!")}
    />
  );
}
