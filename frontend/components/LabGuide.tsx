"use client";

import { useState } from "react";
import type { Sandbox } from "@/lib/types";
import { SafeMarkdown } from "./SafeMarkdown";

/** The left-hand pane: background and strategy that help the learner solve the sandbox on the right. */
export function LabGuide({ sandbox }: { sandbox: Sandbox }) {
  const [shown, setShown] = useState(0);
  const remaining = sandbox.hints.length - shown;

  return (
    <div className="space-y-4">
      {sandbox.guide.map((section) => (
        <section key={section.title} className="panel space-y-2">
          <h2>{section.title}</h2>
          <SafeMarkdown source={section.body_md} />
        </section>
      ))}

      {sandbox.hints.length > 0 ? (
        <section className="panel space-y-3" aria-labelledby="hints-title">
          <h2 id="hints-title">Hints</h2>
          {shown > 0 ? (
            <ol className="list-decimal space-y-2 pl-6" data-testid="hint-list">
              {sandbox.hints.slice(0, shown).map((hint) => (
                <li key={hint}>
                  <SafeMarkdown source={hint} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">Try the sandbox first. Hints are revealed one at a time.</p>
          )}
          {remaining > 0 ? (
            <button type="button" className="btn btn-secondary" onClick={() => setShown(shown + 1)}>
              Show hint ({remaining} left)
            </button>
          ) : (
            <p className="text-sm text-muted">No more hints. The solution is under the sandbox if you need it.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
