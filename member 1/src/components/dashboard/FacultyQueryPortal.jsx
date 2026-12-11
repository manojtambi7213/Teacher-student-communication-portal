import { useState } from "react";
import { studentData } from "../../data/studentData";
import SupportTicketList from "./SupportTicketList";

const queryTypes = [
  "Subject Doubt",
  "Assignment Query",
  "Lab Query",
  "Project Guidance",
  "Internal Assessment Query",
  "Examination Query",
];
const statusOptions = ["Pending", "Under Review", "Resolved"];

export default function FacultyQueryPortal({ queries, studentName, onSubmit }) {
  const { courses } = studentData;
  const [course, setCourse] = useState(courses[0]);
  const [facultySelection, setFacultySelection] = useState("");
  const [facultyName, setFacultyName] = useState("");
  const [queryType, setQueryType] = useState(queryTypes[0]);
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [attachment, setAttachment] = useState(null);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const selectedFaculty =
      facultySelection === "manual" ? facultyName.trim() : facultySelection;

    if (!studentName) {
      setError("Complete your student profile before submitting a query.");
      return;
    }
    if (!selectedFaculty) {
      setError("Select or enter the faculty member for this query.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Describe your academic query in at least 10 characters.");
      return;
    }

    let attachmentData = "";
    if (attachment) {
      if (attachment.size > 2 * 1024 * 1024) {
        setError("Attachment size must be 2 MB or less.");
        return;
      }

      attachmentData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Unable to read the attachment."));
        reader.readAsDataURL(attachment);
      });
    }

    try {
      await onSubmit({
        id: `FAC-${Date.now().toString(36).toUpperCase()}`,
        studentName,
        course,
        facultyName: selectedFaculty,
        queryType,
        description: description.trim(),
        priority,
        attachmentName: attachment?.name ?? "",
        attachmentSize: attachment?.size ?? 0,
        attachmentData,
        submittedAt: new Date().toISOString(),
        status: "Pending",
      });
    } catch {
      return;
    }

    setFacultySelection("");
    setFacultyName("");
    setDescription("");
    setAttachment(null);
  }

  return (
    <div className="support-portal">
      <div className="support-portal__intro">
        <span className="dashboard-eyebrow">Academic communication</span>
        <h2>Faculty Query Portal</h2>
        <p>Send subject-related questions to the appropriate faculty member.</p>
      </div>

      <form className="support-form" onSubmit={handleSubmit}>
        <div className="support-form__grid">
          <label>
            <span>Student name</span>
            <input value={studentName} readOnly />
          </label>
          <label>
            <span>Course / subject</span>
            <select value={course} onChange={(event) => setCourse(event.target.value)}>
              {courses.map((courseName) => (
                <option key={courseName} value={courseName}>{courseName}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Faculty</span>
            <select
              value={facultySelection}
              onChange={(event) => setFacultySelection(event.target.value)}
            >
              <option value="">Select faculty</option>
              <option value="manual">Enter faculty name manually</option>
            </select>
          </label>
          {facultySelection === "manual" && (
            <label>
              <span>Faculty name</span>
              <input
                value={facultyName}
                onChange={(event) => setFacultyName(event.target.value)}
                placeholder="Enter the faculty member's name"
              />
            </label>
          )}
          <label>
            <span>Query type</span>
            <select value={queryType} onChange={(event) => setQueryType(event.target.value)}>
              {queryTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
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
          <span>Query description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows="5"
            placeholder="Explain your subject-related query..."
          />
        </label>

        <label className="support-form__file">
          <span>Attach file <small>(optional)</small></span>
          <input
            type="file"
            onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
          />
          {attachment && <small>{attachment.name} • {Math.ceil(attachment.size / 1024)} KB • Max 2 MB</small>}
        </label>

        {error && <p className="support-form__error" role="alert">{error}</p>}
        <button type="submit" className="support-form__submit">Submit faculty query</button>
      </form>

      <SupportTicketList
        tickets={queries}
        type="faculty"
        statusOptions={statusOptions}
        emptyMessage="No faculty queries submitted yet"
      />
    </div>
  );
}
