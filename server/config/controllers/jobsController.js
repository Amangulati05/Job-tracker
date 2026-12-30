const Job = require("../../models/jobModel");
const asyncHandler = require("express-async-handler");

const ALLOWED_TRANSITIONS = {
  Applied: ["Interview", "Rejected"],
  Interview: ["Offer", "Rejected"],
  Offer: [],
  Rejected: [],
};

function validateTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) {
    return { allowed: true, reason: "" };
  }
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  if (allowed.includes(toStatus)) {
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

const getJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(jobs);
});

const createJob = asyncHandler(async (req, res) => {
  const company = (req.body.company || "").trim();
  const role = (req.body.role || req.body.position || "").trim();
  const jobLink = (req.body.jobLink || "").trim();
  const dateApplied = req.body.dateApplied || new Date().toISOString().slice(0, 10);
  const status = req.body.status || "Applied";
  const nextStep = (req.body.nextStep || "").trim() || defaultNextStepForStatus(status);
  const notes = (req.body.notes || "").trim();

  if (!company || !role || !dateApplied || !status) {
    res.status(400);
    throw new Error("Company, role, date applied, and status are required.");
  }

  const job = await Job.create({
    user: req.user._id,
    company,
    role,
    jobLink,
    dateApplied,
    status,
    nextStep,
    notes,
    history: [
      {
        status,
        date: new Date(),
        note: "Application created",
      },
    ],
  });

  res.status(201).json(job);
});

const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error("Job application not found");
  }
  if (job.user.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error("You cannot access this application");
  }
  res.json(job);
});

const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error("Job application not found");
  }
  if (job.user.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error("You cannot perform this action");
  }

  const nextStatus = req.body.status || job.status;
  if (nextStatus !== job.status) {
    const check = validateTransition(job.status, nextStatus);
    if (!check.allowed) {
      res.status(400);
      throw new Error(check.reason);
    }
    job.history.push({
      status: nextStatus,
      date: new Date(),
      note: `Status updated from ${job.status} to ${nextStatus}`,
    });
  }

  if (req.body.company !== undefined) job.company = req.body.company.trim();
  if (req.body.role !== undefined || req.body.position !== undefined) {
    job.role = (req.body.role || req.body.position).trim();
  }
  if (req.body.jobLink !== undefined) job.jobLink = req.body.jobLink.trim();
  if (req.body.dateApplied !== undefined) job.dateApplied = req.body.dateApplied;
  job.status = nextStatus;
  if (req.body.nextStep !== undefined) {
    job.nextStep = req.body.nextStep.trim() || defaultNextStepForStatus(nextStatus);
  }
  if (req.body.notes !== undefined) job.notes = req.body.notes.trim();

  const updatedJob = await job.save();
  res.json(updatedJob);
});

const updateJobStatus = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error("Job application not found");
  }
  if (job.user.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error("You cannot perform this action");
  }

  const nextStatus = req.body.status;
  if (!nextStatus) {
    res.status(400);
    throw new Error("Target status is required");
  }

  const check = validateTransition(job.status, nextStatus);
  if (!check.allowed) {
    res.status(400);
    throw new Error(check.reason);
  }

  if (job.status !== nextStatus) {
    job.history.push({
      status: nextStatus,
      date: new Date(),
      note: req.body.note || `Moved from ${job.status} to ${nextStatus}`,
    });
    job.status = nextStatus;
    if (!job.nextStep) {
      job.nextStep = defaultNextStepForStatus(nextStatus);
    }
  }

  const updatedJob = await job.save();
  res.json(updatedJob);
});

const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error("Job application not found");
  }
  if (job.user.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error("You cannot perform this action");
  }

  await job.deleteOne();
  res.json({ id: req.params.id });
});

