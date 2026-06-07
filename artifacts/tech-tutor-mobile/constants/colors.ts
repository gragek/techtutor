/**
 * Semantic design tokens for the TechTutor mobile app.
 *
 * These mirror the web artifact (artifacts/tech-tutor/src/index.css) so both
 * apps share one warm, calm visual identity: a soft beige canvas, deep sage
 * green primary, and a soft terracotta secondary. Tuned for readability and
 * gentle contrast for older adults.
 */

const colors = {
  light: {
    // Legacy aliases
    text: "#2c2621",
    tint: "#3a5942",

    background: "#faf8f5",
    foreground: "#2c2621",

    card: "#ffffff",
    cardForeground: "#2c2621",

    primary: "#3a5942",
    primaryForeground: "#ffffff",

    secondary: "#c07b68",
    secondaryForeground: "#ffffff",

    muted: "#efece7",
    mutedForeground: "#70665c",

    accent: "#ece8df",
    accentForeground: "#2c2621",

    destructive: "#cc3333",
    destructiveForeground: "#ffffff",

    border: "#e4e0d7",
    input: "#e4e0d7",
  },

  dark: {
    text: "#f6f4ee",
    tint: "#527a5c",

    background: "#231f1a",
    foreground: "#f6f4ee",

    card: "#2c2621",
    cardForeground: "#f6f4ee",

    primary: "#527a5c",
    primaryForeground: "#ffffff",

    secondary: "#b3634d",
    secondaryForeground: "#ffffff",

    muted: "#353029",
    mutedForeground: "#a89e90",

    accent: "#3a342d",
    accentForeground: "#f6f4ee",

    destructive: "#e05a5a",
    destructiveForeground: "#ffffff",

    border: "#464039",
    input: "#464039",
  },

  // Border radius (px). Matches the web artifact's --radius (1rem).
  radius: 16,
};

export default colors;
