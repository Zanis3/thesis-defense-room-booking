"use client";

import { useState, useEffect, type SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import { getCurrentAccount, logoutAccount, getRooms, getPanelMembers, createReservation, getMyReservations, updateReservation, deleteReservation, respondToReschedule } from "@/lib/api";

interface Panelist {
	name: string;
	role: string;
	initials: string;
}

interface PanelAccount {
	email: string;
	firstName: string;
	lastName: string;
	id: string;
}

interface Reservation {
    id: string;
    groupLeaderName: string;
    groupNumber: string;
    groupName: string;
    groupSection: string;
    defenseDate: string;
    roomId: string;
    room: string;
    timeSlot: string;
    thesisTitle: string;
    panelists: string[];
    status: "Pending" | "Approved" | "Rejected" | "Reschedule Proposed" | "Rescheduled";
    submittedAt: string;
    notes?: string;
    proposedDate?: string;
    proposedStartTime?: string;
    proposedEndTime?: string;
    proposedRoomId?: string;
    proposedRoomName?: string;
}

const timeSlots = [
	"9:00 AM – 10:00 AM",
	"10:00 AM – 11:00 AM",
	"11:00 AM – 12:00 PM",
	"12:00 PM – 1:00 PM",
	"1:00 PM – 2:00 PM",
	"2:00 PM – 3:00 PM",
	"3:00 PM – 4:00 PM",
];

const panelists: Panelist[] = [
	{ name: "Dr. Maria Santos", role: "Research Adviser", initials: "MS" },
	{ name: "Prof. Daniel Reyes", role: "Panel Member", initials: "DR" },
	{ name: "Dr. Elaine Cruz", role: "Panel Member", initials: "EC" },
	{ name: "Prof. James Lim", role: "Panel Member", initials: "JL" },
];



function formatDate(dateStr: string) {
	if (!dateStr) return "";
	try {
		const [year, month, day] = dateStr.split("-").map(Number);
		const date = new Date(year, month - 1, day);
		return date.toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			year: "numeric",
		});
	} catch {
		return dateStr;
	}
}

