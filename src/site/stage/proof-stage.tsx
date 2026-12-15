"use client";

import { AdminSchedule, AdminSidebar } from "./admin";
import { Stage, Window } from "./kit";
import "./stage.css";

export function ProofStage({ label }: { label: string }) {
  return (
    <div role="img" aria-label={label} className="d8s-frame">
      <div aria-hidden="true">
        <Stage width={720} height={430} compact={{ below: 560, width: 350, height: 330 }} fill fidelity="realistic" className="d8s d8s-proof">
          {(_s, _rect, layout) => (
            <Window url="rosecityfutbolclub.com/admin" urlShape="pill" className="d8s-proof__window">
              <div className="d8s-proof__shell">
                {layout === "wide" ? <AdminSidebar /> : null}
                <AdminSchedule compact={layout === "compact"} />
              </div>
            </Window>
          )}
        </Stage>
      </div>
    </div>
  );
}
