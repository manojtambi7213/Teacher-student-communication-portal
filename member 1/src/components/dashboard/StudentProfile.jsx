import { useEffect, useState } from "react";
import { getInitials } from "../../data/studentData";

function Detail({ label, value, wide = false }) {
  return (
    <div className={wide ? "dashboard-detail dashboard-detail--wide" : "dashboard-detail"}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function emptyProfile(fullName, email) {
  return {
    name: fullName ?? "",
    applicationNumber: "",
    srnNumber: "",
    school: "",
    program: "",
    semester: "",
    dateOfAdmission: "",
    status: "Pursuing",
    dateOfBirth: "",
    officialEmail: email ?? "",
    mobileNumber: "",
    address: {
      street: "",
      city: "",
      pin: "",
      state: "",
      country: "",
    },
    mentor: {
      name: "",
      mobile: "",
      email: "",
      employeeId: "",
      designation: "",
      department: "",
    },
    faculty: {
      name: "",
      mobile: "",
      email: "",
      employeeId: "",
      designation: "",
      department: "",
    },
    attendance: {
      percentage: 0,
      status: "",
    },
    courses: [],
  };
}

export default function StudentProfile({ profile, fullName, email, onSave }) {
  const [editing, setEditing] = useState(!profile);
  const [form, setForm] = useState(() => profile ?? emptyProfile(fullName, email));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile) {
      setForm(profile);
      setEditing(false);
    } else {
      setForm(emptyProfile(fullName, email));
      setEditing(true);
    }
  }, [profile, fullName, email]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateAddress(field, value) {
    setForm((current) => ({
      ...current,
      address: { ...current.address, [field]: value },
    }));
  }

  function updateMentor(field, value) {
    setForm((current) => ({
      ...current,
      mentor: { ...current.mentor, [field]: value },
    }));
  }

  function updateFaculty(field, value) {
    setForm((current) => ({
      ...current,
      faculty: { ...current.faculty, [field]: value },
    }));
  }

  function updateAttendance(field, value) {
    setForm((current) => ({
      ...current,
      attendance: { ...current.attendance, [field]: value },
    }));
  }

  function addCourse() {
    setForm((current) => ({
      ...current,
      courses: [
        ...current.courses,
        {
          name: "",
          topics: { completed: 0, total: 0 },
          tests: { completed: 0, total: 0 },
          assignments: { completed: 0, total: 0 },
        },
      ],
    }));
  }

  function updateCourse(index, field, value) {
    setForm((current) => ({
      ...current,
      courses: current.courses.map((course, courseIndex) =>
        courseIndex === index ? { ...course, [field]: value } : course,
      ),
    }));
  }

  function updateCourseMetric(index, metric, field, value) {
    setForm((current) => ({
      ...current,
      courses: current.courses.map((course, courseIndex) =>
        courseIndex === index
          ? {
              ...course,
              [metric]: {
                ...course[metric],
                [field]: Math.max(0, Number(value) || 0),
              },
            }
          : course,
      ),
    }));
  }

  function removeCourse(index) {
    setForm((current) => ({
      ...current,
      courses: current.courses.filter((_, courseIndex) => courseIndex !== index),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!form.name.trim() || !form.officialEmail.trim()) {
      setError("Name and official email are required.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        officialEmail: form.officialEmail.trim(),
      });
      setEditing(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <section className="dashboard-card student-profile">
        <div className="profile-form__heading">
          <div>
            <span className="dashboard-eyebrow">Set up your profile</span>
            <h2>Tell us about yourself</h2>
            <p>Enter your details once. They will be restored whenever you log in with this email.</p>
          </div>
        </div>
        <form className="profile-form" onSubmit={handleSubmit}>
          {error && <p className="profile-form__error">{error}</p>}
          <div className="profile-form__grid">
            <label><span>Full name *</span><input value={form.name} onChange={(event) => updateField("name", event.target.value)} autoComplete="name" /></label>
            <label><span>Official email *</span><input type="email" value={form.officialEmail} onChange={(event) => updateField("officialEmail", event.target.value)} autoComplete="email" /></label>
            <label><span>Application number</span><input value={form.applicationNumber} onChange={(event) => updateField("applicationNumber", event.target.value)} /></label>
            <label><span>SRN number</span><input value={form.srnNumber} onChange={(event) => updateField("srnNumber", event.target.value)} /></label>
            <label><span>School</span><input value={form.school} onChange={(event) => updateField("school", event.target.value)} /></label>
            <label><span>Program</span><input value={form.program} onChange={(event) => updateField("program", event.target.value)} /></label>
            <label><span>Semester</span><input value={form.semester} onChange={(event) => updateField("semester", event.target.value)} /></label>
            <label><span>Academic status</span><input value={form.status} onChange={(event) => updateField("status", event.target.value)} /></label>
            <label><span>Date of admission</span><input type="date" value={form.dateOfAdmission} onChange={(event) => updateField("dateOfAdmission", event.target.value)} /></label>
            <label><span>Date of birth</span><input type="date" value={form.dateOfBirth} onChange={(event) => updateField("dateOfBirth", event.target.value)} /></label>
            <label><span>Mobile number</span><input type="tel" value={form.mobileNumber} onChange={(event) => updateField("mobileNumber", event.target.value)} autoComplete="tel" /></label>
            <label><span>Street address</span><input value={form.address.street} onChange={(event) => updateAddress("street", event.target.value)} autoComplete="street-address" /></label>
            <label><span>City</span><input value={form.address.city} onChange={(event) => updateAddress("city", event.target.value)} autoComplete="address-level2" /></label>
            <label><span>State</span><input value={form.address.state} onChange={(event) => updateAddress("state", event.target.value)} autoComplete="address-level1" /></label>
            <label><span>PIN code</span><input value={form.address.pin} onChange={(event) => updateAddress("pin", event.target.value)} autoComplete="postal-code" /></label>
            <label><span>Country</span><input value={form.address.country} onChange={(event) => updateAddress("country", event.target.value)} autoComplete="country-name" /></label>
            <label><span>Mentor name</span><input value={form.mentor.name} onChange={(event) => updateMentor("name", event.target.value)} /></label>
            <label><span>Mentor email</span><input type="email" value={form.mentor.email} onChange={(event) => updateMentor("email", event.target.value)} /></label>
            <label><span>Mentor mobile number</span><input type="tel" value={form.mentor.mobile} onChange={(event) => updateMentor("mobile", event.target.value)} /></label>
            <label><span>Mentor employee ID</span><input value={form.mentor.employeeId} onChange={(event) => updateMentor("employeeId", event.target.value)} /></label>
            <label><span>Mentor designation</span><input value={form.mentor.designation} onChange={(event) => updateMentor("designation", event.target.value)} /></label>
            <label><span>Mentor department</span><input value={form.mentor.department} onChange={(event) => updateMentor("department", event.target.value)} /></label>
            <label><span>Faculty name</span><input value={form.faculty.name} onChange={(event) => updateFaculty("name", event.target.value)} /></label>
            <label><span>Faculty email</span><input type="email" value={form.faculty.email} onChange={(event) => updateFaculty("email", event.target.value)} /></label>
            <label><span>Faculty mobile number</span><input type="tel" value={form.faculty.mobile} onChange={(event) => updateFaculty("mobile", event.target.value)} /></label>
            <label><span>Faculty employee ID</span><input value={form.faculty.employeeId} onChange={(event) => updateFaculty("employeeId", event.target.value)} /></label>
            <label><span>Faculty designation</span><input value={form.faculty.designation} onChange={(event) => updateFaculty("designation", event.target.value)} /></label>
            <label><span>Faculty department</span><input value={form.faculty.department} onChange={(event) => updateFaculty("department", event.target.value)} /></label>
            <label><span>Attendance percentage</span><input type="number" min="0" max="100" value={form.attendance.percentage} onChange={(event) => updateAttendance("percentage", Math.min(100, Math.max(0, Number(event.target.value) || 0)))} /></label>
            <label><span>Attendance status</span><input value={form.attendance.status} onChange={(event) => updateAttendance("status", event.target.value)} /></label>
          </div>
          <div className="profile-form__courses">
            <div className="profile-form__courses-heading">
              <span>Courses and progress</span>
              <button type="button" onClick={addCourse}>Add course</button>
            </div>
            {form.courses.map((course, index) => (
              <div className="profile-form__course" key={index}>
                <label><span>Course name</span><input value={course.name} onChange={(event) => updateCourse(index, "name", event.target.value)} /></label>
                {["topics", "tests", "assignments"].map((metric) => (
                  <div className="profile-form__course-metric" key={metric}>
                    <span>{metric}</span>
                    <label><span>Completed</span><input type="number" min="0" value={course[metric].completed} onChange={(event) => updateCourseMetric(index, metric, "completed", event.target.value)} /></label>
                    <label><span>Total</span><input type="number" min="0" value={course[metric].total} onChange={(event) => updateCourseMetric(index, metric, "total", event.target.value)} /></label>
                  </div>
                ))}
                <button type="button" className="profile-form__secondary" onClick={() => removeCourse(index)}>Remove course</button>
              </div>
            ))}
          </div>
          <div className="profile-form__actions">
            {profile && <button type="button" className="profile-form__secondary" onClick={() => setEditing(false)}>Cancel</button>}
            <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
          </div>
        </form>
      </section>
    );
  }

  const student = profile;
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
        <button type="button" className="student-profile__edit" onClick={() => setEditing(true)}>Edit profile</button>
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
        <Detail label="Mentor" value={student.mentor.name} />
        <Detail label="Mentor email" value={student.mentor.email} />
        <Detail label="Mentor mobile" value={student.mentor.mobile} />
        <Detail label="Mentor employee ID" value={student.mentor.employeeId} />
        <Detail label="Mentor designation" value={student.mentor.designation} />
        <Detail label="Mentor department" value={student.mentor.department} />
        <Detail label="Faculty" value={student.faculty.name} />
        <Detail label="Faculty email" value={student.faculty.email} />
        <Detail label="Faculty mobile" value={student.faculty.mobile} />
        <Detail label="Faculty employee ID" value={student.faculty.employeeId} />
        <Detail label="Faculty designation" value={student.faculty.designation} />
        <Detail label="Faculty department" value={student.faculty.department} />
        <Detail label="Attendance" value={`${student.attendance.percentage}%`} />
        <Detail label="Attendance status" value={student.attendance.status} />
      </dl>

      <div className="student-profile__school">
        <span>School</span>
        <strong>{student.school}</strong>
      </div>
    </section>
  );
}
