import { ApiError, apiRequest } from "./client";

// GET /api/v1/jobRecommendation -> { items, hasNext, lastScore, lastId }
// Pass the cursor from the previous page to get the next one.
// A user without a search profile gets 404. For the screens that is the same as
// "no matches yet", so return an empty page and let them show their empty state.
export async function getRecommendations(cursor, size) {
  try {
    return await requestRecommendations(cursor, size);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { items: [], hasNext: false, lastScore: null, lastId: null };
    }
    throw error;
  }
}

function requestRecommendations(cursor, size) {
  const params = new URLSearchParams();
  params.set("size", String(size));
  if (cursor) {
    params.set("lastScore", String(cursor.lastScore));
    params.set("lastId", String(cursor.lastId));
  }
  return apiRequest("/api/v1/jobRecommendation?" + params.toString());
}

// PATCH /api/v1/jobRecommendation/{id}  status: NEW | VIEWED | SAVED | DISMISSED
export function setRecommendationStatus(recommendationId, status) {
  return apiRequest("/api/v1/jobRecommendation/" + recommendationId, {
    method: "PATCH",
    body: { recommendationStatus: status },
  });
}

// POST /api/v1/jobRecommendation -> { totalCandidatesScored, totalRecommendationsSaved }
// Scores every job already in the database against the user's search profile.
// Safe to call again: existing recommendations are updated, not duplicated.
export function generateRecommendations() {
  return apiRequest("/api/v1/jobRecommendation", { method: "POST" });
}
