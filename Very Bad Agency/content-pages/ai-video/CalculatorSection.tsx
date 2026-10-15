import React from "react";
import type { Locale } from "../types";
export function CalculatorSection({
  development,
  locale,
}: {
  development: boolean;
  locale: Locale;
}) {
  return (
    <section
      id="ai-video-calculator"
      className="cp-section"
      aria-labelledby="ai-video-calculator-title"
    >
      <h2 id="ai-video-calculator-title">
        {locale === "ka" ? "კალკულატორი" : "Calculator"}
      </h2>
      {development && (
        <p className="cp-placeholder">
          Reserved section shell — design, inputs and calculation requirements
          are pending.
        </p>
      )}
    </section>
  );
}
