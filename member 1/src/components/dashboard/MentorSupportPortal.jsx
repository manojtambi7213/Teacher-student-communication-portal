import { useState } from "react";
import SupportTicketList from "./SupportTicketList";

const supportCategories = [
  "Career Guidance",
  "Attendance Discussion",
  "Internship Advice",
  "Placement Preparation",
  "Time Management",
  "Personal Mentoring",
  "Scholarship Assistance",
  "Hostel/College Support",
  "General Support",
];
const statusOptions = ["Submitted", "Assigned", "In Progress", "Resolved"];

export default function MentorSupportPortal({ requests, studentName, mentor, onSubmit }) {
  const [supportCategory, setSupportCategory] = useState(supportCategories[0]);
  const [description, setDescription] = useState("");
  const [preferredContact, setPreferredContact] = useState("In-Person Meeting");
  const [priority, setPriority] = useState("Medium");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!studentName) {
      setError("Complete your student profile before submitting a request.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Describe your support request in at least 10 characters.");
      return;
    }

    try {
      await onSubmit({
        id: `SUP-${Date.now().toString(36).toUpperCase()}`,
        studentName,
        mentorName: mentor.name,
        supportCategory,
        description: description.trim(),
        preferredContact,
        priority,
        submittedAt: new Date().toISOString(),
        status: "Submitted",
      });
    } catch {
      return;
    }

    setDescription("");
  }

  if (!mentor?.name) {
    return (
      <div className="support-portal">
        <div className="support-portal__intro">
          <span className="dashboard-eyebrow">Personal mentoring</span>
          <h2>Complete your profile</h2>
          <p>Add your mentor details before submitting a support request.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="support-portal">
      <div className="support-portal__intro">
        <span className="dashboard-eyebrow">Personal mentoring</span>
        <h2>Mentor Support Portal</h2>
        <p>Request non-academic guidance from your assigned mentor.</p>
      </div>

      <div className="mentor-support-card">
        <div className="mentor-support-card__avatar">
          {mentor.name.split(" ").map((part) => part.charAt(0)).slice(0, 2).join("")}
        </div>
        <div>
          <span>Assigned mentor</span>
          <h3>{mentor.name}</h3>
          <p>{mentor.designation}</p>
        </div>
        <dl>
          <div><dt>Email</dt><dd>{mentor.email}</dd></div>
          <div><dt>Phone</dt><dd>{mentor.mobile}</dd></div>
        </dl>
      </div>

      <form className="support-form" onSubmit={handleSubmit}>
        <div className="support-form__grid">
          <label>
            <span>Student name</span>
            <input value={studentName} readOnly />
          </label>
          <label>
            <span>Mentor name</span>
            <input value={mentor.name} readOnly />
          </label>
          <label>
            <span>Support category</span>
            <select
              value={supportCategory}
              onChange={(event) => setSupportCategory(event.target.value)}
            >
              {supportCategories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Preferred contact method</span>
            <select
              value={preferredContact}
              onChange={(event) => setPreferredContact(event.target.value)}
            >
              <option>In-Person Meeting</option>
              <option>Email</option>
              <option>Phone Call</option>
            </select>
          </label>
          <label>
            <span>Priority level</span>
            <select value={priority} onChange={(event) => setPriority(event.target.value)}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </label>
        </div>

        <label className="support-form__full">
          <span>Support description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows="5"
            placeholder="Describe the support you need from your mentor..."
          />
        </label>

        {error && <p className="support-form__error" role="alert">{error}</p>}
        <button type="submit" className="support-form__submit">Submit support request</button>
      </form>

      <SupportTicketList
        tickets={requests}
        type="mentor"
        statusOptions={statusOptions}
        emptyMessage="No mentor support requests submitted yet"
      />
    </div>
  );
}
