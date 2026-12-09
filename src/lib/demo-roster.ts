export const demoManagerEmail = "manager@crystalpeople.example";
export const demoEmployeeEmail = "cp-001@crystalpeople.example";

export const demoDepartments = {
  operations: "Operations & Supply Chain",
  engineering: "Engineering & Technical",
  finance: "Finance & Accounts",
  technology: "Information Technology",
  administration: "Administration",
  sales: "Sales & Business Development",
  procurement: "Purchase & Procurement",
} as const;

export const demoRoster = [
  ["CP-001", "Aarav Sharma", demoDepartments.operations, "Operations Executive", "aarav-sharma"],
  ["CP-002", "Priya Patel", demoDepartments.operations, "Inventory In-Charge", "priya-patel"],
  ["CP-003", "Rohit Verma", demoDepartments.operations, "Fleet Operations Executive", "rohit-verma"],
  ["CP-004", "Sneha Desai", demoDepartments.operations, "Control Tower Executive", "sneha-desai"],
  ["CP-005", "Arjun Mehta", demoDepartments.operations, "Traffic Coordinator", "arjun-mehta"],
  ["CP-006", "Imran Khan", demoDepartments.operations, "Warehouse Executive", "imran-khan"],
  ["CP-007", "Ananya Roy", demoDepartments.engineering, "Project Engineer", "ananya-roy"],
  ["CP-008", "Vikram Singh", demoDepartments.engineering, "Refrigeration Technician", "vikram-singh"],
  ["CP-009", "Karan Shah", demoDepartments.engineering, "Maintenance Engineer", "karan-shah"],
  ["CP-010", "Neha Gupta", demoDepartments.finance, "Accounts Executive", "neha-gupta"],
  ["CP-011", "Riya Agarwal", demoDepartments.finance, "Billing Executive", "riya-agarwal"],
  ["CP-012", "Aditya Joshi", demoDepartments.finance, "Collection Executive", "aditya-joshi"],
  ["CP-013", "Rahul Das", demoDepartments.technology, "Software Developer", "rahul-das"],
  ["CP-014", "Ayesha Shaikh", demoDepartments.technology, "IT Support Executive", "ayesha-shaikh"],
  ["CP-015", "Pooja Mishra", demoDepartments.administration, "Admin Executive", "pooja-mishra"],
  ["CP-016", "Saurav Banerjee", demoDepartments.administration, "Process Coordinator", "saurav-banerjee"],
  ["CP-017", "Nisha Iyer", demoDepartments.sales, "Sales Coordinator", "nisha-iyer"],
  ["CP-018", "Aman Chatterjee", demoDepartments.sales, "Sales Executive", "aman-chatterjee"],
  ["CP-019", "Kavya Nair", demoDepartments.procurement, "Purchase Executive", "kavya-nair"],
  ["CP-020", "Rohan Kulkarni", demoDepartments.procurement, "Procurement Coordinator", "rohan-kulkarni"],
] as const;

export const demoManager = {
  full_name: "Rajesh Malhotra",
  designation: "Operations Manager",
  department: demoDepartments.operations,
  avatar_key: "rajesh-malhotra",
} as const;

export type DemoEmployeeCode = (typeof demoRoster)[number][0];

const employeePortraits = new Map<string, string>(demoRoster.map(([code, , , , avatar]) => [code, avatar]));

export function getEmployeeAvatar(code?: string) {
  return code ? employeePortraits.get(code) : undefined;
}
