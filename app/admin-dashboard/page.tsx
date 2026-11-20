"use client";

import { useState, useEffect, useMemo, type SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import {
	Search,
	Shield,
	Users,
	DoorOpen,
	Settings,
	Activity,
	CheckCircle2,
	AlertTriangle,
	Plus,
	Edit3,
	Trash2,
	Lock,
	RefreshCw,
	LogOut,
	X,
	Menu,
	ChevronRight,
	Eye,
	Building2,
	Sparkles,
	SlidersHorizontal,
	Calendar,
	Clock,
	ShieldAlert,
	ShieldCheck,
	Key,
	KeyRound,
	FileText,
	Check,
	UserCheck,
	UserX,
	UserPlus,
	Copy,
	AlertCircle,
	Laptop,
	Archive,
	LockKeyhole,
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import {
	getCurrentAccount,
	logoutAccount,
	getRooms,
	getUsers,
	updateUserRole,
	createRoom as apiCreateRoom,
	updateRoom as apiUpdateRoom,
	createAccountByAdmin,
	resetUserPasswordByAdmin,
	setAccountStatusByAdmin,
	changePassword as apiChangePassword,
} from "@/lib/api";

export type UserRole = "GROUP_LEADER" | "SECRETARY" | "PANEL_MEMBER" | "ADMIN";

export interface UserAccount {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	role: UserRole;
	status: "Active" | "Deactivated";
	mustChangePassword?: boolean;
	tempPassword?: string;
	createdAt: string;
	lastActive: string;
}

export interface RoomRecord {
	id: string;
	name: string;
	building: string;
	floor: string;
	capacity: number;
	equipment: string[];
	status: "Active" | "Maintenance" | "Inactive";
	linkedReservations: number;
	createdAt?: string;
}

export interface AuditLogItem {
	id: string;
	timestamp: string;
	adminName: string;
	action: string;
	target: string;
	details: string;
	severity: "info" | "warning" | "success";
}

function generateSecureTempPassword(): string {
	const prefixes = ["Umak", "Defense", "Portal", "Secure", "Academic"];
	const specials = ["!", "@", "#", "$", "%", "&", "*"];
	const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
	const randomSpecial = specials[Math.floor(Math.random() * specials.length)];
	const randomDigits = Math.floor(1000 + Math.random() * 9000);
	const randomSuffix = Math.random().toString(36).substring(2, 5).toUpperCase();
	return `${randomPrefix}${randomSpecial}${randomDigits}${randomSuffix}`;
}

const defaultUserAccounts: UserAccount[] = [
	{
		id: "USR-101",
		firstName: "System",
		lastName: "Administrator",
		email: "admin@umak.edu.ph",
		role: "ADMIN",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Oct 15, 2026",
		lastActive: "Active now",
	},
	{
		id: "USR-102",
		firstName: "Sarah",
		lastName: "Jenkins",
		email: "secretary@umak.edu.ph",
		role: "SECRETARY",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Oct 20, 2026",
		lastActive: "Today, 10:15 AM",
	},
	{
		id: "USR-103",
		firstName: "Prof. Daniel",
		lastName: "Reyes",
		email: "dreyes@umak.edu.ph",
		role: "PANEL_MEMBER",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Oct 22, 2026",
		lastActive: "Yesterday",
	},
	{
		id: "USR-104",
		firstName: "Dr. Maria",
		lastName: "Santos",
		email: "msantos@umak.edu.ph",
		role: "PANEL_MEMBER",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Oct 22, 2026",
		lastActive: "Nov 18, 2026",
	},
	{
		id: "USR-105",
		firstName: "Dr. Elaine",
		lastName: "Cruz",
		email: "ecruz@umak.edu.ph",
		role: "PANEL_MEMBER",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Oct 24, 2026",
		lastActive: "Nov 15, 2026",
	},
	{
		id: "USR-106",
		firstName: "Prof. James",
		lastName: "Lim",
		email: "jlim@umak.edu.ph",
		role: "PANEL_MEMBER",
		status: "Active",
		mustChangePassword: true,
		tempPassword: "Portal@2026!7x",
		createdAt: "Nov 19, 2026",
		lastActive: "Never logged in",
	},
	{
		id: "USR-107",
		firstName: "John Patrick",
		lastName: "Santos",
		email: "jpsantos@umak.edu.ph",
		role: "GROUP_LEADER",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Nov 01, 2026",
		lastActive: "Nov 20, 2026",
	},
	{
		id: "USR-108",
		firstName: "Marcus Daniel",
		lastName: "Bautista",
		email: "mdbautista@umak.edu.ph",
		role: "GROUP_LEADER",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Nov 03, 2026",
		lastActive: "Nov 19, 2026",
	},
	{
		id: "USR-109",
		firstName: "Sofia Beatrice",
		lastName: "Lim",
		email: "sblim@umak.edu.ph",
		role: "GROUP_LEADER",
		status: "Active",
		mustChangePassword: false,
		createdAt: "Nov 05, 2026",
		lastActive: "Nov 18, 2026",
	},
];

const defaultRoomRecords: RoomRecord[] = [
	{
		id: "ROOM-101",
		name: "Thesis Room A",
		building: "Administration Building",
		floor: "3rd Floor, Room 304",
		capacity: 20,
		equipment: ["Interactive Smart Screen", "Dual HDMI Hub", "Conference Speakerphone", "Air Conditioning"],
		status: "Active",
		linkedReservations: 4,
		createdAt: "Oct 01, 2026",
	},
	{
		id: "ROOM-102",
		name: "Thesis Room B",
		building: "Engineering Building",
		floor: "4th Floor, Room 412",
		capacity: 18,
		equipment: ["Overhead Projector", "Display Podium", "Wireless Mic System", "Air Conditioning"],
		status: "Active",
		linkedReservations: 3,
		createdAt: "Oct 01, 2026",
	},
	{
		id: "ROOM-103",
		name: "Conference Room C",
		building: "Science & Technology Hall",
		floor: "2nd Floor, Room 208",
		capacity: 15,
		equipment: ["4K Projector", "HDMI & USB-C Display", "Hi-Fi Audio & Lapel Mics", "Air Conditioning"],
		status: "Active",
		linkedReservations: 5,
		createdAt: "Oct 01, 2026",
	},
	{
		id: "ROOM-104",
		name: "Seminar Hall 1",
		building: "Main Academic Building",
		floor: "1st Floor, Room 102",
		capacity: 50,
		equipment: ["Motorized Screen", "Dual Projectors", "Sound System", "Stage Lighting", "Air Conditioning"],
		status: "Maintenance",
		linkedReservations: 0,
		createdAt: "Oct 10, 2026",
	},
];

const defaultAuditLogs: AuditLogItem[] = [
	{
		id: "AUD-001",
		timestamp: "Today, 10:45 AM",
		adminName: "System Administrator",
		action: "Role Assigned",
		target: "Dr. Elaine Cruz (ecruz@umak.edu.ph)",
		details: "Assigned privileged role PANEL_MEMBER through administrative verification.",
		severity: "success",
	},
	{
		id: "AUD-002",
		timestamp: "Yesterday, 3:20 PM",
		adminName: "System Administrator",
		action: "Room Status Changed",
		target: "Seminar Hall 1",
		details: "Room set to Maintenance mode for projector bulb replacement. Historical bookings unaffected.",
		severity: "warning",
	},
	{
		id: "AUD-003",
		timestamp: "Nov 19, 2026",
		adminName: "System Administrator",
		action: "Account Provisioned",
		target: "Prof. James Lim (jlim@umak.edu.ph)",
		details: "Provisioned PANEL_MEMBER account with temporary password. Flagged mustChangePassword = true.",
		severity: "success",
	},
	{
		id: "AUD-004",
		timestamp: "Nov 15, 2026",
		adminName: "System Administrator",
		action: "Role Verified",
		target: "Sarah Jenkins (secretary@umak.edu.ph)",
		details: "Verified SECRETARY credentials and active department authorization.",
		severity: "info",
	},
];

const standardAmenities = [
	"Interactive Smart Screen",
	"4K Projector",
	"Dual HDMI Hub",
	"USB-C Display",
	"Wireless Mic System",
	"Conference Speakerphone",
	"Air Conditioning",
	"Campus Wi-Fi 6",
	"Motorized Screen",
	"Stage Lighting",
];

export default function AdminDashboardPage() {
	const router = useRouter();

	// Auth state
	const [account, setAccount] = useState<any>(null);
	const [checkingAuth, setCheckingAuth] = useState(true);

	// Navigation & Tabs
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const [activeTab, setActiveTab] = useState<"overview" | "users" | "rooms" | "audit">("overview");

	// Core State
	const [users, setUsers] = useState<UserAccount[]>(defaultUserAccounts);
	const [rooms, setRooms] = useState<RoomRecord[]>(defaultRoomRecords);
	const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(defaultAuditLogs);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [lastUpdated, setLastUpdated] = useState<string>("Just now");

	// User Search & Filters
	const [userSearchQuery, setUserSearchQuery] = useState("");
	const [userRoleFilter, setUserRoleFilter] = useState<string>("all");
	const [userStatusFilter, setUserStatusFilter] = useState<string>("all");

	// Room Search & Filters
	const [roomSearchQuery, setRoomSearchQuery] = useState("");
	const [roomStatusFilter, setRoomStatusFilter] = useState<string>("all");

	// Modal States: User Role Assignment (ADM-04)
	const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
	const [selectedNewRole, setSelectedNewRole] = useState<UserRole>("GROUP_LEADER");

	// Modal States: Create Account (ADM-10, ADM-11)
	const [isCreateAccountOpen, setIsCreateAccountOpen] = useState(false);
	const [createFirstName, setCreateFirstName] = useState("");
	const [createLastName, setCreateLastName] = useState("");
	const [createEmail, setCreateEmail] = useState("");
	const [createRole, setCreateRole] = useState<"SECRETARY" | "PANEL_MEMBER">("PANEL_MEMBER");
	const [createTempPassword, setCreateTempPassword] = useState(generateSecureTempPassword());
	const [createErrors, setCreateErrors] = useState<{ [key: string]: string }>({});

	// Modal States: Generated Credentials Distribution Card (ADM-11, ADM-12)
	const [credentialsModalData, setCredentialsModalData] = useState<{
		title: string;
		name: string;
		email: string;
		role: string;
		tempPassword: string;
		isNewAccount: boolean;
	} | null>(null);

	// Modal States: Change My Password (ADM-14)
	const [isChangeMyPasswordOpen, setIsChangeMyPasswordOpen] = useState(false);
	const [currentPasswordInput, setCurrentPasswordInput] = useState("");
	const [newPasswordInput, setNewPasswordInput] = useState("");
	const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
	const [changePasswordError, setChangePasswordError] = useState("");
	const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

	// Modal States: Room Add / Edit (ADM-06)
	const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
	const [roomModalMode, setRoomModalMode] = useState<"create" | "edit">("create");
	const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
	const [roomFormName, setRoomFormName] = useState("");
	const [roomFormBuilding, setRoomFormBuilding] = useState("");
	const [roomFormFloor, setRoomFormFloor] = useState("");
	const [roomFormCapacity, setRoomFormCapacity] = useState<number>(20);
	const [roomFormStatus, setRoomFormStatus] = useState<"Active" | "Maintenance" | "Inactive">("Active");
	const [roomFormEquipment, setRoomFormEquipment] = useState<string[]>([]);
	const [roomFormErrors, setRoomFormErrors] = useState<{ [key: string]: string }>({});

	// 1. Authenticate & verify ADMIN role (ADM-01 & ADM-02)
	useEffect(() => {
		async function checkAdminAuth() {
			try {
				const result = await getCurrentAccount();
				const currentAccount = result.account;
				setAccount(currentAccount);

				// Restrict to ADMIN role only
				if (currentAccount.role !== "ADMIN") {
					if (currentAccount.role === "PANEL_MEMBER") {
						router.replace("/panel-dashboard");
					} else if (currentAccount.role === "SECRETARY") {
						router.replace("/secretary-dashboard");
					} else {
						router.replace("/user-dashboard");
					}
					return;
				}
			} catch (error) {
				router.replace("/");
			} finally {
				setCheckingAuth(false);
			}
		}

		checkAdminAuth();
	}, [router]);

	// 2. Load Rooms & Users
	async function loadAllSystemRecords(showToast = false) {
		setIsRefreshing(true);
		try {
			try {
				const roomData = await getRooms();
				if (roomData && Array.isArray(roomData.rooms) && roomData.rooms.length > 0) {
					const mappedRooms: RoomRecord[] = roomData.rooms.map((r: any, idx: number) => ({
						id: r.id || `ROOM-${100 + idx}`,
						name: r.name || r.roomName || `Room ${idx + 1}`,
						building: r.building || "Campus Academic Hall",
						floor: r.floor || "Level 2",
						capacity: Number(r.capacity) || 20,
						equipment: Array.isArray(r.equipment) ? r.equipment : ["Projector", "Display", "Air Conditioning"],
						status: r.status || "Active",
						linkedReservations: Number(r.linkedReservations) || 0,
						createdAt: r.createdAt || "Oct 01, 2026",
					}));
					setRooms(mappedRooms);
				}
			} catch {
				console.log("Using local room state.");
			}

			try {
				const userData = await getUsers();
				if (userData && Array.isArray(userData.users) && userData.users.length > 0) {
					setUsers(userData.users);
				}
			} catch {
				console.log("Using local users state.");
			}

			const now = new Date();
			setLastUpdated(
				now.toLocaleTimeString("en-US", {
					hour: "numeric",
					minute: "2-digit",
					hour12: true,
				})
			);

			if (showToast) {
				Swal.fire({
					toast: true,
					position: "top-end",
					icon: "success",
					title: "System records refreshed",
					showConfirmButton: false,
					timer: 2000,
				});
			}
		} finally {
			setIsRefreshing(false);
		}
	}

	useEffect(() => {
		loadAllSystemRecords(false);
	}, []);

	// Handle escape key
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				if (editingUser) setEditingUser(null);
				if (isCreateAccountOpen) setIsCreateAccountOpen(false);
				if (credentialsModalData) setCredentialsModalData(null);
				if (isChangeMyPasswordOpen) setIsChangeMyPasswordOpen(false);
				if (isRoomModalOpen) closeRoomModal();
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [editingUser, isCreateAccountOpen, credentialsModalData, isChangeMyPasswordOpen, isRoomModalOpen]);

	// Logout
	async function handleLogout() {
		const confirm = await Swal.fire({
			title: "Sign Out?",
			text: "Are you sure you want to exit the Administrator Console?",
			icon: "question",
			showCancelButton: true,
			confirmButtonColor: "#4338ca",
			cancelButtonColor: "#71717a",
			confirmButtonText: "Yes, Sign out",
			cancelButtonText: "Cancel",
		});

		if (confirm.isConfirmed) {
			try {
				await logoutAccount();
				router.replace("/");
			} catch {
				router.replace("/");
			}
		}
	}

	// ==========================================
	// ADM-10 & ADM-11: CREATE ACCOUNT WORKFLOW
	// ==========================================
	function openCreateAccountModal() {
		setCreateFirstName("");
		setCreateLastName("");
		setCreateEmail("");
		setCreateRole("PANEL_MEMBER");
		setCreateTempPassword(generateSecureTempPassword());
		setCreateErrors({});
		setIsCreateAccountOpen(true);
	}

	function validateCreateAccount() {
		const errors: { [key: string]: string } = {};
		if (!createFirstName.trim()) errors.firstName = "First name is required";
		if (!createLastName.trim()) errors.lastName = "Last name is required";
		if (!createEmail.trim()) {
			errors.email = "Email address is required";
		} else if (!createEmail.endsWith("@umak.edu.ph")) {
			errors.email = "Email must end with @umak.edu.ph";
		} else if (users.some((u) => u.email.toLowerCase() === createEmail.trim().toLowerCase())) {
			errors.email = "An account with this email already exists";
		}
		if (!createTempPassword.trim()) {
			errors.tempPassword = "A temporary password is required";
		}
		setCreateErrors(errors);
		return Object.keys(errors).length === 0;
	}

	async function handleCreateAccountSubmit(e: SyntheticEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!validateCreateAccount()) return;

		const newId = `USR-${Math.floor(110 + Math.random() * 890)}`;
		const accountPayload = {
			firstName: createFirstName.trim(),
			lastName: createLastName.trim(),
			email: createEmail.trim().toLowerCase(),
			role: createRole,
			tempPassword: createTempPassword,
		};

		try {
			await createAccountByAdmin(accountPayload);
		} catch {
			console.log("Mocked account creation in local state.");
		}

		const newAccount: UserAccount = {
			id: newId,
			firstName: accountPayload.firstName,
			lastName: accountPayload.lastName,
			email: accountPayload.email,
			role: accountPayload.role,
			status: "Active",
			mustChangePassword: true,
			tempPassword: accountPayload.tempPassword,
			createdAt: "Just now",
			lastActive: "Never logged in",
		};

		setUsers((prev) => [newAccount, ...prev]);

		// Add audit item
		const newAudit: AuditLogItem = {
			id: `AUD-${Date.now().toString().slice(-4)}`,
			timestamp: "Just now",
			adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
			action: "Account Provisioned",
			target: `${newAccount.firstName} ${newAccount.lastName} (${newAccount.email})`,
			details: `Created ${newAccount.role} account with temporary password. Flagged mustChangePassword = true.`,
			severity: "success",
		};
		setAuditLogs((prev) => [newAudit, ...prev]);

		setIsCreateAccountOpen(false);

		// Show Credentials Distribution Modal for admin to copy credentials
		setCredentialsModalData({
			title: "Account Created Successfully",
			name: `${newAccount.firstName} ${newAccount.lastName}`,
			email: newAccount.email,
			role: newAccount.role,
			tempPassword: accountPayload.tempPassword,
			isNewAccount: true,
		});
	}

	// ==========================================
	// ADM-12: RESET PASSWORD WORKFLOW
	// ==========================================
	async function handleResetPassword(user: UserAccount) {
		const confirm = await Swal.fire({
			title: "Reset User Password?",
			html: `
				<div class="text-left space-y-2 text-sm text-zinc-600">
					<p>Generate a new temporary password for <b>${user.firstName} ${user.lastName}</b> (${user.email})?</p>
					<p class="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
						<b>Policy:</b> Their current password will be invalidated immediately. They will be flagged with <code>mustChangePassword = true</code> and forced to set a new password upon their next login.
					</p>
				</div>
			`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonText: "Yes, Generate Temporary Password",
			cancelButtonText: "Cancel",
			confirmButtonColor: "#4338ca",
		});

		if (!confirm.isConfirmed) return;

		const newTempPassword = generateSecureTempPassword();

		try {
			await resetUserPasswordByAdmin(user.id);
		} catch {
			console.log("Mocked reset password in local state.");
		}

		setUsers((prev) =>
			prev.map((u) =>
				u.id === user.id
					? {
							...u,
							mustChangePassword: true,
							tempPassword: newTempPassword,
					  }
					: u
			)
		);

		const newAudit: AuditLogItem = {
			id: `AUD-${Date.now().toString().slice(-4)}`,
			timestamp: "Just now",
			adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
			action: "Password Reset",
			target: `${user.firstName} ${user.lastName} (${user.email})`,
			details: `Generated new temporary credentials. Flagged mustChangePassword = true.`,
			severity: "warning",
		};
		setAuditLogs((prev) => [newAudit, ...prev]);

		// Show credentials distribution modal
		setCredentialsModalData({
			title: "Temporary Password Reset",
			name: `${user.firstName} ${user.lastName}`,
			email: user.email,
			role: user.role,
			tempPassword: newTempPassword,
			isNewAccount: false,
		});
	}

	// ==========================================
	// ADM-15: DEACTIVATE / ACTIVATE ACCOUNT
	// ==========================================
	async function handleToggleDeactivateAccount(user: UserAccount) {
		// Prevent deactivating own account or last remaining admin
		if (user.email === account?.email) {
			Swal.fire({
				icon: "error",
				title: "Action Restricted",
				text: "You cannot deactivate your own active administrator account.",
				confirmButtonColor: "#4338ca",
			});
			return;
		}

		if (user.role === "ADMIN" && user.status === "Active") {
			const activeAdmins = users.filter((u) => u.role === "ADMIN" && u.status === "Active").length;
			if (activeAdmins <= 1) {
				Swal.fire({
					icon: "error",
					title: "Action Restricted",
					text: "Cannot deactivate the only active Administrator account in the system.",
					confirmButtonColor: "#4338ca",
				});
				return;
			}
		}

		const nextStatus = user.status === "Active" ? "Deactivated" : "Active";

		const confirm = await Swal.fire({
			title: `${nextStatus === "Deactivated" ? "Deactivate" : "Reactivate"} Account?`,
			html: `
				<div class="text-left space-y-2 text-sm text-zinc-600">
					<p>Are you sure you want to <b>${nextStatus.toLowerCase()}</b> the account for <b>${user.firstName} ${user.lastName}</b> (${user.email})?</p>
					${
						nextStatus === "Deactivated"
							? `<p class="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
									<b>Security Notice (ADM-15):</b> The user will be blocked from logging in immediately. All historical defense bookings, assignments, and audit records will remain preserved.
							   </p>`
							: `<p class="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
									The user will be restored to active status and permitted to log in with their existing credentials.
							   </p>`
					}
				</div>
			`,
			icon: nextStatus === "Deactivated" ? "warning" : "question",
			showCancelButton: true,
			confirmButtonText: `Yes, ${nextStatus} Account`,
			cancelButtonText: "Cancel",
			confirmButtonColor: nextStatus === "Deactivated" ? "#dc2626" : "#16a34a",
		});

		if (!confirm.isConfirmed) return;

		try {
			await setAccountStatusByAdmin(user.id, nextStatus);
		} catch {
			console.log("Mocked account status update in local state.");
		}

		setUsers((prev) =>
			prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
		);

		const newAudit: AuditLogItem = {
			id: `AUD-${Date.now().toString().slice(-4)}`,
			timestamp: "Just now",
			adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
			action: `Account ${nextStatus}`,
			target: `${user.firstName} ${user.lastName} (${user.email})`,
			details: `Account status updated to ${nextStatus}. ${nextStatus === "Deactivated" ? "Logins suspended." : "Logins permitted."}`,
			severity: nextStatus === "Deactivated" ? "warning" : "success",
		};
		setAuditLogs((prev) => [newAudit, ...prev]);

		Swal.fire({
			toast: true,
			position: "top-end",
			icon: nextStatus === "Active" ? "success" : "info",
			title: `Account is now ${nextStatus}`,
			showConfirmButton: false,
			timer: 2500,
		});
	}

	// ==========================================
	// ADM-14: SELF-SERVICE CHANGE PASSWORD
	// ==========================================
	function openChangeMyPasswordModal() {
		setCurrentPasswordInput("");
		setNewPasswordInput("");
		setConfirmPasswordInput("");
		setChangePasswordError("");
		setIsChangeMyPasswordOpen(true);
	}

	async function handleChangeMyPasswordSubmit(e: SyntheticEvent<HTMLFormElement>) {
		e.preventDefault();
		setChangePasswordError("");

		if (!newPasswordInput || newPasswordInput.length < 8) {
			setChangePasswordError("New password must be at least 8 characters long.");
			return;
		}

		if (newPasswordInput !== confirmPasswordInput) {
			setChangePasswordError("New passwords do not match.");
			return;
		}

		try {
			setIsSubmittingPassword(true);
			await apiChangePassword({
				currentPassword: currentPasswordInput,
				newPassword: newPasswordInput,
			});

			setIsChangeMyPasswordOpen(false);

			Swal.fire({
				icon: "success",
				title: "Password Changed",
				text: "Your password has been updated securely.",
				confirmButtonColor: "#4338ca",
			});
		} catch (err) {
			setChangePasswordError(err instanceof Error ? err.message : "Failed to change password.");
		} finally {
			setIsSubmittingPassword(false);
		}
	}

	// Copy to clipboard helper
	function copyToClipboard(text: string, label: string) {
		navigator.clipboard.writeText(text);
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: `${label} copied to clipboard!`,
			showConfirmButton: false,
			timer: 2000,
		});
	}

	// ==========================================
	// ADM-04: ROLE ASSIGNMENT
	// ==========================================
	function openRoleModal(user: UserAccount) {
		setEditingUser(user);
		setSelectedNewRole(user.role);
	}

	async function handleSaveRoleChange(e: SyntheticEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!editingUser) return;

		// Prevent removing the last admin
		if (editingUser.role === "ADMIN" && selectedNewRole !== "ADMIN") {
			const adminCount = users.filter((u) => u.role === "ADMIN" && u.status === "Active").length;
			if (adminCount <= 1) {
				Swal.fire({
					icon: "error",
					title: "Action Restricted",
					text: "Cannot remove the only remaining active Administrator account in the system.",
					confirmButtonColor: "#4338ca",
				});
				return;
			}
		}

		try {
			try {
				await updateUserRole(editingUser.id, selectedNewRole);
			} catch {
				console.log("Backend updateUserRole call mocked in local state.");
			}

			setUsers((prev) =>
				prev.map((u) => (u.id === editingUser.id ? { ...u, role: selectedNewRole } : u))
			);

			const newAuditItem: AuditLogItem = {
				id: `AUD-${Date.now().toString().slice(-4)}`,
				timestamp: "Just now",
				adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
				action: "Role Assigned",
				target: `${editingUser.firstName} ${editingUser.lastName} (${editingUser.email})`,
				details: `Role updated from ${editingUser.role} to ${selectedNewRole} via Administrator Console.`,
				severity: selectedNewRole === "ADMIN" || selectedNewRole === "SECRETARY" ? "warning" : "info",
			};
			setAuditLogs((prev) => [newAuditItem, ...prev]);

			setEditingUser(null);

			Swal.fire({
				icon: "success",
				title: "User Role Updated",
				html: `
					<p class="text-sm text-zinc-600">Successfully updated role for <b>${editingUser.firstName} ${editingUser.lastName}</b> to <span class="font-bold text-indigo-600">${selectedNewRole}</span>.</p>
					<p class="text-xs text-zinc-400 mt-2">Permissions have taken effect immediately.</p>
				`,
				confirmButtonColor: "#4338ca",
			});
		} catch {
			Swal.fire({
				icon: "error",
				title: "Update Failed",
				text: "Could not update user role. Please try again.",
				confirmButtonColor: "#4338ca",
			});
		}
	}

	// ==========================================
	// ROOM MANAGEMENT (ADM-06, ADM-07, ADM-09)
	// ==========================================
	function openCreateRoomModal() {
		setRoomModalMode("create");
		setEditingRoomId(null);
		setRoomFormName("");
		setRoomFormBuilding("");
		setRoomFormFloor("");
		setRoomFormCapacity(20);
		setRoomFormStatus("Active");
		setRoomFormEquipment(["Interactive Smart Screen", "Air Conditioning", "Dual HDMI Hub"]);
		setRoomFormErrors({});
		setIsRoomModalOpen(true);
	}

	function openEditRoomModal(room: RoomRecord) {
		setRoomModalMode("edit");
		setEditingRoomId(room.id);
		setRoomFormName(room.name);
		setRoomFormBuilding(room.building);
		setRoomFormFloor(room.floor);
		setRoomFormCapacity(room.capacity);
		setRoomFormStatus(room.status);
		setRoomFormEquipment([...room.equipment]);
		setRoomFormErrors({});
		setIsRoomModalOpen(true);
	}

	function closeRoomModal() {
		setIsRoomModalOpen(false);
		setEditingRoomId(null);
		setRoomFormErrors({});
	}

	function toggleEquipmentAmenity(amenity: string) {
		setRoomFormEquipment((prev) =>
			prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
		);
	}

	function validateRoomForm() {
		const errors: { [key: string]: string } = {};
		if (!roomFormName.trim()) {
			errors.name = "Room name is required (e.g. Thesis Room C)";
		}
		if (!roomFormBuilding.trim()) {
			errors.building = "Building location is required";
		}
		if (!roomFormFloor.trim()) {
			errors.floor = "Floor / Room number is required";
		}
		if (!roomFormCapacity || roomFormCapacity < 5) {
			errors.capacity = "Capacity must be at least 5 attendees";
		}
		if (roomFormEquipment.length === 0) {
			errors.equipment = "Select at least one equipment amenity";
		}
		setRoomFormErrors(errors);
		return Object.keys(errors).length === 0;
	}

	async function handleRoomFormSubmit(e: SyntheticEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!validateRoomForm()) return;

		const payload = {
			name: roomFormName.trim(),
			building: roomFormBuilding.trim(),
			floor: roomFormFloor.trim(),
			capacity: Number(roomFormCapacity),
			equipment: roomFormEquipment,
			status: roomFormStatus,
		};

		if (roomModalMode === "create") {
			const newId = `ROOM-${Math.floor(100 + Math.random() * 900)}`;
			const newRoom: RoomRecord = {
				id: newId,
				...payload,
				linkedReservations: 0,
				createdAt: "Just now",
			};

			try {
				await apiCreateRoom(payload);
			} catch {
				console.log("Mocked room creation in local state.");
			}

			setRooms((prev) => [newRoom, ...prev]);

			setAuditLogs((prev) => [
				{
					id: `AUD-${Date.now().toString().slice(-4)}`,
					timestamp: "Just now",
					adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
					action: "Room Created",
					target: newRoom.name,
					details: `New room record provisioned: ${newRoom.name} (${newRoom.building}, capacity: ${newRoom.capacity}).`,
					severity: "success",
				},
				...prev,
			]);

			closeRoomModal();

			Swal.fire({
				icon: "success",
				title: "Room Created",
				text: `${newRoom.name} is now available in the reservation system.`,
				confirmButtonColor: "#4338ca",
			});
		} else if (roomModalMode === "edit" && editingRoomId) {
			try {
				await apiUpdateRoom(editingRoomId, payload);
			} catch {
				console.log("Mocked room update in local state.");
			}

			setRooms((prev) =>
				prev.map((r) => (r.id === editingRoomId ? { ...r, ...payload } : r))
			);

			setAuditLogs((prev) => [
				{
					id: `AUD-${Date.now().toString().slice(-4)}`,
					timestamp: "Just now",
					adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
					action: "Room Updated",
					target: payload.name,
					details: `Room specs updated: Capacity ${payload.capacity}, Status: ${payload.status}.`,
					severity: "info",
				},
				...prev,
			]);

			closeRoomModal();

			Swal.fire({
				icon: "success",
				title: "Room Updated",
				text: "Room specifications have been saved successfully.",
				confirmButtonColor: "#4338ca",
			});
		}
	}

	async function handleDeleteRoom(room: RoomRecord) {
		if (room.linkedReservations > 0) {
			Swal.fire({
				icon: "warning",
				title: "Room Cannot Be Deleted",
				html: `
					<div class="text-left space-y-2 text-sm text-zinc-600">
						<p><b>${room.name}</b> is linked to <b>${room.linkedReservations} historical or active reservation records</b>.</p>
						<p class="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
							<b>Data Integrity Rule (ADM-07):</b> Removing room records referenced by existing reservations violates data integrity. To prevent future bookings for this room while preserving past schedule history, set the status to <b>Maintenance</b> or <b>Inactive</b> instead.
						</p>
					</div>
				`,
				showCancelButton: true,
				confirmButtonText: "Set to Inactive instead",
				cancelButtonText: "Cancel",
				confirmButtonColor: "#4338ca",
			}).then((res) => {
				if (res.isConfirmed) {
					setRooms((prev) =>
						prev.map((r) => (r.id === room.id ? { ...r, status: "Inactive" } : r))
					);
					setAuditLogs((prev) => [
						{
							id: `AUD-${Date.now().toString().slice(-4)}`,
							timestamp: "Just now",
							adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
							action: "Room Deactivated",
							target: room.name,
							details: "Room safely set to Inactive to protect historical reservation records.",
							severity: "warning",
						},
						...prev,
					]);
				}
			});
			return;
		}

		const result = await Swal.fire({
			title: "Delete Room Record?",
			text: `Are you sure you want to delete ${room.name}? This action cannot be undone.`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#dc2626",
			cancelButtonColor: "#71717a",
			confirmButtonText: "Yes, Delete",
		});

		if (result.isConfirmed) {
			setRooms((prev) => prev.filter((r) => r.id !== room.id));
			setAuditLogs((prev) => [
				{
					id: `AUD-${Date.now().toString().slice(-4)}`,
					timestamp: "Just now",
					adminName: `${account?.firstName || "System"} ${account?.lastName || "Admin"}`.trim(),
					action: "Room Deleted",
					target: room.name,
					details: "Unreferenced room record removed from system database.",
					severity: "warning",
				},
				...prev,
			]);
		}
	}

	// ==========================================
	// FILTERED LISTS
	// ==========================================
	const filteredUsers = useMemo(() => {
		return users.filter((u) => {
			if (userRoleFilter !== "all" && u.role !== userRoleFilter) return false;
			if (userStatusFilter !== "all" && u.status !== userStatusFilter) return false;
			if (userSearchQuery.trim()) {
				const q = userSearchQuery.toLowerCase();
				const matchName = `${u.firstName} ${u.lastName}`.toLowerCase().includes(q);
				const matchEmail = u.email.toLowerCase().includes(q);
				const matchId = u.id.toLowerCase().includes(q);
				if (!matchName && !matchEmail && !matchId) return false;
			}
			return true;
		});
	}, [users, userRoleFilter, userStatusFilter, userSearchQuery]);

	const filteredRooms = useMemo(() => {
		return rooms.filter((r) => {
			if (roomStatusFilter !== "all" && r.status !== roomStatusFilter) return false;
			if (roomSearchQuery.trim()) {
				const q = roomSearchQuery.toLowerCase();
				const matchName = r.name.toLowerCase().includes(q);
				const matchBuilding = r.building.toLowerCase().includes(q);
				const matchFloor = r.floor.toLowerCase().includes(q);
				if (!matchName && !matchBuilding && !matchFloor) return false;
			}
			return true;
		});
	}, [rooms, roomStatusFilter, roomSearchQuery]);

	// Stats
	const totalUsersCount = users.length;
	const activeUsersCount = users.filter((u) => u.status === "Active").length;
	const deactivatedUsersCount = users.filter((u) => u.status === "Deactivated").length;
	const leadersCount = users.filter((u) => u.role === "GROUP_LEADER").length;
	const panelCount = users.filter((u) => u.role === "PANEL_MEMBER").length;
	const secretaryCount = users.filter((u) => u.role === "SECRETARY").length;
	const adminCount = users.filter((u) => u.role === "ADMIN").length;
	const activeRoomsCount = rooms.filter((r) => r.status === "Active").length;
	const totalReservationsTracked = rooms.reduce((acc, curr) => acc + curr.linkedReservations, 0);

	if (checkingAuth) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-[#0a0a0a]">
				<div className="flex flex-col items-center gap-3">
					<div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
					<p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
						Verifying administrator authorization...
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased dark:bg-[#0a0a0a] dark:text-zinc-100">
			<div className="flex min-h-screen">
				{/* Mobile Sidebar Backdrop */}
				{sidebarOpen && (
					<div
						role="presentation"
						aria-label="Close sidebar"
						onClick={() => setSidebarOpen(false)}
						className="fixed inset-0 z-40 bg-zinc-950/40 backdrop-blur-xs lg:hidden"
					/>
				)}

				{/* Left Sidebar */}
				<aside
					className={`${
						sidebarOpen ? "fixed inset-y-0 left-0 z-50 flex" : "hidden lg:flex"
					} h-screen w-64 shrink-0 flex-col overflow-y-auto bg-indigo-700 px-5 py-7 text-white transition-all`}
				>
					{/* Logo & Branding */}
					<div className="mb-10 flex items-center justify-between gap-3 px-2">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg font-bold shadow-xs">
								D
							</div>
							<div>
								<p className="font-semibold tracking-tight">DefenseDesk</p>
								<p className="text-xs text-indigo-100/80">Admin Console</p>
							</div>
						</div>
						{sidebarOpen && (
							<button
								type="button"
								onClick={() => setSidebarOpen(false)}
								className="rounded-lg p-1.5 text-indigo-100 hover:bg-white/10 lg:hidden"
								aria-label="Close sidebar"
							>
								<X className="h-5 w-5" />
							</button>
						)}
					</div>

					{/* Navigation Links */}
					<p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-200">
						System Oversight
					</p>
					<nav className="space-y-1.5">
						<button
							type="button"
							onClick={() => {
								setActiveTab("overview");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeTab === "overview"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Activity className="h-4 w-4" />
							<span>System Overview</span>
						</button>

						<button
							type="button"
							onClick={() => {
								setActiveTab("users");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeTab === "users"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Users className="h-4 w-4" />
							<span>User Accounts</span>
							<span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
								{totalUsersCount}
							</span>
						</button>

						<button
							type="button"
							onClick={() => {
								setActiveTab("rooms");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeTab === "rooms"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<DoorOpen className="h-4 w-4" />
							<span>Room Records</span>
							<span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
								{rooms.length}
							</span>
						</button>

						<button
							type="button"
							onClick={() => {
								setActiveTab("audit");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeTab === "audit"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<FileText className="h-4 w-4" />
							<span>System Audit Trail</span>
						</button>
					</nav>

					{/* Security Notice Card */}
					<div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4">
						<div className="mb-2 flex items-center gap-2">
							<ShieldAlert className="h-4 w-4 text-amber-300" />
							<span className="text-xs font-semibold tracking-wide text-white">Privileged Provisioning</span>
						</div>
						<p className="text-xs leading-5 text-indigo-100/80">
							Secretary and Panel Member accounts must be provisioned here. Temporary passwords require mandatory change on initial login.
						</p>
					</div>

					{/* Footer: User profile */}
					<div className="mt-auto border-t border-white/15 pt-5">
						<div className="flex items-center gap-3 px-1">
							<div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white shadow-xs">
								{account?.firstName?.charAt(0) || "A"}
								{account?.lastName?.charAt(0) || "D"}
							</div>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-white">
									{account?.firstName || "System"} {account?.lastName || "Admin"}
								</p>
								<p className="truncate text-xs text-indigo-200">Administrator</p>
							</div>
						</div>
						<div className="mt-3 flex gap-2">
							<button
								type="button"
								onClick={openChangeMyPasswordModal}
								className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 px-2 py-2 text-xs font-medium text-indigo-100 transition hover:bg-white/10 hover:text-white"
								title="Change your admin password"
							>
								<Key className="h-3.5 w-3.5" />
								<span>Password</span>
							</button>
							<button
								type="button"
								onClick={handleLogout}
								className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 px-2 py-2 text-xs font-medium text-indigo-100 transition hover:bg-white/10 hover:text-white"
							>
								<LogOut className="h-3.5 w-3.5" />
								<span>Sign out</span>
							</button>
						</div>
					</div>
				</aside>

				{/* Main Content Viewport */}
				<div className="min-w-0 flex-1">
					{/* Top Header */}
					<header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-5 py-4 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/95 sm:px-8">
						<div className="flex items-center gap-3">
							<button
								type="button"
								aria-label="Toggle navigation menu"
								onClick={() => setSidebarOpen(true)}
								className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-400 lg:hidden"
							>
								<Menu className="h-5 w-5" />
							</button>
							<div>
								<div className="flex items-center gap-2">
									<h1 className="text-base font-bold sm:text-lg">Administrator Oversight</h1>
									<span className="hidden items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 sm:inline-flex">
										<Shield className="h-3 w-3" /> Privileged Role
									</span>
								</div>
								<p className="text-xs text-zinc-500 dark:text-zinc-400">
									User roles, temporary credentials, defense venue registries, and audit records
								</p>
							</div>
						</div>

						{/* Top Right Controls */}
						<div className="flex items-center gap-3">
							<button
								type="button"
								onClick={() => loadAllSystemRecords(true)}
								disabled={isRefreshing}
								title="Refresh system records"
								className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-xs transition hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
							>
								<RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-indigo-600" : ""}`} />
								<span className="hidden sm:inline">Refresh Data</span>
							</button>

							{/* User Profile Summary */}
							<details className="group relative">
								<summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-zinc-200 bg-white p-1 pr-2.5 outline-none transition hover:border-indigo-300 dark:border-white/10 dark:bg-zinc-900">
									<div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
										{account?.firstName?.charAt(0) || "A"}
										{account?.lastName?.charAt(0) || "D"}
									</div>
									<div className="hidden text-left sm:block">
										<p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
											{account?.firstName || "System"} {account?.lastName || "Admin"}
										</p>
										<p className="text-[10px] text-zinc-500 dark:text-zinc-400">ADMIN Role</p>
									</div>
									<ChevronRight className="hidden h-3.5 w-3.5 text-zinc-400 transition group-open:rotate-90 sm:block" />
								</summary>
								<div className="absolute right-0 z-40 mt-2 w-60 rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-xl dark:border-white/10 dark:bg-zinc-900">
									<div className="border-b border-zinc-100 px-3 py-2 dark:border-white/10">
										<p className="text-sm font-semibold">
											{account?.firstName} {account?.lastName}
										</p>
										<p className="text-xs text-zinc-500 dark:text-zinc-400">{account?.email}</p>
										<span className="mt-1.5 inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
											Role: ADMIN
										</span>
									</div>
									<button
										type="button"
										onClick={openChangeMyPasswordModal}
										className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
									>
										<Key className="h-3.5 w-3.5 text-indigo-600" />
										<span>Change My Password</span>
									</button>
									<button
										type="button"
										onClick={handleLogout}
										className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
									>
										<LogOut className="h-3.5 w-3.5" />
										<span>Sign out</span>
									</button>
								</div>
							</details>
						</div>
					</header>

					{/* Main Dashboard Container */}
					<main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
						{/* Banner Overview */}
						<section className="mb-6 rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-900 p-6 text-white shadow-md dark:border-white/10 sm:p-8">
							<div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
								<div className="max-w-2xl">
									<div className="mb-2 flex items-center gap-2">
										<span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
											<Sparkles className="h-3.5 w-3.5 text-amber-300" /> Administrative Console
										</span>
										<span className="text-xs text-indigo-200">
											Refreshed: {lastUpdated}
										</span>
									</div>
									<h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
										Welcome to the System Administration Panel
									</h2>
									<p className="mt-2 text-sm leading-6 text-indigo-100/90 sm:text-base">
										Provision privileged Secretary and Panel Member accounts, distribute temporary credentials, manage password security, and oversee defense venue availability.
									</p>
								</div>

								{/* Quick Stats Grid */}
								<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">
									<div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
										<p className="text-xs font-medium text-indigo-200">Active Accounts</p>
										<p className="mt-1 text-2xl font-bold">{activeUsersCount}</p>
										<p className="text-[10px] text-indigo-200/80">{deactivatedUsersCount} deactivated</p>
									</div>
									<div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
										<p className="text-xs font-medium text-indigo-200">Panel Members</p>
										<p className="mt-1 text-2xl font-bold text-amber-300">{panelCount}</p>
										<p className="text-[10px] text-indigo-200/80">Faculty Evaluators</p>
									</div>
									<div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
										<p className="text-xs font-medium text-indigo-200">Secretaries</p>
										<p className="mt-1 text-2xl font-bold text-violet-300">{secretaryCount}</p>
										<p className="text-[10px] text-indigo-200/80">College Coordinators</p>
									</div>
									<div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
										<p className="text-xs font-medium text-indigo-200">Defense Venues</p>
										<p className="mt-1 text-2xl font-bold text-emerald-300">{activeRoomsCount}</p>
										<p className="text-[10px] text-indigo-200/80">Of {rooms.length} rooms</p>
									</div>
								</div>
							</div>
						</section>

						{/* Secondary Tab Switcher */}
						<div className="mb-6 flex overflow-x-auto border-b border-zinc-200 dark:border-white/10">
							<button
								type="button"
								onClick={() => setActiveTab("overview")}
								className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
									activeTab === "overview"
										? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
										: "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
								}`}
							>
								<Activity className="h-4 w-4" />
								<span>Overview & Security</span>
							</button>

							<button
								type="button"
								onClick={() => setActiveTab("users")}
								className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
									activeTab === "users"
										? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
										: "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
								}`}
							>
								<Users className="h-4 w-4" />
								<span>User Accounts & Credentials</span>
								<span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
									{totalUsersCount}
								</span>
							</button>

							<button
								type="button"
								onClick={() => setActiveTab("rooms")}
								className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
									activeTab === "rooms"
										? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
										: "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
								}`}
							>
								<DoorOpen className="h-4 w-4" />
								<span>Room Records</span>
								<span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
									{rooms.length}
								</span>
							</button>

							<button
								type="button"
								onClick={() => setActiveTab("audit")}
								className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
									activeTab === "audit"
										? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
										: "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
								}`}
							>
								<FileText className="h-4 w-4" />
								<span>System Audit Trail</span>
							</button>
						</div>

						{/* ========================================================= */}
						{/* TAB 1: OVERVIEW & SYSTEM INTEGRITY                        */}
						{/* ========================================================= */}
						{activeTab === "overview" && (
							<div className="space-y-6">
								{/* Security Rules Grid */}
								<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
									<div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900 shadow-xs">
										<div className="flex items-center gap-3">
											<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
												<ShieldCheck className="h-5 w-5" />
											</div>
											<div>
												<h4 className="font-bold text-sm">Privileged Role Protection</h4>
												<p className="text-xs text-zinc-500 dark:text-zinc-400">ADM-05 & ADM-10</p>
											</div>
										</div>
										<p className="mt-3 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
											Public registration defaults strictly to <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px] font-semibold dark:bg-zinc-800">GROUP_LEADER</code>. Only administrators can provision <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px] font-semibold dark:bg-zinc-800">SECRETARY</code> or <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px] font-semibold dark:bg-zinc-800">PANEL_MEMBER</code> accounts.
										</p>
									</div>

									<div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900 shadow-xs">
										<div className="flex items-center gap-3">
											<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
												<LockKeyhole className="h-5 w-5" />
											</div>
											<div>
												<h4 className="font-bold text-sm">Temporary Password Workflow</h4>
												<p className="text-xs text-zinc-500 dark:text-zinc-400">ADM-11 & ADM-13</p>
											</div>
										</div>
										<p className="mt-3 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
											Accounts provisioned by admin or reset receive temporary passwords with <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px] font-semibold dark:bg-zinc-800">mustChangePassword = true</code>. Users are intercepted at login and required to set a permanent password.
										</p>
									</div>

									<div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900 shadow-xs sm:col-span-2 lg:col-span-1">
										<div className="flex items-center gap-3">
											<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
												<UserX className="h-5 w-5" />
											</div>
											<div>
												<h4 className="font-bold text-sm">Safe Account Deactivation</h4>
												<p className="text-xs text-zinc-500 dark:text-zinc-400">ADM-15 Compliant</p>
											</div>
										</div>
										<p className="mt-3 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
											Administrators can deactivate accounts to immediately block system logins without deleting historical user records or breaking past defense evaluations and schedule archives.
										</p>
									</div>
								</div>

								{/* Roles Distribution Matrix */}
								<div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-zinc-900 shadow-xs">
									<div className="mb-4 flex items-center justify-between">
										<div>
											<h3 className="text-base font-bold">Account Registry Overview</h3>
											<p className="text-xs text-zinc-500 dark:text-zinc-400">
												Current user account counts and system access permissions
											</p>
										</div>
										<button
											type="button"
											onClick={() => setActiveTab("users")}
											className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
										>
											Manage user accounts →
										</button>
									</div>

									<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
										<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800">
											<span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
												Administrators
											</span>
											<p className="mt-2 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
												{adminCount}
											</p>
											<p className="mt-1 text-xs text-zinc-500">Full system access</p>
										</div>

										<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800">
											<span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
												Secretaries
											</span>
											<p className="mt-2 text-2xl font-extrabold text-violet-600 dark:text-violet-400">
												{secretaryCount}
											</p>
											<p className="mt-1 text-xs text-zinc-500">Booking coordinators</p>
										</div>

										<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800">
											<span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
												Panel Members
											</span>
											<p className="mt-2 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
												{panelCount}
											</p>
											<p className="mt-1 text-xs text-zinc-500">Defense evaluators</p>
										</div>

										<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800">
											<span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
												Group Leaders
											</span>
											<p className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
												{leadersCount}
											</p>
											<p className="mt-1 text-xs text-zinc-500">Thesis proponents</p>
										</div>
									</div>
								</div>
							</div>
						)}

						{/* ========================================================= */}
						{/* TAB 2: USER ACCOUNTS & CREDENTIALS MANAGEMENT             */}
						{/* ========================================================= */}
						{activeTab === "users" && (
							<div className="space-y-4">
								{/* Top Bar: Search, Filters, and "Create Account" Button */}
								<div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900 shadow-xs sm:flex-row sm:items-center sm:justify-between">
									<div className="relative flex-1">
										<Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
										<input
											type="text"
											value={userSearchQuery}
											onChange={(e) => setUserSearchQuery(e.target.value)}
											placeholder="Search user by name, email, or user ID..."
											className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 pl-10 pr-4 text-xs sm:text-sm outline-none transition focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
										/>
									</div>

									<div className="flex flex-wrap items-center gap-2">
										<select
											aria-label="Filter by role"
											value={userRoleFilter}
											onChange={(e) => setUserRoleFilter(e.target.value)}
											className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
										>
											<option value="all">All Roles</option>
											<option value="SECRETARY">SECRETARY</option>
											<option value="PANEL_MEMBER">PANEL_MEMBER</option>
											<option value="GROUP_LEADER">GROUP_LEADER</option>
											<option value="ADMIN">ADMIN</option>
										</select>

										<select
											aria-label="Filter by status"
											value={userStatusFilter}
											onChange={(e) => setUserStatusFilter(e.target.value)}
											className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
										>
											<option value="all">All Statuses</option>
											<option value="Active">Active</option>
											<option value="Deactivated">Deactivated</option>
										</select>

										{/* Create Account Button (ADM-10) */}
										<button
											type="button"
											onClick={openCreateAccountModal}
											className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
										>
											<UserPlus className="h-4 w-4" />
											<span>Create Account</span>
										</button>
									</div>
								</div>

								{/* Count Indicator */}
								<div className="flex items-center justify-between px-1">
									<p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
										Showing {filteredUsers.length} user account{filteredUsers.length === 1 ? "" : "s"}
									</p>
									<span className="text-[11px] text-zinc-400">
										Click Reset Password to generate new temporary credentials for a user
									</span>
								</div>

								{/* Users Table (ADM-03) */}
								<div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-white/10 dark:bg-zinc-900">
									<div className="overflow-x-auto">
										<table className="w-full text-left text-xs sm:text-sm">
											<thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300">
												<tr>
													<th className="px-4 py-3.5 sm:px-6">User Account</th>
													<th className="px-4 py-3.5">Assigned Role</th>
													<th className="px-4 py-3.5">Account Status</th>
													<th className="px-4 py-3.5">Password Status</th>
													<th className="px-4 py-3.5 text-right sm:px-6">Actions</th>
												</tr>
											</thead>
											<tbody className="divide-y divide-zinc-200 dark:divide-white/10">
												{filteredUsers.length === 0 ? (
													<tr>
														<td colSpan={5} className="py-12 text-center text-zinc-500">
															No user accounts match the current filter.
														</td>
													</tr>
												) : (
													filteredUsers.map((user) => {
														const isSelf = user.email === account?.email;
														const isDeactivated = user.status === "Deactivated";
														return (
															<tr
																key={user.id}
																className={`transition hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
																	isDeactivated ? "bg-zinc-50/70 opacity-75 dark:bg-zinc-900/40" : ""
																}`}
															>
																{/* Account Details */}
																<td className="px-4 py-4 sm:px-6">
																	<div className="flex items-center gap-3">
																		<div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 font-bold text-xs text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
																			{user.firstName[0]}
																			{user.lastName[0]}
																		</div>
																		<div>
																			<div className="flex items-center gap-1.5">
																				<p className="font-semibold text-zinc-900 dark:text-zinc-100">
																					{user.firstName} {user.lastName}
																				</p>
																				{isSelf && (
																					<span className="rounded bg-indigo-100 px-1.5 py-0.2 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
																						You
																					</span>
																				)}
																			</div>
																			<p className="text-xs text-zinc-500 dark:text-zinc-400">
																				{user.email} · <span className="font-mono text-[11px]">{user.id}</span>
																			</p>
																		</div>
																	</div>
																</td>

																{/* Role Badge (ADM-04) */}
																<td className="px-4 py-4">
																	<span
																		className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
																			user.role === "ADMIN"
																				? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300"
																				: user.role === "SECRETARY"
																				? "bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-300"
																				: user.role === "PANEL_MEMBER"
																				? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
																				: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
																		}`}
																	>
																		<Shield className="h-3 w-3" />
																		{user.role}
																	</span>
																</td>

																{/* Account Status Badge (ADM-15) */}
																<td className="px-4 py-4">
																	<span
																		className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
																			user.status === "Active"
																				? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
																				: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400"
																		}`}
																	>
																		<span
																			className={`h-1.5 w-1.5 rounded-full ${
																				user.status === "Active" ? "bg-emerald-500" : "bg-rose-500"
																			}`}
																		/>
																		{user.status}
																	</span>
																</td>

																{/* Password Status (ADM-11, ADM-13) */}
																<td className="px-4 py-4">
																	{user.mustChangePassword ? (
																		<span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
																			<KeyRound className="h-3 w-3" />
																			<span>Temp (Must Change)</span>
																		</span>
																	) : (
																		<span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
																			<Check className="h-3.5 w-3.5 text-emerald-600" />
																			<span>Permanent</span>
																		</span>
																	)}
																</td>

																{/* Actions (ADM-04, ADM-12, ADM-15) */}
																<td className="px-4 py-4 text-right sm:px-6">
																	<div className="flex items-center justify-end gap-1.5">
																		{/* Assign Role (ADM-04) */}
																		<button
																			type="button"
																			onClick={() => openRoleModal(user)}
																			className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
																			title="Change account role"
																		>
																			<Shield className="h-3.5 w-3.5" />
																			<span className="hidden sm:inline">Role</span>
																		</button>

																		{/* Reset Password (ADM-12) */}
																		<button
																			type="button"
																			onClick={() => handleResetPassword(user)}
																			className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300"
																			title="Generate a new temporary password"
																		>
																			<Key className="h-3.5 w-3.5" />
																			<span className="hidden sm:inline">Reset Password</span>
																		</button>

																		{/* Deactivate / Reactivate (ADM-15) */}
																		{!isSelf && (
																			<button
																				type="button"
																				onClick={() => handleToggleDeactivateAccount(user)}
																				className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
																					user.status === "Active"
																						? "bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400"
																						: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400"
																				}`}
																				title={user.status === "Active" ? "Deactivate account to prevent login" : "Reactivate account"}
																			>
																				{user.status === "Active" ? (
																					<>
																						<UserX className="h-3.5 w-3.5" />
																						<span className="hidden sm:inline">Deactivate</span>
																					</>
																				) : (
																					<>
																						<UserCheck className="h-3.5 w-3.5" />
																						<span className="hidden sm:inline">Reactivate</span>
																					</>
																				)}
																			</button>
																		)}
																	</div>
																</td>
															</tr>
														);
													})
												)}
											</tbody>
										</table>
									</div>
								</div>
							</div>
						)}

						{/* ========================================================= */}
						{/* TAB 3: ROOM RECORDS (ADM-06, ADM-07, ADM-09)              */}
						{/* ========================================================= */}
						{activeTab === "rooms" && (
							<div className="space-y-4">
								<div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900 shadow-xs sm:flex-row sm:items-center sm:justify-between">
									<div className="relative flex-1">
										<Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
										<input
											type="text"
											value={roomSearchQuery}
											onChange={(e) => setRoomSearchQuery(e.target.value)}
											placeholder="Search rooms by name, building, or floor..."
											className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 pl-10 pr-4 text-xs sm:text-sm outline-none transition focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
										/>
									</div>

									<div className="flex items-center gap-2">
										<select
											aria-label="Filter by room status"
											value={roomStatusFilter}
											onChange={(e) => setRoomStatusFilter(e.target.value)}
											className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
										>
											<option value="all">All Room Statuses</option>
											<option value="Active">Active</option>
											<option value="Maintenance">Maintenance</option>
											<option value="Inactive">Inactive</option>
										</select>

										<button
											type="button"
											onClick={openCreateRoomModal}
											className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
										>
											<Plus className="h-4 w-4" />
											<span>New Room</span>
										</button>
									</div>
								</div>

								<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
									{filteredRooms.length === 0 ? (
										<div className="col-span-full rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-white/15 dark:bg-zinc-900">
											<DoorOpen className="mx-auto h-10 w-10 text-zinc-400" />
											<h3 className="mt-2 text-base font-semibold">No room records found</h3>
											<p className="mt-1 text-sm text-zinc-500">
												Try adjusting search or create a new room venue.
											</p>
										</div>
									) : (
										filteredRooms.map((room) => (
											<div
												key={room.id}
												className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-zinc-900"
											>
												<div>
													<div className="flex items-start justify-between gap-2">
														<div>
															<h4 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
																{room.name}
															</h4>
															<p className="text-xs text-zinc-500 dark:text-zinc-400">
																{room.building} · {room.floor}
															</p>
														</div>
														<span
															className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
																room.status === "Active"
																	? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
																	: room.status === "Maintenance"
																	? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
																	: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
															}`}
														>
															<span
																className={`h-1.5 w-1.5 rounded-full ${
																	room.status === "Active"
																		? "bg-emerald-500"
																		: room.status === "Maintenance"
																		? "bg-amber-500"
																		: "bg-zinc-400"
																}`}
															/>
															{room.status}
														</span>
													</div>

													<div className="mt-4 flex items-center gap-4 rounded-xl bg-zinc-50 p-3 text-xs dark:bg-zinc-800/60">
														<div>
															<span className="text-zinc-400">Capacity:</span>
															<p className="font-bold text-zinc-900 dark:text-zinc-100">
																{room.capacity} Attendees
															</p>
														</div>
														<div className="border-l border-zinc-200 pl-4 dark:border-white/10">
															<span className="text-zinc-400">Linked Bookings:</span>
															<p className="font-bold text-indigo-600 dark:text-indigo-400">
																{room.linkedReservations} Records
															</p>
														</div>
													</div>

													<div className="mt-4">
														<p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
															Equipment & Facilities
														</p>
														<div className="mt-2 flex flex-wrap gap-1">
															{room.equipment.map((eq) => (
																<span
																	key={eq}
																	className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
																>
																	✓ {eq}
																</span>
															))}
														</div>
													</div>
												</div>

												<div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs dark:border-white/5">
													<span className="text-[11px] text-zinc-400">ID: {room.id}</span>
													<div className="flex items-center gap-1.5">
														<button
															type="button"
															onClick={() => openEditRoomModal(room)}
															className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800"
															title="Edit room specs"
														>
															<Edit3 className="h-4 w-4" />
														</button>
														<button
															type="button"
															onClick={() => handleDeleteRoom(room)}
															className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
															title="Delete or deactivate room"
														>
															<Trash2 className="h-4 w-4" />
														</button>
													</div>
												</div>
											</div>
										))
									)}
								</div>
							</div>
						)}

						{/* ========================================================= */}
						{/* TAB 4: SYSTEM AUDIT TRAIL (ADM-08)                        */}
						{/* ========================================================= */}
						{activeTab === "audit" && (
							<div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-zinc-900 shadow-xs">
								<div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
									<div>
										<h3 className="text-base font-bold sm:text-lg">System Oversight & Audit Records</h3>
										<p className="text-xs text-zinc-500 dark:text-zinc-400">
											Chronological record of account creations, temporary password resets, and room modifications.
										</p>
									</div>
									<span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
										{auditLogs.length} Events Logged
									</span>
								</div>

								<div className="space-y-3">
									{auditLogs.map((log) => (
										<div
											key={log.id}
											className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-white/10 dark:bg-zinc-800/40 sm:flex-row sm:items-center sm:justify-between"
										>
											<div className="space-y-1">
												<div className="flex items-center gap-2">
													<span
														className={`rounded px-2 py-0.5 text-[10px] font-bold ${
															log.severity === "success"
																? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
																: log.severity === "warning"
																? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
																: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
														}`}
													>
														{log.action}
													</span>
													<p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
														{log.target}
													</p>
												</div>
												<p className="text-xs text-zinc-600 dark:text-zinc-300">{log.details}</p>
											</div>

											<div className="text-right text-xs text-zinc-400">
												<p className="font-semibold text-zinc-600 dark:text-zinc-400">{log.timestamp}</p>
												<p className="text-[11px]">By {log.adminName}</p>
											</div>
										</div>
									))}
								</div>
							</div>
						)}
					</main>
				</div>
			</div>

			{/* ========================================================= */}
			{/* MODAL 1: CREATE ACCOUNT (ADM-10 & ADM-11)                 */}
			{/* ========================================================= */}
			{isCreateAccountOpen && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setIsCreateAccountOpen(false)}
				>
					<div
						className="relative w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-start justify-between">
							<div className="flex items-center gap-3">
								<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
									<UserPlus className="h-5 w-5" />
								</div>
								<div>
									<h3 className="text-lg font-bold">Create Account</h3>
									<p className="text-xs text-zinc-500">Provision Secretary or Panel Member</p>
								</div>
							</div>
							<button
								type="button"
								onClick={() => setIsCreateAccountOpen(false)}
								aria-label="Close modal"
								className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleCreateAccountSubmit} className="mt-5 space-y-4">
							{/* First Name & Last Name */}
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										First Name <span className="text-red-500">*</span>
									</label>
									<input
										type="text"
										value={createFirstName}
										onChange={(e) => setCreateFirstName(e.target.value)}
										placeholder="e.g. Maria"
										className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
									/>
									{createErrors.firstName && (
										<p className="mt-1 text-[11px] text-red-500">{createErrors.firstName}</p>
									)}
								</div>

								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										Last Name <span className="text-red-500">*</span>
									</label>
									<input
										type="text"
										value={createLastName}
										onChange={(e) => setCreateLastName(e.target.value)}
										placeholder="e.g. Santos"
										className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
									/>
									{createErrors.lastName && (
										<p className="mt-1 text-[11px] text-red-500">{createErrors.lastName}</p>
									)}
								</div>
							</div>

							{/* Email Address */}
							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									University Email Address <span className="text-red-500">*</span>
								</label>
								<input
									type="email"
									value={createEmail}
									onChange={(e) => setCreateEmail(e.target.value)}
									placeholder="user@umak.edu.ph"
									className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
								/>
								{createErrors.email && (
									<p className="mt-1 text-[11px] text-red-500">{createErrors.email}</p>
								)}
							</div>

							{/* Role Selection (Assign Role: Select SECRETARY or PANEL_MEMBER) */}
							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
									Assign Role <span className="text-red-500">*</span>
								</label>
								<div className="grid grid-cols-2 gap-2">
									<button
										type="button"
										onClick={() => setCreateRole("PANEL_MEMBER")}
										className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
											createRole === "PANEL_MEMBER"
												? "border-amber-500 bg-amber-50/60 ring-2 ring-amber-500/10 dark:border-amber-400 dark:bg-amber-950/30"
												: "border-zinc-200 hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-zinc-800/50"
										}`}
									>
										<span className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
											Panel Member
										</span>
										<span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
											Faculty thesis evaluator
										</span>
									</button>

									<button
										type="button"
										onClick={() => setCreateRole("SECRETARY")}
										className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
											createRole === "SECRETARY"
												? "border-violet-500 bg-violet-50/60 ring-2 ring-violet-500/10 dark:border-violet-400 dark:bg-violet-950/30"
												: "border-zinc-200 hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-zinc-800/50"
										}`}
									>
										<span className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
											College Secretary
										</span>
										<span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
											Booking coordinator
										</span>
									</button>
								</div>
							</div>

							{/* Temporary Password Field & Regenerate (ADM-11) */}
							<div>
								<div className="flex items-center justify-between mb-1">
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
										Generated Temporary Password <span className="text-red-500">*</span>
									</label>
									<button
										type="button"
										onClick={() => setCreateTempPassword(generateSecureTempPassword())}
										className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
									>
										<RefreshCw className="h-3 w-3" />
										<span>Regenerate</span>
									</button>
								</div>
								<div className="relative">
									<input
										type="text"
										readOnly
										value={createTempPassword}
										className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-100/70 font-mono text-xs sm:text-sm px-3 pr-9 font-semibold text-zinc-900 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100 select-all"
									/>
									<button
										type="button"
										onClick={() => copyToClipboard(createTempPassword, "Temporary password")}
										className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
										title="Copy password"
									>
										<Copy className="h-4 w-4" />
									</button>
								</div>
								{createErrors.tempPassword && (
									<p className="mt-1 text-[11px] text-red-500">{createErrors.tempPassword}</p>
								)}
							</div>

							{/* Security Callout */}
							<div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
								<p className="font-bold flex items-center gap-1">
									<ShieldAlert className="h-3.5 w-3.5" />
									<span>Force Password Change Enforced (ADM-13)</span>
								</p>
								<p className="mt-1 text-[11px] leading-4 text-amber-800/90 dark:text-amber-300/90">
									This account will be created with <code>mustChangePassword = true</code>. The user must set their personal password immediately after logging in with these credentials.
								</p>
							</div>

							<div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-white/5">
								<button
									type="button"
									onClick={() => setIsCreateAccountOpen(false)}
									className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
								>
									Cancel
								</button>
								<button
									type="submit"
									className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
								>
									Create & Issue Credentials
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* ========================================================= */}
			{/* MODAL 2: CREDENTIALS DISTRIBUTION CARD (ADM-11, ADM-12)    */}
			{/* ========================================================= */}
			{credentialsModalData && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setCredentialsModalData(null)}
				>
					<div
						className="relative w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
								<KeyRound className="h-5 w-5" />
							</div>
							<div>
								<h3 className="text-lg font-bold">{credentialsModalData.title}</h3>
								<p className="text-xs text-zinc-500">Secure distribution details</p>
							</div>
						</div>

						<p className="mt-4 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
							Give the account email and temporary password directly to the intended user through an appropriate private channel:
						</p>

						{/* Credentials Card Box */}
						<div className="mt-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800/60 space-y-2 text-xs">
							<div className="flex items-center justify-between">
								<span className="text-zinc-400 font-medium">User Name:</span>
								<span className="font-bold text-zinc-900 dark:text-zinc-100">{credentialsModalData.name}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-zinc-400 font-medium">Email:</span>
								<span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">{credentialsModalData.email}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-zinc-400 font-medium">Role:</span>
								<span className="rounded bg-indigo-100 px-1.5 py-0.2 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
									{credentialsModalData.role}
								</span>
							</div>
							<div className="border-t border-zinc-200 pt-2 dark:border-white/10">
								<span className="text-zinc-400 font-medium block mb-1">Temporary Password:</span>
								<div className="flex items-center justify-between rounded-xl border border-zinc-300 bg-white p-2.5 font-mono text-sm font-bold text-indigo-600 dark:border-white/15 dark:bg-zinc-900 dark:text-indigo-400">
									<span>{credentialsModalData.tempPassword}</span>
									<button
										type="button"
										onClick={() => copyToClipboard(credentialsModalData.tempPassword, "Password")}
										className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
										title="Copy temporary password"
									>
										<Copy className="h-4 w-4" />
									</button>
								</div>
							</div>
						</div>

						{/* Notice */}
						<p className="mt-3 text-[11px] leading-4 text-zinc-500 dark:text-zinc-400">
							<b>Next Step:</b> When the user logs in, the system will prompt them to create a new password before granting access to their dashboard.
						</p>

						<div className="mt-5 flex gap-2">
							<button
								type="button"
								onClick={() => {
									const text = `DefenseDesk Credentials\nEmail: ${credentialsModalData.email}\nTemporary Password: ${credentialsModalData.tempPassword}\nRole: ${credentialsModalData.role}`;
									copyToClipboard(text, "Full credentials packet");
								}}
								className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
							>
								<Copy className="h-3.5 w-3.5" />
								<span>Copy Credentials</span>
							</button>

							<button
								type="button"
								onClick={() => setCredentialsModalData(null)}
								className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
							>
								Done
							</button>
						</div>
					</div>
				</div>
			)}

			{/* ========================================================= */}
			{/* MODAL 3: SELF-SERVICE CHANGE PASSWORD (ADM-14)            */}
			{/* ========================================================= */}
			{isChangeMyPasswordOpen && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setIsChangeMyPasswordOpen(false)}
				>
					<div
						className="relative w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-start justify-between">
							<div className="flex items-center gap-3">
								<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
									<Key className="h-5 w-5" />
								</div>
								<div>
									<h3 className="text-lg font-bold">Change Password</h3>
									<p className="text-xs text-zinc-500">Update your account credentials</p>
								</div>
							</div>
							<button
								type="button"
								onClick={() => setIsChangeMyPasswordOpen(false)}
								aria-label="Close modal"
								className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleChangeMyPasswordSubmit} className="mt-5 space-y-4">
							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									Current Password
								</label>
								<input
									type="password"
									value={currentPasswordInput}
									onChange={(e) => setCurrentPasswordInput(e.target.value)}
									placeholder="Enter your current password"
									className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
								/>
							</div>

							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									New Password (minimum 8 characters) <span className="text-red-500">*</span>
								</label>
								<input
									type="password"
									required
									value={newPasswordInput}
									onChange={(e) => setNewPasswordInput(e.target.value)}
									placeholder="Enter new strong password"
									className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
								/>
							</div>

							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									Confirm New Password <span className="text-red-500">*</span>
								</label>
								<input
									type="password"
									required
									value={confirmPasswordInput}
									onChange={(e) => setConfirmPasswordInput(e.target.value)}
									placeholder="Re-enter new password"
									className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
								/>
							</div>

							{changePasswordError && (
								<p className="text-xs text-red-500">{changePasswordError}</p>
							)}

							<div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-white/5">
								<button
									type="button"
									onClick={() => setIsChangeMyPasswordOpen(false)}
									className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmittingPassword}
									className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
								>
									{isSubmittingPassword ? "Updating..." : "Update Password"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* ========================================================= */}
			{/* MODAL 4: ASSIGN USER ROLE (ADM-04)                        */}
			{/* ========================================================= */}
			{editingUser && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setEditingUser(null)}
				>
					<div
						className="relative w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-start justify-between">
							<div className="flex items-center gap-3">
								<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
									<Shield className="h-5 w-5" />
								</div>
								<div>
									<h3 className="text-lg font-bold">Assign Account Role</h3>
									<p className="text-xs text-zinc-500">Trusted administrative authorization</p>
								</div>
							</div>
							<button
								type="button"
								onClick={() => setEditingUser(null)}
								aria-label="Close modal"
								className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleSaveRoleChange} className="mt-5 space-y-4">
							<div className="rounded-xl bg-zinc-50 p-3.5 text-xs dark:bg-zinc-800/60">
								<p className="font-bold text-zinc-900 dark:text-zinc-100">
									{editingUser.firstName} {editingUser.lastName}
								</p>
								<p className="text-zinc-500">{editingUser.email}</p>
								<p className="mt-1 font-mono text-[11px] text-zinc-400">ID: {editingUser.id}</p>
							</div>

							<div>
								<label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
									Select System Role
								</label>
								<div className="space-y-2">
									{[
										{
											role: "PANEL_MEMBER" as UserRole,
											title: "Panel Member (Faculty)",
											desc: "Accesses published defense schedules, views dockets, room details, and evaluation guidelines.",
										},
										{
											role: "SECRETARY" as UserRole,
											title: "College Secretary",
											desc: "Administrative role. Evaluates, approves, rejects, and reschedules incoming thesis defense requests.",
										},
										{
											role: "GROUP_LEADER" as UserRole,
											title: "Thesis Group Leader",
											desc: "Default public registration role. Can submit defense reservation requests and monitor status.",
										},
										{
											role: "ADMIN" as UserRole,
											title: "System Administrator",
											desc: "Full privilege. Manages user roles, maintains defense room records, and oversees system data integrity.",
										},
									].map((item) => (
										<label
											key={item.role}
											className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
												selectedNewRole === item.role
													? "border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-500/10 dark:border-indigo-500 dark:bg-indigo-950/30"
													: "border-zinc-200 hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-zinc-800/50"
											}`}
										>
											<input
												type="radio"
												name="role"
												value={item.role}
												checked={selectedNewRole === item.role}
												onChange={() => setSelectedNewRole(item.role)}
												className="mt-1 text-indigo-600 focus:ring-indigo-500"
											/>
											<div className="text-xs">
												<p className="font-bold text-zinc-900 dark:text-zinc-100">{item.title}</p>
												<p className="mt-0.5 text-zinc-500 dark:text-zinc-400">{item.desc}</p>
											</div>
										</label>
									))}
								</div>
							</div>

							<div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-white/5">
								<button
									type="button"
									onClick={() => setEditingUser(null)}
									className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
								>
									Cancel
								</button>
								<button
									type="submit"
									className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
								>
									Save Role Assignment
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* ========================================================= */}
			{/* MODAL 5: ADD / EDIT ROOM (ADM-06)                         */}
			{/* ========================================================= */}
			{isRoomModalOpen && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={closeRoomModal}
				>
					<div
						className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-start justify-between">
							<div className="flex items-center gap-3">
								<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
									<DoorOpen className="h-5 w-5" />
								</div>
								<div>
									<h3 className="text-lg font-bold">
										{roomModalMode === "create" ? "Add Defense Room" : "Edit Room Record"}
									</h3>
									<p className="text-xs text-zinc-500">Configure venue details and availability</p>
								</div>
							</div>
							<button
								type="button"
								onClick={closeRoomModal}
								aria-label="Close modal"
								className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleRoomFormSubmit} className="mt-5 space-y-4">
							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									Room Name <span className="text-red-500">*</span>
								</label>
								<input
									type="text"
									value={roomFormName}
									onChange={(e) => setRoomFormName(e.target.value)}
									placeholder="e.g. Thesis Room C"
									className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
								/>
								{roomFormErrors.name && (
									<p className="mt-1 text-[11px] text-red-500">{roomFormErrors.name}</p>
								)}
							</div>

							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										Building <span className="text-red-500">*</span>
									</label>
									<input
										type="text"
										value={roomFormBuilding}
										onChange={(e) => setRoomFormBuilding(e.target.value)}
										placeholder="e.g. Science & Tech Hall"
										className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
									/>
									{roomFormErrors.building && (
										<p className="mt-1 text-[11px] text-red-500">{roomFormErrors.building}</p>
									)}
								</div>

								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										Floor / Number <span className="text-red-500">*</span>
									</label>
									<input
										type="text"
										value={roomFormFloor}
										onChange={(e) => setRoomFormFloor(e.target.value)}
										placeholder="e.g. 2nd Floor, Room 210"
										className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
									/>
									{roomFormErrors.floor && (
										<p className="mt-1 text-[11px] text-red-500">{roomFormErrors.floor}</p>
									)}
								</div>
							</div>

							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										Attendee Capacity <span className="text-red-500">*</span>
									</label>
									<input
										type="number"
										min={5}
										max={200}
										value={roomFormCapacity}
										onChange={(e) => setRoomFormCapacity(Number(e.target.value))}
										className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
									/>
									{roomFormErrors.capacity && (
										<p className="mt-1 text-[11px] text-red-500">{roomFormErrors.capacity}</p>
									)}
								</div>

								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										Room Status
									</label>
									<select
										value={roomFormStatus}
										onChange={(e) =>
											setRoomFormStatus(e.target.value as "Active" | "Maintenance" | "Inactive")
										}
										className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
									>
										<option value="Active">Active (Bookable)</option>
										<option value="Maintenance">Maintenance</option>
										<option value="Inactive">Inactive</option>
									</select>
								</div>
							</div>

							<div>
								<div className="flex items-center justify-between mb-1.5">
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
										Equipment & Amenities <span className="text-red-500">*</span>
									</label>
									<span className="text-[11px] text-zinc-400">
										{roomFormEquipment.length} selected
									</span>
								</div>
								<div className="grid grid-cols-2 gap-2">
									{standardAmenities.map((amenity) => {
										const isSelected = roomFormEquipment.includes(amenity);
										return (
											<button
												type="button"
												key={amenity}
												onClick={() => toggleEquipmentAmenity(amenity)}
												className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs transition ${
													isSelected
														? "border-indigo-600 bg-indigo-50/50 font-bold text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-300"
														: "border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-zinc-800"
												}`}
											>
												<div
													className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
														isSelected
															? "border-indigo-600 bg-indigo-600 text-white"
															: "border-zinc-300"
													}`}
												>
													{isSelected && <Check className="h-3 w-3 stroke-[3]" />}
												</div>
												<span className="truncate">{amenity}</span>
											</button>
										);
									})}
								</div>
								{roomFormErrors.equipment && (
									<p className="mt-1 text-[11px] text-red-500">{roomFormErrors.equipment}</p>
								)}
							</div>

							<div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-white/5">
								<button
									type="button"
									onClick={closeRoomModal}
									className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
								>
									Cancel
								</button>
								<button
									type="submit"
									className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
								>
									{roomModalMode === "create" ? "Create Room" : "Save Changes"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
