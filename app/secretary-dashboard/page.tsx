"use client";

import { useState, useEffect, useMemo, type SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import {
	Search,
	Calendar,
	Clock,
	MapPin,
	Users,
	BookOpen,
	RefreshCw,
	CheckCircle2,
	XCircle,
	AlertCircle,
	CalendarClock,
	SlidersHorizontal,
	ChevronRight,
	X,
	Menu,
	Filter,
	Eye,
	Building2,
	Sparkles,
	LogOut,
	ShieldCheck,
	Check,
	MessageSquare,
	ArrowRight,
	FileText,
	Download,
	CalendarDays,
	Layers,
	ListFilter,
	History,
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import {
	getCurrentAccount,
	logoutAccount,
	getRooms,
	getReservations,
	approveReservation as apiApproveReservation,
	rejectReservation as apiRejectReservation,
	rescheduleReservation as apiRescheduleReservation,
} from "@/lib/api";

export type ReservationStatus = "Pending" | "Approved" | "Rescheduled" | "Rejected";

export interface ReservationRequest {
	id: string;
	groupNumber: string;
	groupName: string;
	proponents: string[];
	thesisTitle: string;
	defenseDate: string; // YYYY-MM-DD
	timeSlot: string; // e.g. "1:00 PM – 2:00 PM"
	room: string;
	panelists: string[];
	status: ReservationStatus;
	submittedAt: string;
	notes?: string;
	secretaryRemarks?: string;
	updatedAt?: string;
}

const standardTimeSlots = [
	"9:00 AM – 10:00 AM",
	"10:00 AM – 11:00 AM",
	"11:00 AM – 12:00 PM",
	"12:00 PM – 1:00 PM",
	"1:00 PM – 2:00 PM",
	"2:00 PM – 3:00 PM",
	"3:00 PM – 4:00 PM",
];

const defaultInitialReservations: ReservationRequest[] = [
	{
		id: "DEF-2026-101",
		groupNumber: "Group 1",
		groupName: "Smart Campus Team",
		proponents: ["Alex Rivera", "Carla Domingo", "Ethan Kyle Soriano"],
		thesisTitle: "AI-Powered Smart Campus Traffic Management & Resource Allocation",
		defenseDate: "2026-11-28",
		timeSlot: "1:00 PM – 2:00 PM",
		room: "Thesis Room B",
		panelists: ["Dr. Maria Santos", "Prof. Daniel Reyes"],
		status: "Pending",
		submittedAt: "Nov 18, 2026",
		notes: "Group proposal submitted for adviser and panel confirmation.",
	},
	{
		id: "DEF-2026-102",
		groupNumber: "Group 2",
		groupName: "Blockchain Innovators",
		proponents: ["Lance Gabriel Gomez", "Patricia Anne Reyes"],
		thesisTitle: "Blockchain-Based Academic Credential Verification System",
		defenseDate: "2026-12-04",
		timeSlot: "2:00 PM – 3:00 PM",
		room: "Thesis Room A",
		panelists: ["Dr. Elaine Cruz", "Prof. James Lim", "Dr. Maria Santos"],
		status: "Pending",
		submittedAt: "Nov 19, 2026",
		notes: "Awaiting final room scheduling approval by the college secretary.",
	},
	{
		id: "DEF-2026-098",
		groupNumber: "Group 3",
		groupName: "GreenTech Researchers",
		proponents: ["John Patrick Santos", "Alyssa Reyes", "Carl Vincent Mendoza"],
		thesisTitle: "Automated IoT Environmental Monitoring for Controlled Agriculture",
		defenseDate: "2026-12-12",
		timeSlot: "10:00 AM – 11:00 AM",
		room: "Conference Room C",
		panelists: ["Prof. Daniel Reyes", "Dr. Elaine Cruz", "Prof. James Lim"],
		status: "Approved",
		submittedAt: "Nov 12, 2026",
		notes: "Confirmed by College Secretary. Room access pin issued.",
		secretaryRemarks: "Official defense schedule confirmed by Department Chair. Room access pin 4821 issued.",
		updatedAt: "Nov 15, 2026",
	},
	{
		id: "DEF-2026-104",
		groupNumber: "Group 5",
		groupName: "CyberGuard Solutions",
		proponents: ["Marcus Daniel Bautista", "Kirsten Joy Dela Cruz", "Nathaniel Ramos"],
		thesisTitle: "Zero-Trust Security Architecture for Cloud-Native Microservices",
		defenseDate: "2026-12-14",
		timeSlot: "1:00 PM – 2:00 PM",
		room: "Thesis Room A",
		panelists: ["Dr. Maria Santos", "Prof. Daniel Reyes", "Dr. Elaine Cruz"],
		status: "Approved",
		submittedAt: "Nov 16, 2026",
		notes: "Confirmed. External reviewer joining via hybrid video link.",
		secretaryRemarks: "Hybrid presentation link verified with IT department. Room A smart screen reserved.",
		updatedAt: "Nov 17, 2026",
	},
	{
		id: "DEF-2026-095",
		groupNumber: "Group 6",
		groupName: "DataMinds Analytics",
		proponents: ["Christian Paul Diaz", "Hannah Nicole Tan"],
		thesisTitle: "Automated Sentiment Analysis on Student Course Evaluations",
		defenseDate: "2026-12-10",
		timeSlot: "11:00 AM – 12:00 PM",
		room: "Thesis Room B",
		panelists: ["Dr. Maria Santos", "Prof. James Lim"],
		status: "Rescheduled",
		submittedAt: "Nov 10, 2026",
		notes: "Rescheduled from Nov 28 to Dec 10 due to Department Faculty Meeting conflict.",
		secretaryRemarks: "Moved from Nov 28 to Dec 10, 11:00 AM upon adviser request due to College Faculty Assembly.",
		updatedAt: "Nov 14, 2026",
	},
	{
		id: "DEF-2026-089",
		groupNumber: "Group 9",
		groupName: "CloudOps Research Group",
		proponents: ["Kenneth Jay Ramos"],
		thesisTitle: "Serverless Microservice Cost Optimization Under Dynamic Workloads",
		defenseDate: "2026-11-20",
		timeSlot: "9:00 AM – 10:00 AM",
		room: "Conference Room C",
		panelists: ["Prof. Daniel Reyes"],
		status: "Rejected",
		submittedAt: "Nov 08, 2026",
		notes: "Defense rejected due to incomplete panelist endorsement.",
		secretaryRemarks: "Adviser manuscript approval sheet was missing required signatures. Please secure endorsement and resubmit.",
		updatedAt: "Nov 09, 2026",
	},
];

function formatDate(dateStr: string): string {
	if (!dateStr) return "";
	try {
		const [year, month, day] = dateStr.split("-").map(Number);
		const date = new Date(year, month - 1, day);
		return date.toLocaleDateString("en-US", {
			weekday: "short",
			month: "short",
			day: "numeric",
			year: "numeric",
		});
	} catch {
		return dateStr;
	}
}

function getInitials(name: string): string {
	if (!name) return "U";
	return name
		.replace(/^(Dr\.|Prof\.|Engr\.|Mr\.|Ms\.|Mrs\.)\s+/i, "")
		.split(" ")
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

export default function SecretaryDashboardPage() {
	const router = useRouter();

	// Session & Auth (SEC-01 & SEC-02)
	const [account, setAccount] = useState<any>(null);
	const [checkingAuth, setCheckingAuth] = useState(true);

	// Navigation & UI state
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const [activeNavTab, setActiveNavTab] = useState<"requests" | "official-schedule" | "rooms">("requests");

	// Reservations State
	const [reservations, setReservations] = useState<ReservationRequest[]>(defaultInitialReservations);
	const [rooms, setRooms] = useState<any[]>([]);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [lastUpdated, setLastUpdated] = useState<string>("Just now");

	// Filters (SEC-05)
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [searchQuery, setSearchQuery] = useState("");
	const [roomFilter, setRoomFilter] = useState<string>("all");
	const [dateFilter, setDateFilter] = useState<string>("all");
	const [customDate, setCustomDate] = useState<string>("");

	// View Details Modal (SEC-06)
	const [viewingRequest, setViewingRequest] = useState<ReservationRequest | null>(null);

	// Action Modals: Reject (SEC-08) & Reschedule (SEC-09)
	const [rejectingRequest, setRejectingRequest] = useState<ReservationRequest | null>(null);
	const [rejectRemarks, setRejectRemarks] = useState("");

	const [reschedulingRequest, setReschedulingRequest] = useState<ReservationRequest | null>(null);
	const [rescheduleRoom, setRescheduleRoom] = useState("");
	const [rescheduleDate, setRescheduleDate] = useState("");
	const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState(standardTimeSlots[0]);
	const [rescheduleRemarks, setRescheduleRemarks] = useState("");

	// 1. Authenticate user & verify SECRETARY or ADMIN role (SEC-01, SEC-02)
	useEffect(() => {
		async function checkSecretaryAuth() {
			try {
				const result = await getCurrentAccount();
				const currentAccount = result.account;
				setAccount(currentAccount);

				// Authorize only SECRETARY or ADMIN
				if (currentAccount.role !== "SECRETARY" && currentAccount.role !== "ADMIN") {
					if (currentAccount.role === "PANEL_MEMBER") {
						router.replace("/panel-dashboard");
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

		checkSecretaryAuth();
	}, [router]);

	// 2. Load Rooms & Reservations
	async function loadAllData(showToast = false) {
		setIsRefreshing(true);
		try {
			// Load rooms
			try {
				const roomData = await getRooms();
				if (roomData && Array.isArray(roomData.rooms) && roomData.rooms.length > 0) {
					setRooms(roomData.rooms);
				}
			} catch {
				console.log("Using room records from fallback state.");
			}

			// Load reservations
			try {
				const resData = await getReservations();
				if (resData && (Array.isArray(resData.reservations) || Array.isArray(resData.schedule))) {
					const list = resData.reservations || resData.schedule;
					if (list.length > 0) {
						setReservations(list);
					}
				}
			} catch {
				console.log("Using initial reservation records.");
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
					title: "Reservation requests refreshed",
					showConfirmButton: false,
					timer: 2000,
				});
			}
		} finally {
			setIsRefreshing(false);
		}
	}

	useEffect(() => {
		loadAllData(false);
	}, []);

	// Handle escape key
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				if (viewingRequest) setViewingRequest(null);
				if (rejectingRequest) setRejectingRequest(null);
				if (reschedulingRequest) setReschedulingRequest(null);
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [viewingRequest, rejectingRequest, reschedulingRequest]);

	// Logout
	async function handleLogout() {
		const confirm = await Swal.fire({
			title: "Sign Out?",
			text: "Are you sure you want to exit the Secretary Portal?",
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

	// Distinct rooms
	const availableRoomNames = useMemo(() => {
		const roomSet = new Set<string>();
		rooms.forEach((r) => {
			if (r.name) roomSet.add(r.name);
			if (r.roomName) roomSet.add(r.roomName);
		});
		reservations.forEach((r) => {
			if (r.room) roomSet.add(r.room);
		});
		return Array.from(roomSet);
	}, [rooms, reservations]);

	// ==========================================
	// SEC-07, SEC-10, SEC-15: APPROVE RESERVATION
	// ==========================================
	async function handleApproveReservation(reservation: ReservationRequest) {
		// Conflict Check (SEC-10): Prevent approving if another confirmed booking exists for same room, date, and slot!
		const conflict = reservations.find(
			(r) =>
				r.id !== reservation.id &&
				r.status === "Approved" &&
				r.room === reservation.room &&
				r.defenseDate === reservation.defenseDate &&
				r.timeSlot === reservation.timeSlot
		);

		if (conflict) {
			Swal.fire({
				icon: "error",
				title: "Booking Conflict Detected",
				html: `
					<div class="text-left space-y-2 text-sm text-zinc-600">
						<p>Cannot approve this request because <b>${reservation.room}</b> is already booked for another confirmed defense:</p>
						<div class="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
							<p><b>Conflicting Group:</b> ${conflict.groupNumber} (${conflict.groupName})</p>
							<p><b>Title:</b> ${conflict.thesisTitle}</p>
							<p><b>Slot:</b> ${conflict.timeSlot} on ${formatDate(conflict.defenseDate)}</p>
						</div>
						<p class="text-xs text-zinc-500 mt-2">
							Please <b>Reschedule</b> this request to an open slot or room before approving.
						</p>
					</div>
				`,
				confirmButtonColor: "#4338ca",
			});
			return;
		}

		// Prompt optional secretary remarks
		const { value: remarks, isConfirmed } = await Swal.fire({
			title: "Approve Defense Reservation?",
			html: `
				<div class="text-left space-y-2 text-sm text-zinc-600">
					<p>You are approving the defense reservation for <b>${reservation.groupNumber} (${reservation.groupName})</b>.</p>
					<div class="rounded-lg bg-zinc-100 p-2.5 text-xs text-zinc-700">
						<p><b>Room:</b> ${reservation.room}</p>
						<p><b>Date:</b> ${formatDate(reservation.defenseDate)}</p>
						<p><b>Time Slot:</b> ${reservation.timeSlot}</p>
					</div>
					<label class="block text-xs font-semibold text-zinc-700 mt-3">Secretary Remarks / Room Access PIN (Optional):</label>
				</div>
			`,
			input: "text",
			inputValue: "Defense confirmed. Room access PIN issued. Please arrive 15 minutes before the presentation.",
			showCancelButton: true,
			confirmButtonText: "Confirm & Approve",
			cancelButtonText: "Cancel",
			confirmButtonColor: "#16a34a",
		});

		if (isConfirmed) {
			try {
				await apiApproveReservation(reservation.id, remarks);
			} catch {
				console.log("Mocked approve in local state.");
			}

			setReservations((prev) =>
				prev.map((r) =>
					r.id === reservation.id
						? {
								...r,
								status: "Approved",
								secretaryRemarks: remarks || "Official defense reservation confirmed.",
								updatedAt: "Just now",
						  }
						: r
				)
			);

			if (viewingRequest && viewingRequest.id === reservation.id) {
				setViewingRequest(null);
			}

			Swal.fire({
				icon: "success",
				title: "Reservation Approved!",
				text: `${reservation.groupNumber} has been officially confirmed on the defense schedule.`,
				confirmButtonColor: "#4338ca",
			});
		}
	}

	// ==========================================
	// SEC-08, SEC-12, SEC-15: REJECT RESERVATION
	// ==========================================
	function openRejectModal(reservation: ReservationRequest) {
		setRejectingRequest(reservation);
		setRejectRemarks("");
	}

	async function handleConfirmReject(e: SyntheticEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!rejectingRequest) return;

		const reason = rejectRemarks.trim() || "Reservation request could not be accommodated. Please coordinate with the College Secretary.";

		try {
			await apiRejectReservation(rejectingRequest.id, reason);
		} catch {
			console.log("Mocked reject in local state.");
		}

		setReservations((prev) =>
			prev.map((r) =>
				r.id === rejectingRequest.id
					? {
							...r,
							status: "Rejected",
							secretaryRemarks: reason,
							updatedAt: "Just now",
					  }
					: r
			)
		);

		setRejectingRequest(null);
		if (viewingRequest && viewingRequest.id === rejectingRequest.id) {
			setViewingRequest(null);
		}

		Swal.fire({
			icon: "info",
			title: "Request Rejected",
			text: "The requesting group has been notified with your explanation.",
			confirmButtonColor: "#4338ca",
		});
	}

	// ==========================================
	// SEC-09, SEC-10, SEC-15: RESCHEDULE RESERVATION
	// ==========================================
	function openRescheduleModal(reservation: ReservationRequest) {
		setReschedulingRequest(reservation);
		setRescheduleRoom(reservation.room);
		setRescheduleDate(reservation.defenseDate);
		setRescheduleTimeSlot(reservation.timeSlot);
		setRescheduleRemarks("");
	}

	async function handleConfirmReschedule(e: SyntheticEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!reschedulingRequest) return;

		if (!rescheduleDate || !rescheduleRoom || !rescheduleTimeSlot) {
			Swal.fire({
				icon: "error",
				title: "Incomplete Schedule",
				text: "Please select room, date, and time slot.",
				confirmButtonColor: "#4338ca",
			});
			return;
		}

		// Conflict Check (SEC-10): Prevent rescheduling into another approved reservation
		const conflict = reservations.find(
			(r) =>
				r.id !== reschedulingRequest.id &&
				r.status === "Approved" &&
				r.room === rescheduleRoom &&
				r.defenseDate === rescheduleDate &&
				r.timeSlot === rescheduleTimeSlot
		);

		if (conflict) {
			Swal.fire({
				icon: "error",
				title: "Slot Conflict Detected",
				html: `
					<p class="text-sm text-zinc-600"><b>${rescheduleRoom}</b> is already booked for <b>${conflict.groupNumber}</b> on <b>${formatDate(rescheduleDate)}</b> at <b>${rescheduleTimeSlot}</b>.</p>
					<p class="text-xs text-zinc-500 mt-2">Please choose a different venue, date, or time slot.</p>
				`,
				confirmButtonColor: "#4338ca",
			});
			return;
		}

		const reason = rescheduleRemarks.trim() || `Rescheduled to ${rescheduleRoom} on ${formatDate(rescheduleDate)} (${rescheduleTimeSlot}).`;

		try {
			await apiRescheduleReservation(reschedulingRequest.id, {
				room: rescheduleRoom,
				date: rescheduleDate,
				timeSlot: rescheduleTimeSlot,
				remarks: reason,
			});
		} catch {
			console.log("Mocked reschedule in local state.");
		}

		setReservations((prev) =>
			prev.map((r) =>
				r.id === reschedulingRequest.id
					? {
							...r,
							room: rescheduleRoom,
							defenseDate: rescheduleDate,
							timeSlot: rescheduleTimeSlot,
							status: "Rescheduled",
							secretaryRemarks: reason,
							updatedAt: "Just now",
					  }
					: r
			)
		);

		setReschedulingRequest(null);
		if (viewingRequest && viewingRequest.id === reschedulingRequest.id) {
			setViewingRequest(null);
		}

		Swal.fire({
			icon: "success",
			title: "Reservation Rescheduled",
			html: `
				<p class="text-sm text-zinc-600">Defense moved to <b>${rescheduleRoom}</b> on <b>${formatDate(rescheduleDate)}</b> at <b>${rescheduleTimeSlot}</b>.</p>
				<p class="text-xs text-zinc-500 mt-2">Remarks logged for the group leader and panel.</p>
			`,
			confirmButtonColor: "#4338ca",
		});
	}

	// ==========================================
	// FILTERING & STATS (SEC-03 & SEC-05)
	// ==========================================
	const filteredReservations = useMemo(() => {
		return reservations.filter((r) => {
			// Tab Filter: If Official Schedule tab is selected, show only Approved
			if (activeNavTab === "official-schedule" && r.status !== "Approved") {
				return false;
			}

			// Status filter
			if (statusFilter !== "all" && r.status !== statusFilter) {
				return false;
			}

			// Room filter
			if (roomFilter !== "all" && r.room !== roomFilter) {
				return false;
			}

			// Date filter
			if (dateFilter === "today") {
				const todayStr = new Date().toISOString().split("T")[0];
				if (r.defenseDate !== todayStr) return false;
			} else if (dateFilter === "custom" && customDate) {
				if (r.defenseDate !== customDate) return false;
			}

			// Search query
			if (searchQuery.trim()) {
				const q = searchQuery.toLowerCase().trim();
				const matchTitle = r.thesisTitle.toLowerCase().includes(q);
				const matchGroup = r.groupName.toLowerCase().includes(q) || r.groupNumber.toLowerCase().includes(q);
				const matchRoom = r.room.toLowerCase().includes(q);
				const matchId = r.id.toLowerCase().includes(q);
				const matchProponent = r.proponents.some((p) => p.toLowerCase().includes(q));
				const matchPanelist = r.panelists.some((p) => p.toLowerCase().includes(q));

				if (!matchTitle && !matchGroup && !matchRoom && !matchId && !matchProponent && !matchPanelist) {
					return false;
				}
			}

			return true;
		});
	}, [reservations, activeNavTab, statusFilter, roomFilter, dateFilter, customDate, searchQuery]);

	// Stats
	const pendingCount = reservations.filter((r) => r.status === "Pending").length;
	const approvedCount = reservations.filter((r) => r.status === "Approved").length;
	const rescheduledCount = reservations.filter((r) => r.status === "Rescheduled").length;
	const rejectedCount = reservations.filter((r) => r.status === "Rejected").length;

	if (checkingAuth) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-[#0a0a0a]">
				<div className="flex flex-col items-center gap-3">
					<div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
					<p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
						Verifying secretary authorization...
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

				{/* Left Sidebar (DefenseDesk Design Language) */}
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
								<p className="text-xs text-indigo-100/80">College Secretary</p>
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
						Booking Management
					</p>
					<nav className="space-y-1.5">
						<button
							type="button"
							onClick={() => {
								setActiveNavTab("requests");
								setStatusFilter("all");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeNavTab === "requests" && statusFilter === "all"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Calendar className="h-4 w-4" />
							<span>All Requests</span>
							<span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
								{reservations.length}
							</span>
						</button>

						<button
							type="button"
							onClick={() => {
								setActiveNavTab("requests");
								setStatusFilter("Pending");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeNavTab === "requests" && statusFilter === "Pending"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Clock className="h-4 w-4 text-amber-300" />
							<span>Pending Requests</span>
							{pendingCount > 0 && (
								<span className="ml-auto rounded-full bg-amber-400/25 px-2 py-0.5 text-xs font-bold text-amber-200">
									{pendingCount}
								</span>
							)}
						</button>

						<button
							type="button"
							onClick={() => {
								setActiveNavTab("official-schedule");
								setStatusFilter("Approved");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeNavTab === "official-schedule"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<CheckCircle2 className="h-4 w-4 text-emerald-300" />
							<span>Official Schedule</span>
							<span className="ml-auto rounded-full bg-emerald-400/25 px-2 py-0.5 text-xs font-semibold text-emerald-200">
								{approvedCount}
							</span>
						</button>

						<button
							type="button"
							onClick={() => {
								setActiveNavTab("rooms");
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeNavTab === "rooms"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Building2 className="h-4 w-4" />
							<span>Rooms & Venues</span>
							<span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
								{availableRoomNames.length}
							</span>
						</button>
					</nav>

					{/* Policy Callout */}
					<div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4">
						<div className="mb-2 flex items-center gap-2">
							<ShieldCheck className="h-4 w-4 text-emerald-300" />
							<span className="text-xs font-semibold tracking-wide text-white">Conflict Guard</span>
						</div>
						<p className="text-xs leading-5 text-indigo-100/80">
							The system validates room and time slots before approving or rescheduling to prevent overlapping defense sessions.
						</p>
					</div>

					{/* User Profile */}
					<div className="mt-auto border-t border-white/15 pt-5">
						<div className="flex items-center gap-3 px-1">
							<div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white shadow-xs">
								{account?.firstName?.charAt(0) || "S"}
								{account?.lastName?.charAt(0) || "J"}
							</div>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-white">
									{account?.firstName || "Sarah"} {account?.lastName || "Jenkins"}
								</p>
								<p className="truncate text-xs text-indigo-200">College Secretary</p>
							</div>
						</div>
						<button
							type="button"
							onClick={handleLogout}
							className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-3 py-2.5 text-sm font-medium text-indigo-100 transition hover:bg-white/10 hover:text-white"
						>
							<LogOut className="h-4 w-4" />
							<span>Sign out</span>
						</button>
					</div>
				</aside>

				{/* Main Content Area */}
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
									<h1 className="text-base font-bold sm:text-lg">
										{activeNavTab === "official-schedule"
											? "Official Published Schedule"
											: activeNavTab === "rooms"
											? "Defense Venues & Capacity"
											: "Defense Reservation Management"}
									</h1>
									<span className="hidden items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 sm:inline-flex">
										<ShieldCheck className="h-3 w-3" /> Secretary Portal
									</span>
								</div>
								<p className="text-xs text-zinc-500 dark:text-zinc-400">
									College Academic Affairs · Defense Room Scheduling Desk
								</p>
							</div>
						</div>

						{/* Top Right Controls */}
						<div className="flex items-center gap-3">
							<button
								type="button"
								onClick={() => loadAllData(true)}
								disabled={isRefreshing}
								title="Refresh reservations"
								className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-xs transition hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
							>
								<RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-indigo-600" : ""}`} />
								<span className="hidden sm:inline">Refresh</span>
							</button>

							{/* Profile Menu */}
							<details className="group relative">
								<summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-zinc-200 bg-white p-1 pr-2.5 outline-none transition hover:border-indigo-300 dark:border-white/10 dark:bg-zinc-900">
									<div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
										{account?.firstName?.charAt(0) || "S"}
										{account?.lastName?.charAt(0) || "J"}
									</div>
									<div className="hidden text-left sm:block">
										<p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
											{account?.firstName || "Sarah"} {account?.lastName || "Jenkins"}
										</p>
										<p className="text-[10px] text-zinc-500 dark:text-zinc-400">Secretary</p>
									</div>
									<ChevronRight className="hidden h-3.5 w-3.5 text-zinc-400 transition group-open:rotate-90 sm:block" />
								</summary>
								<div className="absolute right-0 z-40 mt-2 w-60 rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-xl dark:border-white/10 dark:bg-zinc-900">
									<div className="border-b border-zinc-100 px-3 py-2 dark:border-white/10">
										<p className="text-sm font-semibold">
											{account?.firstName} {account?.lastName}
										</p>
										<p className="text-xs text-zinc-500 dark:text-zinc-400">{account?.email}</p>
										<span className="mt-1.5 inline-block rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-400">
											Role: SECRETARY
										</span>
									</div>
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

					{/* Main Dashboard Body */}
					<main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
						{/* Banner Overview / Metrics (SEC-03) */}
						<section className="mb-6 rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-900 p-6 text-white shadow-md dark:border-white/10 sm:p-8">
							<div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
								<div className="max-w-2xl">
									<div className="mb-2 flex items-center gap-2">
										<span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
											<Sparkles className="h-3.5 w-3.5 text-amber-300" /> College Defense Coordination
										</span>
										<span className="text-xs text-indigo-200">
											Refreshed: {lastUpdated}
										</span>
									</div>
									<h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
										Welcome, {account?.firstName || "Secretary"}
									</h2>
									<p className="mt-2 text-sm leading-6 text-indigo-100/90 sm:text-base">
										Evaluate incoming room reservation requests, prevent scheduling conflicts, reschedule defense sessions, and maintain the department&apos;s official defense calendar.
									</p>
								</div>

								{/* Metric Cards (SEC-03) */}
								<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">
									<div
										onClick={() => {
											setActiveNavTab("requests");
											setStatusFilter("Pending");
										}}
										className="cursor-pointer rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs transition hover:bg-white/15"
									>
										<p className="text-xs font-medium text-amber-200">Pending Review</p>
										<p className="mt-1 text-2xl font-bold text-amber-300">{pendingCount}</p>
										<p className="text-[10px] text-indigo-200/80">Needs action</p>
									</div>

									<div
										onClick={() => {
											setActiveNavTab("official-schedule");
											setStatusFilter("Approved");
										}}
										className="cursor-pointer rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs transition hover:bg-white/15"
									>
										<p className="text-xs font-medium text-emerald-200">Approved</p>
										<p className="mt-1 text-2xl font-bold text-emerald-300">{approvedCount}</p>
										<p className="text-[10px] text-indigo-200/80">Confirmed</p>
									</div>

									<div
										onClick={() => {
											setActiveNavTab("requests");
											setStatusFilter("Rescheduled");
										}}
										className="cursor-pointer rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs transition hover:bg-white/15"
									>
										<p className="text-xs font-medium text-indigo-200">Rescheduled</p>
										<p className="mt-1 text-2xl font-bold">{rescheduledCount}</p>
										<p className="text-[10px] text-indigo-200/80">Adjusted</p>
									</div>

									<div
										onClick={() => {
											setActiveNavTab("requests");
											setStatusFilter("Rejected");
										}}
										className="cursor-pointer rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs transition hover:bg-white/15"
									>
										<p className="text-xs font-medium text-rose-200">Rejected</p>
										<p className="mt-1 text-2xl font-bold text-rose-300">{rejectedCount}</p>
										<p className="text-[10px] text-indigo-200/80">Unapproved</p>
									</div>
								</div>
							</div>
						</section>

						{/* Section Content: REQUESTS OR OFFICIAL SCHEDULE */}
						{activeNavTab !== "rooms" && (
							<div className="space-y-4">
								{/* Search & Filters Controls (SEC-05) */}
								<div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-zinc-900 sm:p-5">
									<div className="flex flex-col gap-4">
										{/* Row 1: Search and Status Badges */}
										<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
											<div className="relative flex-1">
												<Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
												<input
													type="text"
													value={searchQuery}
													onChange={(e) => setSearchQuery(e.target.value)}
													placeholder="Search by title, group, proponent, room, or panelist..."
													className="h-10.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 pl-10 pr-9 text-xs sm:text-sm outline-none transition focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
												/>
												{searchQuery && (
													<button
														type="button"
														onClick={() => setSearchQuery("")}
														className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
													>
														<X className="h-4 w-4" />
													</button>
												)}
											</div>

											{/* Status Tabs */}
											{activeNavTab !== "official-schedule" && (
												<div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-white/10 dark:bg-zinc-800">
													{[
														{ id: "all", label: "All", count: reservations.length },
														{ id: "Pending", label: "Pending", count: pendingCount },
														{ id: "Approved", label: "Approved", count: approvedCount },
														{ id: "Rescheduled", label: "Rescheduled", count: rescheduledCount },
														{ id: "Rejected", label: "Rejected", count: rejectedCount },
													].map((tab) => (
														<button
															type="button"
															key={tab.id}
															onClick={() => setStatusFilter(tab.id)}
															className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
																statusFilter === tab.id
																	? "bg-white text-indigo-700 shadow-xs dark:bg-zinc-700 dark:text-white"
																	: "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
															}`}
														>
															<span>{tab.label}</span>
															<span
																className={`rounded-full px-1.5 py-0.2 text-[10px] ${
																	statusFilter === tab.id
																		? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200"
																		: "bg-zinc-200 text-zinc-600 dark:bg-zinc-600 dark:text-zinc-300"
																}`}
															>
																{tab.count}
															</span>
														</button>
													))}
												</div>
											)}
										</div>

										{/* Row 2: Secondary Filters (Room, Date) */}
										<div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-zinc-100 dark:border-white/5">
											<div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
												<SlidersHorizontal className="h-3.5 w-3.5" />
												<span>Filter By:</span>
											</div>

											{/* Room Filter */}
											<select
												aria-label="Filter by defense room"
												value={roomFilter}
												onChange={(e) => setRoomFilter(e.target.value)}
												className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 outline-none hover:border-zinc-300 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
											>
												<option value="all">All Rooms ({availableRoomNames.length})</option>
												{availableRoomNames.map((r) => (
													<option key={r} value={r}>
														{r}
													</option>
												))}
											</select>

											{/* Date Presets */}
											<div className="flex items-center gap-1">
												<button
													type="button"
													onClick={() => {
														setDateFilter("all");
														setCustomDate("");
													}}
													className={`h-8.5 rounded-lg px-2.5 text-xs font-medium transition ${
														dateFilter === "all"
															? "bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300"
															: "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
													}`}
												>
													All Dates
												</button>
												<button
													type="button"
													onClick={() => {
														setDateFilter("today");
														setCustomDate("");
													}}
													className={`h-8.5 rounded-lg px-2.5 text-xs font-medium transition ${
														dateFilter === "today"
															? "bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300"
															: "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
													}`}
												>
													Today
												</button>
											</div>

											{/* Custom Date Input */}
											<input
												type="date"
												aria-label="Filter by specific date"
												value={customDate}
												onChange={(e) => {
													setCustomDate(e.target.value);
													if (e.target.value) {
														setDateFilter("custom");
													} else {
														setDateFilter("all");
													}
												}}
												className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
											/>

											{/* Reset Button */}
											{(searchQuery || statusFilter !== "all" || roomFilter !== "all" || dateFilter !== "all") && (
												<button
													type="button"
													onClick={() => {
														setSearchQuery("");
														setStatusFilter("all");
														setRoomFilter("all");
														setDateFilter("all");
														setCustomDate("");
													}}
													className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
												>
													<X className="h-3.5 w-3.5" />
													<span>Reset filters</span>
												</button>
											)}
										</div>
									</div>
								</div>

								{/* Count Indicator */}
								<div className="flex items-center justify-between px-1">
									<p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
										Showing {filteredReservations.length} reservation request{filteredReservations.length === 1 ? "" : "s"}
									</p>
									<span className="text-[11px] text-zinc-400">
										Click any request to view complete evaluation details
									</span>
								</div>

								{/* Reservations Table View (SEC-04, SEC-06) */}
								<div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-white/10 dark:bg-zinc-900">
									<div className="overflow-x-auto">
										<table className="w-full text-left text-xs sm:text-sm">
											<thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300">
												<tr>
													<th className="px-4 py-3.5 sm:px-6">Requested Schedule</th>
													<th className="px-4 py-3.5">Venue & Room</th>
													<th className="px-4 py-3.5">Thesis Group & Title</th>
													<th className="px-4 py-3.5">Status</th>
													<th className="px-4 py-3.5 text-right sm:px-6">Secretary Actions</th>
												</tr>
											</thead>
											<tbody className="divide-y divide-zinc-200 dark:divide-white/10">
												{filteredReservations.length === 0 ? (
													<tr>
														<td colSpan={5} className="py-12 text-center text-zinc-500">
															No reservation requests match the current filters.
														</td>
													</tr>
												) : (
													filteredReservations.map((item) => {
														const isPending = item.status === "Pending";
														return (
															<tr
																key={item.id}
																onClick={() => setViewingRequest(item)}
																className={`cursor-pointer transition hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
																	isPending ? "bg-amber-50/20 dark:bg-amber-950/10" : ""
																}`}
															>
																{/* Schedule */}
																<td className="px-4 py-4 sm:px-6">
																	<div className="font-semibold text-zinc-900 dark:text-zinc-100">
																		{formatDate(item.defenseDate)}
																	</div>
																	<div className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
																		<Clock className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
																		<span>{item.timeSlot}</span>
																	</div>
																	<p className="mt-1 text-[10px] text-zinc-400">
																		Submitted {item.submittedAt}
																	</p>
																</td>

																{/* Room */}
																<td className="px-4 py-4">
																	<div className="font-semibold text-zinc-900 dark:text-zinc-100">
																		{item.room}
																	</div>
																	<p className="text-xs text-zinc-500">
																		Panel: {item.panelists.length} assigned
																	</p>
																</td>

																{/* Group & Title */}
																<td className="px-4 py-4 max-w-xs sm:max-w-md">
																	<div className="flex items-center gap-2">
																		<span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
																			{item.groupNumber}
																		</span>
																		<span className="text-xs font-semibold text-zinc-500">
																			{item.groupName}
																		</span>
																	</div>
																	<p className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
																		{item.thesisTitle}
																	</p>
																	<p className="text-xs text-zinc-400 line-clamp-1">
																		Proponents: {item.proponents.join(", ")}
																	</p>
																</td>

																{/* Status Badge */}
																<td className="px-4 py-4">
																	<span
																		className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
																			item.status === "Approved"
																				? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
																				: item.status === "Pending"
																				? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
																				: item.status === "Rescheduled"
																				? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
																				: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
																		}`}
																	>
																		<span
																			className={`h-1.5 w-1.5 rounded-full ${
																				item.status === "Approved"
																					? "bg-emerald-500"
																					: item.status === "Pending"
																					? "bg-amber-500"
																					: item.status === "Rescheduled"
																					? "bg-indigo-500"
																					: "bg-rose-500"
																			}`}
																		/>
																		{item.status}
																	</span>
																</td>

																{/* Actions (SEC-07, SEC-08, SEC-09) */}
																<td className="px-4 py-4 text-right sm:px-6">
																	<div
																		className="flex items-center justify-end gap-1.5"
																		onClick={(e) => e.stopPropagation()}
																	>
																		{item.status !== "Approved" && (
																			<button
																				type="button"
																				onClick={() => handleApproveReservation(item)}
																				title="Approve reservation"
																				className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
																			>
																				<Check className="h-3.5 w-3.5" />
																				<span className="hidden sm:inline">Approve</span>
																			</button>
																		)}

																		{item.status !== "Approved" && item.status !== "Rejected" && (
																			<button
																				type="button"
																				onClick={() => openRejectModal(item)}
																				title="Reject reservation"
																				className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
																			>
																				<X className="h-3.5 w-3.5" />
																				<span className="hidden sm:inline">Reject</span>
																			</button>
																		)}

																		<button
																			type="button"
																			onClick={() => openRescheduleModal(item)}
																			title="Propose / change room or time"
																			className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-300"
																		>
																			<CalendarClock className="h-3.5 w-3.5" />
																			<span className="hidden sm:inline">Reschedule</span>
																		</button>

																		<button
																			type="button"
																			onClick={() => setViewingRequest(item)}
																			title="View full docket"
																			className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
																		>
																			<Eye className="h-4 w-4" />
																		</button>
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
						{/* ROOMS & VENUES OVERVIEW (SEC-14)                          */}
						{/* ========================================================= */}
						{activeNavTab === "rooms" && (
							<div className="space-y-4">
								<div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-zinc-900 shadow-xs">
									<h3 className="text-base font-bold sm:text-lg">Available Defense Venues & Specifications</h3>
									<p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
										Official list of rooms available for scheduling defenses, location details, and capacity.
									</p>

									<div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
										{[
											{
												name: "Thesis Room A",
												building: "Administration Building",
												floor: "3rd Floor, Room 304",
												capacity: "20 Attendees",
												equipment: ["Interactive Smart Screen", "Dual HDMI Hub", "Conference Speakerphone", "Air Conditioning"],
												status: "Active",
											},
											{
												name: "Thesis Room B",
												building: "Engineering Building",
												floor: "4th Floor, Room 412",
												capacity: "18 Attendees",
												equipment: ["Overhead Projector", "Display Podium", "Wireless Mic System", "Air Conditioning"],
												status: "Active",
											},
											{
												name: "Conference Room C",
												building: "Science & Technology Hall",
												floor: "2nd Floor, Room 208",
												capacity: "15 Attendees",
												equipment: ["4K Projector", "HDMI & USB-C Display", "Hi-Fi Audio & Lapel Mics", "Air Conditioning"],
												status: "Active",
											},
											{
												name: "Seminar Hall 1",
												building: "Main Academic Building",
												floor: "1st Floor, Room 102",
												capacity: "50 Attendees",
												equipment: ["Motorized Screen", "Dual Projectors", "Sound System", "Stage Lighting", "Air Conditioning"],
												status: "Maintenance",
											},
										].map((v) => (
											<div
												key={v.name}
												className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 dark:border-white/10 dark:bg-zinc-800"
											>
												<div className="flex items-center justify-between">
													<h4 className="font-bold text-zinc-900 dark:text-zinc-100">{v.name}</h4>
													<span
														className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
															v.status === "Active"
																? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
																: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
														}`}
													>
														{v.status}
													</span>
												</div>
												<p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
													{v.building} · {v.floor}
												</p>
												<p className="mt-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
													Capacity: {v.capacity}
												</p>
												<div className="mt-3">
													<p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
														Equipment Amenities:
													</p>
													<div className="mt-1.5 flex flex-wrap gap-1">
														{v.equipment.map((eq) => (
															<span
																key={eq}
																className="rounded bg-white px-2 py-0.5 text-[10px] text-zinc-700 shadow-2xs dark:bg-zinc-700 dark:text-zinc-200"
															>
																✓ {eq}
															</span>
														))}
													</div>
												</div>
											</div>
										))}
									</div>
								</div>
							</div>
						)}
					</main>
				</div>
			</div>

			{/* ========================================================= */}
			{/* MODAL 1: VIEW DETAILS (SEC-06, SEC-11, SEC-12)            */}
			{/* ========================================================= */}
			{viewingRequest && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setViewingRequest(null)}
				>
					<div
						className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-start justify-between border-b border-zinc-200 pb-4 dark:border-white/10">
							<div>
								<div className="flex items-center gap-2">
									<span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
										{viewingRequest.id}
									</span>
									<span
										className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
											viewingRequest.status === "Approved"
												? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
												: viewingRequest.status === "Pending"
												? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
												: viewingRequest.status === "Rescheduled"
												? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
												: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
										}`}
									>
										{viewingRequest.status}
									</span>
								</div>
								<h3 className="mt-1.5 text-lg font-bold sm:text-xl">
									Reservation Request Docket
								</h3>
							</div>
							<button
								type="button"
								onClick={() => setViewingRequest(null)}
								aria-label="Close modal"
								className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="mt-5 space-y-5 text-xs sm:text-sm">
							{/* Thesis Title */}
							<div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-950/50 dark:bg-indigo-950/20">
								<p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
									Research Title
								</p>
								<h4 className="mt-1 font-bold text-zinc-900 dark:text-zinc-100">
									{viewingRequest.thesisTitle}
								</h4>
								<p className="mt-1 text-xs text-zinc-500">
									<b>Requesting Group:</b> {viewingRequest.groupNumber} ({viewingRequest.groupName})
								</p>
							</div>

							{/* Schedule & Venue */}
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-zinc-800">
									<p className="text-xs text-zinc-400 font-semibold">Defense Schedule</p>
									<p className="mt-1 font-bold text-zinc-900 dark:text-zinc-100">
										{formatDate(viewingRequest.defenseDate)}
									</p>
									<p className="text-xs text-indigo-600 dark:text-indigo-400">
										{viewingRequest.timeSlot}
									</p>
								</div>
								<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-zinc-800">
									<p className="text-xs text-zinc-400 font-semibold">Selected Room</p>
									<p className="mt-1 font-bold text-zinc-900 dark:text-zinc-100">
										{viewingRequest.room}
									</p>
									<p className="text-xs text-zinc-500">
										Submitted: {viewingRequest.submittedAt}
									</p>
								</div>
							</div>

							{/* Proponents */}
							<div>
								<p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
									Proponents
								</p>
								<div className="flex flex-wrap gap-1.5">
									{viewingRequest.proponents.map((p) => (
										<span
											key={p}
											className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
										>
											{p}
										</span>
									))}
								</div>
							</div>

							{/* Panelists */}
							<div>
								<p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
									Assigned Panel Members
								</p>
								<div className="flex flex-wrap gap-1.5">
									{viewingRequest.panelists.map((panelist) => (
										<span
											key={panelist}
											className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
										>
											<span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-100 text-[9px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
												{getInitials(panelist)}
											</span>
											<span>{panelist}</span>
										</span>
									))}
								</div>
							</div>

							{/* Notes & Remarks (SEC-12) */}
							{viewingRequest.notes && (
								<div className="rounded-xl bg-zinc-50 p-3 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
									<b>Group Proponents Note:</b> {viewingRequest.notes}
								</div>
							)}

							{viewingRequest.secretaryRemarks && (
								<div className="rounded-xl border border-violet-100 bg-violet-50/60 p-3 text-xs text-violet-900 dark:border-violet-950/60 dark:bg-violet-950/30 dark:text-violet-200">
									<b>Secretary Remarks:</b> {viewingRequest.secretaryRemarks}
								</div>
							)}
						</div>

						{/* Action Buttons in Modal */}
						<div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-zinc-200 pt-4 dark:border-white/10">
							{viewingRequest.status !== "Approved" && (
								<button
									type="button"
									onClick={() => handleApproveReservation(viewingRequest)}
									className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
								>
									Approve Request
								</button>
							)}

							{viewingRequest.status !== "Approved" && viewingRequest.status !== "Rejected" && (
								<button
									type="button"
									onClick={() => openRejectModal(viewingRequest)}
									className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-700"
								>
									Reject Request
								</button>
							)}

							<button
								type="button"
								onClick={() => openRescheduleModal(viewingRequest)}
								className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
							>
								Reschedule
							</button>

							<button
								type="button"
								onClick={() => setViewingRequest(null)}
								className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
							>
								Close
							</button>
						</div>
					</div>
				</div>
			)}

			{/* ========================================================= */}
			{/* MODAL 2: REJECT WITH REMARKS (SEC-08 & SEC-12)            */}
			{/* ========================================================= */}
			{rejectingRequest && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setRejectingRequest(null)}
				>
					<div
						className="relative w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-start justify-between">
							<div className="flex items-center gap-3">
								<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
									<XCircle className="h-5 w-5" />
								</div>
								<div>
									<h3 className="text-lg font-bold">Reject Reservation</h3>
									<p className="text-xs text-zinc-500">Provide explanation for group proponents</p>
								</div>
							</div>
							<button
								type="button"
								onClick={() => setRejectingRequest(null)}
								aria-label="Close modal"
								className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleConfirmReject} className="mt-5 space-y-4">
							<div className="rounded-xl bg-zinc-50 p-3 text-xs dark:bg-zinc-800">
								<p className="font-bold text-zinc-900 dark:text-zinc-100">
									{rejectingRequest.groupNumber}: {rejectingRequest.thesisTitle}
								</p>
								<p className="mt-1 text-zinc-500">
									Requested: {rejectingRequest.room} on {formatDate(rejectingRequest.defenseDate)}
								</p>
							</div>

							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									Reason for Rejection <span className="text-red-500">*</span>
								</label>
								<textarea
									rows={3}
									required
									value={rejectRemarks}
									onChange={(e) => setRejectRemarks(e.target.value)}
									placeholder="e.g. Adviser manuscript signature missing. Please secure approval sheet and resubmit."
									className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 text-xs sm:text-sm outline-none focus:border-rose-500 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-rose-400"
								/>
							</div>

							<div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-white/5">
								<button
									type="button"
									onClick={() => setRejectingRequest(null)}
									className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
								>
									Cancel
								</button>
								<button
									type="submit"
									className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-700"
								>
									Confirm Rejection
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* ========================================================= */}
			{/* MODAL 3: RESCHEDULE RESERVATION (SEC-09 & SEC-10)         */}
			{/* ========================================================= */}
			{reschedulingRequest && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setReschedulingRequest(null)}
				>
					<div
						className="relative w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="flex items-start justify-between">
							<div className="flex items-center gap-3">
								<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
									<CalendarClock className="h-5 w-5" />
								</div>
								<div>
									<h3 className="text-lg font-bold">Reschedule Defense</h3>
									<p className="text-xs text-zinc-500">Reassign venue, date, or time slot</p>
								</div>
							</div>
							<button
								type="button"
								onClick={() => setReschedulingRequest(null)}
								aria-label="Close modal"
								className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleConfirmReschedule} className="mt-5 space-y-4">
							<div className="rounded-xl bg-zinc-50 p-3 text-xs dark:bg-zinc-800">
								<p className="font-bold text-zinc-900 dark:text-zinc-100">
									{reschedulingRequest.groupNumber}: {reschedulingRequest.thesisTitle}
								</p>
								<p className="mt-1 text-zinc-500">
									Current: {reschedulingRequest.room} · {formatDate(reschedulingRequest.defenseDate)} ({reschedulingRequest.timeSlot})
								</p>
							</div>

							{/* New Room */}
							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									Assign Room <span className="text-red-500">*</span>
								</label>
								<select
									value={rescheduleRoom}
									onChange={(e) => setRescheduleRoom(e.target.value)}
									className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
								>
									{availableRoomNames.map((r) => (
										<option key={r} value={r}>
											{r}
										</option>
									))}
								</select>
							</div>

							{/* New Date & Slot */}
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										Defense Date <span className="text-red-500">*</span>
									</label>
									<input
										type="date"
										required
										value={rescheduleDate}
										onChange={(e) => setRescheduleDate(e.target.value)}
										className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
									/>
								</div>

								<div>
									<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
										Time Slot <span className="text-red-500">*</span>
									</label>
									<select
										value={rescheduleTimeSlot}
										onChange={(e) => setRescheduleTimeSlot(e.target.value)}
										className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
									>
										{standardTimeSlots.map((slot) => (
											<option key={slot} value={slot}>
												{slot}
											</option>
										))}
									</select>
								</div>
							</div>

							{/* Remarks */}
							<div>
								<label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
									Secretary Explanation / Remarks (Optional)
								</label>
								<textarea
									rows={2}
									value={rescheduleRemarks}
									onChange={(e) => setRescheduleRemarks(e.target.value)}
									placeholder="e.g. Moved to Thesis Room A due to audiovisual setup in Room B."
									className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 p-2.5 text-xs sm:text-sm outline-none focus:border-indigo-600 focus:bg-white dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400"
								/>
							</div>

							<div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-white/5">
								<button
									type="button"
									onClick={() => setReschedulingRequest(null)}
									className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
								>
									Cancel
								</button>
								<button
									type="submit"
									className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
								>
									Save Rescheduled Session
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
