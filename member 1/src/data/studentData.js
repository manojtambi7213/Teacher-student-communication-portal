export const studentData = {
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
