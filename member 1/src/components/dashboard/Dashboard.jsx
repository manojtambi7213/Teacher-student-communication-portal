import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { studentData } from "../../data/studentData";
import { Logo } from "../Logo";
import AttendanceCard from "./AttendanceCard";
import CourseList from "./CourseList";
import CourseProgressTracker from "./CourseProgressTracker";
import MentorCard from "./MentorCard";
import StudentProfile from "./StudentProfile";
import SupportSystem from "./SupportSystem";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { student } = studentData;

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="student-dashboard">
      <header className="student-dashboard__header">
        <div className="student-dashboard__header-inner">
          <Logo />
          <div className="student-dashboard__header-actions">
            <span className="student-dashboard__semester">{student.semester}</span>
            {user && (
              <button type="button" onClick={handleSignOut}>
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="student-dashboard__main">
        <section className="student-dashboard__welcome">
          <div>
            <span>Student dashboard</span>
            <h1>Welcome back, {student.name}</h1>
            <p>Here is a clear overview of your academic profile and semester.</p>
          </div>
          <div className="student-dashboard__welcome-badge">
            <small>Academic status</small>
            <strong>{student.status}</strong>
          </div>
        </section>

        <div className="student-dashboard__grid">
          <StudentProfile />
          <div className="student-dashboard__side">
            <AttendanceCard />
            <MentorCard />
          </div>
        </div>

        <CourseList />
        <CourseProgressTracker />
        <SupportSystem />
      </main>

      <footer className="student-dashboard__footer">
        <span>Edulink Student Portal</span>
        <span>Academic year 2025–2029</span>
      </footer>
    </div>
  );
}
