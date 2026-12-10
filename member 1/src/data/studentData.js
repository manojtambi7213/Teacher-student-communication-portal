export const studentData = {
  student: {
    name: "T M Manoj",
    applicationNumber: "UGCET2501985",
    srnNumber: "R25EH142",
    school: "School of Computer Science and Engineering - Group B",
    program: "B.Tech in Artificial Intelligence and Data Science (2025-2029)",
    semester: "BT-AIDS-2025-2029-Sem-3-C",
    dateOfAdmission: "2025-09-03",
    status: "Pursuing",
    dateOfBirth: "2007-06-20",
    officialEmail: "ugcet2501985@reva.edu.in",
    mobileNumber: "+91-6305248278",
    address: {
      street: "6-7-56 Shankarappa Street Railway Road",
      city: "Hindupur",
      pin: "515201",
      state: "Andhra Pradesh",
      country: "India",
    },
  },
  mentor: {
    name: "Vishwanath Hulipalled",
    mobile: "9448239726",
    email: "vishwanath.rh@reva.edu.in",
    employeeId: "REVA01031",
    designation: "Professor",
    department: "School of Computer Science and Engineering - Group B",
  },
  attendance: {
    percentage: 79,
    status: "Good",
  },
  courses: [
    "Discrete Mathematics and Graph Theory",
    "Data Structures",
    "Database Management Systems",
    "Portfolio Building",
    "Object Oriented Programming with Python",
    "Web and Mobile App Development",
    "Principles of Artificial Intelligence",
    "Ability Enhancement Course-1",
    "Introduction to Design Thinking",
    "Indian Constitution and Cyber Law",
  ],
  courseProgress: [
    { topics: { completed: 10, total: 12 }, tests: { completed: 3, total: 4 }, assignments: { completed: 4, total: 5 } },
    { topics: { completed: 8, total: 12 }, tests: { completed: 2, total: 4 }, assignments: { completed: 3, total: 5 } },
    { topics: { completed: 9, total: 12 }, tests: { completed: 3, total: 4 }, assignments: { completed: 4, total: 5 } },
    { topics: { completed: 11, total: 12 }, tests: { completed: 4, total: 4 }, assignments: { completed: 5, total: 5 } },
    { topics: { completed: 7, total: 12 }, tests: { completed: 2, total: 4 }, assignments: { completed: 2, total: 5 } },
    { topics: { completed: 10, total: 12 }, tests: { completed: 3, total: 4 }, assignments: { completed: 5, total: 5 } },
    { topics: { completed: 6, total: 12 }, tests: { completed: 2, total: 4 }, assignments: { completed: 2, total: 5 } },
    { topics: { completed: 12, total: 12 }, tests: { completed: 4, total: 4 }, assignments: { completed: 5, total: 5 } },
    { topics: { completed: 9, total: 12 }, tests: { completed: 3, total: 4 }, assignments: { completed: 3, total: 5 } },
    { topics: { completed: 5, total: 12 }, tests: { completed: 1, total: 4 }, assignments: { completed: 2, total: 5 } },
  ],
};

export default studentData;

export function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
