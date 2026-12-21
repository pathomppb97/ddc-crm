import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useGetList, useInput, useRecordContext } from "ra-core";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ImageOff, ZoomIn } from "lucide-react";
import { catalogMedia, type CatalogMedia } from "./catalogMedia";
import { useDdcLocale } from "../ui/labels";
import { SectionCard } from "../ui/GenericResource";
import { deleteMediaByUrl, uploadMediaFile } from "../providers/mediaStorage";

export interface PartImage {
  id: string;
  name: string;
  src: string;
  added_at: string;
}

export const MAX_PART_IMAGES = 3;
export const MAX_PART_IMAGE_BYTES = 1024 * 1024;
const IMAGE_SOURCE =
  /^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+|\/api\/media\/media\/[a-z0-9-]+\/[a-zA-Z0-9._-]+)$/;

export function partImages(value: unknown): PartImage[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is PartImage =>
      !!item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.src === "string" &&
      IMAGE_SOURCE.test(item.src),
  );
}

export async function readPartImage(file: File): Promise<PartImage> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Use JPG, PNG or WebP.");
  if (file.size > MAX_PART_IMAGE_BYTES)
    throw new Error("Each image must be 1 MB or smaller.");
  const bitmap = await createImageBitmap(file);
  bitmap.close();
  const uploaded = await uploadMediaFile(file, "parts", file.name);
  return {
    id: crypto.randomUUID(),
    name: file.name,
    src: uploaded.url,
    added_at: new Date().toISOString(),
  };
}

type DisplayImage = Pick<PartImage, "id" | "name" | "src"> & {
  kind: CatalogMedia["kind"] | "photo";
  original?: CatalogMedia;
};

function uploads(images: PartImage[], kind: "photo" | "cad"): DisplayImage[] {
  return images.map(({ id, name, src }) => ({ id, name, src, kind }));
}

// Catalog renders stay separate from the editable user attachments.
export function partMedia(
  partNumber: unknown,
  fields?: Record<string, unknown> | null,
): DisplayImage[] {
  const original = catalogMedia(partNumber);
  if (!original)
    return [
      ...uploads(partImages(fields?.photo_images), "photo"),
      ...uploads(partImages(fields?.cad_images), "cad"),
    ];
  return [
    {
      id: "catalog-" + original.sku,
      name: original.name,
      src: original.src,
      kind: original.kind,
      original,
    },
  ];
}

function imageLabel(image: DisplayImage, th: boolean) {
  if (image.original) return th ? "ภาพเรนเดอร์" : "3D render";
  if (image.kind === "photo") return th ? "รูปถ่าย" : "Photo";
  return th ? "ภาพ CAD" : "CAD";
}

function renderNote(th: boolean) {
  return th
    ? "ภาพจำลองจากข้อมูลสินค้า รูปร่างและสีอาจต่างจากชิ้นงานจริง โปรดตรวจสอบแบบก่อนยืนยันสเปก"
    : "Illustration based on catalog information. Shape and finish may vary. Check the drawing before confirming specifications.";
}

function imageSource(image: DisplayImage, th: boolean) {
  const { original } = image;
  if (!original) return th ? "ผู้ใช้อัปโหลด" : "User upload";
  const source = original.source.trim();
  const safeSource =
    source && !/[\\/]/.test(source) ? source : "DDC Agriculture CRM";
  return safeSource + " · " + original.sku;
}

