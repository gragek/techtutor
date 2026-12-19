import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Link } from "wouter";
import {
  useSettingsStore,
  type SkillLevel,
  type TonePreference,
  type AnswerMode,
} from "@/lib/settings-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Volume2,
  Type,
  Trash2,
  Code2,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  Sun,
  Moon,
  Monitor,
  Shield,
  User,
  Crown,
  Download,
  Mail,
} from "lucide-react";
import { AccountSignIn } from "@/components/account-sign-in";
import { SubscriptionCard } from "@/components/subscription-card";
import { fetchAnalyticsSummary, readFaqAdminToken, writeFaqAdminToken } from "@/lib/admin-api";
import type { AnalyticsSummary } from "@workspace/api-client-react";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { deleteAllOpenaiConversations, useListOpenaiConversations, getGetAuthMeQueryKey, useGetAuthMe, useGetSiteMeta, useDeleteAuthAccount, exportAuthData } from "@workspace/api-client-react";
import { useRouteMeta } from "@/hooks/use-route-meta";

export default function Settings() {
  useRouteMeta("Settings");
  const { theme, setTheme } = useTheme();
  const {
    fontSize,
    setFontSize,
    ttsEnabled,
    setTtsEnabled,
    developerMode,
    setDeveloperMode,
    customApiKey,
    setCustomApiKey,
    primaryDevices,
    setPrimaryDevices,
    skillLevel,
    setSkillLevel,
    accessibilityNotes,
    setAccessibilityNotes,
    tonePreference,
    setTonePreference,
    languageHint,
    setLanguageHint,
    shareContextWithTutor,
    setShareContextWithTutor,
    answerMode,
    setAnswerMode,
    suggestFollowUps,
    setSuggestFollowUps,
    reduceMotion,
    setReduceMotion,
  } = useSettingsStore();
  const [showKey, setShowKey] = useState(false);
  const [faqAdminToken, setFaqAdminToken] = useState(() => readFaqAdminToken());
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: me } = useGetAuthMe();
  const { data: siteMeta } = useGetSiteMeta();
  const deleteAccount = useDeleteAuthAccount();
  const showDeveloperMode =
    import.meta.env.VITE_ENABLE_DEVELOPER_MODE === "true" ||
    siteMeta?.developerFeaturesEnabled === true;
  const { data: conversationsForPrivacy, isLoading: conversationsLoading } =
    useListOpenaiConversations();
  const hasConversationHistory = (conversationsForPrivacy?.length ?? 0) > 0;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const billing = params.get("billing");
    if (billing === "success") {
      void queryClient.invalidateQueries({ queryKey: getGetAuthMeQueryKey() });
      toast({
        title: "Welcome to TechTutor Plus",
        description: "You now have unlimited questions and read-aloud.",
      });
    }
    if (billing === "success" || billing === "cancel") {
      window.history.replaceState({}, "", `${import.meta.env.BASE_URL}settings`.replace(/\/+/g, "/"));
    }
  }, [queryClient, toast]);

  const handleClearHistory = async () => {
    setClearingAll(true);
    const previousCount = conversationsForPrivacy?.length ?? 0;
    try {
      if (previousCount === 0) {
        toast({
          title: "Nothing to clear",
          description: "You do not have any saved conversations yet.",
        });
        setClearDialogOpen(false);
        return;
      }
      await deleteAllOpenaiConversations();
      await queryClient.invalidateQueries({
        predicate: (q) => {
          const k = q.queryKey[0];
          return typeof k === "string" && k.startsWith("/api/openai/conversations");
        },
      });
      toast({
        title: "History cleared",
        description: `Removed ${previousCount} conversation${previousCount === 1 ? "" : "s"}.`,
      });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not clear history",
        description:
          e instanceof Error ? e.message : "Check your connection and try again.",
      });
    } finally {
      setClearingAll(false);
      setClearDialogOpen(false);
    }
  };

  const handleExportData = async () => {
    if (!me?.user) {
      toast({
        title: "Sign in first",
        description: "Export is available for signed-in accounts.",
      });
      return;
    }
    setExportingData(true);
    try {
      const data = await exportAuthData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `techtutor-export-${me.user.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Export downloaded" });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not export data",
        description: e instanceof Error ? e.message : "Try again later.",
      });
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: getGetAuthMeQueryKey() });
      toast({
        title: "Account deleted",
        description: "Your account and server-stored data have been removed.",
      });
      setDeleteDialogOpen(false);
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not delete account",
        description: e instanceof Error ? e.message : "Try again later.",
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold text-primary font-serif">
          Settings
        </h1>
        <p className="text-xl text-muted-foreground">
          Customize TechTutor to work best for you.
        </p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Type className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Text Size</CardTitle>
                <CardDescription className="text-lg mt-1">Make words larger and easier to read.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <RadioGroup 
              value={fontSize} 
              onValueChange={(val: any) => setFontSize(val)}
              className="grid gap-4 pt-2"
            >
              <div className="flex items-center justify-between border rounded-xl p-4 hover:bg-muted/50 cursor-pointer" onClick={() => setFontSize("normal")}>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="normal" id="size-normal" className="w-6 h-6" />
                  <Label htmlFor="size-normal" className="text-lg cursor-pointer">Normal text</Label>
                </div>
                <span className="text-base text-muted-foreground">Aa</span>
              </div>
              
              <div className="flex items-center justify-between border rounded-xl p-4 hover:bg-muted/50 cursor-pointer" onClick={() => setFontSize("large")}>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="large" id="size-large" className="w-6 h-6" />
                  <Label htmlFor="size-large" className="text-xl cursor-pointer">Large text</Label>
                </div>
                <span className="text-lg text-muted-foreground">Aa</span>
              </div>
              
              <div className="flex items-center justify-between border rounded-xl p-4 hover:bg-muted/50 cursor-pointer" onClick={() => setFontSize("extra-large")}>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="extra-large" id="size-xl" className="w-6 h-6" />
                  <Label htmlFor="size-xl" className="text-2xl cursor-pointer">Extra Large text</Label>
                </div>
                <span className="text-2xl text-muted-foreground">Aa</span>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Sun className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Appearance</CardTitle>
                <CardDescription className="text-lg mt-1">
                  Theme and motion preferences for easier reading.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <RadioGroup
              value={theme ?? "system"}
              onValueChange={(val) => setTheme(val)}
              className="grid gap-3"
            >
              {(
                [
                  ["light", "Light", Sun],
                  ["dark", "Dark", Moon],
                  ["system", "Match device", Monitor],
                ] as const
              ).map(([val, label, Icon]) => (
                <div
                  key={val}
                  className="flex items-center border rounded-xl p-4 hover:bg-muted/50 cursor-pointer"
                  onClick={() => setTheme(val)}
                >
                  <RadioGroupItem value={val} id={`theme-${val}`} className="w-6 h-6 mr-3" />
                  <Label htmlFor={`theme-${val}`} className="text-lg cursor-pointer flex items-center gap-2">
                    <Icon className="w-5 h-5 text-primary" aria-hidden />
                    {label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <div className="flex items-center justify-between border rounded-xl p-4">
              <div className="space-y-1 pr-6">
                <Label className="text-xl cursor-pointer" htmlFor="reduce-motion">
                  Reduce motion
                </Label>
                <p className="text-muted-foreground text-lg">
                  Minimizes animations. Also respects your device&apos;s accessibility setting.
                </p>
              </div>
              <Switch
                id="reduce-motion"
                checked={reduceMotion}
                onCheckedChange={setReduceMotion}
                className="scale-125"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Crown className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Your plan</CardTitle>
                <CardDescription className="text-lg mt-1">
                  Free daily limits or unlimited TechTutor Plus.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <SubscriptionCard />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <User className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Your account</CardTitle>
                <CardDescription className="text-lg mt-1">
                  Sign in to sync conversation history across devices.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <AccountSignIn />
            {me?.user ? (
              <div className="mt-6 pt-6 border-t space-y-3">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full rounded-xl text-lg"
                  disabled={exportingData}
                  onClick={() => void handleExportData()}
                >
                  {exportingData ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" aria-hidden />
                  ) : (
                    <Download className="w-5 h-5 mr-2" aria-hidden />
                  )}
                  Download my data
                </Button>
                <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full rounded-xl text-lg text-destructive border-destructive/30 hover:bg-destructive/10"
                    >
                      <Trash2 className="w-5 h-5 mr-2" aria-hidden />
                      Delete my account
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-2xl font-serif">
                        Delete your account?
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-lg">
                        This permanently removes your account, subscriptions, and all saved
                        conversations. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={deletingAccount}
                        onClick={() => void handleDeleteAccount()}
                      >
                        {deletingAccount ? (
                          <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
                        ) : (
                          "Yes, delete account"
                        )}
                      </Button>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Volume2 className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Read Aloud</CardTitle>
                <CardDescription className="text-lg mt-1">Allow the tutor to speak answers out loud.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between border rounded-xl p-4">
              <div className="space-y-1 pr-6">
                <Label className="text-xl cursor-pointer" htmlFor="tts-toggle">Enable voice responses</Label>
                <p className="text-muted-foreground text-lg">Shows a "Read Aloud" button on answers</p>
              </div>
              <Switch 
                id="tts-toggle" 
                checked={ttsEnabled} 
                onCheckedChange={setTtsEnabled}
                className="scale-125"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Smarter answers</CardTitle>
                <CardDescription className="text-lg mt-1">
                  Help the tutor match your devices, style, and how much detail you want.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between border rounded-xl p-4">
              <div className="space-y-1 pr-6">
                <Label className="text-xl cursor-pointer" htmlFor="share-context">
                  Share context with the tutor
                </Label>
                <p className="text-muted-foreground text-lg">
                  Sends the details below with each question (stored only in your browser).
                </p>
              </div>
              <Switch
                id="share-context"
                checked={shareContextWithTutor}
                onCheckedChange={setShareContextWithTutor}
                className="scale-125"
              />
            </div>

            <div className="space-y-2 border rounded-xl p-4">
              <Label className="text-lg" htmlFor="devices-input">
                Your devices (optional)
              </Label>
              <Input
                id="devices-input"
                value={primaryDevices}
                onChange={(e) => setPrimaryDevices(e.target.value)}
                placeholder="e.g. iPhone 14, Windows 11 laptop, Gmail"
                className="text-lg rounded-xl"
                disabled={!shareContextWithTutor}
              />
            </div>

            <div className="space-y-3 border rounded-xl p-4">
              <Label className="text-lg">Comfort with technology</Label>
              <RadioGroup
                value={skillLevel}
                onValueChange={(v) => setSkillLevel(v as SkillLevel)}
                className="grid gap-2"
                disabled={!shareContextWithTutor}
              >
                {(
                  [
                    ["beginner", "Beginner — I like very simple steps"],
                    ["comfortable", "Comfortable — I can follow menus"],
                    ["advanced", "Advanced — I want efficiency"],
                  ] as const
                ).map(([val, label]) => (
                  <div key={val} className="flex items-center space-x-3">
                    <RadioGroupItem value={val} id={`skill-${val}`} className="w-5 h-5" />
                    <Label htmlFor={`skill-${val}`} className="text-lg cursor-pointer">
                      {label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2 border rounded-xl p-4">
              <Label className="text-lg" htmlFor="a11y-input">
                Accessibility (optional)
              </Label>
              <Textarea
                id="a11y-input"
                value={accessibilityNotes}
                onChange={(e) => setAccessibilityNotes(e.target.value)}
                placeholder="e.g. Large text, hearing loss, prefer captions"
                className="text-lg rounded-xl min-h-[88px]"
                disabled={!shareContextWithTutor}
              />
            </div>

            <div className="space-y-3 border rounded-xl p-4">
              <Label className="text-lg">Tone</Label>
              <RadioGroup
                value={tonePreference}
                onValueChange={(v) => setTonePreference(v as TonePreference)}
                className="grid gap-2"
                disabled={!shareContextWithTutor}
              >
                {(
                  [
                    ["warm", "Warm and encouraging"],
                    ["neutral", "Neutral and matter-of-fact"],
                    ["concise", "Short and to the point"],
                  ] as const
                ).map(([val, label]) => (
                  <div key={val} className="flex items-center space-x-3">
                    <RadioGroupItem value={val} id={`tone-${val}`} className="w-5 h-5" />
                    <Label htmlFor={`tone-${val}`} className="text-lg cursor-pointer">
                      {label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2 border rounded-xl p-4">
              <Label className="text-lg" htmlFor="lang-input">
                Language (optional)
              </Label>
              <Input
                id="lang-input"
                value={languageHint}
                onChange={(e) => setLanguageHint(e.target.value)}
                placeholder="e.g. Spanish, plain English only"
                className="text-lg rounded-xl"
                disabled={!shareContextWithTutor}
              />
            </div>

            <div className="space-y-3 border rounded-xl p-4">
              <Label className="text-lg">Default answer length</Label>
              <RadioGroup
                value={answerMode}
                onValueChange={(v) => setAnswerMode(v as AnswerMode)}
                className="grid gap-2"
              >
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="quick" id="am-quick" className="w-5 h-5" />
                  <Label htmlFor="am-quick" className="text-lg cursor-pointer">
                    Quick — short answer first, then optional steps
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="detailed" id="am-detailed" className="w-5 h-5" />
                  <Label htmlFor="am-detailed" className="text-lg cursor-pointer">
                    Detailed — full step-by-step by default
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex items-center justify-between border rounded-xl p-4">
              <div className="space-y-1 pr-6">
                <Label className="text-xl cursor-pointer" htmlFor="followups-toggle">
                  Suggested follow-up questions
                </Label>
                <p className="text-muted-foreground text-lg">
                  After each answer, show tappable ideas for what to ask next.
                </p>
              </div>
              <Switch
                id="followups-toggle"
                checked={suggestFollowUps}
                onCheckedChange={setSuggestFollowUps}
                className="scale-125"
              />
            </div>
          </CardContent>
        </Card>

        {showDeveloperMode ? (
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Code2 className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Developer Mode</CardTitle>
                <CardDescription className="text-lg mt-1">Use your own OpenAI API key instead of the built-in one.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between border rounded-xl p-4">
              <div className="space-y-1 pr-6">
                <Label className="text-xl cursor-pointer" htmlFor="dev-toggle">Enable Developer Mode</Label>
                <p className="text-muted-foreground text-lg">Uses your own OpenAI API key for requests</p>
              </div>
              <Switch
                id="dev-toggle"
                checked={developerMode}
                onCheckedChange={setDeveloperMode}
                className="scale-125"
              />
            </div>

            {developerMode && (
              <div className="border rounded-xl p-4 space-y-3">
                <Label className="text-lg" htmlFor="api-key-input">OpenAI API Key</Label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Input
                      id="api-key-input"
                      type={showKey ? "text" : "password"}
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      placeholder="sk-..."
                      className="text-lg py-5 pr-12 rounded-xl"
                      data-testid="input-api-key"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 -translate-y-1/2"
                      onClick={() => setShowKey(!showKey)}
                    >
                      {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </Button>
                  </div>
                </div>
                <p className="text-muted-foreground">
                  Your key is stored locally in your browser and never saved on our servers. It is sent to the backend, which then forwards requests to OpenAI on your behalf.
                </p>
                {customApiKey && (
                  <div className="flex items-center gap-2 text-primary">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-lg">Key configured</span>
                  </div>
                )}
                <div className="pt-4 border-t space-y-3">
                  <Label className="text-lg" htmlFor="faq-admin-token">
                    FAQ admin token
                  </Label>
                  <Input
                    id="faq-admin-token"
                    type="password"
                    value={faqAdminToken}
                    onChange={(e) => setFaqAdminToken(e.target.value)}
                    onBlur={() => writeFaqAdminToken(faqAdminToken)}
                    placeholder="Matches server FAQ_ADMIN_TOKEN"
                    className="text-lg rounded-xl"
                  />
                  <Button variant="outline" className="rounded-xl" asChild>
                    <Link href="/admin/guides">Manage guides</Link>
                  </Button>
                  <p className="text-muted-foreground text-base">
                    Edit step-by-step topics. The server must have FAQ_ADMIN_TOKEN set.
                  </p>
                  <div className="pt-4 border-t space-y-3">
                    <Label className="text-lg">Usage summary</Label>
                    <Button
                      type="button"
                      variant="secondary"
                      className="rounded-xl"
                      disabled={analyticsLoading || !faqAdminToken.trim()}
                      onClick={() => {
                        setAnalyticsLoading(true);
                        setAnalyticsError(null);
                        void fetchAnalyticsSummary()
                          .then((data) => {
                            setAnalytics(data);
                            toast({ title: "Analytics loaded" });
                          })
                          .catch((e: unknown) => {
                            const msg = e instanceof Error ? e.message : "Could not load analytics";
                            setAnalyticsError(msg);
                            setAnalytics(null);
                          })
                          .finally(() => setAnalyticsLoading(false));
                      }}
                    >
                      {analyticsLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Loading…
                        </>
                      ) : (
                        "Load analytics"
                      )}
                    </Button>
                    {analyticsError ? (
                      <p className="text-destructive text-base">{analyticsError}</p>
                    ) : null}
                    {analytics ? (
                      <div className="rounded-xl border p-4 space-y-2 text-base text-muted-foreground">
                        <p>
                          <span className="text-foreground font-medium">{analytics.conversationCount}</span>{" "}
                          conversations,{" "}
                          <span className="text-foreground font-medium">{analytics.messageCount}</span>{" "}
                          messages
                        </p>
                        <p>
                          Helpful:{" "}
                          <span className="text-foreground font-medium">{analytics.helpfulCount}</span> · Not
                          helpful:{" "}
                          <span className="text-foreground font-medium">{analytics.notHelpfulCount}</span>
                        </p>
                        {analytics.topFailedSearches.length > 0 ? (
                          <div>
                            <p className="text-foreground font-medium mt-2">Top searches with no results</p>
                            <ul className="list-disc pl-5 mt-1">
                              {analytics.topFailedSearches.map((row: { query: string; count: number }) => (
                                <li key={row.query}>
                                  &ldquo;{row.query}&rdquo; ({row.count})
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        ) : null}

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-destructive/10 p-2 rounded-lg text-destructive">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif text-destructive">Privacy & History</CardTitle>
                <CardDescription className="text-lg mt-1">Manage your saved conversations.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-muted-foreground text-lg">
              {conversationsLoading
                ? "Checking your saved conversations…"
                : hasConversationHistory
                  ? "This removes every saved chat from this device’s history. You can still start new questions afterward."
                  : "You do not have any saved conversations to remove."}
            </p>
            <AlertDialog
              open={clearDialogOpen}
              onOpenChange={(open) => {
                if (!clearingAll) setClearDialogOpen(open);
              }}
            >
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={clearingAll || conversationsLoading || !hasConversationHistory}
                  className="w-full text-destructive border-destructive/30 hover:bg-destructive/10 text-lg py-6 rounded-xl disabled:opacity-60"
                >
                  {clearingAll ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" aria-hidden />
                      Clearing…
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-5 h-5 mr-2" aria-hidden />
                      Clear All Conversation History
                    </>
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-2xl font-serif">
                    Are you completely sure?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-lg leading-relaxed">
                    This will permanently delete all your past conversations with TechTutor. You
                    won&apos;t be able to read them again later.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="mt-6 gap-2 sm:gap-0">
                  <AlertDialogCancel className="text-lg px-6" disabled={clearingAll}>
                    Cancel
                  </AlertDialogCancel>
                  <Button
                    type="button"
                    variant="destructive"
                    className="text-lg px-6"
                    disabled={clearingAll}
                    onClick={() => void handleClearHistory()}
                  >
                    {clearingAll ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" aria-hidden />
                        Clearing…
                      </>
                    ) : (
                      "Yes, clear everything"
                    )}
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg text-primary">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-serif">Trust &amp; privacy</CardTitle>
                <CardDescription className="text-lg mt-1">
                  How your data is handled and how to stay safe online.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {siteMeta?.supportEmail ? (
              <Button variant="outline" className="rounded-xl text-lg" asChild>
                <a href={`mailto:${siteMeta.supportEmail}`}>
                  <Mail className="w-5 h-5 mr-2" aria-hidden />
                  Contact support
                </a>
              </Button>
            ) : null}
            <Button variant="outline" className="rounded-xl text-lg" asChild>
              <Link href="/privacy">Privacy</Link>
            </Button>
            <Button variant="outline" className="rounded-xl text-lg" asChild>
              <Link href="/safety">Safety &amp; how it works</Link>
            </Button>
            <Button variant="outline" className="rounded-xl text-lg" asChild>
              <Link href="/terms">Terms</Link>
            </Button>
            <Button variant="outline" className="rounded-xl text-lg" asChild>
              <Link href="/help/local">Local help</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
