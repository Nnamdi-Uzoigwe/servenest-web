import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import clsx from "clsx";
import Image from "next/image";
import type { ReactNode } from "react";

interface ShotProps {
  file: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  fallback?: ReactNode;
}

// If the screenshot exists in public/screens it is shown. Until then a placeholder stands in.
function Shot({ file, alt, sizes, priority, fallback }: ShotProps) {
  const exists = existsSync(path.join(process.cwd(), "public", "screens", file));

  if (exists) {
    return (
      <Image
        src={`/screens/${file}`}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover object-top"
      />
    );
  }

  return (
    <div role="img" aria-label={alt} className="absolute inset-0">
      {fallback ?? (
        <div className="flex h-full flex-col items-center justify-center gap-2 bg-champagne p-6 text-center">
          <p className="text-sm font-semibold text-ink">Screenshot goes here</p>
          <p className="text-xs text-muted">public/screens/{file}</p>
        </div>
      )}
    </div>
  );
}

interface FrameProps {
  file: string;
  alt: string;
  priority?: boolean;
  fallback?: ReactNode;
  className?: string;
}

interface PhoneFrameProps extends FrameProps {
  /** Disable when the screenshot already includes the Dynamic Island. */
  showDynamicIsland?: boolean;
}

const leftButton =
  "absolute left-[-0.8%] w-[1.1%] rounded-l-sm bg-linear-to-r from-[#161618] via-[#656568] to-[#242426] shadow-[-1px_0_1px_rgba(0,0,0,0.25)]";

export function PhoneFrame({
  file,
  alt,
  priority,
  fallback,
  className,
  showDynamicIsland = true,
}: PhoneFrameProps) {
  return (
    <div
      className={clsx(
        "relative isolate aspect-[71.6/147.6] w-65 shrink-0",
        className
      )}
    >
      {/* Decorative hardware controls. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* Action button. */}
        <span className={clsx(leftButton, "top-[15.5%] h-[3.4%]")} />

        {/* Volume buttons. */}
        <span className={clsx(leftButton, "top-[23%] h-[6.5%]")} />
        <span className={clsx(leftButton, "top-[31%] h-[6.5%]")} />

        {/* Side button. */}
        <span className="absolute right-[-0.8%] top-[25%] h-[10%] w-[1.1%] rounded-r-sm bg-linear-to-r from-[#242426] via-[#656568] to-[#161618] shadow-[1px_0_1px_rgba(0,0,0,0.25)]" />

        {/* Camera Control. */}
        <span className="absolute right-[-0.5%] top-[62%] h-[7%] w-[0.8%] rounded-r-sm border-y border-r border-white/15 bg-[#262628]" />
      </div>

      {/* Outer metal frame. */}
      <div
        className="
          relative h-full w-full
          rounded-[17%/8.25%]
          bg-linear-to-br from-[#8b8b8e] via-[#303033] to-[#666669]
          p-[0.65%]
          shadow-[0_28px_60px_-20px_rgba(0,0,0,0.5),0_8px_20px_-10px_rgba(0,0,0,0.35)]
          ring-1 ring-black/80
        "
      >
        {/* Black bezel. */}
        <div
          className="
            relative h-full w-full
            rounded-[16.5%/8%]
            bg-[#080809]
            p-[2.2%]
            shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]
          "
        >
          {/* Screen. */}
          <div className="relative isolate h-full w-full overflow-hidden rounded-[15%/7.15%] bg-paper">
            <Shot
              file={file}
              alt={alt}
              priority={priority}
              sizes="(min-width: 768px) 320px, 270px"
              fallback={fallback}
            />

            {/* Dynamic Island scales with the frame. */}
            {showDynamicIsland ? (
              <div
                aria-hidden="true"
                className="
                  pointer-events-none absolute
                  left-1/2 top-[1.8%] z-20
                  h-[3.6%] w-[29%]
                  -translate-x-1/2 rounded-full
                  bg-black
                  shadow-[0_0_0_1px_rgba(255,255,255,0.035)]
                "
              >
                <span
                  className="
                    absolute right-[9%] top-1/2
                    aspect-square h-[46%]
                    -translate-y-1/2 rounded-full
                    bg-[#080a10]
                    shadow-[inset_0_0_2px_rgba(65,85,140,0.45)]
                  "
                />
                <span
                  className="
                    absolute right-[12%] top-[31%]
                    h-[10%] w-[4%]
                    rounded-full bg-[#26324d]/60
                  "
                />
              </div>
            ) : null}

            {/* Subtle glass edge; does not intercept clicks. */}
            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute inset-0 z-30
                rounded-[inherit]
                shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]
              "
            />
          </div>
        </div>

        {/* Restrained highlight along the metal's upper edge. */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            inset-x-[18%] top-0
            h-px
            bg-linear-to-r
            from-transparent via-white/50 to-transparent
          "
        />
      </div>
    </div>
  );
}

export function BrowserFrame({ file, alt, priority, fallback, className }: FrameProps) {
  return (
    <div className={clsx("overflow-hidden rounded-panel border border-line bg-white", className)}>
      <div className="flex items-center gap-1.5 border-b border-line bg-paper px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-champagne-deep" aria-hidden />
        <span className="size-2.5 rounded-full bg-champagne-deep" aria-hidden />
        <span className="size-2.5 rounded-full bg-champagne-deep" aria-hidden />
        <span className="ml-3 text-xs text-subtle">ServeNest Admin</span>
      </div>

      <div className="relative aspect-16/10 bg-field">
        <Shot
          file={file}
          alt={alt}
          priority={priority}
          sizes="(min-width: 1024px) 540px, 100vw"
          fallback={fallback}
        />
      </div>
    </div>
  );
}