import { base44 } from "@/api/base44Client";

const SESSION_KEY = 'shatouflow_session';

export async function fetchUsers(employeeId) {
  try {
    let id = employeeId;
    if (!id) {
      const stored = localStorage.getItem(SESSION_KEY);
      const session = stored ? JSON.parse(stored) : {};
      id = session.employee_id;
    }
    const res = await base44.functions.invoke("employeeAuth", { action: "listEmployees", employee_id: id });
    return res.data?.employees || [];
  } catch (e) {
    console.error("Failed to fetch users:", e);
    return [];
  }
}