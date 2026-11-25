import { UserRole } from "@/app/admin-dashboard/page"

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// rooms
export async function getRooms() {
  const response = await fetch(`${API_URL}/rooms`);

  if (!response.ok) {
    throw new Error("Failed to retrieve rooms");
  }

  return response.json();
}

// schedule
export async function getSchedule() {
    const response = await fetch(`${API_URL}/schedule`, {
        method: "GET",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Failed to retrieve schedule."
        );
    }

    return result;
}

// group leader: get active panel members
export async function getPanelMembers() {
  const response = await fetch(
    `${API_URL}/admin/accounts?role=PANEL_MEMBER`,
    {
      method: "GET",
      credentials: "include",
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Failed to retrieve panel members"
    );
  }

  return result;
}

// RBAC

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

// RESERVATIONS

// Create reservation
export async function createReservation(payload: {
    groupNumber: string;
    groupName: string;
    section: string;
    thesisTitle: string;
    roomId: string;
    defenseDate: string;
    startTime: string;
    endTime: string;
    panelMembers: string[];
}) {
    const response = await fetch(`${API_URL}/reservations`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Failed to submit reservation."
        );
    }

    return result;
}

// Update reservation
export async function updateReservation(
    reservationId: string,
    payload: {
        groupNumber: string;
        groupName: string;
        section: string;
        thesisTitle: string;
        roomId: string;
        defenseDate: string;
        startTime: string;
        endTime: string;
        panelMembers: string[];
    }
) {
    const response = await fetch(
        `${API_URL}/reservations/${encodeURIComponent(reservationId)}`,
        {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Failed to update reservation."
        );
    }

    return result;
}

// Delete reservation
export async function deleteReservation(reservationId: string) {
  const response = await fetch(
    `${API_URL}/reservations/${encodeURIComponent(reservationId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.message || "Failed to delete reservation."
    );
  }

  return result;
}

// group leader: get the current user's reservations
export async function getMyReservations() {
  const response = await fetch(`${API_URL}/reservations`, {
    method: "GET",
    credentials: "include",
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "Failed to retrieve your reservations.");
  }

  return result.reservations || [];
}

// group leader: accept or reject proposal
export async function respondToReschedule(
    reservationId: string,
    action: "ACCEPT" | "DECLINE"
) {
    const response = await fetch(
        `${API_URL}/reservations/${encodeURIComponent(reservationId)}/reschedule-response`,
        {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ action })
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Failed to respond to the reschedule proposal."
        );
    }

    return result;
}

// fetch stats admin
export interface AdminDashboardData {
  message: string;
  stats: {
    totalUsers: number;
    activeUsers: number;
    deactivatedUsers: number;
    groupLeaders: number;
    panelMembers: number;
    secretaries: number;
    admins: number;
  };
  accounts: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: UserRole;
    status: "Active" | "Deactivated";
    mustChangePassword: boolean;
    createdAt: string;
    lastActive: string;
  }[];
}

// admin: fetch acounts
export async function getAdminAccounts(): Promise<AdminDashboardData> {
    const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/accounts`,
        {
            method: "GET",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            cache: "no-store"
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Failed to retrieve admin dashboard data."
        );
    }

    return result;
}


// admin: get users
export async function getUsers() {
  const response = await fetch(`${API_URL}/users`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to retrieve user accounts");
  }

  return response.json();
}

// admin: update user role
export async function updateUserRole(userId: string, role: string) {
  const response = await fetch(`${API_URL}/users/${userId}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ role }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to update user role");
  }

  return result;
}

// admin: update room
export async function updateRoom(
    roomId: string,
    data: {
        "room-name": string;
        building: string;
        floor: string;
        description: string;
    }
) {
    const response = await fetch(`${API_URL}/rooms/${encodeURIComponent(roomId)}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Failed to update room.");
    }

    return result;
}

// secretary: get all reservations
export async function getReservations() {
  const response = await fetch(`${API_URL}/reservations`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to retrieve reservations");
  }

  return response.json();
}

// Secretary: get all reservations
export async function getAllReservations() {
    const response = await fetch(`${API_URL}/admin/reservations`, {
        credentials: "include",
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Failed to retrieve all reservations."
        );
    }

    return result;
}

// Secretary: review reservation
export async function reviewReservation(
    reservationId: string,
    data:
        | { action: "APPROVE"; feedback?: string }
        | { action: "REJECT"; feedback: string }
        | {
            action: "PROPOSE_RESCHEDULE";
            feedback: string;
            proposedDate: string;
            proposedStartTime: string;
            proposedEndTime: string;
            proposedRoomId: string;
        }
) {
    const response = await fetch(
        `${API_URL}/admin/reservations/${reservationId}/review`,
        {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Failed to process reservation review."
        );
    }

    return result;
}


// admin: create secretary or panel member account with temporary password
export async function createAccountByAdmin(data: {
  firstName: string;
  lastName: string;
  email: string;
  role: "SECRETARY" | "PANEL_MEMBER";
  tempPassword?: string;
}) {
  const response = await fetch(`${API_URL}/admin/accounts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to create account");
  }

  return result;
}

// admin: reset password for a user (generates new temporary password)
export async function resetUserPasswordByAdmin(userId: string) {
  const response = await fetch(`${API_URL}/admin/accounts/${userId}/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to reset password");
  }

  return result;
}

// admin: deactivate or activate an account
export async function setAccountStatusByAdmin(userId: string, status: "Active" | "Deactivated") {
  const response = await fetch(`${API_URL}/admin/accounts/${userId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ status }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to update account status");
  }

  return result;
}

// user / auth: change password (self-service or forced password change)
export async function changePassword(data: {
  currentPassword?: string;
  newPassword: string;
}) {
  const response = await fetch(`${API_URL}/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to change password");
  }

  return result;
}
