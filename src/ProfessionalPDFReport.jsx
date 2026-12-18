
import React from "react";
import "./ProfessionalPDFReport.css";

// Format date as DD/MM/YYYY
function formatReportDate(value) {
  if (!value) return "Not specified";

  const datePart = String(value).split("T")[0];
  const parts = datePart.split("-");

  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  return value;
}

export default function ProfessionalPDFReport({ tasks = [] }) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  const totalTasks = safeTasks.length;

  const completed = safeTasks.filter(
    task => task.status?.toLowerCase() === "completed"
  ).length;

  const inProgress = safeTasks.filter(
    task =>
      task.status?.toLowerCase().replaceAll(" ", "") === "inprogress"
  ).length;

  const pending = totalTasks - completed - inProgress;

  const averageScore = totalTasks
    ? Math.round(
        safeTasks.reduce(
          (sum, task) =>
            sum + Number(task.priority_score || task.score || 0),
          0
        ) / totalTasks
      )
    : 0;

  const completionRate = totalTasks
    ? Math.round((completed / totalTasks) * 100)
    : 0;

  const priorities = ["High", "Medium", "Low"];

  const priorityCounts = priorities.map(priority => ({
    name: priority,
    count: safeTasks.filter(
      task => task.priority?.toLowerCase() === priority.toLowerCase()
    ).length
  }));

  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      
      <div id="prioritypilot-report">

        {/* REPORT HEADER */}
        <header className="report-header">
          <div>
            <div className="report-brand">PRIORITYPILOT</div>
            <h1>Development Priority Report</h1>
            <p>AI Development Priority Engine</p>
          </div>

          <div className="report-date">
            <span>REPORT GENERATED</span>
            <strong>{today}</strong>
          </div>
        </header>

        <div className="report-divider" />

        {/* INTRODUCTION */}
        <section className="report-intro">
          <span className="report-eyebrow">PROJECT OVERVIEW</span>
          <h2>Development Performance Summary</h2>
          <p>
            This report provides an overview of development tasks,
            priority distribution and project completion progress.
          </p>
        </section>

        {/* SUMMARY */}
        <section className="report-stats">
          <div className="report-stat">
            <span>Total Tasks</span>
            <strong>{totalTasks}</strong>
            <small>All development tasks</small>
          </div>

          <div className="report-stat">
            <span>Completion Rate</span>
            <strong>{completionRate}%</strong>
            <small>Successfully completed</small>
          </div>

          <div className="report-stat">
            <span>Average Priority Score</span>
            <strong>{averageScore}/100</strong>
            <small>Across all tasks</small>
          </div>
        </section>

        {/* PRIORITY DISTRIBUTION */}
        <section className="report-section">
          <span className="report-eyebrow">TASK ANALYSIS</span>
          <h2>Priority Distribution</h2>

          {priorityCounts.map(item => (
            <div className="priority-row" key={item.name}>
              <div className="priority-label">
                <span>{item.name} Priority</span>
                <strong>{item.count}</strong>
              </div>

              <div className="priority-track">
                <div
                  className={`priority-fill ${item.name.toLowerCase()}`}
                  style={{
                    width: totalTasks
                      ? `${(item.count / totalTasks) * 100}%`
                      : "0%"
                  }}
                />
              </div>
            </div>
          ))}
        </section>

        {/* TASK STATUS */}
        <section className="report-section">
          <span className="report-eyebrow">PROJECT PROGRESS</span>
          <h2>Task Status Overview</h2>

          <div className="status-grid">
            <div>
              <strong>{pending}</strong>
              <span>Pending</span>
            </div>

            <div>
              <strong>{inProgress}</strong>
              <span>In Progress</span>
            </div>

            <div>
              <strong>{completed}</strong>
              <span>Completed</span>
            </div>
          </div>
        </section>

        {/* TASK DETAILS */}
        <section className="report-section backlog-section">
          <span className="report-eyebrow">DEVELOPMENT BACKLOG</span>
          <h2>Task Details</h2>

          <table className="report-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Task Details</th>
                <th>Assigned To</th>
                <th>Priority</th>
                <th>Score</th>
                <th>Status</th>
                <th>Deadline</th>
              </tr>
            </thead>

            <tbody>
              {safeTasks.length > 0 ? (
                safeTasks.map((task, index) => (
                  <tr key={task.id || index}>
                    <td>{index + 1}</td>

                    <td>
                      <strong>{task.title || "Untitled Task"}</strong>
                      <small>
                        {task.description || "No description provided"}
                      </small>
                    </td>

                    <td>
                      {task.assignee_name || "Unassigned"}
                    </td>

                    <td>
                      <span
                        className={`priority-badge ${
                          (task.priority || "low").toLowerCase()
                        }`}
                      >
                        {task.priority || "Not set"}
                      </span>
                    </td>

                    <td>
                      {task.priority_score ?? task.score ?? "—"}/100
                    </td>

                    <td>{task.status || "Pending"}</td>

                    <td>
                      {formatReportDate(
                        task.deadline || task.due_date
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="empty-report">
                    No development tasks available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        {/* FOOTER */}
        <footer className="report-footer">
          <strong>PriorityPilot</strong>
          <span>AI Development Priority Engine</span>
          <span>Confidential Project Report</span>
        </footer>
      </div>
    </>
  );
}
