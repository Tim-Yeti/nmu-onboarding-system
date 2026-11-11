export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const types: Record<string, [string, string, boolean]> = {
  pdf: ["application/pdf", "PDF", true],
  doc: ["application/msword", "Word", false],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "Word",
    false,
  ],
  xls: ["application/vnd.ms-excel", "Excel", false],
  xlsx: [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Excel",
    false,
  ],
  png: ["image/png", "PNG image", true],
  jpg: ["image/jpeg", "JPEG image", true],
  jpeg: ["image/jpeg", "JPEG image", true],
  gif: ["image/gif", "GIF image", true],
  webp: ["image/webp", "WebP image", true],
};
export const attachmentAccept = Object.keys(types)
  .map((ext) => "." + ext)
  .join(",");
export type Attachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  preview: boolean;
};

export function attachmentType(filename: string) {
  const extension = filename.toLowerCase().split(".").pop() ?? "";
  return filename.includes(".") && Object.hasOwn(types, extension)
    ? types[extension]
    : undefined;
}

export class AttachmentError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