export function PartThumbnail({
  images,
  partNumber,
  variant = "catalog",
  eager = false,
}: {
  images: DisplayImage[];
  partNumber?: unknown;
  variant?: "catalog" | "visit" | "detail";
  eager?: boolean;
}) {
  const th = useDdcLocale() === "th";
  const [failed, setFailed] = useState<string[]>([]);
  const image = images.find((item) => !failed.includes(item.src));
  const compact = variant === "visit";
  const frame = compact
    ? "h-24 w-24 shrink-0"
    : variant === "detail" && image?.original
      ? "h-[min(48dvh,28rem)] w-full"
      : "h-56 w-full";
  if (!image) {
    return (
      <div
        className={`${compact ? frame + " flex-col" : "min-h-16 w-full"} flex items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 px-2 text-center text-xs text-muted-foreground`}
      >
        <ImageOff className="size-5" aria-hidden="true" />
        {failed.length
          ? th
            ? "โหลดภาพไม่ได้"
            : "Image unavailable"
          : th
            ? "รอภาพสินค้า"
            : "Awaiting image"}
      </div>
    );
  }
  const kind = imageLabel(image, th);
  const source = imageSource(image, th);
  const draft = image.kind === "illustration";
  const credit = image.original
    ? draft
      ? "DRAFT"
      : "STEP"
    : th
      ? "อัปโหลด"
      : "Upload";
  const description = [kind, credit, source].join(" · ");
  const backdrop = image.original
    ? "bg-linear-to-b from-[#eceef0] to-[#e5e7e9]"
    : "bg-white p-1.5";
  const name =
    image.name.split(/[\\/]/).pop() || String(partNumber ?? "") || kind;
  const title = String(partNumber ?? "") || name;
  const label =
    variant === "detail" ? name : (th ? "ขยายภาพ " : "Enlarge image ") + title;
  return (
    <Dialog>
      <DialogTrigger
        type="button"
        aria-label={label}
        aria-description={description}
        title={description}
        className={`${frame} group relative flex cursor-zoom-in flex-col items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-700 outline-offset-2 transition-colors hover:border-emerald-500 focus-visible:outline-2 focus-visible:outline-emerald-600`}
      >
        <img
          key={image.src}
          src={image.src}
          alt={title}
          className={`min-h-0 w-full flex-1 object-contain ${backdrop}`}
          loading={eager ? "eager" : "lazy"}
          onError={() => setFailed((previous) => [...previous, image.src])}
        />
        <span
          className={`flex w-full items-center justify-between gap-1 bg-slate-50 font-medium ${compact ? "px-1.5 py-1 text-[11px]" : "px-3 py-1.5 text-[13px]"}`}
        >
          <span
            className={`truncate ${draft ? "text-amber-800" : image.original ? "text-emerald-800" : ""}`}
          >
            {compact ? (image.original ? credit : kind) : `${kind} · ${credit}`}
          </span>
          <ZoomIn
            aria-hidden="true"
            className={
              compact ? "size-3.5 shrink-0" : "size-4 shrink-0 text-emerald-800"
            }
          />
        </span>
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] gap-3 overflow-auto sm:max-w-5xl">
        <DialogTitle className="break-words pr-8 leading-normal">
          {image.original && title !== name ? `${title} · ${name}` : title}
        </DialogTitle>
        <DialogDescription className="break-words">
          {description}
          {draft && <span className="mt-1 block">{renderNote(th)}</span>}
        </DialogDescription>
        <img
          src={image.src}
          alt={name}
          className={`max-h-[70dvh] w-full rounded-lg object-contain ${backdrop}`}
        />
      </DialogContent>
    </Dialog>
  );
}

function Gallery({
  images,
  remove,
}: {
  images: DisplayImage[];
  remove?: (id: string) => void;
}) {
  const th = useDdcLocale() === "th";
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
      {images.map((image) => (
        <figure key={image.id} className="min-w-0">
          <PartThumbnail images={[image]} variant="detail" />
          <figcaption className="mt-2 break-words text-sm text-muted-foreground">
            {image.original
              ? imageSource(image, th)
              : image.name.split(/[\\/]/).pop()}
          </figcaption>
          {remove && !image.original && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => remove(image.id)}
            >
              {th ? "นำรูปออก" : "Remove image"}
            </Button>
          )}
        </figure>
      ))}
    </div>
  );
}

