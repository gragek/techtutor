import { useState } from "react";
import { useLocation } from "wouter";
import { HelpCircle, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useSettingsStore, type SkillLevel } from "@/lib/settings-store";

type Step = "welcome" | "preferences" | "ready";

export default function Welcome() {
  const [, setLocation] = useLocation();
  const {
    setOnboardingCompleted,
    setHasVisitedHomeBefore,
    setPrimaryDevices,
    setSkillLevel,
    primaryDevices,
    skillLevel,
  } = useSettingsStore();

  const [step, setStep] = useState<Step>("welcome");
  const [devices, setDevices] = useState(primaryDevices);
  const [comfort, setComfort] = useState<SkillLevel>(skillLevel);

  const finish = (goToAsk: boolean) => {
    if (devices.trim()) setPrimaryDevices(devices.trim());
    setSkillLevel(comfort);
    setOnboardingCompleted(true);
    setHasVisitedHomeBefore(true);
    setLocation(goToAsk ? "/ask" : "/");
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <div className="flex-1 flex items-center justify-center p-4 md:p-8">
        <Card className="w-full max-w-xl border-primary/20 shadow-lg">
          <CardContent className="p-8 md:p-10 space-y-8">
            {step === "welcome" && (
              <>
                <div className="text-center space-y-4">
                  <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                    <HelpCircle className="w-10 h-10" aria-hidden />
                  </div>
                  <h1 className="text-3xl md:text-4xl font-serif font-bold text-primary">
                    Welcome to TechTutor
                  </h1>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    I am here to help with everyday technology — phones, computers, email, Wi‑Fi, and
                    more. I explain things step by step, at your pace. There are no silly questions.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 text-lg py-6 rounded-xl"
                    onClick={() => setStep("preferences")}
                  >
                    Personalize (optional)
                  </Button>
                  <Button
                    type="button"
                    className="flex-1 text-lg py-6 rounded-xl"
                    onClick={() => finish(false)}
                  >
                    Get started
                    <ArrowRight className="w-5 h-5 ml-2" aria-hidden />
                  </Button>
                </div>
              </>
            )}

            {step === "preferences" && (
              <>
                <div className="space-y-2">
                  <h2 className="text-2xl font-serif font-bold text-primary">A few optional details</h2>
                  <p className="text-muted-foreground text-lg">
                    These help me tailor answers. You can change them anytime in Settings.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="onboard-devices" className="text-lg">
                    Your devices
                  </Label>
                  <Input
                    id="onboard-devices"
                    value={devices}
                    onChange={(e) => setDevices(e.target.value)}
                    placeholder="e.g. iPhone, Windows laptop, Gmail"
                    className="text-lg rounded-xl"
                  />
                </div>
                <div className="space-y-3">
                  <Label className="text-lg">Comfort with technology</Label>
                  <RadioGroup
                    value={comfort}
                    onValueChange={(v) => setComfort(v as SkillLevel)}
                    className="grid gap-2"
                  >
                    {(
                      [
                        ["beginner", "Beginner — very simple steps"],
                        ["comfortable", "Comfortable — I can follow menus"],
                        ["advanced", "Advanced — I want efficiency"],
                      ] as const
                    ).map(([val, label]) => (
                      <div key={val} className="flex items-center space-x-3 border rounded-xl p-3">
                        <RadioGroupItem value={val} id={`onboard-${val}`} />
                        <Label htmlFor={`onboard-${val}`} className="text-base cursor-pointer flex-1">
                          {label}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button type="button" variant="ghost" className="flex-1" onClick={() => setStep("welcome")}>
                    Back
                  </Button>
                  <Button type="button" className="flex-1 text-lg py-6 rounded-xl" onClick={() => setStep("ready")}>
                    Continue
                  </Button>
                </div>
              </>
            )}

            {step === "ready" && (
              <>
                <div className="text-center space-y-4">
                  <Sparkles className="w-12 h-12 text-primary mx-auto" aria-hidden />
                  <h2 className="text-2xl font-serif font-bold text-primary">You are all set</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Try asking something like:{" "}
                    <span className="font-medium text-foreground">
                      &ldquo;How do I connect to Wi‑Fi?&rdquo;
                    </span>{" "}
                    Or browse step-by-step guides under Topics.
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <Button type="button" className="text-lg py-6 rounded-xl" onClick={() => finish(true)}>
                    Ask my first question
                    <ArrowRight className="w-5 h-5 ml-2" aria-hidden />
                  </Button>
                  <Button type="button" variant="outline" className="text-lg py-6 rounded-xl" onClick={() => finish(false)}>
                    Go to Home
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
