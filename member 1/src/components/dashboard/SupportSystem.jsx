import { useMemo, useState } from "react";
import {
  loadFacultyQueries,
  loadMentorSupportRequests,
  saveFacultyQueries,
  saveMentorSupportRequests,
} from "../../data/queryStorage";
import FacultyQueryPortal from "./FacultyQueryPortal";
import MentorSupportPortal from "./MentorSupportPortal";

function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export default function SupportSystem() {
  const [activeTab, setActiveTab] = useState("faculty");
  const [facultyQueries, setFacultyQueries] = useState(loadFacultyQueries);
  const [mentorRequests, setMentorRequests] = useState(loadMentorSupportRequests);
  const [storageError, setStorageError] = useState("");

  const pendingCount =
    facultyQueries.filter((query) => query.status === "Pending").length +
    mentorRequests.filter((request) => request.status === "Submitted").length;

  const recentActivity = useMemo(
    () =>
      [
        ...facultyQueries.map((query) => ({
          ...query,
          module: "Faculty Query",
          title: query.course,
        })),
        ...mentorRequests.map((request) => ({
          ...request,
          module: "Mentor Support",
          title: request.supportCategory,
        })),
      ]
        .sort((first, second) =>
          new Date(second.submittedAt) - new Date(first.submittedAt),
        )
        .slice(0, 5),
    [facultyQueries, mentorRequests],
  );

  function submitFacultyQuery(query) {
    setStorageError("");
    const updatedQueries = [query, ...facultyQueries];
    try {
      saveFacultyQueries(updatedQueries);
      setFacultyQueries(updatedQueries);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Unable to save the query.");
    }
  }

  function submitMentorRequest(request) {
    setStorageError("");
    const updatedRequests = [request, ...mentorRequests];
    try {
      saveMentorSupportRequests(updatedRequests);
      setMentorRequests(updatedRequests);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Unable to save the request.");
    }
  }

  return (
    <section className="dashboard-module support-system">
      <div className="support-system__heading">
        <div>
          <span className="dashboard-eyebrow">Student support system</span>
          <h2>Communication Center</h2>
          <p>Choose the right channel for academic concerns or personal mentoring support.</p>
        </div>
        {pendingCount > 0 && (
          <span className="support-system__notification" aria-label={`${pendingCount} pending requests`}>
            {pendingCount} pending
          </span>
        )}
      </div>

      <div className="support-system__tabs" role="tablist" aria-label="Support modules">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "faculty"}
          className={activeTab === "faculty" ? "is-active" : ""}
          onClick={() => setActiveTab("faculty")}
        >
          Faculty Queries
          <span>{facultyQueries.filter((query) => query.status === "Pending").length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "mentor"}
          className={activeTab === "mentor" ? "is-active" : ""}
          onClick={() => setActiveTab("mentor")}
        >
          Mentor Support
          <span>{mentorRequests.filter((request) => request.status === "Submitted").length}</span>
        </button>
      </div>

      {storageError && <p className="support-system__error" role="alert">{storageError}</p>}

      <div className="support-system__body">
        <div className="support-system__content">
          {activeTab === "faculty" ? (
            <FacultyQueryPortal queries={facultyQueries} onSubmit={submitFacultyQuery} />
          ) : (
            <MentorSupportPortal requests={mentorRequests} onSubmit={submitMentorRequest} />
          )}
        </div>

        <aside className="recent-activity">
          <div>
            <span className="dashboard-eyebrow">Live overview</span>
            <h3>Recent Activity</h3>
          </div>
          {recentActivity.length === 0 ? (
            <p className="recent-activity__empty">Your latest requests will appear here.</p>
          ) : (
            <div className="recent-activity__items">
              {recentActivity.map((activity) => (
                <article key={activity.id}>
                  <span className={activity.module === "Faculty Query" ? "is-faculty" : "is-mentor"}>
                    {activity.module === "Faculty Query" ? "F" : "M"}
                  </span>
                  <div>
                    <strong>{activity.title}</strong>
                    <p>{activity.module} • {activity.status}</p>
                    <time dateTime={activity.submittedAt}>{formatDate(activity.submittedAt)}</time>
                  </div>
                </article>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
