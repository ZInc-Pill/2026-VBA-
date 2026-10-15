import React from "react";
import type { LandingContent, Locale } from "../types";
import { HeroSection } from "./HeroSection";
import { WorksSection } from "./WorksSection";
import { CalculatorSection } from "./CalculatorSection";
import { FaqSection } from "./FaqSection";
import { ContactSection } from "./ContactSection";
export function AiVideoPage({
  content,
  locale,
}: {
  content: LandingContent;
  locale: Locale;
}) {
  return (
    <>
      <HeroSection content={content} />
      <WorksSection content={content} locale={locale} />
      <CalculatorSection development={content.development} locale={locale} />
      <FaqSection content={content} locale={locale} />
      <ContactSection content={content} locale={locale} />
    </>
  );
}
