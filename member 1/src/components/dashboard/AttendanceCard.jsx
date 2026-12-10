import { studentData } from "../../data/studentData";

export default function AttendanceCard() {
  const { attendance } = studentData;
  const progress = `${attendance.percentage * 3.6}deg`;

  return (
    <section className="dashboard-card attendance-card">
      <span className="dashboard-eyebrow">Attendance</span>
      <div
        className="attendance-card__ring"
        style={{ "--attendance-progress": progress }}
        role="img"
        aria-label={`Attendance ${attendance.percentage} percent`}
      >
        <div>
          <strong>{attendance.percentage}%</strong>
          <small>Present</small>
        </div>
      </div>
      <div className="attendance-card__status">
        <span aria-hidden="true">✓</span>
        <div>
          <strong>{attendance.status}</strong>
          <small>Attendance status</small>
        </div>
      </div>
    </section>
  );
}