function ImageInput({ source, title }: { source: string; title: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locale = useDdcLocale();
  const { field, fieldState } = useInput({
    source,
    defaultValue: [],
    validate: () =>
      busy
        ? locale === "th"
          ? "กรุณารอให้อ่านรูปเสร็จ"
          : "Wait for images to finish loading."
        : undefined,
  });
  const images = partImages(field.value);
  const input = useRef<HTMLInputElement>(null);
  async function add(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    if (images.length + files.length > MAX_PART_IMAGES) {
      setError(
        locale === "th"
          ? "ใส่ได้ไม่เกิน 3 รูปต่อประเภท"
          : "Maximum 3 images per category.",
      );
      return;
    }
    setBusy(true);
    try {
      const added = await Promise.all(files.map(readPartImage));
      field.onChange([...images, ...added]);
      field.onBlur();
    } catch (cause) {
      setError(
        locale === "th"
          ? "เพิ่มรูปไม่ได้: ใช้ JPG, PNG หรือ WebP ที่เปิดได้ ขนาดไม่เกิน 1 MB ต่อรูป"
          : cause instanceof Error
            ? cause.message
            : "Could not load the image.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <SectionCard title={title}>
      <p className="mb-3 text-sm text-muted-foreground">
        JPG / PNG / WebP · ≤ 1 MB · {images.length}/3
      </p>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={add}
        className="sr-only"
        aria-label={title}
        disabled={busy}
      />
      <Button
        type="button"
        variant="outline"
        disabled={busy || images.length >= MAX_PART_IMAGES}
        onClick={() => input.current?.click()}
      >
        {busy
          ? locale === "th"
            ? "กำลังอ่านรูป…"
            : "Reading images…"
          : locale === "th"
            ? "เลือกรูป"
            : "Choose images"}
      </Button>
      {error || fieldState.error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error || fieldState.error?.message}
        </p>
      ) : null}
      <div className="mt-3">
        <Gallery
          images={uploads(
            images,
            source === "custom_fields.photo_images" ? "photo" : "cad",
          )}
          remove={
            busy
              ? undefined
              : (id) => {
                  const target = images.find((image) => image.id === id);
                  if (target) {
                    void deleteMediaByUrl(target.src);
                  }
                  field.onChange(images.filter((image) => image.id !== id));
                  field.onBlur();
                }
          }
        />
      </div>
    </SectionCard>
  );
}

export function PartImagesForm() {
  const locale = useDdcLocale();
  return (
    <div className="mt-4 flex w-full flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {locale === "th"
          ? "แนบรูปถ่ายหรือภาพ CAD ที่ตรงกับรหัสพาร์ท แล้วกดบันทึก สำหรับสินค้าที่มีภาพเรนเดอร์ ระบบจะเก็บรูปแนบไว้ในหน้าแก้ไขและใช้ภาพเรนเดอร์ในแค็ตตาล็อก"
          : "Attach photos or CAD images for this part and save. Where a catalog render exists, attachments stay in the editor and the catalog shows the render."}
        {import.meta.env.VITE_IS_DEMO === "true" &&
        import.meta.env.VITE_REMOTE_WORKSPACE !== "true"
          ? locale === "th"
            ? " Local workspace: กดบันทึกแล้วรูปจะเก็บในเบราว์เซอร์นี้ ไม่แชร์ข้ามเครื่อง"
            : " Local workspace: saved images persist in this browser and are not shared across devices."
          : null}
      </p>
      <ImageInput
        source="custom_fields.photo_images"
        title={locale === "th" ? "รูปถ่ายชิ้นงาน / Part photos" : "Part photos"}
      />
      <ImageInput
        source="custom_fields.cad_images"
        title={
          locale === "th" ? "ภาพ 3D จาก CAD / 3D images" : "3D images from CAD"
        }
      />
    </div>
  );
}

