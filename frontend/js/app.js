/**
 * NextStep — Job Application Tracker UI Controller
 */
(function () {
  "use strict";

  const API = window.JobTrackerAPI;
  const THEME_KEY = "nextstep_theme";

  const state = {
    user: null,
    authMode: "login",
    applications: [],
    activeView: "dashboard",
    searchQuery: "",
    statusFilter: "All",
    sortOrder: "newest",
    isLoading: false,
    error: null,
    selectedAppId: null,
    pendingDeleteId: null,
    draggedId: null,
    lastFocusedElement: null,
  };

  // Cached DOM references
  const dom = {
    html: document.documentElement,
    themeToggle: document.getElementById("theme-toggle"),
    primaryNav: document.getElementById("primary-nav"),
    userMenu: document.getElementById("user-menu"),
    userNameLabel: document.getElementById("user-name-label"),
    btnLogout: document.getElementById("btn-logout"),
    tabDashboard: document.getElementById("tab-dashboard"),
    tabApplications: document.getElementById("tab-applications"),
    viewAuth: document.getElementById("view-auth"),
    authTabLogin: document.getElementById("auth-tab-login"),
    authTabRegister: document.getElementById("auth-tab-register"),
    authForm: document.getElementById("auth-form"),
    authNameField: document.getElementById("auth-name-field"),
    authName: document.getElementById("auth-name"),
    authEmail: document.getElementById("auth-email"),
    authPassword: document.getElementById("auth-password"),
    authError: document.getElementById("auth-error"),
    btnAuthSubmit: document.getElementById("btn-auth-submit"),
    viewDashboard: document.getElementById("view-dashboard"),
    viewApplications: document.getElementById("view-applications"),
    stateLoading: document.getElementById("state-loading"),
    stateError: document.getElementById("state-error"),
    errorMessage: document.getElementById("error-message"),
    btnRetryLoad: document.getElementById("btn-retry-load"),
    btnAddApp: document.getElementById("btn-add-application"),
    btnGoBoard: document.getElementById("btn-go-board"),
    toastContainer: document.getElementById("toast-container"),

    // Dashboard
    statApplied: document.getElementById("stat-applied"),
    statInterview: document.getElementById("stat-interview"),
    statOffer: document.getElementById("stat-offer"),
    statRejected: document.getElementById("stat-rejected"),
    upcomingCount: document.getElementById("upcoming-count"),
    upcomingList: document.getElementById("upcoming-interviews-list"),
    nextActionsList: document.getElementById("next-actions-list"),

    // Board & Toolbar
    searchInput: document.getElementById("search-input"),
    filterStatus: document.getElementById("filter-status"),
    sortDate: document.getElementById("sort-date"),
    kanbanBoard: document.getElementById("kanban-board"),
    boardEmptyState: document.getElementById("board-empty-state"),
    emptyStateTitle: document.getElementById("empty-state-title"),
    emptyStateText: document.getElementById("empty-state-text"),
    btnClearFilters: document.getElementById("btn-clear-filters"),
    btnSeedSamples: document.getElementById("btn-seed-samples"),
    btnEmptyAdd: document.getElementById("btn-empty-add"),

    // Form Modal
    formModal: document.getElementById("form-modal"),
    formModalTitle: document.getElementById("form-modal-title"),
    applicationForm: document.getElementById("application-form"),
    fieldId: document.getElementById("field-id"),
    fieldCompany: document.getElementById("field-company"),
    fieldRole: document.getElementById("field-role"),
    fieldDate: document.getElementById("field-date"),
    fieldStatus: document.getElementById("field-status"),
    fieldLink: document.getElementById("field-link"),
    fieldNextStep: document.getElementById("field-next-step"),
    fieldNotes: document.getElementById("field-notes"),
    btnCloseForm: document.getElementById("btn-close-form"),
    btnCancelForm: document.getElementById("btn-cancel-form"),
    btnSubmitForm: document.getElementById("btn-submit-form"),

    // Details Drawer
    detailsDrawer: document.getElementById("details-drawer"),
    detailsStatusPill: document.getElementById("details-status-pill"),
    detailsCompany: document.getElementById("details-company"),
    detailsRole: document.getElementById("details-role"),
    detailsDate: document.getElementById("details-date"),
    detailsNextStep: document.getElementById("details-next-step"),
    detailsLinkWrap: document.getElementById("details-link-wrap"),
    detailsStatusSelect: document.getElementById("details-status-select"),
    detailsTransitionHint: document.getElementById("details-transition-hint"),
    detailsNotes: document.getElementById("details-notes"),
    detailsTimeline: document.getElementById("details-timeline"),
    btnCloseDetails: document.getElementById("btn-close-details"),
    btnDetailsEdit: document.getElementById("btn-details-edit"),
    btnDetailsDelete: document.getElementById("btn-details-delete"),

    // Delete Confirmation Modal
    confirmModal: document.getElementById("confirm-modal"),
    confirmMessage: document.getElementById("confirm-message"),
    btnCancelDelete: document.getElementById("btn-cancel-delete"),
    btnConfirmDelete: document.getElementById("btn-confirm-delete"),
  };

  /* ========================================================================
     Utilities
     ======================================================================== */

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function formatDate(isoOrYmd) {
    if (!isoOrYmd) return "—";
    const date = isoOrYmd.includes("T") ? new Date(isoOrYmd) : new Date(`${isoOrYmd}T00:00:00`);
    if (Number.isNaN(date.getTime())) return isoOrYmd;
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function todayYmd() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function showToast(message, type = "info") {
    const toast = createEl("div", `toast${type === "error" ? " is-error" : ""}`);
    toast.setAttribute("role", type === "error" ? "alert" : "status");

    const text = createEl("span", "", message);
    const closeBtn = createEl("button", "toast-close", "×");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Dismiss notification");
    closeBtn.addEventListener("click", () => toast.remove());

    toast.append(text, closeBtn);
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, 4500);
  }

  function getAppById(id) {
    return state.applications.find((app) => app.id === id) || null;
  }

  /* ========================================================================
     Theme Management
     ======================================================================== */

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));
  }

  function applyTheme(theme) {
    dom.html.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const nextLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    dom.themeToggle.setAttribute("aria-label", nextLabel);
  }

  function toggleTheme() {
    const current = dom.html.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  }

  /* ========================================================================
     Navigation & View Switching
     ======================================================================== */

  function switchView(viewName) {
    state.activeView = viewName;
    const isDashboard = viewName === "dashboard";

    dom.tabDashboard.classList.toggle("is-active", isDashboard);
    dom.tabDashboard.setAttribute("aria-selected", String(isDashboard));

    dom.tabApplications.classList.toggle("is-active", !isDashboard);
    dom.tabApplications.setAttribute("aria-selected", String(!isDashboard));

    renderCurrentView();
  }

  function renderCurrentView() {
    const isAuthenticated = Boolean(state.user);
    dom.primaryNav.hidden = !isAuthenticated;
    dom.btnAddApp.hidden = !isAuthenticated;
    dom.userMenu.hidden = !isAuthenticated;
    dom.userNameLabel.textContent = state.user ? state.user.name : "";

    if (!isAuthenticated) {
      dom.viewAuth.hidden = false;
      dom.stateLoading.hidden = true;
      dom.stateError.hidden = true;
      dom.viewDashboard.hidden = true;
      dom.viewApplications.hidden = true;
      return;
    }

    dom.viewAuth.hidden = true;

    if (state.isLoading) {
      dom.stateLoading.hidden = false;
      dom.stateError.hidden = true;
      dom.viewDashboard.hidden = true;
      dom.viewApplications.hidden = true;
      return;
    }

    if (state.error) {
      dom.stateLoading.hidden = true;
      dom.stateError.hidden = false;
      dom.errorMessage.textContent = state.error;
      dom.viewDashboard.hidden = true;
      dom.viewApplications.hidden = true;
      return;
    }

    dom.stateLoading.hidden = true;
    dom.stateError.hidden = true;

    const isDashboard = state.activeView === "dashboard";
    dom.viewDashboard.hidden = !isDashboard;
    dom.viewApplications.hidden = isDashboard;

    if (isDashboard) {
      renderDashboard();
    } else {
      renderBoard();
    }
  }

  /* ========================================================================
     Authentication Flow
     ======================================================================== */

  function setAuthMode(mode) {
    state.authMode = mode;
    const isRegister = mode === "register";
    dom.authTabLogin.classList.toggle("is-active", !isRegister);
    dom.authTabLogin.setAttribute("aria-selected", String(!isRegister));
    dom.authTabRegister.classList.toggle("is-active", isRegister);
    dom.authTabRegister.setAttribute("aria-selected", String(isRegister));

    dom.authNameField.hidden = !isRegister;
    dom.authPassword.setAttribute("autocomplete", isRegister ? "new-password" : "current-password");
    dom.btnAuthSubmit.textContent = isRegister ? "Create Account" : "Sign In";
    dom.authError.hidden = true;
    dom.authError.textContent = "";
  }

  function handleUnauthorizedError(err) {
    if (err && err.status === 401) {
      API.logoutUser();
      state.user = null;
      state.applications = [];
      renderCurrentView();
      showToast("Session expired. Please sign in again.", "error");
      return true;
    }
    return false;
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    dom.authError.hidden = true;
    dom.authError.textContent = "";

    const email = dom.authEmail.value.trim();
    const password = dom.authPassword.value;
    const name = dom.authName.value.trim();

    if (state.authMode === "register" && !name) {
      dom.authError.textContent = "Please enter your full name.";
      dom.authError.hidden = false;
      dom.authName.focus();
      return;
    }
    if (!email) {
      dom.authError.textContent = "Please enter your email address.";
      dom.authError.hidden = false;
      dom.authEmail.focus();
      return;
    }
    if (!password || password.length < 6) {
      dom.authError.textContent = "Password must be at least 6 characters.";
      dom.authError.hidden = false;
      dom.authPassword.focus();
      return;
    }

    dom.btnAuthSubmit.disabled = true;
    try {
      const user =
        state.authMode === "register"
          ? await API.registerUser(name, email, password)
          : await API.loginUser(email, password);
      state.user = user;
      dom.authForm.reset();
      showToast(`Welcome, ${user.name}!`);
      await loadApplications();
    } catch (err) {
      dom.authError.textContent = err.message || "Authentication failed.";
      dom.authError.hidden = false;
    } finally {
      dom.btnAuthSubmit.disabled = false;
    }
  }

  function handleLogout() {
    API.logoutUser();
    state.user = null;
    state.applications = [];
    state.selectedAppId = null;
    dom.detailsDrawer.hidden = true;
    dom.formModal.hidden = true;
    dom.confirmModal.hidden = true;
    renderCurrentView();
    showToast("Signed out.");
  }

  /* ========================================================================
     Data Loading & Mutations
     ======================================================================== */

  async function loadApplications() {
    if (!state.user) {
      renderCurrentView();
      return;
    }
    state.isLoading = true;
    state.error = null;
    renderCurrentView();

    try {
      const data = await API.fetchApplications();
      state.applications = Array.isArray(data) ? data : [];
    } catch (err) {
      if (handleUnauthorizedError(err)) return;
      state.error = err.message || "Unable to fetch job applications.";
    } finally {
      state.isLoading = false;
      renderCurrentView();
    }
  }

  async function handleSeedSamples() {
    dom.btnSeedSamples.disabled = true;
    try {
      const seeded = await API.seedSampleApplications();
      state.applications = seeded;
      renderCurrentView();
      showToast("Loaded 6 sample applications.");
    } catch (err) {
      if (!handleUnauthorizedError(err)) {
        showToast(err.message || "Could not load sample applications.", "error");
      }
    } finally {
      dom.btnSeedSamples.disabled = false;
    }
  }

  async function handleMoveStatus(appId, targetStatus, selectElToRevert) {
    const app = getAppById(appId);
    if (!app) return;

    if (app.status === targetStatus) return;

    const check = API.validateStatusTransition(app.status, targetStatus);
    if (!check.allowed) {
      if (selectElToRevert) {
        selectElToRevert.value = app.status;
      }
      showToast(check.reason, "error");
      return;
    }

    try {
      const updated = await API.updateApplicationStatus(appId, targetStatus);
      state.applications = state.applications.map((item) => (item.id === appId ? updated : item));
      renderCurrentView();

      if (state.selectedAppId === appId && !dom.detailsDrawer.hidden) {
        populateDetailsDrawer(updated);
      }

      showToast(`Moved ${updated.company} to ${targetStatus}.`);
    } catch (err) {
      if (selectElToRevert) {
        selectElToRevert.value = app.status;
      }
      showToast(err.message || "Could not update status.", "error");
    }
  }

  /* ========================================================================
     Screen 1: Dashboard Rendering
     ======================================================================== */

  function renderDashboard() {
    const counts = { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 };
    state.applications.forEach((app) => {
      if (counts[app.status] !== undefined) {
        counts[app.status] += 1;
      }
    });

    dom.statApplied.textContent = String(counts.Applied);
    dom.statInterview.textContent = String(counts.Interview);
    dom.statOffer.textContent = String(counts.Offer);
    dom.statRejected.textContent = String(counts.Rejected);

    // Upcoming interviews
    const interviews = state.applications
      .filter((app) => app.status === "Interview")
      .sort((a, b) => a.dateApplied.localeCompare(b.dateApplied));

    dom.upcomingCount.textContent = String(interviews.length);
    dom.upcomingList.innerHTML = "";

    if (interviews.length === 0) {
      dom.upcomingList.appendChild(
        createEl("p", "panel-empty", "No upcoming interviews right now. Keep applying!")
      );
    } else {
      interviews.forEach((app) => {
        dom.upcomingList.appendChild(buildDashboardItemCard(app));
      });
    }

    // What to do next (active pipeline items)
    const activeApps = state.applications
      .filter((app) => app.status !== "Rejected")
      .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied))
      .slice(0, 5);

    dom.nextActionsList.innerHTML = "";
    if (activeApps.length === 0) {
      dom.nextActionsList.appendChild(
        createEl("p", "panel-empty", "Add an application to see your next recommended steps.")
      );
    } else {
      activeApps.forEach((app) => {
        dom.nextActionsList.appendChild(buildDashboardItemCard(app, true));
      });
    }
  }

  function buildDashboardItemCard(app, showStatusPill = false) {
    const card = createEl("article", "list-item-card");
    const top = createEl("div", "list-item-top");

    const titleWrap = createEl("div");
    titleWrap.appendChild(createEl("div", "list-item-company", app.company));
    titleWrap.appendChild(createEl("div", "list-item-role", app.role));

    const viewBtn = createEl("button", "btn btn-secondary", "Details");
    viewBtn.type = "button";
    viewBtn.addEventListener("click", () => openDetailsDrawer(app.id));

    top.append(titleWrap, viewBtn);

    const next = createEl("p", "list-item-next", `Next: ${app.nextStep}`);
    const metaText = showStatusPill
      ? `${app.status} · Applied ${formatDate(app.dateApplied)}`
      : `Applied ${formatDate(app.dateApplied)}`;
    const meta = createEl("p", "list-item-meta", metaText);

    card.append(top, next, meta);
    return card;
  }

  /* ========================================================================
     Screen 2: Kanban Board Rendering & Drag-and-Drop
     ======================================================================== */

  function getFilteredAndSortedApplications() {
    const query = state.searchQuery.trim().toLowerCase();

    return state.applications
      .filter((app) => {
        const matchesQuery =
          !query ||
          app.company.toLowerCase().includes(query) ||
          app.role.toLowerCase().includes(query);
        const matchesStatus = state.statusFilter === "All" || app.status === state.statusFilter;
        return matchesQuery && matchesStatus;
      })
      .sort((a, b) => {
        if (state.sortOrder === "oldest") {
          return a.dateApplied.localeCompare(b.dateApplied);
        }
        return b.dateApplied.localeCompare(a.dateApplied);
      });
  }

  function renderBoard() {
    const filtered = getFilteredAndSortedApplications();
    const hasAnyApps = state.applications.length > 0;
    const hasActiveFilters = Boolean(state.searchQuery.trim()) || state.statusFilter !== "All";

    if (!hasAnyApps || filtered.length === 0) {
      dom.kanbanBoard.hidden = true;
      dom.boardEmptyState.hidden = false;

      if (!hasAnyApps) {
        dom.emptyStateTitle.textContent = "No applications yet";
        dom.emptyStateText.textContent = "Add your first job application or load 6 sample applications to explore.";
        dom.btnClearFilters.hidden = true;
        dom.btnSeedSamples.hidden = false;
      } else {
        dom.emptyStateTitle.textContent = "No matching applications";
        dom.emptyStateText.textContent = "Try adjusting your search query or status filter.";
        dom.btnClearFilters.hidden = !hasActiveFilters;
        dom.btnSeedSamples.hidden = true;
      }
      return;
    }

    dom.kanbanBoard.hidden = false;
    dom.boardEmptyState.hidden = true;

    API.STATUSES.forEach((status) => {
      const column = dom.kanbanBoard.querySelector(`.kanban-column[data-status="${status}"]`);
      const dropzone = column.querySelector(".column-body");
      const countBadge = column.querySelector(".column-count");

      // Show only selected status column when filtered, or all 4 when "All"
      const shouldShowColumn = state.statusFilter === "All" || state.statusFilter === status;
      column.hidden = !shouldShowColumn;

      const items = filtered.filter((app) => app.status === status);
      countBadge.textContent = String(items.length);
      dropzone.innerHTML = "";

      if (items.length === 0) {
        dropzone.appendChild(createEl("div", "column-empty", `No ${status.toLowerCase()} applications`));
      } else {
        items.forEach((app) => {
          dropzone.appendChild(buildKanbanCard(app));
        });
      }
    });
  }

  function buildKanbanCard(app) {
    const card = createEl("article", "job-card");
    card.setAttribute("role", "listitem");
    card.setAttribute("draggable", "true");
    card.dataset.id = app.id;
    card.dataset.status = app.status;

    // Header (clickable to open Details panel)
    const header = createEl("div", "job-card-header");
    const titleBtn = createEl("button", "job-card-title-btn");
    titleBtn.type = "button";
    titleBtn.setAttribute("aria-label", `View details for ${app.company}, ${app.role}`);
    titleBtn.appendChild(createEl("span", "job-card-company", app.company));
    titleBtn.appendChild(createEl("span", "job-card-role", app.role));
    titleBtn.addEventListener("click", () => openDetailsDrawer(app.id));

    header.appendChild(titleBtn);

    // Date applied
    const meta = createEl("p", "job-card-meta", `Applied ${formatDate(app.dateApplied)}`);

    // Next step
    const nextWrap = createEl("p", "job-card-next");
    const nextStrong = createEl("strong", "", "Next: ");
    nextWrap.append(nextStrong, document.createTextNode(app.nextStep));

    // Footer: accessible status dropdown + Edit / Delete
    const footer = createEl("div", "job-card-footer");

    const statusSelect = createEl("select", "card-status-select");
    statusSelect.setAttribute("aria-label", `Status for ${app.company} ${app.role}`);
    API.STATUSES.forEach((st) => {
      const opt = createEl("option", "", st);
      opt.value = st;
      if (st === app.status) opt.selected = true;
      statusSelect.appendChild(opt);
    });
    statusSelect.addEventListener("change", (e) => {
      handleMoveStatus(app.id, e.target.value, statusSelect);
    });

    const actions = createEl("div", "card-actions");

    const editBtn = createEl("button", "card-icon-btn");
    editBtn.type = "button";
    editBtn.setAttribute("aria-label", `Edit ${app.company} application`);
    editBtn.title = "Edit";
    editBtn.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>';
    editBtn.addEventListener("click", () => openFormModal(app.id));

    const deleteBtn = createEl("button", "card-icon-btn is-danger");
    deleteBtn.type = "button";
    deleteBtn.setAttribute("aria-label", `Delete ${app.company} application`);
    deleteBtn.title = "Delete";
    deleteBtn.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>';
    deleteBtn.addEventListener("click", () => openDeleteConfirm(app.id));

    actions.append(editBtn, deleteBtn);
    footer.append(statusSelect, actions);

    // Drag events
    card.addEventListener("dragstart", (e) => {
      state.draggedId = app.id;
      card.classList.add("is-dragging");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", app.id);
      highlightDropColumns(app.status);
    });

    card.addEventListener("dragend", () => {
      state.draggedId = null;
      card.classList.remove("is-dragging");
      clearDropColumnHighlights();
    });

    card.append(header, meta, nextWrap, footer);
    return card;
  }

  function highlightDropColumns(fromStatus) {
    dom.kanbanBoard.querySelectorAll(".kanban-column").forEach((col) => {
      const targetStatus = col.dataset.status;
      if (targetStatus === fromStatus) return;
      const check = API.validateStatusTransition(fromStatus, targetStatus);
      col.classList.toggle("is-drop-valid", check.allowed);
      col.classList.toggle("is-drop-blocked", !check.allowed);
    });
  }

  function clearDropColumnHighlights() {
    dom.kanbanBoard.querySelectorAll(".kanban-column").forEach((col) => {
      col.classList.remove("is-drop-valid", "is-drop-blocked", "is-drop-over");
    });
  }

  function initDragAndDropColumns() {
    dom.kanbanBoard.querySelectorAll(".kanban-column").forEach((col) => {
      const targetStatus = col.dataset.status;

      col.addEventListener("dragover", (e) => {
        e.preventDefault();
        if (!state.draggedId) return;
        const app = getAppById(state.draggedId);
        if (!app) return;
        const check = API.validateStatusTransition(app.status, targetStatus);
        e.dataTransfer.dropEffect = check.allowed ? "move" : "none";
        if (check.allowed && app.status !== targetStatus) {
          col.classList.add("is-drop-over");
        }
      });

      col.addEventListener("dragleave", (e) => {
        if (!col.contains(e.relatedTarget)) {
          col.classList.remove("is-drop-over");
        }
      });

      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("is-drop-over");
        const droppedId = state.draggedId || e.dataTransfer.getData("text/plain");
        clearDropColumnHighlights();
        if (!droppedId) return;
        handleMoveStatus(droppedId, targetStatus);
      });
    });
  }

  /* ========================================================================
     Screen 3: Add / Edit Form Modal & Validation
     ======================================================================== */

  function openFormModal(appId = null) {
    state.lastFocusedElement = document.activeElement;
    clearFormErrors();

    if (appId) {
      const app = getAppById(appId);
      if (!app) return;
      dom.formModalTitle.textContent = "Edit Application";
      dom.btnSubmitForm.textContent = "Save Changes";
      dom.fieldId.value = app.id;
      dom.fieldCompany.value = app.company;
      dom.fieldRole.value = app.role;
      dom.fieldDate.value = app.dateApplied;
      dom.fieldStatus.value = app.status;
      dom.fieldLink.value = app.jobLink || "";
      dom.fieldNextStep.value = app.nextStep || "";
      dom.fieldNotes.value = app.notes || "";
    } else {
      dom.formModalTitle.textContent = "Add Application";
      dom.btnSubmitForm.textContent = "Add Application";
      dom.applicationForm.reset();
      dom.fieldId.value = "";
      dom.fieldDate.value = todayYmd();
      dom.fieldStatus.value = "Applied";
    }

    dom.formModal.hidden = false;
    dom.fieldCompany.focus();
  }

  function closeFormModal() {
    dom.formModal.hidden = true;
    clearFormErrors();
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function setFieldError(inputEl, errorId, message) {
    const errorEl = document.getElementById(errorId);
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      inputEl.setAttribute("aria-describedby", errorId);
      errorEl.textContent = message;
    } else {
      inputEl.removeAttribute("aria-invalid");
      inputEl.removeAttribute("aria-describedby");
      errorEl.textContent = "";
    }
  }

  function clearFormErrors() {
    setFieldError(dom.fieldCompany, "error-company", "");
    setFieldError(dom.fieldRole, "error-role", "");
    setFieldError(dom.fieldDate, "error-date", "");
    setFieldError(dom.fieldStatus, "error-status", "");
    setFieldError(dom.fieldLink, "error-link", "");
    setFieldError(dom.fieldNextStep, "error-next-step", "");
    setFieldError(dom.fieldNotes, "error-notes", "");
  }

  function validateApplicationForm() {
    clearFormErrors();
    let isValid = true;
    let firstInvalid = null;

    const markInvalid = (el, errorId, msg) => {
      setFieldError(el, errorId, msg);
      if (!firstInvalid) firstInvalid = el;
      isValid = false;
    };

    const company = dom.fieldCompany.value.trim();
    if (!company) {
      markInvalid(dom.fieldCompany, "error-company", "Company name is required.");
    } else if (company.length < 2) {
      markInvalid(dom.fieldCompany, "error-company", "Company name must be at least 2 characters.");
    }

    const role = dom.fieldRole.value.trim();
    if (!role) {
      markInvalid(dom.fieldRole, "error-role", "Role title is required.");
    } else if (role.length < 2) {
      markInvalid(dom.fieldRole, "error-role", "Role title must be at least 2 characters.");
    }

    const dateVal = dom.fieldDate.value;
    if (!dateVal) {
      markInvalid(dom.fieldDate, "error-date", "Please choose the date you applied.");
    } else if (Number.isNaN(new Date(`${dateVal}T00:00:00`).getTime())) {
      markInvalid(dom.fieldDate, "error-date", "Please enter a valid date.");
    }

    const statusVal = dom.fieldStatus.value;
    const editingId = dom.fieldId.value;
    if (editingId) {
      const existing = getAppById(editingId);
      if (existing && existing.status !== statusVal) {
        const check = API.validateStatusTransition(existing.status, statusVal);
        if (!check.allowed) {
          markInvalid(dom.fieldStatus, "error-status", check.reason);
        }
      }
    }

    const linkVal = dom.fieldLink.value.trim();
    if (linkVal) {
      try {
        const parsed = new URL(linkVal);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          markInvalid(dom.fieldLink, "error-link", "Job link must start with http:// or https://");
        }
      } catch {
        markInvalid(dom.fieldLink, "error-link", "Please enter a valid URL (e.g. https://company.com/jobs).");
      }
    }

    if (firstInvalid) firstInvalid.focus();
    return isValid;
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateApplicationForm()) return;

    const payload = {
      company: dom.fieldCompany.value,
      role: dom.fieldRole.value,
      dateApplied: dom.fieldDate.value,
      status: dom.fieldStatus.value,
      jobLink: dom.fieldLink.value,
      nextStep: dom.fieldNextStep.value,
      notes: dom.fieldNotes.value,
    };

    const editingId = dom.fieldId.value;
    dom.btnSubmitForm.disabled = true;

    try {
      if (editingId) {
        const updated = await API.updateApplication(editingId, payload);
        state.applications = state.applications.map((item) => (item.id === editingId ? updated : item));
        showToast(`Updated ${updated.company} application.`);
        if (state.selectedAppId === editingId && !dom.detailsDrawer.hidden) {
          populateDetailsDrawer(updated);
        }
      } else {
        const created = await API.createApplication(payload);
        state.applications.unshift(created);
        showToast(`Added ${created.company} to ${created.status}.`);
      }

      closeFormModal();
      renderCurrentView();
    } catch (err) {
      showToast(err.message || "Could not save application.", "error");
    } finally {
      dom.btnSubmitForm.disabled = false;
    }
  }

  /* ========================================================================
     Screen 4: Details Drawer & Status History Timeline
     ======================================================================== */

  function openDetailsDrawer(appId) {
    const app = getAppById(appId);
    if (!app) return;

    state.lastFocusedElement = document.activeElement;
    state.selectedAppId = appId;
    populateDetailsDrawer(app);
    dom.detailsDrawer.hidden = false;
    dom.btnCloseDetails.focus();
  }

  function populateDetailsDrawer(app) {
    dom.detailsStatusPill.textContent = app.status;
    dom.detailsCompany.textContent = app.company;
    dom.detailsRole.textContent = app.role;
    dom.detailsDate.textContent = formatDate(app.dateApplied);
    dom.detailsNextStep.textContent = app.nextStep || "—";

    dom.detailsLinkWrap.innerHTML = "";
    if (app.jobLink) {
      const link = createEl("a", "external-link", app.jobLink);
      link.href = app.jobLink;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      dom.detailsLinkWrap.appendChild(link);
    } else {
      dom.detailsLinkWrap.textContent = "No link provided";
    }

    dom.detailsStatusSelect.innerHTML = "";
    API.STATUSES.forEach((st) => {
      const opt = createEl("option", "", st);
      opt.value = st;
      if (st === app.status) opt.selected = true;
      dom.detailsStatusSelect.appendChild(opt);
    });

    const allowedNext = API.ALLOWED_TRANSITIONS[app.status] || [];
    dom.detailsTransitionHint.textContent =
      allowedNext.length > 0
        ? `Allowed next stages: ${allowedNext.join(" or ")}.`
        : `${app.status} is a final stage and cannot be moved.`;

    dom.detailsNotes.textContent = app.notes || "No notes added.";

    // Timeline
    dom.detailsTimeline.innerHTML = "";
    const history = [...(app.history || [])].sort((a, b) => a.date.localeCompare(b.date));
    if (history.length === 0) {
      dom.detailsTimeline.appendChild(createEl("li", "timeline-note", "No status history recorded."));
    } else {
      history.forEach((entry) => {
        const li = createEl("li", "timeline-item");
        const top = createEl("div");
        top.appendChild(createEl("span", "timeline-status", entry.status));
        top.appendChild(createEl("span", "timeline-date", formatDate(entry.date)));
        li.appendChild(top);
        if (entry.note) {
          li.appendChild(createEl("p", "timeline-note", entry.note));
        }
        dom.detailsTimeline.appendChild(li);
      });
    }
  }

  function closeDetailsDrawer() {
    dom.detailsDrawer.hidden = true;
    state.selectedAppId = null;
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  /* ========================================================================
     Delete Confirmation Modal
     ======================================================================== */

  function openDeleteConfirm(appId) {
    const app = getAppById(appId);
    if (!app) return;

    state.lastFocusedElement = document.activeElement;
    state.pendingDeleteId = appId;
    dom.confirmMessage.textContent = `Are you sure you want to delete your ${app.role} application at ${app.company}? This action cannot be undone.`;
    dom.confirmModal.hidden = false;
    dom.btnCancelDelete.focus();
  }

  function closeDeleteConfirm() {
    dom.confirmModal.hidden = true;
    state.pendingDeleteId = null;
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  async function confirmDelete() {
    const id = state.pendingDeleteId;
    if (!id) return;

    const app = getAppById(id);
    dom.btnConfirmDelete.disabled = true;

    try {
      await API.deleteApplication(id);
      state.applications = state.applications.filter((item) => item.id !== id);
      closeDeleteConfirm();

      if (state.selectedAppId === id && !dom.detailsDrawer.hidden) {
        closeDetailsDrawer();
      }

      renderCurrentView();
      showToast(`Deleted ${app ? app.company : "application"}.`);
    } catch (err) {
      showToast(err.message || "Could not delete application.", "error");
    } finally {
      dom.btnConfirmDelete.disabled = false;
    }
  }

  /* ========================================================================
     Event Wiring & Initialization
     ======================================================================== */

  function bindEvents() {
    dom.themeToggle.addEventListener("click", toggleTheme);

    dom.authTabLogin.addEventListener("click", () => setAuthMode("login"));
    dom.authTabRegister.addEventListener("click", () => setAuthMode("register"));
    dom.authForm.addEventListener("submit", handleAuthSubmit);
    dom.btnLogout.addEventListener("click", handleLogout);
    dom.btnSeedSamples.addEventListener("click", handleSeedSamples);

    dom.tabDashboard.addEventListener("click", () => switchView("dashboard"));
    dom.tabApplications.addEventListener("click", () => switchView("applications"));
    dom.btnGoBoard.addEventListener("click", () => switchView("applications"));

    // Dashboard stat cards jump to filtered board
    document.querySelectorAll("[data-filter-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const status = btn.getAttribute("data-filter-jump");
        state.statusFilter = status;
        dom.filterStatus.value = status;
        switchView("applications");
      });
    });

    dom.btnRetryLoad.addEventListener("click", loadApplications);
    dom.btnAddApp.addEventListener("click", () => openFormModal());
    dom.btnEmptyAdd.addEventListener("click", () => openFormModal());

    // Toolbar
    dom.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderBoard();
    });

    dom.filterStatus.addEventListener("change", (e) => {
      state.statusFilter = e.target.value;
      renderBoard();
    });

    dom.sortDate.addEventListener("change", (e) => {
      state.sortOrder = e.target.value;
      renderBoard();
    });

    dom.btnClearFilters.addEventListener("click", () => {
      state.searchQuery = "";
      state.statusFilter = "All";
      dom.searchInput.value = "";
      dom.filterStatus.value = "All";
      renderBoard();
    });

    // Form Modal
    dom.applicationForm.addEventListener("submit", handleFormSubmit);
    dom.btnCloseForm.addEventListener("click", closeFormModal);
    dom.btnCancelForm.addEventListener("click", closeFormModal);
    dom.formModal.addEventListener("click", (e) => {
      if (e.target === dom.formModal) closeFormModal();
    });

    // Details Drawer
    dom.btnCloseDetails.addEventListener("click", closeDetailsDrawer);
    dom.detailsDrawer.addEventListener("click", (e) => {
      if (e.target === dom.detailsDrawer) closeDetailsDrawer();
    });

    dom.detailsStatusSelect.addEventListener("change", (e) => {
      if (!state.selectedAppId) return;
      handleMoveStatus(state.selectedAppId, e.target.value, dom.detailsStatusSelect);
    });

    dom.btnDetailsEdit.addEventListener("click", () => {
      const id = state.selectedAppId;
      if (!id) return;
      closeDetailsDrawer();
      openFormModal(id);
    });

    dom.btnDetailsDelete.addEventListener("click", () => {
      const id = state.selectedAppId;
      if (!id) return;
      openDeleteConfirm(id);
    });

    // Delete Modal
    dom.btnCancelDelete.addEventListener("click", closeDeleteConfirm);
    dom.btnConfirmDelete.addEventListener("click", confirmDelete);
    dom.confirmModal.addEventListener("click", (e) => {
      if (e.target === dom.confirmModal) closeDeleteConfirm();
    });

    // Escape key closes topmost overlay
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!dom.confirmModal.hidden) {
        closeDeleteConfirm();
      } else if (!dom.formModal.hidden) {
        closeFormModal();
      } else if (!dom.detailsDrawer.hidden) {
        closeDetailsDrawer();
      }
    });
  }

  async function init() {
    initTheme();
    initDragAndDropColumns();
    bindEvents();

    const stored = API.getStoredAuth();
    if (stored && stored.token) {
      try {
        const user = await API.fetchCurrentUser();
        state.user = user;
        await loadApplications();
        return;
      } catch {
        API.logoutUser();
      }
    }
    renderCurrentView();
  }

  init();
})();
