export type StorageBucketName =
  | "syllabus"
  | "study-materials"
  | "task-attachments"
  | "student-submissions"
  | "profile-assets";

export interface BucketRule {
  maxBytes: number;
  allowedExtensions: readonly string[];
  allowedMimeTypes: readonly string[];
}

const DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

const PRESENTATION_MIME_TYPES = [
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

const ARCHIVE_MIME_TYPES = [
  "application/zip",
  "application/x-zip-compressed",
  "multipart/x-zip",
] as const;

const TEXT_AND_CODE_MIME_TYPES = [
  "text/plain",
  "text/csv",
  "text/markdown",
  "text/x-python",
  "text/x-c",
  "text/x-c++src",
  "text/x-java-source",
  "text/javascript",
  "application/javascript",
  "application/json",
  "application/sql",
  "application/x-ipynb+json",
  "text/html",
  "text/css",
  "application/octet-stream",
] as const;

export const CODE_AND_TEXT_EXTENSIONS = new Set([
  "py",
  "ipynb",
  "sql",
  "js",
  "ts",
  "tsx",
  "jsx",
  "java",
  "c",
  "cpp",
  "h",
  "r",
  "csv",
  "json",
  "txt",
  "md",
  "html",
  "css",
]);

export const SUBMISSION_FORMAT_OPTIONS = [
  { value: "pdf", label: "PDF (.pdf)" },
  { value: "doc", label: "Word (.doc)" },
  { value: "docx", label: "Word (.docx)" },
  { value: "ppt", label: "PowerPoint (.ppt)" },
  { value: "pptx", label: "PowerPoint (.pptx)" },
  { value: "zip", label: "ZIP Archive (.zip)" },
  { value: "py", label: "Python (.py)" },
  { value: "ipynb", label: "Jupyter Notebook (.ipynb)" },
  { value: "sql", label: "SQL Script (.sql)" },
  { value: "csv", label: "CSV Dataset (.csv)" },
  { value: "json", label: "JSON (.json)" },
  { value: "txt", label: "Text (.txt)" },
  { value: "md", label: "Markdown (.md)" },
  { value: "js", label: "JavaScript (.js)" },
  { value: "ts", label: "TypeScript (.ts)" },
  { value: "java", label: "Java (.java)" },
  { value: "c", label: "C (.c)" },
  { value: "cpp", label: "C++ (.cpp)" },
  { value: "r", label: "R Script (.r)" },
] as const;

export const BUCKET_RULES: Record<StorageBucketName, BucketRule> = {
  syllabus: {
    maxBytes: 25 * 1024 * 1024,
    allowedExtensions: ["pdf", "doc", "docx"],
    allowedMimeTypes: [...DOCUMENT_MIME_TYPES],
  },
  "study-materials": {
    maxBytes: 50 * 1024 * 1024,
    allowedExtensions: [
      "pdf",
      "doc",
      "docx",
      "ppt",
      "pptx",
      "zip",
      "txt",
      "csv",
      "md",
      "json",
      "py",
      "ipynb",
      "sql",
    ],
    allowedMimeTypes: [
      ...DOCUMENT_MIME_TYPES,
      ...PRESENTATION_MIME_TYPES,
      ...ARCHIVE_MIME_TYPES,
      ...TEXT_AND_CODE_MIME_TYPES,
    ],
  },
  "task-attachments": {
    maxBytes: 25 * 1024 * 1024,
    allowedExtensions: ["pdf", "doc", "docx", "ppt", "pptx", "zip", "txt", "csv"],
    allowedMimeTypes: [
      ...DOCUMENT_MIME_TYPES,
      ...PRESENTATION_MIME_TYPES,
      ...ARCHIVE_MIME_TYPES,
      ...TEXT_AND_CODE_MIME_TYPES,
    ],
  },
  "student-submissions": {
    maxBytes: 50 * 1024 * 1024,
    allowedExtensions: [
      "pdf",
      "doc",
      "docx",
      "ppt",
      "pptx",
      "zip",
      "py",
      "ipynb",
      "sql",
      "js",
      "ts",
      "tsx",
      "jsx",
      "java",
      "c",
      "cpp",
      "h",
      "r",
      "csv",
      "json",
      "txt",
      "md",
      "html",
      "css",
    ],
    allowedMimeTypes: [
      ...DOCUMENT_MIME_TYPES,
      ...PRESENTATION_MIME_TYPES,
      ...ARCHIVE_MIME_TYPES,
      ...TEXT_AND_CODE_MIME_TYPES,
    ],
  },
  "profile-assets": {
    maxBytes: 5 * 1024 * 1024,
    allowedExtensions: ["jpg", "jpeg", "png", "webp"],
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
};

export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_");
  return cleaned.slice(0, 120) || "file";
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  if (parts.length < 2) return "";
  return parts.pop() ?? "";
}

export function validateFileMetadata(params: {
  bucket: StorageBucketName;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  requiredFormats?: string[];
}): { valid: true; extension: string; safeName: string } | { valid: false; error: string } {
  const rule = BUCKET_RULES[params.bucket];
  const safeName = sanitizeFileName(params.fileName);
  const ext = getFileExtension(safeName);

  if (!ext || !rule.allowedExtensions.includes(ext)) {
    return {
      valid: false,
      error: `File extension ".${ext || "unknown"}" is not permitted for ${params.bucket}. Allowed: ${rule.allowedExtensions.join(", ")}`,
    };
  }

  if (params.requiredFormats && params.requiredFormats.length > 0) {
    const normalizedAllowed = params.requiredFormats.map((f) => f.toLowerCase().replace(/^\./, ""));
    if (!normalizedAllowed.includes(ext)) {
      return {
        valid: false,
        error: `This assignment accepts only: ${normalizedAllowed.map((f) => `.${f}`).join(", ")}`,
      };
    }
  }

  if (params.fileSizeBytes <= 0 || params.fileSizeBytes > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    return {
      valid: false,
      error: `File size must be between 1 byte and ${maxMb} MB.`,
    };
  }

  // Browsers frequently leave mimeType empty for .py, .ipynb, .sql, etc.
  if (params.mimeType) {
    const normalizedMime = params.mimeType.toLowerCase().split(";")[0].trim();
    const mimeOk =
      rule.allowedMimeTypes.includes(normalizedMime) ||
      (CODE_AND_TEXT_EXTENSIONS.has(ext) &&
        (normalizedMime.startsWith("text/") || normalizedMime === "application/octet-stream"));
    if (!mimeOk) {
      return {
        valid: false,
        error: `MIME type "${normalizedMime}" is not permitted for .${ext} files.`,
      };
    }
  }

  return { valid: true, extension: ext, safeName };
}

export function buildStoragePath(params: {
  bucket: StorageBucketName;
  offeringId?: string;
  unitId?: string;
  taskId?: string;
  studentId?: string;
  attemptNumber?: number;
  userId?: string;
  fileName: string;
}): string {
  const uniqueId = crypto.randomUUID();
  const safeName = sanitizeFileName(params.fileName);

  switch (params.bucket) {
    case "syllabus":
      if (!params.offeringId) throw new Error("offeringId is required for syllabus path");
      return `${params.offeringId}/${uniqueId}-${safeName}`;
    case "study-materials":
      if (!params.offeringId)
        throw new Error("offeringId is required for study-materials path");
      return `${params.offeringId}/${params.unitId ?? "common"}/${uniqueId}-${safeName}`;
    case "task-attachments":
      if (!params.offeringId)
        throw new Error("offeringId is required for task-attachments path");
      return `${params.offeringId}/${params.taskId ?? "drafts"}/${uniqueId}-${safeName}`;
    case "student-submissions":
      if (!params.offeringId || !params.taskId || !params.studentId || !params.attemptNumber)
        throw new Error("offeringId, taskId, studentId, attemptNumber are required for submission path");
      return `${params.offeringId}/${params.taskId}/${params.studentId}/attempt-${params.attemptNumber}/${uniqueId}-${safeName}`;
    case "profile-assets":
      if (!params.userId) throw new Error("userId is required for profile-assets path");
      return `${params.userId}/${uniqueId}-${safeName}`;
  }
}
