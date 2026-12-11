import { useMemo, useState } from "react";
import CourseProgressCard from "./CourseProgressCard";
import ProgressAnalytics from "./ProgressAnalytics";

function calculateCompletion({ topics, tests, assignments }) {
  const completed = topics.completed + tests.completed + assignments.completed;
  const total = topics.total + tests.total + assignments.total;
  return total > 0 ? Math.round((completed / total) * 100) : 0;
}

export default function CourseProgressTracker({ courses }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("highest");

  const courseMetrics = useMemo(
    () =>
      courses.map((course, index) => ({
        ...course,
        index,
        completion: calculateCompletion(course),
      })),
    [courses],
  );

  const average = courseMetrics.length
    ? Math.round(
        courseMetrics.reduce((sum, course) => sum + course.completion, 0) /
          courseMetrics.length,
      )
    : 0;

  const strongest = courseMetrics.reduce(
    (best, course) => course.completion > best.completion ? course : best,
    courseMetrics[0],
  );
  const weakest = courseMetrics.reduce(
    (lowest, course) => course.completion < lowest.completion ? course : lowest,
    courseMetrics[0],
  );

  const visibleCourses = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = courseMetrics.filter((course) => {
      const matchesSearch = course.name.toLowerCase().includes(query);
      const matchesFilter =
        filter === "all" ||
        (filter === "strong" && course.completion > 75) ||
        (filter === "on-track" && course.completion >= 50 && course.completion <= 75) ||
        (filter === "attention" && course.completion < 50);
      return matchesSearch && matchesFilter;
    });

    return [...filtered].sort((first, second) => {
      if (sort === "lowest") return first.completion - second.completion;
      if (sort === "name") return first.name.localeCompare(second.name);
      return second.completion - first.completion;
    });
  }, [courseMetrics, filter, search, sort]);

  return (
    <section className="dashboard-module progress-tracker">
      <div className="dashboard-module__heading">
        <div>
          <span className="dashboard-eyebrow">Semester performance</span>
          <h2>Course Progress Tracker</h2>
          <p>Monitor completion across topics, tests, and assignments.</p>
        </div>
        <span className="dashboard-module__icon dashboard-module__icon--chart" aria-hidden="true">%</span>
      </div>

      <ProgressAnalytics metrics={courseMetrics} average={average} />

      <div className="progress-summary">
        <div>
          <span>Strongest subject</span>
          <strong>{strongest?.name ?? "No course added"}</strong>
          <small>{strongest?.completion ?? 0}% complete</small>
        </div>
        <div>
          <span>Weakest subject</span>
          <strong>{weakest?.name ?? "No course added"}</strong>
          <small>{weakest?.completion ?? 0}% complete</small>
        </div>
      </div>

      <div className="progress-controls">
        <label>
          <span>Search courses</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by course name"
          />
        </label>
        <label>
          <span>Progress filter</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All progress levels</option>
            <option value="strong">Above 75% — Strong</option>
            <option value="on-track">50%–75% — On track</option>
            <option value="attention">Below 50% — Needs attention</option>
          </select>
        </label>
        <label>
          <span>Sort courses</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="highest">Highest completion</option>
            <option value="lowest">Lowest completion</option>
            <option value="name">Course name</option>
          </select>
        </label>
      </div>

      <div className="progress-cards">
        {visibleCourses.map((course) => (
          <CourseProgressCard course={course} key={course.name} />
        ))}
      </div>
      {visibleCourses.length === 0 && (
        <div className="progress-tracker__empty">
          No courses match your search and filter.
        </div>
      )}
    </section>
  );
}
