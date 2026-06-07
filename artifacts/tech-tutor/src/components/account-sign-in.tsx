import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAuthMe,
  useRequestAuthCode,
  useVerifyAuthCode,
  useLogoutAuth,
  getGetAuthMeQueryKey,
  getListOpenaiConversationsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, LogOut, Mail } from "lucide-react";

export function AccountSignIn() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: me, isLoading } = useGetAuthMe();
  const requestCode = useRequestAuthCode();
  const verifyCode = useVerifyAuthCode();
  const logout = useLogoutAuth();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [devHint, setDevHint] = useState<string | null>(null);

  const invalidateAuth = async () => {
    await queryClient.invalidateQueries({ queryKey: getGetAuthMeQueryKey() });
    await queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
  };

  const handleRequestCode = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;
    try {
      const res = await requestCode.mutateAsync({ data: { email: trimmed } });
      setStep("code");
      setDevHint(res.devCode ?? null);
      toast({
        title: "Check your email",
        description: res.devCode
          ? `Development code: ${res.devCode}`
          : res.message,
      });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not send code",
        description: e instanceof Error ? e.message : "Try again.",
      });
    }
  };

  const handleVerify = async () => {
    try {
      await verifyCode.mutateAsync({
        data: { email: email.trim().toLowerCase(), code: code.trim() },
      });
      setStep("email");
      setCode("");
      setDevHint(null);
      await invalidateAuth();
      toast({ title: "Signed in", description: "Your chats on this device are now saved to your account." });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Sign-in failed",
        description: e instanceof Error ? e.message : "Check the code and try again.",
      });
    }
  };

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
      await invalidateAuth();
      toast({ title: "Signed out" });
    } catch {
      toast({ variant: "destructive", title: "Could not sign out" });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-4">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
        Loading account…
      </div>
    );
  }

  if (me?.user) {
    return (
      <div className="space-y-4">
        <p className="text-lg">
          Signed in as <span className="font-medium text-foreground">{me.user.email}</span>
        </p>
        <p className="text-muted-foreground text-base leading-relaxed">
          Your conversation history syncs to this account on any device where you sign in with the
          same email.
        </p>
        <Button type="button" variant="outline" className="rounded-xl" onClick={() => void handleLogout()}>
          <LogOut className="w-5 h-5 mr-2" aria-hidden />
          Sign out
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-base leading-relaxed">
        Sign in with your email to keep chat history when you switch devices. No password needed —
        we send a short code.
      </p>
      {step === "email" ? (
        <div className="space-y-3">
          <Label htmlFor="signin-email" className="text-lg">
            Email
          </Label>
          <Input
            id="signin-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="text-lg rounded-xl"
          />
          <Button
            type="button"
            className="w-full rounded-xl text-lg"
            disabled={requestCode.isPending || !email.trim()}
            onClick={() => void handleRequestCode()}
          >
            {requestCode.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
            ) : (
              <>
                <Mail className="w-5 h-5 mr-2" aria-hidden />
                Send sign-in code
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <Label htmlFor="signin-code" className="text-lg">
            Enter the 6-digit code
          </Label>
          {devHint ? (
            <p className="text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 rounded-lg px-3 py-2">
              Development code: <span className="font-mono font-bold">{devHint}</span>
            </p>
          ) : null}
          <Input
            id="signin-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
            className="text-lg rounded-xl tracking-widest"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="flex-1 rounded-xl text-lg"
              disabled={verifyCode.isPending || code.trim().length < 4}
              onClick={() => void handleVerify()}
            >
              {verifyCode.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify & sign in"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setStep("email")}>
              Back
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