function formatBackendTime(value?: string): string {
    if (!value) return "";

    const [hourText, minuteText = "00"] = value.split(":");
    const hour = Number(hourText);

    if (!Number.isFinite(hour)) return value;

    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${minuteText} ${period}`;
}

function formatBackendTimeSlot(start?: string, end?: string): string {
    if (!start || !end) return "";
    return `${formatBackendTime(start)} – ${formatBackendTime(end)}`;
}

function mapReservationRecord(item: any): Reservation {
    const statusMap: Record<string, Reservation["status"]> = {
        PENDING: "Pending",
        APPROVED: "Approved",
        REJECTED: "Rejected",
        RESCHEDULE_PROPOSED: "Reschedule Proposed",
        RESCHEDULED: "Rescheduled",
    };

    const rawStatus = String(item.status || "PENDING").toUpperCase();

    return {
        id: item.id || item.reservationId,
        groupLeaderName: item.groupLeaderName || "",
        groupNumber: item.groupNumber || "",
        groupName: item.groupName || "",
        groupSection: item.section || item.groupSection || "",
        defenseDate: item.defenseDate || "",
        roomId: item.roomId || "",
        room: item.roomName || item.room || item.roomId || "",
        timeSlot: item.timeSlot || formatBackendTimeSlot(item.startTime, item.endTime),
        thesisTitle: item.thesisTitle || "",
        panelists: item.panelists || item.panelMembers || [],
        status: statusMap[rawStatus] || "Pending",
        submittedAt: item.submittedAt
            ? new Date(item.submittedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                })
            : "Unknown",
        notes: item.secretaryFeedback || item.secretaryRemarks || item.notes || "",
        proposedDate: item.proposedDate || "",
        proposedStartTime: item.proposedStartTime || "",
        proposedEndTime: item.proposedEndTime || "",
        proposedRoomId: item.proposedRoomId || "",
        proposedRoomName: item.proposedRoomName || item.proposedRoomId || "",
    };
}

function StatusBadge({ status }: { status: Reservation["status"] }) {
    const styles: Record<Reservation["status"], string> = {
        Pending:
            "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
        Approved:
            "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
        Rejected:
            "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
        "Reschedule Proposed":
            "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300",
        Rescheduled:
            "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300",
    };

    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
        >
            {status}
        </span>
    );
}

function getLocalDateString(date = new Date()): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function parseSlotStartMinutes(slot: string): number | null {
	// Matches strings like "9:00 AM – 10:00 AM" or "1:00 PM - 2:00 PM"
	const match = slot.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i);
	if (!match) return null;

	let hours = Number(match[1]);
	const minutes = Number(match[2]);
	const period = match[3].toUpperCase();

	if (period === "AM" && hours === 12) hours = 0;
	if (period === "PM" && hours !== 12) hours += 12;

	return hours * 60 + minutes;
}

function getTimeRange(slot: string) {
    const startMinutes = parseSlotStartMinutes(slot);

    if (startMinutes === null) {
        throw new Error("Invalid time slot.");
    }

    const endMinutes = startMinutes + 60;

    const formatTime = (minutes: number) => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;

        return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
    };

    return {
        startTime: formatTime(startMinutes),
        endTime: formatTime(endMinutes),
    };
}

function isSlotInPastForDate(slot: string, selectedDate: string, now = new Date()): boolean {
	if (!selectedDate) return false;
	const today = getLocalDateString(now);
	if (selectedDate !== today) return false;

	const startMinutes = parseSlotStartMinutes(slot);
	if (startMinutes === null) return false;

	const currentMinutes = now.getHours() * 60 + now.getMinutes();
	return startMinutes <= currentMinutes;
}

function getFirstAvailableTimeSlot(selectedDate: string, now = new Date()): string {
	return (
		timeSlots.find((slot) => !isSlotInPastForDate(slot, selectedDate, now)) ??
		timeSlots[timeSlots.length - 1]
	);
}

export default function UserDashboardPage() {
	const router = useRouter();
	const [sidebarOpen, setSidebarOpen] = useState(true);
	const [activeNav, setActiveNav] = useState("schedule");

	// Reservations state
	const [reservations, setReservations] = useState<Reservation[]>([]);
	const [filterStatus, setFilterStatus] = useState<"all" | Reservation["status"]>("all");
	const [searchQuery, setSearchQuery] = useState("");

	// Modal State for New/Edit Reservation Form
	const [isFormModalOpen, setIsFormModalOpen] = useState(false);
	const [formMode, setFormMode] = useState<"create" | "edit">("create");
	const [editingReservationId, setEditingReservationId] = useState<string | null>(null);

	// Form input states
	const [formGroupNumber, setFormGroupNumber] = useState("");
	const [formGroupName, setFormGroupName] = useState("");
	const [formSection, setFormSection] = useState("");
	const [formDate, setFormDate] = useState("");
	const [formRoom, setFormRoom] = useState("");
	const [formTimeSlot, setFormTimeSlot] = useState(timeSlots[3]);
	const [formThesisTitle, setFormThesisTitle] = useState("AI-Powered Smart Campus Defense System");
	const [formSelectedPanelists, setFormSelectedPanelists] = useState<string[]>([]);
	const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

	// Panel Accounts
	const [panelAccounts, setPanelAccounts] = useState<PanelAccount[]>([]);
	const [loadingPanelAccounts, setLoadingPanelAccounts] = useState(true);
	const [panelAccountsError, setPanelAccountsError] = useState("");

	// Modal State for View Details
	const [viewingReservation, setViewingReservation] = useState<Reservation | null>(null);

	// reschedule proposal
	const [isRespondingToProposal, setIsRespondingToProposal] = useState(false);
	
	// session
	const [account, setAccount] = useState<any>(null);
	const [checkingAuth, setCheckingAuth] = useState(true);

	useEffect(() => {
		async function checkAuthentication() {
		try {
			const result = await getCurrentAccount();
			setAccount(result.account);
			if (result.account?.role === "PANEL_MEMBER") {
				router.replace("/panel-dashboard");
				return;
			}
			if (result.account?.role === "ADMIN") {
				router.replace("/admin-dashboard");
				return;
			}
			if (result.account?.role === "SECRETARY") {
				router.replace("/secretary-dashboard");
				return;
			}
		} catch (error) {
			router.replace("/");
		} finally {
			setCheckingAuth(false);
		}
		}

		checkAuthentication();
	}, [router]);

	//time validation
	const [today, setToday] = useState("");

	useEffect(() => {
		setToday(getLocalDateString(new Date()));
	}, []);

	// get rooms
	const [rooms, setRooms] = useState<any[]>([]);

	useEffect(() => {
		async function loadRooms() {
			try {
				const data = await getRooms();
				setRooms(data.rooms);
			} catch (error) {
				console.error("Failed to load rooms:", error);
			}
		}

		loadRooms();
	}, []);

	// get panel member accounts
	useEffect(() => {
		async function loadPanelAccounts() {
			try {
				setLoadingPanelAccounts(true);
				setPanelAccountsError("");

				const data = await getPanelMembers();
				setPanelAccounts(data.accounts || []);
			} catch (error) {
				console.error("Failed to load panel members:", error);
				setPanelAccountsError(
					error instanceof Error
						? error.message
						: "Unable to retrieve panel members."
				);
			} finally {
				setLoadingPanelAccounts(false);
			}
		}

		loadPanelAccounts();
	}, []);

	useEffect(() => {
		if (account?.role !== "GROUP_LEADER") return;

		let cancelled = false;

		async function loadReservations() {
			try {
				const records = await getMyReservations();

				if (cancelled) return;

				setReservations(records.map(mapReservationRecord));
			} catch (error) {
				if (cancelled) return;

				console.error("Failed to load reservations:", error);
				Swal.fire({
					icon: "error",
					title: "Unable to Load Reservations",
					text: error instanceof Error
						? error.message
						: "Please try again later.",
				});
			}
		}

		loadReservations();

		return () => {
			cancelled = true;
		};
	}, [account?.role]);

	// Open create modal if URL hash is #new-request
	useEffect(() => {
		const handleHash = () => {
			if (window.location.hash === "#new-request") {
				openCreateModal();
			}
		};

		handleHash();
		window.addEventListener("hashchange", handleHash);
		return () => window.removeEventListener("hashchange", handleHash);
	}, []);

	// Handle escape key to close modals
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				if (isFormModalOpen) closeFormModal();
				if (viewingReservation) setViewingReservation(null);
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [isFormModalOpen, viewingReservation]);

	// handler for reschedule proposal
	async function handleRescheduleResponse(action: "ACCEPT" | "DECLINE") {
		if (!viewingReservation) return;

		const result = await Swal.fire({
			title: action === "ACCEPT" ? "Accept Reschedule Proposal?" : "Decline Reschedule Proposal?",
			text: action === "ACCEPT"
				? "Your reservation will be moved to the proposed schedule."
				: "Your original reservation schedule will remain unchanged.",
			icon: "question",
			showCancelButton: true,
			confirmButtonText: action === "ACCEPT" ? "Yes, accept" : "Yes, decline",
			cancelButtonText: "Cancel",
			reverseButtons: true,
		});

		if (!result.isConfirmed) return;

		try {
			setIsRespondingToProposal(true);

			await respondToReschedule(viewingReservation.id, action);

			const updatedRecords = await getMyReservations();
			const updatedReservations = updatedRecords.map(mapReservationRecord);

			setReservations(updatedReservations);

			const updatedViewingReservation = updatedReservations.find(
				(reservation: Reservation) => reservation.id === viewingReservation.id
			);

			if (updatedViewingReservation) {
				setViewingReservation(updatedViewingReservation);
			} else {
				setViewingReservation(null);
			}

			await Swal.fire({
				title: "Success!",
				text: action === "ACCEPT"
					? "The proposed schedule has been accepted."
					: "The proposal has been declined. Your reservation is pending Secretary review again.",
				icon: "success",
				confirmButtonText: "OK",
			});
		} catch (error) {
			await Swal.fire({
				title: "Something went wrong",
				text: error instanceof Error
					? error.message
					: "Failed to process your response.",
				icon: "error",
				confirmButtonText: "OK",
			});
		} finally {
			setIsRespondingToProposal(false);
		}
	}
	function openCreateModal() {
		setFormMode("create");
		setEditingReservationId(null);
		setFormGroupNumber("");
		setFormGroupName("");
		setFormSection("");
		setFormDate("");
		setFormRoom("");
		setFormTimeSlot(timeSlots[3]);
		setFormThesisTitle("Automated Thesis Defense Scheduling System");
		setFormSelectedPanelists([]);
		setFormErrors({});
		setActiveNav("new-request");
		setIsFormModalOpen(true);

		// date
		const currentDate = getLocalDateString(new Date());
		setToday(currentDate);
	}

	function openEditModal(reservation: Reservation) {
		setFormMode("edit");
		setEditingReservationId(reservation.id);

		setFormGroupNumber(reservation.groupNumber);
		setFormGroupName(reservation.groupName);
		setFormSection(reservation.groupSection);
		setFormDate(reservation.defenseDate);

		const matchedRoom = rooms.find(
			(room) =>
				room["room-id"] === reservation.roomId ||
				room["room-name"] === reservation.room ||
				room["room-id"] === reservation.room
		);

		setFormRoom(matchedRoom?.["room-id"] || "");

		setFormTimeSlot(reservation.timeSlot);
		setFormThesisTitle(reservation.thesisTitle);

		setFormSelectedPanelists(
			panelAccounts
				.filter(
					(panelist) =>
						reservation.panelists.includes(panelist.email) ||
						reservation.panelists.includes(
							`${panelist.firstName} ${panelist.lastName}`
						)
				)
				.map((panelist) => panelist.email)
		);

		setFormErrors({});
		setIsFormModalOpen(true);

		if (viewingReservation) {
			setViewingReservation(null);
		}
	}

	function closeFormModal() {
		setIsFormModalOpen(false);
		setEditingReservationId(null);
		setFormErrors({});
		setActiveNav("schedule");
		if (window.location.hash === "#new-request") {
			history.replaceState(null, "", window.location.pathname + "#schedule");
		}
	}

	function togglePanelist(email: string) {
		setFormSelectedPanelists(current => {
			if (current.includes(email)) {
				return current.filter(panelist => panelist !== email);
			}

			if (current.length >= 3) {
				return current;
			}

			return [...current, email];
		});
	}

	function validateForm() {
		const errors: { [key: string]: string } = {};
		if (!formGroupNumber.trim()) {
			errors.groupNumber = "Please enter a group number";
		}
		if (!formGroupName.trim()) {
			errors.groupName = "Please enter a group name";
		}
		if (!formSection.trim()) {
			errors.section = "Please enter your section";
		}
		if (!formDate) {
			errors.date = "Please select a defense date";
		}
		if (!formRoom) {
			errors.room = "Please select a preferred room";
		}
		if (!formTimeSlot) {
			errors.timeSlot = "Please select a time slot";
		}
		if (formSelectedPanelists.length === 0) {
			errors.panelists = "Please select at least one panel member";
		}
		setFormErrors(errors);
		return Object.keys(errors).length === 0;
	}

	async function handleFormSubmit(e: SyntheticEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!validateForm()) {
			return;
		}


		if (formMode === "create" || formMode === "edit") {
			try {
				const { startTime, endTime } = getTimeRange(formTimeSlot);

				const payload = {
					groupNumber: formGroupNumber.trim(),
					groupName: formGroupName.trim(),
					section: formSection.trim(),
					thesisTitle: formThesisTitle.trim(),
					roomId: formRoom,
					defenseDate: formDate,
					startTime,
					endTime,
					panelMembers: formSelectedPanelists,
				};

				if (formMode === "create") {
					await createReservation(payload);
				} else {
					if (!editingReservationId) {
						throw new Error("Reservation ID is missing.");
					}

					await updateReservation(editingReservationId, payload);
				}

				closeFormModal();

				await getMyReservations().then((items) => {
					setReservations(items.map(mapReservationRecord));
				});

				await Swal.fire({
					icon: "success",
					title: formMode === "create"
						? "Reservation Submitted!"
						: "Reservation Updated!",
					text: formMode === "create"
						? "Your reservation request has been submitted successfully."
						: "Your reservation request has been updated successfully.",
					confirmButtonText: "OK",
					confirmButtonColor: "#4f46e5",
				});

			} catch (error) {
				console.error("Reservation submission failed:", error);

				await Swal.fire({
					icon: "error",
					title: formMode === "create"
						? "Submission Failed"
						: "Update Failed",
					text: error instanceof Error
						? error.message
						: "Something went wrong. Please try again.",
					confirmButtonColor: "#4f46e5",
				});
			}
		}
	}

	async function handleDeleteReservation(reservation: Reservation) {
		const confirmation = await Swal.fire({
			title: "Delete Reservation?",
			text: `Are you sure you want to delete the reservation for ${reservation.groupName}? This action cannot be undone.`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonText: "Yes, delete it",
			cancelButtonText: "Cancel",
			confirmButtonColor: "#dc2626",
		});

		if (!confirmation.isConfirmed) return;

		try {
			await deleteReservation(reservation.id);

			// Refresh the reservation list from DynamoDB.
			const items = await getMyReservations();
			setReservations(items.map(mapReservationRecord));

			// Close the details modal if this reservation is currently open.
			if (viewingReservation?.id === reservation.id) {
			setViewingReservation(null);
			}

			await Swal.fire({
			icon: "success",
			title: "Reservation Deleted",
			text: "Your reservation has been successfully deleted.",
			});
		} catch (error) {
			console.error("Delete reservation error:", error);

			await Swal.fire({
			icon: "error",
			title: "Deletion Failed",
			text:
				error instanceof Error
				? error.message
				: "Unable to delete the reservation.",
			});
		}
	}

	async function handleLogout() {
		const result = await Swal.fire({
			title: "Log out?",
			text: "Are you sure you want to log out?",
			icon: "warning",
			showCancelButton: true,
			confirmButtonText: "Yes, log out",
			cancelButtonText: "Stay logged in",
			confirmButtonColor: "#4f46e5",
			cancelButtonColor: "#64748b",
			reverseButtons: true,
		});

		if (result.isConfirmed) {
			try {
			await logoutAccount();
			setAccount(null);
			router.replace("/");
			} catch (error) {
			Swal.fire({
				title: "Logout failed",
				text: "Unable to end your session. Please try again.",
				icon: "error",
				confirmButtonColor: "#4f46e5",
			});
			}
		}
	}

	const pendingCount = reservations.filter((r) => r.status === "Pending").length;
	const approvedCount = reservations.filter((r) => r.status === "Approved").length;
	const rejectedCount = reservations.filter((r) => r.status === "Rejected").length;
	const rescheduleProposedCount = reservations.filter(
		(r) => r.status === "Reschedule Proposed"
	).length;
	const rescheduledCount = reservations.filter(
		(r) => r.status === "Rescheduled"
	).length;

	const filteredReservations = reservations.filter((res) => {
		if (filterStatus !== "all" && res.status !== filterStatus) return false;
		if (searchQuery.trim()) {
			const query = searchQuery.toLowerCase();
			const matchRoom = res.room.toLowerCase().includes(query);
			const matchTitle = res.thesisTitle.toLowerCase().includes(query);
			const matchId = res.id.toLowerCase().includes(query);
			const matchPanel = res.panelists.some((p) => p.toLowerCase().includes(query));
			if (!matchRoom && !matchTitle && !matchId && !matchPanel) return false;
		}
		return true;
	});

	// check auth
	if (checkingAuth) {
		return (
		<div className="flex min-h-screen items-center justify-center">
			<p className="text-sm text-zinc-500">
			Checking your session...
			</p>
		</div>
		);
	}

	if (!account) {
		return null;
	}
	return (
		<main className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-[#0a0a0a] dark:text-zinc-100">
			<div className="flex min-h-screen">
				{sidebarOpen && (
					<button
						type="button"
						aria-label="Close sidebar"
						onClick={() => setSidebarOpen(false)}
						className="fixed inset-0 z-30 bg-zinc-950/30 lg:hidden"
					/>
				)}
				<aside
					className={`${
						sidebarOpen ? "fixed inset-y-0 left-0 z-40 flex lg:sticky" : "hidden lg:hidden"
					} h-screen w-64 shrink-0 flex-col overflow-y-auto bg-indigo-700 px-5 py-7 text-white`}
				>
					<div className="mb-12 flex items-center justify-between gap-3 px-2">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">
								D
							</div>
							<div>
								<p className="font-semibold tracking-tight">DefenseDesk</p>
								<p className="text-xs text-indigo-100/75">Room reservations</p>
							</div>
						</div>
					</div>
					<p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-200">
						Workspace
					</p>
					<nav className="space-y-1">
						<a
							href="#schedule"
							aria-current={activeNav === "schedule" ? "page" : undefined}
							onClick={() => setActiveNav("schedule")}
							className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
								activeNav === "schedule"
									? "bg-white/15 font-medium text-white shadow-sm"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<span className="text-base">▦</span> My schedule
							<span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
								{reservations.length}
							</span>
						</a>
					</nav>

					<div className="mt-6 border-t border-white/15 pt-5">
						<div className="flex items-center gap-3">
							<div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white">
								{account.firstName?.charAt(0)}
								{account.lastName?.charAt(0)}
							</div>
							<div>
								<p className="text-sm font-medium">
									{account.firstName} {account.lastName}
								</p>
								<p className="text-xs text-indigo-100/75">
									{account.role === "GROUP_LEADER"
									? "Thesis Group Leader"
									: account.role}
								</p>
							</div>
						</div>
						<button
							type="button"
							onClick={handleLogout}
							className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2.5 text-sm font-medium text-indigo-100 transition hover:bg-white/10 hover:text-white"
						>
							<span aria-hidden="true">↪</span> Log out
						</button>
					</div>
				</aside>

				<div className="min-w-0 flex-1">
					<header className="flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-zinc-900 sm:px-8">
						<div className="flex items-center gap-3">
							<button
								type="button"
								aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
								title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
								onClick={() => setSidebarOpen((open) => !open)}
								className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-lg font-semibold text-indigo-600 transition hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-400"
							>
								<span aria-hidden="true" className="leading-none">
									☰
								</span>
							</button>
							<div>
								<p className="text-sm font-semibold">Thesis Defense Portal</p>
								<p className="text-xs text-zinc-500 dark:text-zinc-400">Semester room bookings</p>
							</div>
						</div>
						<details className="group relative">
							<summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-zinc-200 bg-white p-1 pr-2 outline-none transition hover:border-indigo-200 dark:border-white/10 dark:bg-zinc-900 lg:border-0 lg:bg-transparent lg:p-0">
								<div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
									{account.firstName?.charAt(0)}
									{account.lastName?.charAt(0)}
								</div>
								<div className="hidden leading-tight sm:block">
									<p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">{account.firstName} {account.lastName}</p>
									<p className="text-[10px] text-zinc-500 dark:text-zinc-400">Group Leader</p>
								</div>
								<span className="hidden px-1 text-xs text-zinc-400 transition group-open:rotate-180 sm:block">
									⌄
								</span>
							</summary>
							<div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-zinc-200 bg-white p-2 shadow-lg dark:border-white/10 dark:bg-zinc-900">
								<div className="mb-1 border-b border-zinc-100 px-3 py-2 dark:border-white/10">
									<p className="text-sm font-semibold">{account.firstName} {account.lastName}</p>
									<p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{account.email}</p>
								</div>
								<button
									type="button"
									className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/10"
								>
									<span aria-hidden="true">♙</span> View profile
								</button>
								<button
									type="button"
									onClick={handleLogout}
									className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
								>
									<span aria-hidden="true">↪</span> Log out
								</button>
							</div>
						</details>
					</header>

					<div className="mx-auto max-w-7xl px-5 py-8 sm:px-8" id="overview">
						{/* Hero Header */}
						<div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
							<div>
								<p className="mb-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
									RESERVE ROOMS FOR YOUR THESIS DEFENSE
								</p>
								<h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Good day, {account.firstName}!</h1>
								<p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
									Manage your defense room reservations and view pending approval status.
								</p>
							</div>
							<button
								type="button"
								onClick={openCreateModal}
								className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 dark:shadow-none"
							>
								<span className="text-base font-bold">＋</span> New reservation
							</button>
						</div>

						{/* Overview Statistics Cards */}
						<section aria-label="System overview" className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
							<article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
								<div className="flex items-start justify-between">
									<span className="text-sm text-slate-500 dark:text-zinc-400">Total Reservations</span>
									<span className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
										▦
									</span>
								</div>
								<div className="mt-4 flex items-baseline gap-2">
									<p className="text-3xl font-bold">{reservations.length}</p>
									<p className="text-sm text-slate-500 dark:text-zinc-400">group requests</p>
								</div>
								<p className="mt-2 text-xs text-slate-400 dark:text-zinc-500">Submitted by your group</p>
							</article>

							<article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
								<div className="flex items-start justify-between">
									<span className="text-sm text-slate-500 dark:text-zinc-400">Pending Requests</span>
									<span className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
										◷
									</span>
								</div>
								<div className="mt-4 flex items-baseline gap-2">
									<p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{pendingCount}</p>
									<p className="text-sm text-slate-500 dark:text-zinc-400">ongoing review</p>
								</div>
								<p className="mt-2 text-xs text-slate-400 dark:text-zinc-500">Editable & cancellable</p>
							</article>

							<article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
								<div className="flex items-start justify-between">
									<span className="text-sm text-slate-500 dark:text-zinc-400">Approved Bookings</span>
									<span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
										✓
									</span>
								</div>
								<div className="mt-4 flex items-baseline gap-2">
									<p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{approvedCount}</p>
									<p className="text-sm text-slate-500 dark:text-zinc-400">confirmed</p>
								</div>
								<p className="mt-2 text-xs text-slate-400 dark:text-zinc-500">Locked and scheduled</p>
							</article>

							<article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
								<div className="flex items-start justify-between">
									<span className="text-sm text-slate-500 dark:text-zinc-400">Available Rooms</span>
									<span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
										♙
									</span>
								</div>
								<div className="mt-4 flex items-baseline gap-2">
									<p className="text-3xl font-bold">3</p>
									<p className="text-sm text-slate-500 dark:text-zinc-400">department venues</p>
								</div>
								<p className="mt-2 text-xs text-slate-400 dark:text-zinc-500">Rooms A, B & Conference C</p>
							</article>
						</section>

						{/* Main Content Area: Table Layout */}
						<section
							id="schedule"
							className="mb-8 rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-900"
						>
							{/* Table Controls Header */}
							<div className="border-b border-zinc-200 p-5 dark:border-white/10 sm:p-6">
								<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
									<div>
										<div className="flex items-center gap-3">
											<h2 className="text-lg font-bold sm:text-xl">Defense Room Reservations</h2>
											<span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
												{filteredReservations.length} records
											</span>
										</div>
										<p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">
											View reservation status, edit or delete ongoing pending requests, and track approvals.
										</p>
									</div>

									<div className="flex flex-wrap items-center gap-3">
										<div className="relative min-w-55 flex-1 sm:flex-initial">
											<input
												type="text"
												value={searchQuery}
												onChange={(e) => setSearchQuery(e.target.value)}
												placeholder="Search room, thesis, or panel..."
												className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 pl-9 text-xs text-zinc-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
											/>
											<span className="pointer-events-none absolute left-3 top-2.5 text-zinc-400">
																<Search size={14} aria-hidden="true" />
															</span>
											{searchQuery && (
												<button
													type="button"
													onClick={() => setSearchQuery("")}
													className="absolute right-2.5 top-2 text-xs text-zinc-400 hover:text-zinc-600"
												>
													✕
												</button>
											)}
										</div>

										
									</div>
								</div>

								{/* Filter Tabs */}
								<div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4 dark:border-white/5">
									<span className="mr-2 text-xs font-medium text-zinc-400">Filter status:</span>
									<button
										type="button"
										onClick={() => setFilterStatus("all")}
										className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
											filterStatus === "all"
												? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
												: "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
										}`}
									>
										All ({reservations.length})
									</button>
									<button
										type="button"
										onClick={() => setFilterStatus("Pending")}
										className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
											filterStatus === "Pending"
												? "bg-amber-500 text-white"
												: "bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
										}`}
									>
										<span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
										Pending / On going ({pendingCount})
									</button>
									<button
										type="button"
										onClick={() => setFilterStatus("Approved")}
										className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
											filterStatus === "Approved"
												? "bg-emerald-600 text-white"
												: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
										}`}
									>
										<span>✓</span> Approved ({approvedCount})
									</button>
									<button
										type="button"
										onClick={() => setFilterStatus("Rejected")}
										className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
											filterStatus === "Rejected"
												? "bg-red-600 text-white"
												: "bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-300"
										}`}
									>
										Rejected ({rejectedCount})
									</button>

									<button
										type="button"
										onClick={() => setFilterStatus("Reschedule Proposed")}
										className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
											filterStatus === "Reschedule Proposed"
												? "bg-violet-600 text-white"
												: "bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300"
										}`}
									>
										Reschedule Proposed ({rescheduleProposedCount})
									</button>

									<button
										type="button"
										onClick={() => setFilterStatus("Rescheduled")}
										className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
											filterStatus === "Rescheduled"
												? "bg-sky-600 text-white"
												: "bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-300"
										}`}
									>
										Rescheduled ({rescheduledCount})
									</button>
								</div>
							</div>

							{/* Table Container */}
							<div className="overflow-x-auto">
								<table className="w-full min-w-190 text-left border-collapse">
									<thead>
										<tr className="border-b border-zinc-100 bg-zinc-50/75 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-white/5 dark:bg-zinc-950/40 dark:text-zinc-400">
											<th className="py-3.5 pl-6 pr-3">Request ID</th>
											<th className="py-3.5 px-3">Room</th>
											<th className="py-3.5 px-3">Date & Time</th>
											<th className="py-3.5 px-3">Thesis & Panel</th>
											<th className="py-3.5 px-3">Status</th>
											<th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-zinc-100 text-sm dark:divide-white/5">
										{filteredReservations.length === 0 ? (
											<tr>
												<td colSpan={6} className="py-12 text-center">
													<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-xl text-zinc-400 dark:bg-zinc-800">
														▦
													</div>
													<p className="mt-3 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
														No reservations found
													</p>
													<p className="mt-1 text-xs text-zinc-400">
														{searchQuery
															? "Try adjusting your search criteria"
															: "Submit a new reservation to get started"}
													</p>
													<button
														type="button"
														onClick={openCreateModal}
														className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
													>
														<span>＋</span> New reservation
													</button>
												</td>
											</tr>
										) : (
											filteredReservations.map((item) => {
												const isPending = item.status === "Pending";
												return (
													<tr
														key={item.id}
														className="transition hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
													>
														{/* ID Column */}
														<td className="py-4 pl-6 pr-3 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-200">
															<span className="font-semibold text-indigo-600 dark:text-indigo-400">
																{item.id}
															</span>
															<span className="block text-[11px] text-zinc-400 font-sans mt-0.5">
																{item.submittedAt}
															</span>
														</td>

														{/* Room Column */}
														<td className="py-4 px-3">
															<span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200 shadow-2xs">
																<span className="text-indigo-600 dark:text-indigo-400">▦</span>
																{item.room}
															</span>
														</td>

														{/* Date & Time Column */}
														<td className="py-4 px-3">
															<div className="leading-tight">
																<p className="font-semibold text-zinc-800 dark:text-zinc-100">
																	{formatDate(item.defenseDate)}
																</p>
																<span className="mt-1 inline-block rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
																	{item.timeSlot}
																</span>
															</div>
														</td>

														{/* Thesis & Panel Column */}
																<td className="py-4 px-3 max-w-65">
															<p className="truncate font-medium text-zinc-800 dark:text-zinc-200" title={item.thesisTitle}>
																{item.thesisTitle}
															</p>
															<div className="mt-1.5 flex items-center gap-1.5">
																<div className="flex -space-x-1.5 overflow-hidden">
																	{item.panelists.map((name) => {
																		const found = panelists.find((p) => p.name === name);
																		const initials = found ? found.initials : name.slice(0, 2).toUpperCase();
																		return (
																			<span
																				key={name}
																				title={name}
																				className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-indigo-100 text-[10px] font-bold text-indigo-700 dark:border-zinc-900 dark:bg-indigo-950 dark:text-indigo-300"
																			>
																				{initials}
																			</span>
																		);
																	})}
																</div>
																<span className="text-[11px] text-zinc-500 dark:text-zinc-400">
																	{item.panelists.length} panelist{item.panelists.length > 1 ? "s" : ""}
																</span>
															</div>
														</td>

														{/* Status Column */}
														<td className="py-4 px-3">
															<div className="space-y-1">
																<StatusBadge status={item.status} />

																{item.notes && item.status !== "Approved" && (
																	<span className="block text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
																		Secretary feedback available
																	</span>
																)}
															</div>
														</td>

														{/* Actions Column */}
														<td className="py-4 pl-3 pr-6 text-right">
															<div className="inline-flex items-center justify-end gap-1.5">
																{/* View Action */}
																<button
																	type="button"
																	onClick={() => setViewingReservation(item)}
																	title="View full reservation details"
																	className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
																>
																	<span aria-hidden="true">👁</span> View
																</button>

																{/* Edit Action (enabled for pending/not approved still ongoing) */}
																{isPending ? (
																	<button
																		type="button"
																		onClick={() => openEditModal(item)}
																		title="Edit ongoing reservation request"
																		className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/60 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
																	>
																		<span aria-hidden="true">✎</span> Edit
																	</button>
																) : (
																	<span
																		title="Approved bookings cannot be edited"
																		className="inline-flex items-center gap-1 rounded-lg border border-zinc-100 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-300 dark:border-white/5 dark:bg-zinc-900/50 dark:text-zinc-600 cursor-not-allowed"
																	>
																		<span aria-hidden="true">✎</span> Edit
																	</span>
																)}

																{/* Delete Action (enabled for pending/not approved still ongoing) */}
																{isPending ? (
																	<button
																		type="button"
																		onClick={() => handleDeleteReservation(item)}
																		title="Delete/cancel pending request"
																		className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-900/60"
																	>
																		<span aria-hidden="true">🗑</span> Delete
																	</button>
																) : (
																	<span
																		title="Approved bookings cannot be deleted"
																		className="inline-flex items-center gap-1 rounded-lg border border-zinc-100 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-300 dark:border-white/5 dark:bg-zinc-900/50 dark:text-zinc-600 cursor-not-allowed"
																	>
																		<span aria-hidden="true">🗑</span> Delete
																	</span>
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

							{/* Table Footer Helper */}
							<div className="flex flex-col gap-2 border-t border-zinc-100 bg-zinc-50/50 px-6 py-3.5 text-xs text-zinc-500 dark:border-white/5 dark:bg-zinc-950/30 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
								<span>
									Showing {filteredReservations.length} of {reservations.length} total defense reservations
								</span>
							</div>
						</section>

						

						<footer className="mt-8 flex flex-col gap-2 border-t border-zinc-200 pt-5 text-xs text-zinc-500 dark:border-white/10 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
							<span>DefenseDesk · Thesis room booking</span>
							<span>For thesis group leaders and assigned panelists</span>
						</footer>
					</div>
				</div>
			</div>

			{/* ============================================================== */}
			{/* MODAL 1: RESERVATION REQUEST FORM (CREATE & EDIT)              */}
			{/* ============================================================== */}
			{isFormModalOpen && (
				<div
					role="dialog"
					aria-modal="true"
					aria-labelledby="form-modal-title"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-sm sm:p-6"
				>
					{/* Modal Backdrop Click Area */}
					<div className="fixed inset-0 -z-10" onClick={closeFormModal} />

					<div className="relative my-8 max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl transition-all dark:border-white/10 dark:bg-zinc-900 sm:p-8">
						{/* Close button */}
						<button
							type="button"
							onClick={closeFormModal}
							className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
							aria-label="Close modal"
						>
							✕
						</button>

						{/* Modal Header */}
						<div className="mb-6">
							<p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
								{formMode === "create" ? "Reservation request" : "Edit request"}
							</p>
							<h2 id="form-modal-title" className="mt-1 text-2xl font-bold">
								{formMode === "create" ? "Book a defense room" : "Modify reservation request"}
							</h2>
							<p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
								{formMode === "create"
									? "Submit your preferred date, room, time, and panel. Your request will be reviewed for approval."
									: "Update your ongoing reservation details before coordinator approval."}
							</p>
						</div>

						{/* Form */}
						<form onSubmit={handleFormSubmit} className="space-y-5">
							{/* Thesis Title */}
							<div>
								<div className="mb-4 grid gap-4 sm:grid-cols-2">
									<label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
										Group number <span className="text-red-500">*</span>
										<input
											type="number"
											value={formGroupNumber}
											onChange={(e) => {
												setFormGroupNumber(e.target.value);
												if (formErrors.groupNumber) setFormErrors((prev) => ({ ...prev, groupNumber: "" }));
											}}
											placeholder="e.g. 1"
											className="mt-1.5 block w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
											min="1"
											max="12"
										/>
										{formErrors.groupNumber && <span className="mt-1 block text-xs text-red-500">{formErrors.groupNumber}</span>}
									</label>
									<label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
										Group name <span className="text-red-500">*</span>
										<input
											type="text"
											value={formGroupName}
											onChange={(e) => {
												setFormGroupName(e.target.value);
												if (formErrors.groupName) setFormErrors((prev) => ({ ...prev, groupName: "" }));
											}}
											placeholder="Enter your thesis group name"
											className="mt-1.5 block w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
										/>
										{formErrors.groupName && <span className="mt-1 block text-xs text-red-500">{formErrors.groupName}</span>}
									</label>
									<label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
										Section <span className="text-red-500">*</span>
										<input
											type="text"
											value={formSection}
											onChange={(e) => {
												setFormSection(e.target.value);
												if (formErrors.section) {
													setFormErrors((prev) => ({ ...prev, section: "" }));
												}
											}}
											placeholder="e.g. BSCS 4-A"
											className="mt-1.5 block w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
										/>
										{formErrors.section && (
											<span className="mt-1 block text-xs text-red-500">
												{formErrors.section}
											</span>
										)}
									</label>
								</div>
								<label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
									Thesis project title
									<input
										type="text"
										value={formThesisTitle}
										onChange={(e) => setFormThesisTitle(e.target.value)}
										placeholder="e.g. AI-Powered Smart Campus Defense System"
										className="mt-1.5 block w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
									/>
								</label>
							</div>

							{/* Date & Room Selection */}
							<div className="grid gap-4 sm:grid-cols-2">
								<div>
									<label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
										Defense date <span className="text-red-500">*</span>
										<input
											type="date"
											min={today}
											value={formDate}
											onChange={(e) => {
												const nextDate = e.target.value;
												setFormDate(nextDate);
												if (formErrors.date) setFormErrors((prev) => ({ ...prev, date: "" }));

												if (nextDate === today && isSlotInPastForDate(formTimeSlot, nextDate)) {
													setFormTimeSlot(getFirstAvailableTimeSlot(nextDate));
												}
											}}
											className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-zinc-800 outline-none transition focus:ring-2 dark:bg-zinc-950 dark:text-zinc-200 ${
												formErrors.date
													? "border-red-400 focus:border-red-500 focus:ring-red-100 dark:border-red-600"
													: "border-zinc-200 focus:border-indigo-500 focus:ring-indigo-100 dark:border-white/10"
											}`}
										/>
									</label>
									{formErrors.date && <p className="mt-1 text-xs text-red-500">{formErrors.date}</p>}
								</div>

								<div>
									<label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
										Preferred room <span className="text-red-500">*</span>
										<select
											value={formRoom}
											onChange={(e) => {
												setFormRoom(e.target.value);
												if (formErrors.room) setFormErrors((prev) => ({ ...prev, room: "" }));
											}}
											className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-zinc-800 outline-none transition focus:ring-2 dark:bg-zinc-950 dark:text-zinc-200 ${
												formErrors.room
													? "border-red-400 focus:border-red-500 focus:ring-red-100 dark:border-red-600"
													: "border-zinc-200 focus:border-indigo-500 focus:ring-indigo-100 dark:border-white/10"
											}`}
										>
											<option value="" disabled>
												Select a room
											</option>
											{rooms.map((room) => (
												<option key={room["room-id"]} value={room["room-id"]}>
													{room["room-name"]}
												</option>
											))}
										</select>
									</label>
									{formErrors.room && <p className="mt-1 text-xs text-red-500">{formErrors.room}</p>}
								</div>
							</div>

							{/* One-Hour Time Slot */}
							<div>
								<div className="mb-1.5 flex items-center justify-between">
									<label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
										One-hour time slot <span className="text-red-500">*</span>
									</label>
									<span className="text-xs text-zinc-400">Campus local time</span>
								</div>
								<select
									value={formTimeSlot}
									onChange={(e) => {
										setFormTimeSlot(e.target.value);
										if (formErrors.timeSlot) setFormErrors((prev) => ({ ...prev, timeSlot: "" }));
									}}
									className="block w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
								>
									{timeSlots.map((slot) => {
										const disabled = isSlotInPastForDate(slot, formDate);
										return (
											<option key={slot} value={slot} disabled={disabled}>
												{slot} {disabled ? "(Past)" : ""}
											</option>
										);
									})}
								</select>
								{formErrors.timeSlot && <p className="mt-1 text-xs text-red-500">{formErrors.timeSlot}</p>}
							</div>

							
							{/* Panel Members Selection */}
							<div>
								<div className="mb-2 flex items-end justify-between">
									<div>
										<p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
											Assigned panel members <span className="text-red-500">*</span>
										</p>
										<p className="text-xs text-zinc-500 dark:text-zinc-400">
											Select the professors assigned to your defense.
										</p>
									</div>

									<span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
										{formSelectedPanelists.length}/3 selected
									</span>
								</div>

								{loadingPanelAccounts ? (
									<div className="rounded-xl border border-zinc-200 p-5 text-center text-sm text-zinc-500 dark:border-white/10 dark:text-zinc-400">
										Loading panel members...
									</div>
								) : panelAccountsError ? (
									<div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
										{panelAccountsError}
									</div>
								) : panelAccounts.length === 0 ? (
									<div className="rounded-xl border border-zinc-200 p-5 text-center text-sm text-zinc-500 dark:border-white/10 dark:text-zinc-400">
										No active panel member accounts are available.
									</div>
								) : (
									<div className="grid gap-2 sm:grid-cols-2">
										{panelAccounts.map((panelist) => {
											const name = `${panelist.firstName} ${panelist.lastName}`.trim();
											const initials = `${panelist.firstName.charAt(0)}${panelist.lastName.charAt(0)}`.toUpperCase();
											const isSelected = formSelectedPanelists.includes(panelist.email);

											return (
												<button
													key={panelist.email}
													type="button"
													aria-pressed={isSelected}
													onClick={() => togglePanelist(panelist.email)}
													className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
														isSelected
															? "border-indigo-500 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40"
															: "border-zinc-200 hover:border-zinc-300 dark:border-white/10 dark:hover:border-white/20"
													}`}
												>
													<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
														{initials}
													</span>

													<span className="min-w-0 flex-1">
														<span className="block truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">
															{name}
														</span>
														<span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
															{panelist.email}
														</span>
													</span>

													<span
														className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition ${
															isSelected
																? "border-indigo-600 bg-indigo-600 text-white"
																: "border-zinc-300 text-transparent dark:border-zinc-600"
														}`}
													>
														✓
													</span>
												</button>
											);
										})}
									</div>
								)}

								{formErrors.panelists && (
									<p className="mt-1.5 text-xs text-red-500">
										{formErrors.panelists}
									</p>
								)}
							</div>


							{/* Form Actions Footer */}
							<div className="mt-6 flex flex-col-reverse gap-3 border-t border-zinc-100 pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
								<p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
									Submitting will set the status to <b>Pending</b> for review.
								</p>
								<div className="flex items-center gap-2">
									<button
										type="button"
										onClick={closeFormModal}
										className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-zinc-800 transition"
									>
										Cancel
									</button>
									<button
										type="submit"
										className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
									>
										{formMode === "create" ? "Submit request →" : "Save changes ✓"}
									</button>
								</div>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* ============================================================== */}
			{/* MODAL 2: VIEW RESERVATION DETAILS                              */}
			{/* ============================================================== */}
			{viewingReservation && (
				<div
					role="dialog"
					aria-modal="true"
					aria-labelledby="view-modal-title"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-sm sm:p-6"
				>
					<div
						className="fixed inset-0 -z-10"
						onClick={() => setViewingReservation(null)}
					/>

					<div className="relative my-8 max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-900 sm:p-8">
						<button
							type="button"
							onClick={() => setViewingReservation(null)}
							className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
							aria-label="Close details"
						>
							✕
						</button>

						<div className="mb-6 flex items-start justify-between pr-8">
							<div>
								<span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
									{viewingReservation.id}
								</span>
								<h2 id="view-modal-title" className="mt-1 text-2xl font-bold">
									Defense Details
								</h2>
								<p className="mt-0.5 text-xs text-zinc-400">
									Submitted: {viewingReservation.submittedAt}
								</p>
							</div>
							<div>
								<StatusBadge status={viewingReservation.status} />
							</div>
						</div>

						<div className="space-y-4">
							{/* Thesis Title */}
							<div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/10 dark:bg-zinc-950/40">
								<p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
									Thesis Title
								</p>
								<p className="mt-1 font-semibold text-zinc-800 dark:text-zinc-100">
									{viewingReservation.thesisTitle}
								</p>
								<p className="mt-1 text-xs text-zinc-500">
									Group: <b>{viewingReservation.groupNumber} · {viewingReservation.groupName}</b>
									{" · "}Section: <b>{viewingReservation.groupSection || "Not specified"}</b>
									{" · "}Group Leader: <b>{viewingReservation.groupLeaderName || "Unknown"}</b>
								</p>
							</div>

							{/* Schedule & Room Grid */}
							<div className="grid grid-cols-2 gap-3">
								<div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-white/10 dark:bg-zinc-950/40">
									<p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
										Defense Date
									</p>
									<p className="mt-1 text-sm font-bold text-zinc-800 dark:text-zinc-100">
										{formatDate(viewingReservation.defenseDate)}
									</p>
									<p className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">
										{viewingReservation.timeSlot}
									</p>
								</div>
								<div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-white/10 dark:bg-zinc-950/40">
									<p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
										Assigned Venue
									</p>
									<p className="mt-1 text-sm font-bold text-zinc-800 dark:text-zinc-100">
										{viewingReservation.room}
									</p>
									<p className="text-xs text-zinc-500 mt-0.5">Department Defense Wing</p>
								</div>
							</div>

							{/* Panelists */}
							<div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/10 dark:bg-zinc-950/40">
								<p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
									Defense Panel Members ({viewingReservation.panelists.length})
								</p>
								<div className="space-y-2">
									{viewingReservation.panelists.map((name) => {
										const panelist = panelists.find((p) => p.name === name);
										return (
											<div
												key={name}
												className="flex items-center justify-between rounded-lg bg-white p-2.5 text-xs dark:bg-zinc-900 border border-zinc-100 dark:border-white/5"
											>
												<div className="flex items-center gap-2.5">
													<span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
														{panelist ? panelist.initials : name.slice(0, 2).toUpperCase()}
													</span>
													<span className="font-semibold text-zinc-800 dark:text-zinc-200">
														{name}
													</span>
												</div>
												<span className="text-zinc-500 dark:text-zinc-400">
													{panelist ? panelist.role : "Panelist"}
												</span>
											</div>
										);
									})}
								</div>
							</div>

							{/* Secretary Feedback */}
							{viewingReservation.notes && (
								<div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
									<p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
										Secretary Feedback
									</p>
									<p className="mt-2 text-sm leading-relaxed text-indigo-900 dark:text-indigo-200">
										{viewingReservation.notes}
									</p>
								</div>
							)}

							{/* Proposed Reschedule */}
							{viewingReservation.status === "Reschedule Proposed" && (
								<div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4 dark:border-violet-900/50 dark:bg-violet-950/30">
									<p className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
										Proposed Alternative Schedule
									</p>

									<div className="mt-3 space-y-2 text-sm text-violet-900 dark:text-violet-200">
										<p>
											<span className="font-semibold">Date:</span>{" "}
											{viewingReservation.proposedDate
												? formatDate(viewingReservation.proposedDate)
												: "Not provided"}
										</p>

										<p>
											<span className="font-semibold">Time:</span>{" "}
											{formatBackendTimeSlot(
												viewingReservation.proposedStartTime,
												viewingReservation.proposedEndTime
											) || "Not provided"}
										</p>

										<p>
											<span className="font-semibold">Room:</span>{" "}
											{viewingReservation.proposedRoomName || "Not provided"}
										</p>
									</div>

									<p className="mt-3 text-xs leading-relaxed text-violet-700 dark:text-violet-300">
										This is a proposed alternative schedule. Your original reservation
										remains unchanged until the proposal is accepted.
									</p>

									<div className="mt-4 flex flex-col gap-2 sm:flex-row">
										<button
											type="button"
											onClick={() => handleRescheduleResponse("ACCEPT")}
											disabled={isRespondingToProposal}
											className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
										>
											{isRespondingToProposal ? "Processing..." : "Accept Proposal"}
										</button>

										<button
											type="button"
											onClick={() => handleRescheduleResponse("DECLINE")}
											disabled={isRespondingToProposal}
											className="flex-1 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-950/30"
										>
											{isRespondingToProposal ? "Processing..." : "Decline Proposal"}
										</button>
									</div>
								</div>
							)}

							{/* Rejected Notice */}
							{viewingReservation.status === "Rejected" && (
								<div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
									<p className="font-semibold">Reservation Rejected</p>
									<p className="mt-1 leading-relaxed">
										The Secretary has rejected this reservation. Review the feedback above for the reason.
									</p>
								</div>
							)}

							{/* Approved Notice */}
							{viewingReservation.status === "Approved" && (
								<div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
									<p className="font-semibold">✓ Confirmed & Approved</p>
									<p className="mt-1 leading-relaxed">
										This defense reservation has been officially approved.
									</p>
								</div>
							)}

							{/* Rescheduled Notice */}
							{viewingReservation.status === "Rescheduled" && (
								<div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-800 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-300">
									<p className="font-semibold">✓ Reschedule Confirmed</p>
									<p className="mt-1 leading-relaxed">
										Your reservation has been rescheduled. The displayed reservation schedule reflects the confirmed schedule.
									</p>
								</div>
							)}
						</div>

						{/* Modal Actions */}
						<div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-5 dark:border-white/10">
							{viewingReservation.status === "Pending" ? (
								<div className="flex items-center gap-2">
									<button
										type="button"
										onClick={() => openEditModal(viewingReservation)}
										className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
									>
										<span>✎</span> Edit Request
									</button>
									<button
										type="button"
										onClick={() => handleDeleteReservation(viewingReservation)}
										className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-400"
									>
										<span>🗑</span> Delete Request
									</button>
								</div>
							) : (
								<span className="text-xs text-zinc-400">Approved bookings cannot be edited.</span>
							)}

							<button
								type="button"
								onClick={() => setViewingReservation(null)}
								className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-zinc-800"
							>
								Close
							</button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
