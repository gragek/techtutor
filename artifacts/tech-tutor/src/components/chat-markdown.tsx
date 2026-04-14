import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

type ChatMarkdownProps = {
  children: string;
  className?: string;
};

export function ChatMarkdown({ children, className }: ChatMarkdownProps) {
  return (
    <div
      className={cn(
        "prose prose-lg dark:prose-invert max-w-none prose-p:my-3 prose-li:my-1",
        "prose-headings:font-serif prose-headings:text-foreground prose-p:text-foreground",
        "prose-a:text-primary prose-strong:text-foreground",
        "prose-table:text-base prose-th:px-2 prose-td:px-2",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: c, ...rest }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
              {c}
            </a>
          ),
          img: ({ src, alt, ...rest }) => (
            <img
              src={src}
              alt={alt ?? ""}
              loading="lazy"
              className="max-w-full rounded-lg border shadow-sm"
              {...rest}
            />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
