export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function supportEmail(): string {
  return (
    process.env.SUPPORT_EMAIL?.trim() ||
    process.env.CONTACT_EMAIL?.trim() ||
    "support@techtutor.app"
  );
}

export function companyName(): string {
  return process.env.COMPANY_NAME?.trim() || "TechTutor";
}

export function developerFeaturesEnabled(): boolean {
  if (process.env.ENABLE_DEVELOPER_MODE === "1" || process.env.ENABLE_DEVELOPER_MODE === "true") {
    return true;
  }
  return !isProduction();
}

export function requireCorsOriginInProduction(): boolean {
  return isProduction() && !process.env.CORS_ORIGIN?.trim();
}
