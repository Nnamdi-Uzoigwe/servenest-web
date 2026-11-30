"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { signImageUploadAction } from "@/app/admin/(dashboard)/services/actions";
import { Button } from "@/components/ui/Button";
import { cloudinaryFit } from "@/lib/cloudinary";
import type { CatalogImage } from "@/lib/types";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
const MAX_BYTES = 10 * 1024 * 1024;

interface ImageUploaderProps {
  label: string;
  hint?: string;
  initial?: CatalogImage;
  disabled?: boolean;
}

// Picks a file, asks the server for a signature, sends the file straight to Cloudinary,
// and tells the surrounding form what happened through three hidden fields.
export function ImageUploader({ label, hint, initial, disabled }: ImageUploaderProps) {
  const [value, setValue] = useState<CatalogImage | null>(initial ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const changed = (value?.publicId ?? null) !== (initial?.publicId ?? null);
  const action = !changed ? "keep" : value ? "set" : "remove";

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");

    if (!TYPES.includes(file.type)) {
      setError("Use a JPG, PNG, WebP or HEIC image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That image is over 10 MB. Choose a smaller one.");
      return;
    }

    setBusy(true);
    try {
      const sig = await signImageUploadAction();
      if ("error" in sig) {
        setError(sig.error);
        return;
      }

      const form = new FormData();
      form.append("file", file);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", String(sig.timestamp));
      form.append("signature", sig.signature);
      form.append("public_id", sig.publicId);
      form.append("allowed_formats", sig.allowedFormats);

      const res = await fetch(sig.uploadUrl, { method: "POST", body: form });
      const json = (await res.json().catch(() => null)) as {
        secure_url?: string;
        public_id?: string;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.secure_url || !json.public_id) {
        setError(json?.error?.message ?? "The upload failed. Please try again.");
        return;
      }

      setValue({ url: json.secure_url, publicId: json.public_id });
    } catch {
      setError("The upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-body">{label}</p>

      <div className="relative aspect-4/3 w-full overflow-hidden rounded-panel border border-line bg-field">
        {value ? (
          <Image
            src={cloudinaryFit(value.url, 800)}
            alt=""
            fill
            unoptimized
            sizes="320px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-subtle">
            <ImagePlus className="size-8" aria-hidden />
            <span className="text-sm">No image yet</span>
          </div>
        )}

        {busy ? (
          <div className="absolute inset-0 grid place-items-center bg-white/70">
            <LoaderCircle className="size-6 animate-spin text-ink" aria-label="Uploading" />
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
        >
          {value ? "Replace image" : "Upload image"}
        </Button>

        {value ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled || busy}
            onClick={() => {
              setError("");
              setValue(null);
            }}
          >
            Remove
          </Button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        onChange={(e) => void onFile(e.target.files?.[0])}
      />

      <input type="hidden" name="imageAction" value={action} />
      <input type="hidden" name="imageUrl" value={value?.url ?? ""} />
      <input type="hidden" name="imagePublicId" value={value?.publicId ?? ""} />

      {error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-2 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}