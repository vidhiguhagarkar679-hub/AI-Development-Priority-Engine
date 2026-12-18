import { displayDate, convertToISODate } from "./utils/dateUtils";
import { formatDate, getTodayDate, getDateForInput } from "./utils/dateUtils";
import ProfessionalPDFReport from "./ProfessionalPDFReport";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  CirclePlus,
  ClipboardList,
  Code2,
  Filter,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  LockKeyhole,
  Save,
  TrendingUp,
  X,
  BarChart3,
  Bell,
  Users,
  CalendarDays,
  FileDown,
  MessageSquare,
  Clock3,
  Paperclip,
  History,
  BrainCircuit,
  Download,
  UserPlus
} from "lucide-react";

const emptyForm = {
  title: "",
  description: "",
  severity: "Medium",
  impact: "Medium",
  effort: "Medium",
  deadline: "",
  affected_users: 1,
  estimated_hours: 0,
  assigned_to: ""
};

function getProfilePhoto(userId) {
  return localStorage.getItem(`prioritypilot_photo_${userId}`) || "";
}

function saveProfilePhoto(userId, photo) {
  const key = `prioritypilot_photo_${userId}`;

  if (photo) {
    localStorage.setItem(key, photo);
  } else {
    localStorage.removeItem(key);
  }
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Something went wrong.");
  }

  return data;
}

