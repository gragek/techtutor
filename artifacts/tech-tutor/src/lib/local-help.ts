export type LocalHelpResource = {
  title: string;
  description: string;
  url: string;
  category: string;
};

export const LOCAL_HELP_RESOURCES: LocalHelpResource[] = [
  {
    category: "General",
    title: "AARP Fraud Watch Network",
    description: "Scam alerts and help if you think you have been targeted.",
    url: "https://www.aarp.org/money/scams-fraud/",
  },
  {
    category: "General",
    title: "Report fraud (FTC)",
    description: "U.S. Federal Trade Commission — report identity theft and scams.",
    url: "https://reportfraud.ftc.gov/",
  },
  {
    category: "Phones & tablets",
    title: "Apple Support",
    description: "Official help for iPhone and iPad.",
    url: "https://support.apple.com/",
  },
  {
    category: "Phones & tablets",
    title: "Samsung Support",
    description: "Official help for Galaxy phones and tablets.",
    url: "https://www.samsung.com/us/support/",
  },
  {
    category: "Computers",
    title: "Microsoft Support",
    description: "Windows, Office, and account help.",
    url: "https://support.microsoft.com/",
  },
  {
    category: "Internet",
    title: "Your internet provider",
    description: "Call the number on your bill for Wi‑Fi or email issues at home.",
    url: "https://www.fcc.gov/consumers",
  },
  {
    category: "In person",
    title: "Local library tech help",
    description: "Many public libraries offer free one-on-one technology appointments.",
    url: "https://www.ala.org/tools/library-technology",
  },
  {
    category: "In person",
    title: "Senior Planet",
    description: "Free and low-cost classes for older adults (online and in person).",
    url: "https://seniorplanet.org/",
  },
];
