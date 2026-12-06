import { apiRequest } from "./client";

// GET /api/v1/job -> { jobs, hasNext, lastCreated, lastId }
// Every open job, newest first. All filters are optional:
//   filters: { title, location, employmentType, workplaceType }  ("" or null = no filter)
// Pass the cursor from the previous page ({ lastCreated, lastId }) to get the next one.
export function getJobs(filters, cursor, size) {
  const params = new URLSearchParams();
  params.set("size", String(size));
  addIfSet(params, "title", filters.title);
  addIfSet(params, "location", filters.location);
  addIfSet(params, "employmentType", filters.employmentType);
  addIfSet(params, "workplaceType", filters.workplaceType);
  if (cursor) {
    params.set("lastCreated", cursor.lastCreated);
    params.set("lastId", String(cursor.lastId));
  }
  return apiRequest("/api/v1/job?" + params.toString());
}

// GET /api/v1/job/{id} -> JobDetailResponse
export function getJob(jobId) {
  return apiRequest("/api/v1/job/" + jobId);
}

function addIfSet(params, name, value) {
  if (value) {
    params.set(name, value.trim());
  }
}
