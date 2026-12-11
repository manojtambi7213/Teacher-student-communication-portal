export default function CourseList({ courses }) {
  return (
    <section className="dashboard-card course-list">
      <div className="dashboard-card__heading">
        <div>
          <span className="dashboard-eyebrow">Current semester</span>
          <h2>Academic courses</h2>
        </div>
        <span className="course-list__count">{courses.length} courses</span>
      </div>
      <div className="course-list__grid">
        {courses.map((course, index) => (
          <article className="course-list__item" key={`${course.name}-${index}`}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <h3>{course.name || "Untitled course"}</h3>
          </article>
        ))}
      </div>
      {courses.length === 0 && (
        <p className="course-list__empty">Add courses in your profile to see them here.</p>
      )}
    </section>
  );
}
