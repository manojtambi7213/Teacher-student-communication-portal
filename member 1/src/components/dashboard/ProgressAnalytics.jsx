export default function ProgressAnalytics({ metrics, average }) {
  const completed = metrics.filter((course) => course.completion === 100).length;
  const inProgress = metrics.filter(
    (course) => course.completion > 0 && course.completion < 100,
  ).length;

  const items = [
    ["Total courses", metrics.length, "All semester subjects"],
    ["Completed courses", completed, "100% completion"],
    ["In progress", inProgress, "Currently active"],
    ["Average completion", `${average}%`, "Across all courses"],
  ];

  return (
    <div className="progress-analytics">
      {items.map(([label, value, detail], index) => (
        <article key={label} className={`progress-analytics__item progress-analytics__item--${index + 1}`}>
          <span>{label}</span>
          <strong>{value}</strong>
          <small>{detail}</small>
        </article>
      ))}
    </div>
  );
}
