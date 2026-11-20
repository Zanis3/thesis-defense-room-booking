const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function getRooms() {
  const response = await fetch(`${API_URL}/rooms`);

  if (!response.ok) {
    throw new Error("Failed to retrieve rooms");
  }

  return response.json();
}

export async function getSchedule() {
  const response = await fetch(`${API_URL}/schedule`);

  if (!response.ok) {
    throw new Error("Failed to retrieve schedule");
  }

  return response.json();
}