// ---------------- AUTHENTICATION ----------------

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Developer"
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const data = await api(`/api/${mode}`, {
        method: "POST",
        body: JSON.stringify(form)
      });
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-art">
        <div className="brand">
          <span className="brand-mark"><Sparkles size={19} /></span>
          PriorityPilot
        </div>

        <div className="auth-copy">
          <span className="eyebrow">AI DEVELOPMENT PRIORITY ENGINE</span>
          <h1>Build the right thing.<br /><em>At the right time.</em></h1>
          <p>
            Bring clarity to your development backlog.
            Organize tasks, understand impact and focus
            your team on what matters most.
          </p>

          <div className="mini-metrics">
            <div><strong>01</strong><span>Capture tasks</span></div>
            <div><strong>02</strong><span>Assess impact</span></div>
            <div><strong>03</strong><span>Prioritize work</span></div>
          </div>
        </div>

        <div className="art-footer">
          <ShieldCheck size={15} />
          A smarter way to manage development work
        </div>
      </section>

      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <div className="mobile-brand brand">
            <span className="brand-mark"><Sparkles size={19} /></span>
            PriorityPilot
          </div>

          <span className="eyebrow">
            {mode === "login" ? "WELCOME BACK" : "GET STARTED"}
          </span>

          <h2>
            {mode === "login"
              ? "Sign in to your workspace"
              : "Create your workspace"}
          </h2>

          <p className="muted">
            {mode === "login"
              ? "Enter your details to continue."
              : "Create an account to start prioritizing."}
          </p>

          {mode === "register" && (
            <label>
              Full name
              <input
                required
                placeholder="Enter your name"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </label>
          )}

          {mode === "register" && (
            <label>
              Workspace role
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                <option>Developer</option>
                <option>Project Manager</option>
                <option>Admin</option>
              </select>
              <small className="field-hint">For this local demonstration, choose the role for your account.</small>
            </label>
          )}

          <label>
            Email address
            <input
              required
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />
          </label>

          <label>
            Password
            <input
              required
              minLength="6"
              type="password"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
            />
          </label>

          {error && (
            <div className="error-box">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <button className="primary-btn full-btn" disabled={busy}>
            {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            <ArrowUpRight size={17} />
          </button>

          <p className="switch-auth">
            {mode === "login" ? "New to PriorityPilot?" : "Already have an account?"}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>

          <div className="secure-note">
            <ShieldCheck size={14} />
            Your workspace is private and protected
          </div>
        </form>
      </section>
    </main>
  );
}

// ---------------- MAIN APPLICATION ----------------

function App() {
  const [teamMembers, setTeamMembers] = useState([]);
  const [darkMode, setDarkMode] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [analytics, setAnalytics] = useState({ priority: [], status: [], workload: [], completion_rate: 0, average_score: 0 });
  const [members, setMembers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activity, setActivity] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [sprintName, setSprintName] = useState("Upcoming Sprint");
  const [sprintStart, setSprintStart] = useState("");
  const [sprintEnd, setSprintEnd] = useState("");
  const [duplicateMatches, setDuplicateMatches] = useState([]);
  const [attachmentMessage, setAttachmentMessage] = useState("");
  const [attachments, setAttachments] = useState([]);

  const [stats, setStats] = useState({
    total: 0,
    high: 0,
    medium: 0,
    low: 0,
    completed: 0,
    pending: 0
  });

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState("Overview");
  const [showTeamPanel, setShowTeamPanel] = useState(false);

  useEffect(() => {
  document.body.classList.toggle("dark-mode", darkMode);
}, [darkMode]);

 useEffect(() => {
  api("/api/me")
    .then(data => {
      const account = {
        ...data.user,
        profile_photo: getProfilePhoto(data.user.id)
      };

      setUser(account);
    })
    .catch(() => setUser(null))
    .finally(() => setChecking(false));
}, []);
  async function refresh() {
    const [taskData, statData, analyticsData, userData, notificationData, activityData, sprintData, recommendationData] = await Promise.all([
      api("/api/tasks"), api("/api/dashboard"), api("/api/analytics"),
      api("/api/users"), api("/api/notifications"), api("/api/activity"),
      api("/api/sprints"), api("/api/sprints/recommendations")
    ]);
    setTasks(taskData.tasks || []);
    setStats(statData);
    setAnalytics(analyticsData);
    setMembers(userData.users || []);
    setNotifications(notificationData.notifications || []);
    setActivity(activityData.activity || []);
    setSprints(sprintData.sprints || []);
    setRecommendations(recommendationData.recommendations || []);
  }

  async function openTaskDetails(task) {
    setSelectedTask(task);
    try {
      const [data, files] = await Promise.all([
        api(`/api/tasks/${task.id}/comments`),
        api(`/api/tasks/${task.id}/attachments`)
      ]);
      setComments(data.comments || []);
      setAttachments(files.attachments || []);
    } catch (err) { setError(err.message); }
  }

  async function addComment(e) {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;
    try {
      await api(`/api/tasks/${selectedTask.id}/comments`, {
        method: "POST", body: JSON.stringify({ body: commentText })
      });
      const data = await api(`/api/tasks/${selectedTask.id}/comments`);
      setComments(data.comments || []);
      setCommentText("");
      await refresh();
    } catch (err) { setError(err.message); }
  }useEffect

  async function updateTaskFields(task, fields) {
    try {
      await api(`/api/tasks/${task.id}`, { method: "PUT", body: JSON.stringify(fields) });
      await refresh();
      if (selectedTask?.id === task.id) setSelectedTask({ ...task, ...fields });
    } catch (err) { setError(err.message); }
  }

  async function createSprint(e) {
    e.preventDefault();
    try {
      await api("/api/sprints", { method: "POST", body: JSON.stringify({
        name: sprintName, start_date: sprintStart, end_date: sprintEnd,
        task_ids: recommendations.slice(0, 5).map(t => t.id)
      })});
      setSprintName("Upcoming Sprint");
      await refresh();
    } catch (err) { setError(err.message); }
  }

  async function checkDuplicates() {
    try {
      const data = await api("/api/duplicates", { method: "POST", body: JSON.stringify(form) });
      setDuplicateMatches(data.matches || []);
    } catch (err) { setError(err.message); }
  }

  async function uploadTaskAttachment(file) {
    if (!selectedTask || !file) return;
    if (file.size > 5 * 1024 * 1024) { setAttachmentMessage("File must be smaller than 5 MB."); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await api(`/api/tasks/${selectedTask.id}/attachments`, { method: "POST",
          body: JSON.stringify({ filename: file.name, data: reader.result }) });
        const files = await api(`/api/tasks/${selectedTask.id}/attachments`);
        setAttachments(files.attachments || []);
        setAttachmentMessage("Attachment uploaded successfully.");
      } catch (err) { setAttachmentMessage(err.message); }
    };
    reader.readAsDataURL(file);
  }

  async function downloadReport() {
    try {
      const response = await fetch("/api/reports.csv", { credentials: "include" });
      if (!response.ok) throw new Error("Could not download report.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "prioritypilot-tasks.csv"; link.click();
      URL.revokeObjectURL(url);
    } catch (err) { setError(err.message); }
  }

  useEffect(() => {
    if (user) {
      refresh().catch(err => setError(err.message));
    }
  }, [user]);

  useEffect(() => {
    function handleEscape(e) {
      if (e.key === "Escape") {
        setShowProfile(false);
        setShowForm(false);
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  async function createTask(e) {
    e.preventDefault();
    setError("");

    try {
      await api("/api/tasks", {
        method: "POST",
        body: JSON.stringify(form)
      });
      setForm(emptyForm);
      setShowForm(false);
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateStatus(task, status) {
    try {
      await api(`/api/tasks/${task.id}`, {
        method: "PUT",
        body: JSON.stringify({ status })
      });
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    try {
      await api(`/api/tasks/${task.id}`, { method: "DELETE" });
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function logout() {
    try {
      await api("/api/logout", { method: "POST" });
      setUser(null);
      setTasks([]);
      setShowProfile(false);
      setShowTeamPanel(false);
    } catch (err) {
      setError(err.message);
    }
  }

  function openOverview() {
    setActiveNav("Overview");
    setFilter("All");
    setShowTeamPanel(false);
    document.querySelector(".stats-grid")?.scrollIntoView({ behavior: "smooth" });
  }

  function openAllTasks() {
    setActiveNav("All tasks");
    setFilter("All");
    setShowTeamPanel(false);
    document.querySelector(".content-card")?.scrollIntoView({ behavior: "smooth" });
  }

  const visibleTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch =
        `${task.title} ${task.description || ""} ${task.priority || ""} ${task.status || ""} ${task.assignee_name || ""} ${task.severity || ""}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" ||
        task.priority === filter ||
        task.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [tasks, search, filter]);

  if (checking) {
    return (
      <div className="loading-screen">
        <span className="loader" />
        Loading your workspace...
      </div>
    );
  }

  if (!user) return <AuthScreen onAuth={setUser} />;

  return (
    <div className="app-shell">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Sparkles size={19} /></span>
          PriorityPilot
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <div
          className="workspace-card"
          role="button"
          tabIndex={0}
          onClick={() => {
            setShowTeamPanel(!showTeamPanel);
            setActiveNav("Development Team");
          }}
          onKeyDown={e => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setShowTeamPanel(!showTeamPanel);
              setActiveNav("Development Team");
            }
          }}
        >
          <div className="workspace-icon"><Code2 size={18} /></div>
          <div>
            <strong>Development Team</strong>
            <small>Personal workspace</small>
          </div>
          <span className="online-dot" />
        </div>

        <div className="nav-label">MENU</div>

        <div
          className={`nav-item ${activeNav === "Overview" ? "active" : ""}`}
          role="button"
          tabIndex={0}
          onClick={openOverview}
          onKeyDown={e => e.key === "Enter" && openOverview()}
        >
          <Activity size={17} /> Overview
        </div>

        <div
          className={`nav-item ${activeNav === "All tasks" ? "active" : ""}`}
          role="button"
          tabIndex={0}
          onClick={openAllTasks}
          onKeyDown={e => e.key === "Enter" && openAllTasks()}
        >
          <ClipboardList size={17} />
          All tasks
          <span className="nav-count">{stats.total}</span>
        </div>

        {[
          ["Analytics", BarChart3],
          ["Notifications", Bell],
          ["Workload", Users],
          ["Sprint Planning", CalendarDays],
          ["Activity", History]
        ].map(([label, Icon]) => (
          <div key={label} className={`nav-item ${activeNav === label ? "active" : ""}`}
            role="button" tabIndex={0} onClick={() => { setActiveNav(label); setShowTeamPanel(false); }}
            onKeyDown={e => e.key === "Enter" && setActiveNav(label)}>
            <Icon size={17} /> {label}
            {label === "Notifications" && notifications.length > 0 && <span className="nav-count">{notifications.length}</span>}
          </div>
        ))}

        {/* Account identity only; profile settings are in the top avatar */}
        <div className="sidebar-bottom">
          

          <button className="logout-btn" onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {activeNav}
          </div>

          <div className="top-actions">
            <button
              className="secondary-btn"
              onClick={() => setDarkMode(!darkMode)}
            >
              {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
            </button>

            <span className="today-label">
              {new Date().toLocaleDateString("en-GB")}
            </span>

            {/* THE ONLY PROFILE SETTINGS BUTTON */}
            <button
  type="button"
  className="avatar small-avatar profile-trigger"
  onClick={() => setShowProfile(true)}
  title="Profile settings"
  aria-label="Open profile settings"
>
  {user.profile_photo ? (
    <img
      src={user.profile_photo}
      alt="Profile"
      className="avatar-image"
    />
  ) : (
    user.name?.[0]?.toUpperCase()
  )}
</button>
          </div>
        </header>

        <div className="page-content">
          {/* DEVELOPMENT TEAM PANEL */}
          {showTeamPanel && (
            <section className="content-card team-panel">
              <div className="team-panel-header">
                <div>
                  <span className="eyebrow">WORKSPACE MANAGEMENT</span>
                  <h2>Development Team</h2>
                  <p className="muted">
                    Your workspace details and member information.
                  </p>
                </div>

                <button
                  className="secondary-btn"
                  onClick={() => {
                    setShowTeamPanel(false);
                    setActiveNav("Overview");
                  }}
                >
                  <X size={16} /> Close
                </button>
              </div>

              <div className="team-workspace-banner">
                <div className="team-workspace-icon"><Code2 size={26} /></div>
                <div className="team-workspace-info">
                  <h3>PriorityPilot Development Workspace</h3>
                  <p>AI Development Priority Engine</p>
                  <span className="team-workspace-type">
                    <ShieldCheck size={14} /> Personal workspace
                  </span>
                </div>
                <span className="team-status">
                  <span className="online-dot" /> Active
                </span>
              </div>

              <div className="team-summary-grid">
                <div className="team-summary-card">
                  <span className="team-summary-label">Workspace members</span>
                  <strong>1</strong>
                  <small>Current account</small>
                </div>
                <div className="team-summary-card">
                  <span className="team-summary-label">Total tasks</span>
                  <strong>{stats.total}</strong>
                  <small>Tasks in this workspace</small>
                </div>
                <div className="team-summary-card">
                  <span className="team-summary-label">High priority</span>
                  <strong>{stats.high}</strong>
                  <small>Require attention</small>
                </div>
              </div>

              <div className="team-members-heading">
                <div>
                  <h3>Workspace member</h3>
                  <p className="muted">Account currently managing this workspace.</p>
                </div>
                <span className="member-count">{members.length} member(s)</span>
              </div>

              <div className="team-member-row">
                <div className="team-member-avatar">
  {user.profile_photo ? (
    <img
      src={user.profile_photo}
      alt="Profile"
      className="avatar-image"
    />
  ) : (
    user.name?.[0]?.toUpperCase()
  )}
</div>
                <div className="team-member-details">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <div className="team-member-role">
                  <span className="owner-badge">{user.role || "Developer"}</span>
                  <span className="member-active">
                    <span className="online-dot" /> Active
                  </span>
                </div>
              </div>

              <div className="team-panel-note">
                <ShieldCheck size={17} />
                <p>
                  You are the owner of this personal workspace.
                  Team invitations and multi-user collaboration can be
                  added in a future development update.
                </p>
              </div>
            </section>
          )}

          {/* WELCOME */}
          <section className="welcome-row">
            <div>
              <span className="eyebrow">YOUR DEVELOPMENT COMMAND CENTER</span>
              <h1>Good work starts with <em>priorities.</em></h1>
              <p className="muted">
                Here's what's happening in your development backlog.
              </p>
            </div>

            <button className="primary-btn" onClick={() => setShowForm(true)}>
              <CirclePlus size={17} /> Create new task
            </button>
          </section>

          {error && (
            <div className="error-box page-error">
              <AlertCircle size={16} />
              {error}
              <button onClick={() => setError("")}><X size={15} /></button>
            </div>
          )}

          {activeNav === "Analytics" && (
            <section className="feature-panel content-card">
              <div className="section-heading"><div><span className="eyebrow">PERFORMANCE INSIGHTS</span><h2>Advanced analytics</h2><p className="muted">Live summary of your visible development tasks.</p></div>
               <ProfessionalPDFReport tasks={tasks} />
                <div className="report-actions"><button className="secondary-btn" onClick={downloadReport}><FileDown size={16}/> Export CSV / Excel</button><button className="secondary-btn" onClick={()=>window.print()}><FileDown size={16}/> Print / Save PDF</button></div></div>
              <div className="analytics-kpis"><div><small>Completion rate</small><strong>{analytics.completion_rate}%</strong></div><div><small>Average priority score</small><strong>{analytics.average_score}/100</strong></div><div><small>Total tasks</small><strong>{stats.total}</strong></div></div>
              <div className="analytics-columns">
                <div><h3>Priority distribution</h3>{analytics.priority.map(x=><BarRow key={x.name} label={x.name} value={x.value} total={stats.total}/>)}</div>
                <div><h3>Task status</h3>{analytics.status.map(x=><BarRow key={x.name} label={x.name} value={x.value} total={stats.total}/>)}</div>
              </div>
            </section>
          )}

          {activeNav === "Notifications" && (
            <section className="feature-panel content-card"><span className="eyebrow">ATTENTION CENTER</span><h2>Smart notifications</h2>
              {notifications.length ? notifications.map((n,i)=><div className={`notification-row ${n.type}`} key={`${n.task_id}-${i}`}><Bell size={17}/><div><strong>{n.title}</strong><p>{n.message}</p></div><button className="text-action" onClick={()=>{const t=tasks.find(x=>x.id===n.task_id);if(t)openTaskDetails(t);}}>View task</button></div>) : <div className="empty-state"><Bell size={25}/><h3>You're all caught up</h3><p>No overdue or urgent task alerts.</p></div>}
            </section>
          )}

          {activeNav === "Workload" && (
            <section className="feature-panel content-card"><span className="eyebrow">RESOURCE PLANNING</span><h2>Team workload</h2><p className="muted">Task assignments across workspace members.</p>
              {analytics.workload.map(x=><BarRow key={x.name} label={x.name} value={x.value} total={stats.total}/>)}
              <div className="member-directory">{members.map(m=><div className="member-card" key={m.id}><div className="member-initial">{m.name?.[0]}</div><div><strong>{m.name}</strong><small>{m.email}</small></div><span>{m.role}</span></div>)}</div>
            </section>
          )}

          {activeNav === "Sprint Planning" && (
            <section className="feature-panel content-card"><span className="eyebrow">ITERATION PLANNING</span><h2>Sprint planning</h2><p className="muted">Recommended open tasks are ranked by priority score.</p>
              <form className="sprint-create" onSubmit={createSprint}><input value={sprintName} onChange={e=>setSprintName(e.target.value)} placeholder="Sprint name" required/><label>Start <input type="date" value={sprintStart} onChange={e=>setSprintStart(e.target.value)}/></label><label>End <input type="date" value={sprintEnd} onChange={e=>setSprintEnd(e.target.value)}/></label><button className="primary-btn"><CalendarDays size={16}/> Create sprint from top 5</button></form>
              <h3>AI-ranked recommendations</h3>{recommendations.slice(0,10).map(t=><div className="recommend-row" key={t.id}><span className="priority-badge">{t.priority}</span><strong>{t.title}</strong><b>{t.score}/100</b></div>)}
              <h3>Saved sprints</h3>{sprints.map(s=><div className="recommend-row" key={s.id}><strong>{s.name}</strong><span>{s.start_date || "Start TBD"} – {s.end_date || "End TBD"}</span></div>)}
            </section>
          )}

          {activeNav === "Activity" && (
            <section className="feature-panel content-card"><span className="eyebrow">AUDIT TRAIL</span><h2>Recent activity</h2>
              {activity.map(a=><div className="activity-row" key={a.id}><History size={16}/><div><strong>{a.action}</strong><p>{a.details} {a.task_title ? `· ${a.task_title}` : ""}</p><small>{a.name} · {new Date(a.created_at).toLocaleString()}</small></div></div>)}
            </section>
          )}

          {(activeNav === "Overview" || activeNav === "All tasks") && <>
          {/* STATISTICS */}
          <section className="stats-grid">
            <StatCard
              label="Total tasks"
              value={stats.total}
              note="Across your workspace"
              icon={<ClipboardList />}
              tone="violet"
            />
            <StatCard
              label="High priority"
              value={stats.high}
              note="Needs attention first"
              icon={<TrendingUp />}
              tone="red"
            />
            <StatCard
              label="In progress / pending"
              value={stats.pending}
              note="Still to be completed"
              icon={<Activity />}
              tone="blue"
            />
            <StatCard
              label="Completed"
              value={stats.completed}
              note="Tasks finished"
              icon={<CheckCircle2 />}
              tone="green"
            />
          </section>

          {/* TASK BACKLOG */}
          <section className="content-card">
            <div className="section-heading">
              <div>
                <h2>Development backlog</h2>
                <p className="muted">Review and manage your team's work items.</p>
              </div>
              <div className="live-pill"><span /> Live workspace</div>
            </div>

            <div className="toolbar">
              <div className="search-box">
                <Search size={16} />
                <input
                  placeholder="Search tasks..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <div className="filter-box">
                <Filter size={15} />
                <select value={filter} onChange={e => setFilter(e.target.value)}>
                  <option>All</option>
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
            </div>

            {visibleTasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><ClipboardList size={25} /></div>
                <h3>{tasks.length ? "No matching tasks" : "Your backlog is clear"}</h3>
                <p>
                  {tasks.length
                    ? "Try changing your search or filter."
                    : "Create your first development task to get started."}
                </p>
                {!tasks.length && (
                  <button className="primary-btn" onClick={() => setShowForm(true)}>
                    <CirclePlus size={16} /> Add your first task
                  </button>
                )}
              </div>
            ) : (
              <div className="task-list">
                {visibleTasks.map(task => (
                  <article className="task-row" key={task.id}>
                    <div className="task-main">
                      <div className="task-title-line">
                        <h3>{task.title}</h3>
                        <span className={`priority-badge ${(task.priority || "low").toLowerCase()}`}>
                          {task.priority} priority
                        </span>
                      </div>

                      <p>{task.description || "No description provided."}</p>

                      <div className="task-meta">
                        <span>Severity: <b>{task.severity}</b></span>
                        <span>Impact: <b>{task.impact}</b></span>
                        <span>Effort: <b>{task.effort}</b></span>
                        {task.deadline && (
                          <span>Due: <b>{formatDate(task.deadline)}</b></span>
                        )}
                        <span>Assigned: <b>{task.assignee_name || "Unassigned"}</b></span>
                      </div>
                      {task.ai_explanation && <p className="ai-explanation"><BrainCircuit size={14}/> {task.ai_explanation} <small>{task.ai_confidence || 0}% model confidence</small></p>}
                    </div>

                    <div className="task-score">
                      <strong>{task.score}</strong>
                      <small>score</small>
                    </div>

                    <div className="task-controls">
                      <select
                        aria-label="Task status"
                        value={task.status}
                        onChange={e => updateStatus(task, e.target.value)}
                      >
                        <option>Pending</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                      </select>

                      <button className="icon-btn" title="Comments, files and time tracking" onClick={() => openTaskDetails(task)}>
                        <MessageSquare size={16}/>
                      </button>
                      <button
                        className="icon-btn danger"
                        title="Delete task"
                        onClick={() => deleteTask(task)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          </>}

        </div>
      </main>

      {selectedTask && (
        <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedTask(null);}}>
          <section className="task-modal detail-modal">
            <div className="modal-heading"><div><span className="eyebrow">TASK WORKSPACE</span><h2>{selectedTask.title}</h2></div><button className="icon-btn" onClick={()=>setSelectedTask(null)}><X/></button></div>
            <p className="muted">{selectedTask.ai_explanation}</p>
            <div className="detail-grid">
              <label>AI priority
                <strong>{selectedTask.priority} · {selectedTask.score}/100</strong>
              </label>
              <label>Manager override
                <select disabled={!["Admin","Project Manager"].includes(user.role)} value={selectedTask.priority}
                  onChange={e=>updateTaskFields(selectedTask,{priority:e.target.value})}>
                  <option>High</option><option>Medium</option><option>Low</option>
                </select>
              </label>
              <label>Estimated hours <input type="number" min="0" step="0.5" defaultValue={selectedTask.estimated_hours || 0}
                onBlur={e=>updateTaskFields(selectedTask,{estimated_hours:Number(e.target.value)})}/></label>
              <label>Actual hours <input type="number" min="0" step="0.5" defaultValue={selectedTask.actual_hours || 0}
                onBlur={e=>updateTaskFields(selectedTask,{actual_hours:Number(e.target.value)})}/></label>
            </div>
            <div className="profile-divider"/>
            <h3><MessageSquare size={17}/> Team comments</h3>
            <div className="comment-list">{comments.map(c=><div className="comment-item" key={c.id}><strong>{c.name}</strong><p>{c.body}</p><small>{new Date(c.created_at).toLocaleString()}</small></div>)}</div>
            <form className="comment-form" onSubmit={addComment}><input value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a comment..." required/><button className="primary-btn"><MessageSquare size={15}/> Send</button></form>
            <div className="profile-divider"/>
            <h3><Paperclip size={17}/> Attachments</h3>
            <label className="secondary-btn attachment-picker"><Paperclip size={15}/> Upload file (max 5 MB)<input type="file" hidden onChange={e=>uploadTaskAttachment(e.target.files?.[0])}/></label>
            {attachmentMessage && <p className="profile-message">{attachmentMessage}</p>}
            <div className="attachment-list">{attachments.map(file=><a key={file.id} href={`/api/attachments/${file.id}`} target="_blank" rel="noreferrer"><Download size={14}/>{file.filename}</a>)}</div>
            <p className="field-hint">Attachments are stored in the backend uploads folder.</p>
          </section>
        </div>
      )}

      {/* PROFILE SETTINGS: opened only by the top-right avatar */}
      {showProfile && (
        <ProfilePanel
          user={user}
          onClose={() => setShowProfile(false)}
          onUpdated={updatedUser => setUser(updatedUser)}
        />
      )}

      {/* CREATE TASK MODAL */}

<div className="assignment-field">
  <label htmlFor="assigned_to">
    Assign Developer
  </label>

  <select
    id="assigned_to"
    name="assigned_to"
    value={form.assigned_to || ""}
    onChange={(e) =>
      setForm({
        ...form,
        assigned_to: e.target.value
      })
    }
  >
    <option value="">Select Team Member</option>

    {teamMembers.map((member) => (
      <option key={member.id} value={member.id}>
        {member.name} ({member.role || "Developer"})
      </option>
    ))}
  </select>

  <small>
    Select the developer responsible for this task.
  </small>
</div>

      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <form className="task-modal" onSubmit={createTask}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">BACKLOG ITEM</span>
                <h2>Create development task</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>
            </div>

            <label>
              Task title
              <input
                required
                autoFocus
                placeholder="e.g. Fix payment gateway timeout"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
              />
            </label>

            <label>
              Description
              <textarea
                rows="3"
                placeholder="Describe the issue, feature or enhancement..."
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
            </label>

            <div className="form-grid">
              <label>
                Severity
                <select
                  value={form.severity}
                  onChange={e => setForm({ ...form, severity: e.target.value })}
                >
                  <option>Low</option><option>Medium</option><option>High</option>
                </select>
              </label>

              <label>
                Customer impact
                <select
                  value={form.impact}
                  onChange={e => setForm({ ...form, impact: e.target.value })}
                >
                  <option>Low</option><option>Medium</option><option>High</option>
                </select>
              </label>

              <label>
                Estimated effort
                <select
                  value={form.effort}
                  onChange={e => setForm({ ...form, effort: e.target.value })}
                >
                  <option>Low</option><option>Medium</option><option>High</option>
                </select>
              </label>

              <div className="form-group">
  <label htmlFor="deadline">Deadline</label>

  <input
    type="text"
    id="deadline"
    name="deadline"
    placeholder="DD/MM/YYYY"
    value={form.deadline || ""}
    onChange={(e) =>
      setForm({
        ...form,
        deadline: e.target.value
      })
    }
    maxLength={10}
  />
</div>
            </div>

            <div className="form-grid">
              <label>
                Affected users
                <input type="number" min="1" value={form.affected_users}
                  onChange={e => setForm({ ...form, affected_users: Number(e.target.value) })} />
              </label>
              <label>
                Estimated hours
                <input type="number" min="0" step="0.5" value={form.estimated_hours}
                  onChange={e => setForm({ ...form, estimated_hours: Number(e.target.value) })} />
              </label>
              <label>
                Assign to
                <select value={form.assigned_to || user.id}
                  onChange={e => setForm({ ...form, assigned_to: Number(e.target.value) })}>
                  {members.map(member => <option key={member.id} value={member.id}>{member.name} · {member.role}</option>)}
                </select>
              </label>
            </div>
            <div className="duplicate-check">
              <button type="button" className="secondary-btn" onClick={checkDuplicates}>
                <BrainCircuit size={15} /> Check similar tasks
              </button>
              {duplicateMatches.length > 0 && <span>{duplicateMatches.length} possible duplicate(s) found.</span>}
              {duplicateMatches.map(match => <small key={match.id}>{match.title} — {match.similarity}% similar</small>)}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button className="primary-btn" type="submit">
                <CirclePlus size={16} /> Save task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function BarRow({ label, value, total }) {
  const percent = total ? Math.round(value * 100 / total) : 0;
  return <div className="bar-row"><div><span>{label}</span><strong>{value}</strong></div><div className="bar-track"><span style={{ width: `${percent}%` }}/></div></div>;
}

// ---------------- STATISTIC CARD ----------------

function StatCard({ label, value, note, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </article>
  );
}

// ---------------- PROFILE SETTINGS ----------------

function ProfilePanel({ user, onClose, onUpdated }) {
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");

  const [profilePhoto, setProfilePhoto] = useState(
    user.profile_photo || ""
  );  

  const [photoMessage, setPhotoMessage] = useState("");

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  function handlePhotoUpload(e) {
  const file = e.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setPhotoMessage("Please select a valid image.");
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    setPhotoMessage("Image must be smaller than 2 MB.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const photo = reader.result;

      saveProfilePhoto(user.id, photo);
      setProfilePhoto(photo);

      onUpdated({
        ...user,
        profile_photo: photo
      });

      setPhotoMessage("Profile picture updated successfully.");
    } catch {
      setPhotoMessage("Could not save this image. Try a smaller photo.");
    }
  };

  reader.onerror = () => {
    setPhotoMessage("Unable to read the selected image.");
  };

  reader.readAsDataURL(file);
  e.target.value = "";
}

function removeProfilePhoto() {
  saveProfilePhoto(user.id, "");
  setProfilePhoto("");

  onUpdated({
    ...user,
    profile_photo: ""
  });

  setPhotoMessage("Profile picture removed.");
}

  async function saveProfile(e) {
    e.preventDefault();
    setProfileMessage("");
    setBusy(true);

    try {
      const data = await api("/api/profile", {
        method: "PUT",
        body: JSON.stringify({ name: name.trim(), email: email.trim() })
      });

      onUpdated({
  ...data.user,
  profile_photo: profilePhoto
});
      setProfileMessage(data.message || "Profile updated successfully.");
    } catch (err) {
      setProfileMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPasswordMessage("");

    if (newPassword !== confirmPassword) {
      setPasswordMessage("New passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordMessage("Password must contain at least 6 characters.");
      return;
    }

    setPasswordBusy(true);

    try {
      const data = await api("/api/change-password", {
        method: "PUT",
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword
        })

      });

      setPasswordMessage(data.message || "Password updated successfully.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordMessage(err.message);
    } finally {
      setPasswordBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop profile-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
      >
        <div className="profile-heading">
          <div>
            <span className="eyebrow">ACCOUNT SETTINGS</span>
            <h2 id="profile-title">Profile Settings</h2>
            <p className="muted">Manage your personal information and account security.</p>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close profile settings"
          >
            <X />
          </button>
        </div>

        <div className="profile-identity">
  <div className="profile-photo-section">

    <div className="profile-avatar">
      {profilePhoto ? (
        <img
          src={profilePhoto}
          alt="Your profile"
          className="avatar-image"
        />
      ) : (
        user.name?.[0]?.toUpperCase()
      )}
    </div>

    <div className="profile-photo-info">
      <h3>{user.name}</h3>

      <p>{user.email}</p>

      <span className="owner-badge">
        Workspace Owner
      </span>

      <div className="photo-actions">

        <label className="photo-upload-btn">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handlePhotoUpload}
            hidden
          />
          Upload photo
        </label>

        {profilePhoto && (
          <button
            type="button"
            className="photo-remove-btn"
            onClick={removeProfilePhoto}
          >
            Remove
          </button>
        )}

      </div>

      <small>JPG, PNG or WEBP. Maximum 2 MB.</small>

      {photoMessage && (
        <p className="profile-message" role="status">
          {photoMessage}
        </p>
      )}
    </div>

  </div>
</div>

        <form className="profile-form" onSubmit={saveProfile}>
          <h3><UserRound size={18} /> Personal Information</h3>

          <label>
            Full name
            <input
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter your full name"
            />
          </label>

          <label>
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
            />
          </label>

          {profileMessage && (
            <p className="profile-message" role="status">{profileMessage}</p>
          )}

          <button className="primary-btn" type="submit" disabled={busy}>
            <Save size={16} />
            {busy ? "Saving..." : "Save changes"}
          </button>
        </form>

        <div className="profile-divider" />

        <form className="profile-form" onSubmit={savePassword}>
          <h3><LockKeyhole size={18} /> Change Password</h3>

          <label>
            Current password
            <input
              required
              type="password"
              value={oldPassword}
              onChange={e => setOldPassword(e.target.value)}
              placeholder="Enter current password"
            />
          </label>

          <label>
            New password
            <input
              required
              minLength="6"
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </label>

          <label>
            Confirm new password
            <input
              required
              minLength="6"
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
            />
          </label>

          {passwordMessage && (
            <p className="profile-message" role="status">{passwordMessage}</p>
          )}

          <button className="secondary-btn" type="submit" disabled={passwordBusy}>
            <LockKeyhole size={16} />
            {passwordBusy ? "Updating..." : "Update password"}
          </button>
        </form>

        <div className="profile-account-id">
          Account ID: #{user.id}
        </div>
      </section>
    </div>
  );
}

export default App;