const seedSampleJobs = asyncHandler(async (req, res) => {
  const existingCount = await Job.countDocuments({ user: req.user._id });
  if (existingCount > 0) {
    const existing = await Job.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json(existing);
  }

  const samples = [
    {
      user: req.user._id,
      company: "Linear",
      role: "Frontend Engineer",
      jobLink: "https://linear.app/careers",
      dateApplied: "2026-12-22",
      status: "Interview",
      nextStep: "Technical pairing session on Jan 3 at 11:00 AM",
      notes: "Recruiter Maya confirmed 60-min React & TypeScript architecture pairing. Review keyboard-first UI patterns.",
      history: [
        { status: "Applied", date: new Date("2026-12-22T09:30:00.000Z"), note: "Application submitted via careers page" },
        { status: "Interview", date: new Date("2026-12-26T15:10:00.000Z"), note: "Passed initial screen; scheduled technical pairing" },
      ],
    },
    {
      user: req.user._id,
      company: "Stripe",
      role: "Full Stack Developer, Dashboard",
      jobLink: "https://stripe.com/jobs",
      dateApplied: "2026-12-18",
      status: "Interview",
      nextStep: "System design & API round on Jan 6 at 2:00 PM",
      notes: "Focus on idempotency, rate limiting, and accessible data tables.",
      history: [
        { status: "Applied", date: new Date("2026-12-18T11:00:00.000Z"), note: "Referred by former teammate" },
        { status: "Interview", date: new Date("2026-12-23T17:45:00.000Z"), note: "Hiring manager call went well; advancing to loop" },
      ],
    },
    {
      user: req.user._id,
      company: "Vercel",
      role: "Product Engineer",
      jobLink: "https://vercel.com/careers",
      dateApplied: "2026-12-27",
      status: "Applied",
      nextStep: "Follow up with talent team on Jan 5 if no reply",
      notes: "Included portfolio link and open-source CLI contributions.",
      history: [
        { status: "Applied", date: new Date("2026-12-27T14:20:00.000Z"), note: "Application submitted" },
      ],
    },
    {
      user: req.user._id,
      company: "Figma",
      role: "Software Engineer, Design Systems",
      jobLink: "https://www.figma.com/careers/",
      dateApplied: "2026-12-24",
      status: "Applied",
      nextStep: "Tailor portfolio case study for design tokens",
      notes: "Strong match for CSS architecture and accessibility work.",
      history: [
        { status: "Applied", date: new Date("2026-12-24T10:05:00.000Z"), note: "Application submitted" },
      ],
    },
    {
      user: req.user._id,
      company: "Raycast",
      role: "Web Platform Engineer",
      jobLink: "https://www.raycast.com/jobs",
      dateApplied: "2026-12-05",
      status: "Offer",
      nextStep: "Review compensation breakdown and respond by Jan 4",
      notes: "Offer received: base + equity + remote home-office stipend.",
      history: [
        { status: "Applied", date: new Date("2026-12-05T08:45:00.000Z"), note: "Application submitted" },
        { status: "Interview", date: new Date("2026-12-11T13:00:00.000Z"), note: "Completed technical & founder interviews" },
        { status: "Offer", date: new Date("2026-12-24T16:30:00.000Z"), note: "Verbal and written offer received" },
      ],
    },
    {
      user: req.user._id,
      company: "Notion",
      role: "Junior Backend Engineer",
      jobLink: "https://www.notion.so/careers",
      dateApplied: "2026-12-10",
      status: "Rejected",
      nextStep: "Archive feedback and apply again in 6 months",
      notes: "Feedback: looking for deeper distributed caching experience.",
      history: [
        { status: "Applied", date: new Date("2026-12-10T12:15:00.000Z"), note: "Application submitted" },
        { status: "Interview", date: new Date("2026-12-15T10:00:00.000Z"), note: "Completed technical phone screen" },
        { status: "Rejected", date: new Date("2026-12-20T09:15:00.000Z"), note: "Role filled / not moving forward" },
      ],
    },
  ];

  const created = await Job.insertMany(samples);
  res.status(201).json(created);
});

module.exports = {
  getJobs,
  createJob,
  getJobById,
  updateJob,
  updateJobStatus,
  deleteJob,
  seedSampleJobs,
};
