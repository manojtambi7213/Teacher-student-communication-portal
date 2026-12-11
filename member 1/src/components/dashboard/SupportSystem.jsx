import { useEffect, useMemo, useState } from "react";
import {
  loadFacultyQueries,
  loadMentorSupportRequests,
  saveFacultyQueries,
  saveMentorSupportRequests,
} from "../../data/queryStorage";
import { useAuth } from "../../context/AuthContext";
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

export default function SupportSystem({ profile }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("faculty");
  const [facultyQueries, setFacultyQueries] = useState([]);
  const [mentorRequests, setMentorRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    setStorageError("");

    Promise.all([
      loadFacultyQueries(user.id),
      loadMentorSupportRequests(user.id),
    ])
      .then(([queries, requests]) => {
        if (!mounted) return;
        setFacultyQueries(queries);
        setMentorRequests(requests);
      })
      .catch((error) => {
        if (!mounted) return;
        setStorageError(
          error instanceof Error
            ? error.message
            : "Unable to load Supabase support records.",
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user]);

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

  async function submitFacultyQuery(query) {
    setStorageError("");
    try {
      await saveFacultyQueries(user.id, query);
      setFacultyQueries((currentQueries) => [query, ...currentQueries]);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Unable to save the query.");
      throw error;
    }
  }

  async function submitMentorRequest(request) {
    setStorageError("");
    try {
      await saveMentorSupportRequests(user.id, request);
      setMentorRequests((currentRequests) => [request, ...currentRequests]);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Unable to save the request.");
      throw error;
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
      {loading && <p className="support-system__loading" role="status">Loading Supabase records...</p>}

      <div className="support-system__body">
        <div className="support-system__content">
          {activeTab === "faculty" ? (
            <FacultyQueryPortal
              queries={facultyQueries}
              studentName={profile?.name ?? ""}
              courses={profile?.courses ?? []}
              faculty={profile?.faculty}
              onSubmit={submitFacultyQuery}
            />
          ) : (
            <MentorSupportPortal
              requests={mentorRequests}
              studentName={profile?.name ?? ""}
              mentor={profile?.mentor}
              onSubmit={submitMentorRequest}
            />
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
