import { pool } from "../config/database.js";
import {
  APPLICATION_STATUSES,
  APPLICATION_TYPES,
  validateApplicationPatch,
  validateCreateApplication,
} from "../utils/applicationValidation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { httpError } from "../utils/httpError.js";

const columnByField = {
  companyName: "company_name",
  jobTitle: "job_title",
  applicationType: "application_type",
  location: "location",
  workMode: "work_mode",
  applicationDate: "application_date",
  deadline: "deadline",
  status: "status",
  compensation: "compensation",
  jobDescription: "job_description",
  applicationUrl: "application_url",
  personalNotes: "personal_notes",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertApplicationId(id) {
  if (!uuidPattern.test(id)) {
    throw httpError(400, "Application ID must be a valid UUID.");
  }
}

function applicationDto(row) {
  return {
    id: row.id,
    companyName: row.company_name,
    jobTitle: row.job_title,
    applicationType: row.application_type,
    location: row.location,
    workMode: row.work_mode,
    applicationDate: row.application_date,
    deadline: row.deadline,
    status: row.status,
    compensation: row.compensation,
    jobDescription: row.job_description,
    applicationUrl: row.application_url,
    personalNotes: row.personal_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function historyDto(row) {
  return {
    id: row.id,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    changedAt: row.changed_at,
  };
}

async function inTransaction(operation) {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;
    const result = await operation(client);
    await client.query("COMMIT");
    transactionStarted = false;
    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Application transaction rollback failed:", rollbackError.message);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

function readPositiveInteger(value, label, defaultValue, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return defaultValue;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    throw httpError(400, `${label} must be a positive whole number.`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > maximum) {
    throw httpError(400, `${label} must not exceed ${maximum}.`);
  }
  return parsed;
}

export const listApplications = asyncHandler(async (request, response) => {
  const { search, status, type } = request.query;
  const page = readPositiveInteger(request.query.page, "Page", 1, 100000);
  const limit = readPositiveInteger(request.query.limit, "Limit", 10, 100);

  if (search !== undefined && (typeof search !== "string" || search.trim().length > 100)) {
    throw httpError(400, "Search must be 100 characters or fewer.");
  }
  if (status !== undefined && !APPLICATION_STATUSES.includes(status)) {
    throw httpError(400, `Status must be one of: ${APPLICATION_STATUSES.join(", ")}.`);
  }
  if (type !== undefined && !APPLICATION_TYPES.includes(type)) {
    throw httpError(400, `Type must be one of: ${APPLICATION_TYPES.join(", ")}.`);
  }

  const filters = ["user_id = $1"];
  const values = [request.user.id];

  if (status) {
    values.push(status);
    filters.push(`status = $${values.length}`);
  }
  if (type) {
    values.push(type);
    filters.push(`application_type = $${values.length}`);
  }
  if (search?.trim()) {
    values.push(`%${search.trim()}%`);
    filters.push(
      `(company_name ILIKE $${values.length} OR job_title ILIKE $${values.length})`,
    );
  }

  const whereClause = filters.join(" AND ");
  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM applications
     WHERE ${whereClause}`,
    values,
  );
  const totalItems = countResult.rows[0].total;
  const offset = (page - 1) * limit;
  const listValues = [...values, limit, offset];
  const result = await pool.query(
    `SELECT *
     FROM applications
     WHERE ${whereClause}
     ORDER BY created_at DESC, id DESC
     LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
    listValues,
  );

  response.json({
    applications: result.rows.map(applicationDto),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  });
});

export const getApplication = asyncHandler(async (request, response) => {
  assertApplicationId(request.params.id);
  const result = await pool.query(
    `SELECT *
     FROM applications
     WHERE id = $1 AND user_id = $2`,
    [request.params.id, request.user.id],
  );

  if (result.rowCount === 0) {
    throw httpError(404, "Application not found.");
  }

  const historyResult = await pool.query(
    `SELECT id, previous_status, new_status, changed_at
     FROM application_status_history
     WHERE application_id = $1
     ORDER BY changed_at ASC, id ASC`,
    [request.params.id],
  );

  response.json({
    application: applicationDto(result.rows[0]),
    history: historyResult.rows.map(historyDto),
  });
});

export const createApplication = asyncHandler(async (request, response) => {
  const application = validateCreateApplication(request.body);
  const row = await inTransaction(async (client) => {
    const result = await client.query(
      `INSERT INTO applications (
        user_id, company_name, job_title, application_type, location, work_mode,
        application_date, deadline, status, compensation, job_description,
        application_url, personal_notes
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
      )
      RETURNING *`,
      [
        request.user.id,
        application.companyName,
        application.jobTitle,
        application.applicationType,
        application.location,
        application.workMode,
        application.applicationDate,
        application.deadline,
        application.status,
        application.compensation,
        application.jobDescription,
        application.applicationUrl,
        application.personalNotes,
      ],
    );
    const created = result.rows[0];

    await client.query(
      `INSERT INTO application_status_history (application_id, previous_status, new_status)
       VALUES ($1, NULL, $2)`,
      [created.id, created.status],
    );

    return created;
  });

  response.status(201).json({ application: applicationDto(row) });
});

export const updateApplication = asyncHandler(async (request, response) => {
  assertApplicationId(request.params.id);
  const patch = validateApplicationPatch(request.body);
  const fields = Object.keys(patch);
  const assignments = fields.map(
    (field, index) => `${columnByField[field]} = $${index + 1}`,
  );
  const values = fields.map((field) => patch[field]);

  const row = await inTransaction(async (client) => {
    const currentResult = await client.query(
      `SELECT status
       FROM applications
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [request.params.id, request.user.id],
    );

    if (currentResult.rowCount === 0) {
      throw httpError(404, "Application not found.");
    }

    const previousStatus = currentResult.rows[0].status;
    const updateValues = [...values, request.params.id, request.user.id];
    const result = await client.query(
      `UPDATE applications
       SET ${assignments.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length + 1} AND user_id = $${values.length + 2}
       RETURNING *`,
      updateValues,
    );

    if (patch.status && patch.status !== previousStatus) {
      await client.query(
        `INSERT INTO application_status_history (
          application_id, previous_status, new_status
        ) VALUES ($1, $2, $3)`,
        [request.params.id, previousStatus, patch.status],
      );
    }

    return result.rows[0];
  });

  response.json({ application: applicationDto(row) });
});

export const deleteApplication = asyncHandler(async (request, response) => {
  assertApplicationId(request.params.id);
  const result = await pool.query(
    `DELETE FROM applications
     WHERE id = $1 AND user_id = $2`,
    [request.params.id, request.user.id],
  );

  if (result.rowCount === 0) {
    throw httpError(404, "Application not found.");
  }

  response.status(204).end();
});
