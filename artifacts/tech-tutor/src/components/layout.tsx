import { Link, useLocation } from "wouter";
import { Home, HelpCircle, BookOpen, Clock, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { OfflineBanner } from "@/components/offline-banner";
import { GlobalSearch } from "@/components/global-search";
import { InstallPrompt } from "@/components/install-prompt";
import { KeyboardShortcutsDialog } from "@/components/keyboard-shortcuts-dialog";
import { useRouteMeta } from "@/hooks/use-route-meta";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  useRouteMeta();

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/ask", label: "Ask", icon: HelpCircle },
    { href: "/faq", label: "Topics", icon: BookOpen },
    { href: "/history", label: "History", icon: Clock },
    { href: "/settings", label: "Settings", icon: SettingsIcon },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      <a
        href="#main-content"
        className={cn(
          "pointer-events-none focus:pointer-events-auto",
          "fixed left-4 top-4 z-[100] rounded-md bg-primary px-4 py-3 text-primary-foreground shadow-lg",
          "outline-none ring-2 ring-transparent focus-visible:ring-ring focus-visible:ring-offset-2",
          "-translate-y-[200%] focus:translate-y-0 motion-reduce:transition-none transition-transform duration-200",
        )}
      >
        Skip to main content
      </a>

      <aside className="hidden md:flex flex-col w-64 border-r bg-card/50 px-4 py-6" aria-label="App">
        <div className="flex items-center gap-3 px-2 mb-4">
          <div
            className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-serif text-xl font-bold"
            aria-hidden
          >
            T
          </div>
          <span className="font-serif text-2xl font-bold text-primary">TechTutor</span>
        </div>

        <div className="px-2 mb-6">
          <GlobalSearch />
        </div>

        <nav className="flex-1 space-y-2" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              location === item.href || (item.href !== "/" && location.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className="block"
                aria-current={isActive ? "page" : undefined}
              >
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-4 rounded-xl transition-colors cursor-pointer text-lg font-medium",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="w-6 h-6" aria-hidden />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t space-y-2 px-2 text-sm">
          <Link href="/privacy" className="block text-muted-foreground hover:text-foreground py-1">
            Privacy
          </Link>
          <Link href="/terms" className="block text-muted-foreground hover:text-foreground py-1">
            Terms
          </Link>
          <Link href="/safety" className="block text-muted-foreground hover:text-foreground py-1">
            Safety &amp; how it works
          </Link>
          <Link href="/help/local" className="block text-muted-foreground hover:text-foreground py-1">
            Local help
          </Link>
        </div>
      </aside>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 flex flex-col min-w-0 pb-[80px] md:pb-0 outline-none"
      >
        <OfflineBanner />
        <KeyboardShortcutsDialog />
        <div className="md:px-0">
          <InstallPrompt />
        </div>

        <header className="md:hidden flex items-center justify-between px-4 py-4 border-b bg-card sticky top-0 z-10 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-serif font-bold shrink-0"
              aria-hidden
            >
              T
            </div>
            <span className="font-serif text-xl font-bold text-primary truncate">TechTutor</span>
          </div>
          <GlobalSearch />
        </header>

        <div className="flex-1 overflow-auto">{children}</div>
      </main>

      <CookieConsentBanner />

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-card flex justify-around items-center p-2 pb-safe z-20"
        aria-label="Primary"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            location === item.href || (item.href !== "/" && location.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className="block w-full min-w-0"
              aria-current={isActive ? "page" : undefined}
            >
              <div
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors min-h-[48px] justify-center",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <div className={cn("p-1.5 rounded-full", isActive && "bg-primary/10")}>
                  <Icon className="w-6 h-6" aria-hidden />
                </div>
                <span className="text-xs font-medium truncate max-w-full px-0.5">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
