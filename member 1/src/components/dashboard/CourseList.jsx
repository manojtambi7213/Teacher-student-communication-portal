import { studentData } from "../../data/studentData";

export default function CourseList() {
  return (
    <section className="dashboard-card course-list">
      <div className="dashboard-card__heading">
        <div>
          <span className="dashboard-eyebrow">Current semester</span>
          <h2>Academic courses</h2>
        </div>
        <span className="course-list__count">{studentData.courses.length} courses</span>
      </div>
      <div className="course-list__grid">
        {studentData.courses.map((course, index) => (
          <article className="course-list__item" key={course}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <h3>{course}</h3>
          </article>
        ))}
      </div>
    </section>
  );
}
