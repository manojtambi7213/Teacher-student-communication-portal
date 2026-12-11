import { getInitials } from "../../data/studentData";

function ContactLine({ icon, label, value }) {
  return (
    <div className="mentor-card__contact">
      <span aria-hidden="true">{icon}</span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

export default function MentorCard({ profile }) {
  const mentor = profile?.mentor;

  if (!mentor?.name) {
    return (
      <section className="dashboard-card mentor-card">
        <span className="dashboard-eyebrow">My mentor</span>
        <h2>Complete your profile</h2>
        <p>Add your mentor details to see them here.</p>
      </section>
    );
  }

  return (
    <section className="dashboard-card mentor-card">
      <span className="dashboard-eyebrow">My mentor</span>
      <div className="mentor-card__identity">
        <div className="mentor-card__avatar">{getInitials(mentor.name)}</div>
        <div>
          <h2>{mentor.name}</h2>
          <p>{mentor.designation}</p>
        </div>
      </div>
      <div className="mentor-card__details">
        <ContactLine icon="@" label="Official email" value={mentor.email} />
        <ContactLine icon="M" label="Mobile number" value={mentor.mobile} />
      </div>
      <dl className="mentor-card__meta">
        <div>
          <dt>Employee ID</dt>
          <dd>{mentor.employeeId}</dd>
        </div>
        <div>
          <dt>Department</dt>
          <dd>{mentor.department}</dd>
        </div>
      </dl>
    </section>
  );
}
