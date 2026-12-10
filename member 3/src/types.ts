export type Assignment = {
  id: string;
  teacher_id: string;
  title: string;
  subject: string;
  description: string;
  due_date: string;
  status: "published" | "draft";
  created_at: string;
};

export type Announcement = {
  id: string;
  teacher_id: string;
  title: string;
  body: string;
  created_at: string;
};

export type Student = {
  id: string;
  teacher_id: string;
  name: string;
  email: string;
  grade: string;
  avatar_url: string | null;
  created_at: string;
};

export type Submission = {
  id: string;
  teacher_id: string;
  student_id: string;
  assignment_id: string;
  submitted_at: string;
  status: "submitted" | "graded" | "late";
  grade: string | null;
  feedback: string | null;
};

export type Message = {
  id: string;
  teacher_id: string;
  student_id: string;
  sender_role: "teacher" | "student";
  body: string;
  created_at: string;
  read_at: string | null;
};

export type PortalData = {
  assignments: Assignment[];
  announcements: Announcement[];
  students: Student[];
  submissions: Submission[];
  messages: Message[];
};

export type AssignmentInput = Pick<
  Assignment,
  "title" | "subject" | "description" | "due_date" | "status"
>;
