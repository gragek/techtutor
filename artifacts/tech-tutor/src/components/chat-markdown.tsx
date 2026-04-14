import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ChatMarkdownProps = {
  children: string;
  className?: string;
};

/** react-markdown strips unknown URL schemes; OpenAI often returns data:image base64 for generated or inline images. */
const SAFE_DATA_IMAGE_PREFIX =
  /^data:image\/(jpeg|jpg|png|gif|webp|avif);base64,/i;

function chatUrlTransform(url: string, key: string): string {
  const trimmed = url.trim();
  if (SAFE_DATA_IMAGE_PREFIX.test(trimmed)) {
    return trimmed;
  }
  return defaultUrlTransform(url, key);
}

function ImageBlock({
  src,
  alt,
  title,
}: {
  src?: string | undefined;
  alt?: string | undefined;
  title?: string | undefined;
}): ReactNode {
  const [broken, setBroken] = useState(false);

  if (!src?.trim()) {
    return (
      <span className="text-sm text-muted-foreground italic not-prose">
        (Image could not be displayed)
      </span>
    );
  }

  if (broken) {
    return (
      <span className="text-sm text-muted-foreground not-prose inline-block max-w-full rounded-lg border border-dashed px-3 py-2">
        Image failed to load.{" "}
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline"
        >
          Open link
        </a>
      </span>
    );
  }

  const isData = src.startsWith("data:");
  return (
    <img
      src={src}
      alt={alt ?? ""}
      title={title}
      loading="lazy"
      decoding="async"
      referrerPolicy={isData ? undefined : "no-referrer"}
      className="max-w-full rounded-lg border shadow-sm h-auto"
      onError={() => setBroken(true)}
    />
  );
}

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
        urlTransform={chatUrlTransform}
        components={{
          a: ({ href, children: c, node: _n, ...rest }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
              {c}
            </a>
          ),
          img: ({ src, alt, title, node: _n, ..._rest }) => (
            <ImageBlock src={src} alt={alt} title={title} />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
