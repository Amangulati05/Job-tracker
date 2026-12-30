/**
 * NextStep — Backend API Client (Express + MongoDB + JWT)
 */
(function (global) {
  "use strict";

  const AUTH_STORAGE_KEY = "nextstep_auth_v1";
  const STATUSES = ["Applied", "Interview", "Offer", "Rejected"];

  const ALLOWED_TRANSITIONS = {
    Applied: ["Interview", "Rejected"],
    Interview: ["Offer", "Rejected"],
    Offer: [],
    Rejected: [],
  };

  function getStoredAuth() {
    try {
      const raw = global.localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveAuth(authData) {
    global.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));
  }

  function clearAuth() {
    global.localStorage.removeItem(AUTH_STORAGE_KEY);
  }

  function normalizeJob(doc) {
    return {
      id: doc._id || doc.id,
      company: doc.company || "",
      role: doc.role || doc.position || "",
      jobLink: doc.jobLink || "",
      dateApplied: doc.dateApplied || (doc.createdAt ? doc.createdAt.slice(0, 10) : ""),
      status: doc.status || "Applied",
      nextStep: doc.nextStep || defaultNextStepForStatus(doc.status || "Applied"),
      notes: doc.notes || "",
      history: Array.isArray(doc.history) ? doc.history : [],
    };
  }

  function defaultNextStepForStatus(status) {
    switch (status) {
      case "Applied":
        return "Follow up if no response within 7 days";
      case "Interview":
        return "Prepare for upcoming interview round";
      case "Offer":
        return "Review offer details and respond";
      case "Rejected":
        return "Record takeaways for future roles";
      default:
        return "Review application";
    }
  }

  async function apiRequest(url, options = {}) {
    const auth = getStoredAuth();
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    if (auth && auth.token) {
      headers.Authorization = `Bearer ${auth.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = { message: text };
    }

    if (!response.ok) {
      const err = new Error((data && data.message) || `Request failed (${response.status})`);
      err.status = response.status;
      throw err;
    }

    return data;
  }

  function validateStatusTransition(fromStatus, toStatus) {
    if (fromStatus === toStatus) {
      return { allowed: true, reason: "" };
    }

    const allowedTargets = ALLOWED_TRANSITIONS[fromStatus] || [];
    if (allowedTargets.includes(toStatus)) {
      return { allowed: true, reason: "" };
    }

    if (fromStatus === "Offer") {
      return {
        allowed: false,
        reason: "Offer is a final stage and cannot be moved to another column.",
      };
    }

    if (fromStatus === "Rejected") {
      return {
        allowed: false,
        reason: "Rejected applications are closed and cannot be moved to another stage.",
      };
    }

    if (fromStatus === "Applied" && toStatus === "Offer") {
      return {
        allowed: false,
        reason: "Cannot move from Applied directly to Offer. Move to Interview first.",
      };
    }

    if (fromStatus === "Interview" && toStatus === "Applied") {
      return {
        allowed: false,
        reason: "Cannot move backwards from Interview to Applied. Move to Offer or Rejected.",
      };
    }

    return {
      allowed: false,
      reason: `Moving from ${fromStatus} to ${toStatus} is not allowed.`,
    };
  }

  // Authentication APIs
  async function loginUser(email, password) {
    const data = await apiRequest("/api/users/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const authData = {
      token: data.token,
      user: { _id: data._id, name: data.name, email: data.email },
    };
    saveAuth(authData);
    return authData.user;
  }

  async function registerUser(name, email, password) {
    const data = await apiRequest("/api/users", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    const authData = {
      token: data.token,
      user: { _id: data._id, name: data.name, email: data.email },
    };
    saveAuth(authData);
    return authData.user;
  }

  async function fetchCurrentUser() {
    return apiRequest("/api/users/me");
  }

  function logoutUser() {
    clearAuth();
  }

  // Job Applications APIs
  async function fetchApplications() {
    const docs = await apiRequest("/api/jobs");
    return Array.isArray(docs) ? docs.map(normalizeJob) : [];
  }

  async function createApplication(payload) {
    const doc = await apiRequest("/api/jobs/create", {
      method: "POST",
      body: JSON.stringify({
        company: payload.company.trim(),
        role: payload.role.trim(),
        jobLink: payload.jobLink.trim(),
        dateApplied: payload.dateApplied,
        status: payload.status,
        nextStep: payload.nextStep.trim(),
        notes: payload.notes.trim(),
      }),
    });
    return normalizeJob(doc);
  }

  async function updateApplication(id, updates) {
    const doc = await apiRequest(`/api/jobs/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        company: updates.company.trim(),
        role: updates.role.trim(),
        jobLink: updates.jobLink.trim(),
        dateApplied: updates.dateApplied,
        status: updates.status,
        nextStep: updates.nextStep.trim(),
        notes: updates.notes.trim(),
      }),
    });
    return normalizeJob(doc);
  }

  async function updateApplicationStatus(id, newStatus, note = "") {
    const doc = await apiRequest(`/api/jobs/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: newStatus, note }),
    });
    return normalizeJob(doc);
  }

  async function deleteApplication(id) {
    return apiRequest(`/api/jobs/${id}`, {
      method: "DELETE",
    });
  }

  async function seedSampleApplications() {
    const docs = await apiRequest("/api/jobs/seed", {
      method: "POST",
    });
    return Array.isArray(docs) ? docs.map(normalizeJob) : [];
  }

  global.JobTrackerAPI = {
    STATUSES,
    ALLOWED_TRANSITIONS,
    validateStatusTransition,
    getStoredAuth,
    loginUser,
    registerUser,
    fetchCurrentUser,
    logoutUser,
    fetchApplications,
    createApplication,
    updateApplication,
    updateApplicationStatus,
    deleteApplication,
    seedSampleApplications,
  };
})(window);
