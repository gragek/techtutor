import { useState } from "react";
import { Link } from "wouter";
import { useListFaqTopics, getListFaqTopicsQueryKey } from "@workspace/api-client-react";
import type { FaqTopicDetail } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouteMeta } from "@/hooks/use-route-meta";
import { adminFetch, readFaqAdminToken } from "@/lib/admin-api";

const emptyForm = {
  title: "",
  description: "",
  icon: "book",
  category: "",
  stepsText: "",
};

export default function AdminGuides() {
  useRouteMeta("Manage guides");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const hasToken = Boolean(readFaqAdminToken());
  const { data: topics, isLoading, refetch } = useListFaqTopics();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadTopic = async (id: number) => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    const res = await fetch(`${base}/api/faq/topics/${id}`);
    if (!res.ok) throw new Error("Could not load topic");
    const topic = (await res.json()) as FaqTopicDetail;
    setEditingId(id);
    setForm({
      title: topic.title,
      description: topic.description,
      icon: topic.icon,
      category: topic.category,
      stepsText: topic.steps.join("\n"),
    });
  };

  const bodyFromForm = () => ({
    title: form.title.trim(),
    description: form.description.trim(),
    icon: form.icon.trim() || "book",
    category: form.category.trim(),
    steps: form.stepsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
  });

  const save = async () => {
    const payload = bodyFromForm();
    if (!payload.title || !payload.description || !payload.category || payload.steps.length === 0) {
      toast({ variant: "destructive", title: "Fill in title, description, category, and at least one step." });
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const res = await adminFetch(`/faq/topics/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(await res.text());
        toast({ title: "Guide updated" });
      } else {
        const res = await adminFetch("/faq/topics", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(await res.text());
        toast({ title: "Guide created" });
        setForm(emptyForm);
      }
      await queryClient.invalidateQueries({ queryKey: getListFaqTopicsQueryKey() });
      void refetch();
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Save failed",
        description: e instanceof Error ? e.message : "Check admin token and server FAQ_ADMIN_TOKEN.",
      });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this guide permanently?")) return;
    try {
      const res = await adminFetch(`/faq/topics/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      toast({ title: "Guide deleted" });
      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      await queryClient.invalidateQueries({ queryKey: getListFaqTopicsQueryKey() });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Try again.",
      });
    }
  };

  if (!hasToken) {
    return (
      <div className="max-w-2xl mx-auto p-8 space-y-4 text-center">
        <h1 className="text-2xl font-serif font-bold text-primary">Manage guides</h1>
        <p className="text-lg text-muted-foreground">
          Add your FAQ admin token in{" "}
          <Link href="/settings" className="text-primary underline">
            Settings
          </Link>{" "}
          (Developer mode).
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Button variant="ghost" asChild className="mb-2 pl-0">
            <Link href="/settings">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Settings
            </Link>
          </Button>
          <h1 className="text-3xl font-serif font-bold text-primary">Manage guides</h1>
          <p className="text-muted-foreground text-lg">Create and edit FAQ topics shown under Topics.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="rounded-xl"
          onClick={() => {
            setEditingId(null);
            setForm(emptyForm);
          }}
        >
          <Plus className="w-5 h-5 mr-2" />
          New guide
        </Button>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="adm-title">Title</Label>
              <Input
                id="adm-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="text-lg rounded-xl"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="adm-desc">Description</Label>
              <Textarea
                id="adm-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="text-lg rounded-xl min-h-[80px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-cat">Category</Label>
              <Input
                id="adm-cat"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-icon">Icon key</Label>
              <Input
                id="adm-icon"
                value={form.icon}
                onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                className="rounded-xl"
                placeholder="book"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="adm-steps">Steps (one per line)</Label>
              <Textarea
                id="adm-steps"
                value={form.stepsText}
                onChange={(e) => setForm((f) => ({ ...f, stepsText: e.target.value }))}
                className="text-lg rounded-xl min-h-[160px] font-mono text-base"
              />
            </div>
          </div>
          <Button type="button" className="rounded-xl text-lg" disabled={saving} onClick={() => void save()}>
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : editingId ? "Save changes" : "Create guide"}
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Existing guides</h2>
        {isLoading ? (
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        ) : (
          <ul className="space-y-2">
            {(topics ?? []).map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 border rounded-xl px-4 py-3 bg-card"
              >
                <button
                  type="button"
                  className="text-left flex-1 min-w-0"
                  onClick={() => void loadTopic(t.id)}
                >
                  <span className="font-medium block truncate">{t.title}</span>
                  <span className="text-sm text-muted-foreground">{t.category}</span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive shrink-0"
                  aria-label={`Delete ${t.title}`}
                  onClick={() => void remove(t.id)}
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
