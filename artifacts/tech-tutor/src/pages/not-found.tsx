import { Link } from "wouter";
import { HelpCircle, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center space-y-6">
      <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-4">
        <HelpCircle className="w-12 h-12" />
      </div>
      <h1 className="text-4xl font-serif font-bold text-primary">Page not found</h1>
      <p className="text-xl text-muted-foreground max-w-md mx-auto">
        Don't worry, nothing is broken! We just couldn't find the specific page you were looking for.
      </p>
      <div className="pt-8">
        <Link href="/">
          <Button size="lg" className="rounded-full text-lg px-8">
            <Home className="w-5 h-5 mr-2" />
            Return Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
