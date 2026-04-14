import ReactMarkdown, {
  defaultUrlTransform,
  type UrlTransform,
} from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import { defaultSchema, type Schema } from "hast-util-sanitize";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ChatMarkdownProps = {
  children: string;
  className?: string;
  /** User bubble (primary background): keep prose readable while still rendering images. */
  variant?: "default" | "user";
};

/**
 * react-markdown strips unknown URL schemes; models often emit data:image base64.
 * Allow raster data URLs (not SVG — scriptable). Accept optional charset before ;base64,
 */
function isSafeRasterDataImageUrl(url: string): boolean {
  const u = url.trim();
  const lower = u.toLowerCase();
  if (!lower.startsWith("data:image/")) return false;
  if (lower.includes("svg")) return false;
  return /;base64,/i.test(u);
}

const chatUrlTransform: UrlTransform = (url) => {
  const trimmed = url.trim();
  if (isSafeRasterDataImageUrl(trimmed)) {
    return trimmed;
  }
  return defaultUrlTransform(url);
};

/** Single-line bare `https://….(png|jpg|…)` → markdown image so pasted links render as pictures. */
function promoteBareImageUrls(md: string): string {
  return md
    .split("\n")
    .map((line) => {
      const t = line.trim();
      if (
        /^https?:\/\/[^\s]+\.(?:png|jpe?g|gif|webp|avif)(?:\?[^\s]*)?$/i.test(t)
      ) {
        return `![](${t})`;
      }
      return line;
    })
    .join("\n");
}

/** Models sometimes break image URLs across lines; commonmark treats that as not an image. */
function normalizeMarkdownMedia(md: string): string {
  const withBare = promoteBareImageUrls(md);
  return withBare.replace(
    /!\[([^\]]*)\]\(\s*([\s\S]*?)\s*\)/g,
    (full, alt: string, url: string) => {
      const cleaned = url.replace(/\s+/g, "").trim();
      if (!cleaned) return full;
      return `![${alt}](${cleaned})`;
    },
  );
}

const chatSanitizeSchema: Schema = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    src: [...(defaultSchema.protocols?.src ?? ["http", "https"]), "data"],
  },
  tagNames: [...(defaultSchema.tagNames ?? []), "figure", "figcaption"],
};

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

  return (
    <img
      src={src}
      alt={alt ?? ""}
      title={title}
      loading="lazy"
      decoding="async"
      className="max-w-full rounded-lg border shadow-sm h-auto my-2"
      onError={() => setBroken(true)}
    />
  );
}

export function ChatMarkdown({
  children,
  className,
  variant = "default",
}: ChatMarkdownProps) {
  const source = normalizeMarkdownMedia(children);

  return (
    <div
      className={cn(
        "prose prose-lg max-w-none prose-p:my-3 prose-li:my-1",
        variant === "default" && "dark:prose-invert",
        variant === "default" &&
          "prose-headings:font-serif prose-headings:text-foreground prose-p:text-foreground",
        variant === "default" && "prose-a:text-primary prose-strong:text-foreground",
        variant === "user" &&
          "prose-headings:font-serif prose-headings:text-primary-foreground prose-p:text-primary-foreground",
        variant === "user" &&
          "prose-strong:text-primary-foreground prose-a:text-primary-foreground prose-a:underline prose-a:underline-offset-2",
        variant === "user" && "prose-li:text-primary-foreground prose-li:marker:text-primary-foreground",
        variant === "user" && "prose-code:text-primary-foreground",
        "prose-table:text-base prose-th:px-2 prose-td:px-2",
        "prose-img:max-w-full prose-img:h-auto prose-img:block prose-img:rounded-lg prose-img:border prose-img:shadow-sm prose-img:my-2",
        variant === "user" && "prose-img:border-primary-foreground/25",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, chatSanitizeSchema]]}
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
        {source}
      </ReactMarkdown>
    </div>
  );
}
