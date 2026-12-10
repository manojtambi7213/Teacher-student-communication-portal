function getProgressTone(completion) {
  if (completion > 75) return "green";
  if (completion >= 50) return "yellow";
  return "red";
}

export default function CourseProgressCard({ course }) {
  const tone = getProgressTone(course.completion);

  return (
    <article className={`course-progress-card course-progress-card--${tone}`}>
      <div className="course-progress-card__header">
        <span>{course.index + 1}</span>
        <strong>{course.completion}%</strong>
      </div>
      <h3>{course.name}</h3>
      <div className="course-progress-card__counts">
        <div>
          <strong>{course.topics.completed}/{course.topics.total}</strong>
          <span>Topics</span>
        </div>
        <div>
          <strong>{course.tests.completed}/{course.tests.total}</strong>
          <span>Tests</span>
        </div>
        <div>
          <strong>{course.assignments.completed}/{course.assignments.total}</strong>
          <span>Assignments</span>
        </div>
      </div>
      <div className="course-progress-card__bar" aria-label={`${course.name} is ${course.completion}% complete`}>
        <span style={{ width: `${course.completion}%` }} />
      </div>
      <p>{course.completion > 75 ? "Strong progress" : course.completion >= 50 ? "On track" : "Needs attention"}</p>
    </article>
  );
}
