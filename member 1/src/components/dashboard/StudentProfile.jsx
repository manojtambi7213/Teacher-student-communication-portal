import { getInitials, studentData } from "../../data/studentData";

function Detail({ label, value, wide = false }) {
  return (
    <div className={wide ? "dashboard-detail dashboard-detail--wide" : "dashboard-detail"}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function StudentProfile() {
  const { student } = studentData;
  const address = `${student.address.street}, ${student.address.city}, ${student.address.state}, ${student.address.country} - ${student.address.pin}`;

  return (
    <section className="dashboard-card student-profile">
      <div className="student-profile__hero">
        <div className="student-profile__avatar">{getInitials(student.name)}</div>
        <div>
          <span className="dashboard-eyebrow">Student profile</span>
          <h2>{student.name}</h2>
          <p>{student.program}</p>
        </div>
        <span className="dashboard-status">
          <i aria-hidden="true" />
          {student.status}
        </span>
      </div>

      <dl className="dashboard-detail-grid">
        <Detail label="Application number" value={student.applicationNumber} />
        <Detail label="SRN number" value={student.srnNumber} />
        <Detail label="Semester" value={student.semester} />
        <Detail label="Date of admission" value={student.dateOfAdmission} />
        <Detail label="Date of birth" value={student.dateOfBirth} />
        <Detail label="Official email" value={student.officialEmail} wide />
        <Detail label="Mobile number" value={student.mobileNumber} />
        <Detail label="Address" value={address} wide />
      </dl>

      <div className="student-profile__school">
        <span>School</span>
        <strong>{student.school}</strong>
      </div>
    </section>
  );
}
