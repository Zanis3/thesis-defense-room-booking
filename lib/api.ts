const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// rooms
export async function getRooms() {
  const response = await fetch(`${API_URL}/rooms`);

  if (!response.ok) {
    throw new Error("Failed to retrieve rooms");
  }

  return response.json();
}

// schedule - wala pa to
export async function getSchedule() {
  const response = await fetch(`${API_URL}/schedule`);

  if (!response.ok) {
    throw new Error("Failed to retrieve schedule");
  }

  return response.json();
}

// register
export async function registerAccount(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}) {
    const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Registration failed.");
    }

    return result;
}

// login
export async function loginAccount(data: {
  email: string;
  password: string;
}) {
  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Login failed.");
  }

  return result;
}

// session
export async function getCurrentAccount() {
  const response = await fetch(`${API_URL}/me`, {
    method: "GET",
    credentials: "include",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Session verification failed.");
  }

  return result;
}

// logout
export async function logoutAccount() {
  const response = await fetch(`${API_URL}/logout`, {
    method: "POST",
    credentials: "include",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Logout failed.");
  }

  return result;
}
