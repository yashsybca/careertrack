import { httpError } from "./httpError.js";

export const APPLICATION_TYPES = ["Internship", "Full-time", "Part-time"];
export const APPLICATION_STATUSES = [
  "Applied",
  "Assessment",
  "Interview",
  "Selected",
  "Rejected",
];
export const WORK_MODES = ["Remote", "Hybrid", "On-site"];

const fields = [
  "companyName",
  "jobTitle",
  "applicationType",
  "location",
  "workMode",
  "applicationDate",
  "deadline",
  "status",
  "compensation",
  "jobDescription",
  "applicationUrl",
  "personalNotes",
];

function assertPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw httpError(400, "Request body must be a JSON object.");
  }
}

function rejectUnknownFields(value) {
  const unknownFields = Object.keys(value).filter((key) => !fields.includes(key));
  if (unknownFields.length > 0) {
    throw httpError(400, `Unknown application field: ${unknownFields[0]}.`);
  }
}

function normalizeText(value, label, maxLength, required = false) {
  if (value === null && !required) return null;
  if (typeof value !== "string") {
    throw httpError(400, `${label} must be text.`);
  }

  const normalized = value.trim();
  if (required && normalized.length === 0) {
    throw httpError(400, `${label} is required.`);
  }
  if (!required && normalized.length === 0) return null;
  if (normalized.length > maxLength) {
    throw httpError(400, `${label} must be ${maxLength} characters or fewer.`);
  }

  return normalized;
}

function normalizeEnum(value, label, choices, allowEmpty = false) {
  if (allowEmpty && (value === null || value === "")) return null;
  if (typeof value !== "string" || !choices.includes(value)) {
    throw httpError(400, `${label} must be one of: ${choices.join(", ")}.`);
  }
  return value;
}

function normalizeDate(value, label, allowEmpty = false) {
  if (allowEmpty && (value === null || value === "")) return null;
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(new Date(value).getTime()) ||
    new Date(value).toISOString().slice(0, 10) !== value
  ) {
    throw httpError(400, `${label} must be a valid date in YYYY-MM-DD format.`);
  }
  return value;
}

function normalizeUrl(value) {
  const normalized = normalizeText(value, "Application link", 2048);
  if (normalized === null) return null;

  try {
    const url = new URL(normalized);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Unsupported protocol.");
    }
    return url.toString();
  } catch {
    throw httpError(400, "Application link must be a valid HTTP or HTTPS URL.");
  }
}

function normalizeField(key, value) {
  switch (key) {
    case "companyName":
      return normalizeText(value, "Company name", 160, true);
    case "jobTitle":
      return normalizeText(value, "Job title", 160, true);
    case "applicationType":
      return normalizeEnum(value, "Application type", APPLICATION_TYPES);
    case "location":
      return normalizeText(value, "Location", 160);
    case "workMode":
      return normalizeEnum(value, "Work mode", WORK_MODES, true);
    case "applicationDate":
      return normalizeDate(value, "Application date");
    case "deadline":
      return normalizeDate(value, "Deadline", true);
    case "status":
      return normalizeEnum(value, "Status", APPLICATION_STATUSES);
    case "compensation":
      return normalizeText(value, "Stipend or salary", 120);
    case "jobDescription":
      return normalizeText(value, "Job description", 10000);
    case "applicationUrl":
      return normalizeUrl(value);
    case "personalNotes":
      return normalizeText(value, "Personal notes", 5000);
    default:
      throw httpError(400, `Unknown application field: ${key}.`);
  }
}

export function validateCreateApplication(input) {
  assertPlainObject(input);
  rejectUnknownFields(input);

  const application = {};
  for (const field of fields) {
    if (field === "applicationDate" && input[field] === undefined) {
      application[field] = new Date().toISOString().slice(0, 10);
    } else if (field === "status" && input[field] === undefined) {
      application[field] = "Applied";
    } else if (
      ["location", "workMode", "deadline", "compensation", "jobDescription", "applicationUrl", "personalNotes"].includes(field) &&
      input[field] === undefined
    ) {
      application[field] = null;
    } else {
      application[field] = normalizeField(field, input[field]);
    }
  }

  return application;
}

export function validateApplicationPatch(input) {
  assertPlainObject(input);
  rejectUnknownFields(input);

  const keys = Object.keys(input);
  if (keys.length === 0) {
    throw httpError(400, "Provide at least one application field to update.");
  }

  return Object.fromEntries(
    keys.map((key) => [key, normalizeField(key, input[key])]),
  );
}