export function PartImagesPanel({ details }: { details?: ReactNode } = {}) {
  const record = useRecordContext();
  const locale = useDdcLocale();
  const productId = record?.id;
  const { data: revisions = [] } = useGetList(
    "product_revisions",
    {
      filter: { product_id: productId },
      pagination: { page: 1, perPage: 50 },
      sort: { field: "id", order: "DESC" },
    },
    { enabled: productId != null, retry: false },
  );
  const { data: machineApps = [] } = useGetList(
    "product_machine_applications",
    {
      filter: { product_id: productId },
      pagination: { page: 1, perPage: 50 },
      sort: { field: "id", order: "ASC" },
    },
    { enabled: productId != null, retry: false },
  );

  if (!record) return null;

  const currentRev = String(record.current_revision ?? "").trim();
  const hasRevision = Boolean(currentRev) || revisions.length > 0;
  const hasMachineApps = machineApps.length > 0;
  const images = partMedia(record.part_number, record.custom_fields);
  const photoImgs = images.filter((image) => image.kind === "photo");
  const cadImgs = images.filter((image) => image.kind === "cad");
  const render = images[0]?.original;
  const photoCount = partImages(record.custom_fields?.photo_images).length;
  const cadCount =
    partImages(record.custom_fields?.cad_images).length +
    (render?.kind === "cad" ? 1 : 0);
  const hasPhotos = photoCount > 0;
  const hasCad3d = cadCount > 0;
  const needsReference = !hasRevision || !hasMachineApps;

  const readinessItems = [
    {
      key: "revision",
      ready: hasRevision,
      label:
        locale === "th" ? "Revision แบบปัจจุบัน" : "Current drawing revision",
      status: hasRevision
        ? locale === "th"
          ? `บันทึกแล้ว (${currentRev || `${revisions.length} รายการ`})`
          : `Recorded (${currentRev || `${revisions.length} record(s)`})`
        : locale === "th"
          ? "รอฝ่ายวิศวกรรมยืนยัน"
          : "Pending engineering confirmation",
    },
    {
      key: "machines",
      ready: hasMachineApps,
      label:
        locale === "th"
          ? "รุ่นเครื่องจักรที่ใช้ได้"
          : "Compatible machine models",
      status: hasMachineApps
        ? locale === "th"
          ? `บันทึกแล้ว (${machineApps.length} รุ่น)`
          : `Recorded (${machineApps.length} model(s))`
        : locale === "th"
          ? "รอฝ่ายวิศวกรรมยืนยัน"
          : "Pending engineering confirmation",
    },
    {
      key: "photos",
      ready: hasPhotos,
      label: locale === "th" ? "รูปถ่ายชิ้นงาน" : "Part photos",
      status: hasPhotos
        ? locale === "th"
          ? `พร้อมใช้งาน (${photoCount} รูป)`
          : `Available (${photoCount})`
        : locale === "th"
          ? "ยังไม่มีรูป"
          : "No photos yet",
    },
    {
      key: "cad3d",
      ready: hasCad3d,
      label: locale === "th" ? "ภาพ 3D จาก CAD" : "3D CAD images",
      status: hasCad3d
        ? locale === "th"
          ? `พร้อมใช้งาน (${cadCount} ภาพ)`
          : `Available (${cadCount})`
        : locale === "th"
          ? "ยังไม่มีรูป"
          : "No 3D images yet",
    },
  ];

  return (
    <div className={details ? "fd-part-detail" : "space-y-4"}>
      <SectionCard
        title={
          locale === "th"
            ? "สถานะความพร้อมข้อมูลวิศวกรรม"
            : "Engineering Data Readiness"
        }
      >
        {needsReference ? (
          <p
            role="status"
            className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
          >
            {locale === "th"
              ? "กรุณาตรวจสอบข้อมูลที่ยังขาดกับฝ่ายวิศวกรรมก่อนเทียบรุ่นให้ลูกค้า"
              : "Check missing details with Engineering before quoting cross-references."}
          </p>
        ) : null}
        <dl className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {readinessItems.map((item) => (
            <div
              key={item.key}
              className="rounded-md border border-border bg-muted/30 px-3 py-2"
            >
              <dt className="text-muted-foreground">{item.label}</dt>
              <dd
                className={`mt-0.5 font-semibold ${
                  item.ready
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-amber-700 dark:text-amber-300"
                }`}
              >
                {item.status}
              </dd>
            </div>
          ))}
        </dl>
      </SectionCard>
      {details}
      {render ? (
        <SectionCard
          title={locale === "th" ? "ภาพเรนเดอร์สินค้า" : "Product render"}
        >
          <Gallery images={images} />
          {render.kind === "illustration" && (
            <p className="mt-1 text-sm text-muted-foreground">
              {renderNote(locale === "th")}
            </p>
          )}
        </SectionCard>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {(
            [
              [
                "photo_images",
                "รูปถ่ายชิ้นงาน / Part photos",
                "Part photos",
                photoImgs,
              ],
              [
                "cad_images",
                "ภาพ 3D จาก CAD / 3D images",
                "3D images from CAD",
                cadImgs,
              ],
            ] as const
          ).map(([source, th, en, images]) => (
            <SectionCard key={source} title={locale === "th" ? th : en}>
              {images.length ? (
                <Gallery images={[...images]} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {locale === "th"
                    ? "ยังไม่มีรูป — เพิ่มได้ที่แก้ไข Part"
                    : "No images yet — add images in Edit Part."}
                </p>
              )}
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}
