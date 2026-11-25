"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
	Search,
	Calendar,
	Clock,
	MapPin,
	Users,
	RefreshCw,
	ChevronRight,
	X,
	Menu,
	Download,
	CheckCircle2,
	Building2,
	Info,
	Sparkles,
	SlidersHorizontal,
	ListFilter,
	Layers,
	Eye,
	LogOut,
	ShieldCheck,
	Check,
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import { getCurrentAccount, logoutAccount, getRooms, getSchedule } from "@/lib/api";

interface PanelMemberInfo {
	name: string;
	role: string;
	initials: string;
}

export interface ScheduledDefense {
	id: string;
	groupNumber: string;
	groupName: string;
	proponents: string[];
	thesisTitle: string;
	abstract?: string;
	defenseDate: string; // YYYY-MM-DD
	timeSlot: string; // e.g. "10:00 AM – 11:00 AM"
	room: string;
	building?: string;
	floor?: string;
	capacity?: string;
	equipment?: string[];
	adviser: string;
	panelists: string[];
	status: "Approved";
	notes?: string;
	updatedAt?: string;
}

const defaultApprovedDefenses: ScheduledDefense[] = [
	{
		id: "DEF-2026-098",
		groupNumber: "Group 3",
		groupName: "GreenTech Researchers",
		proponents: ["John Patrick Santos", "Alyssa Reyes", "Carl Vincent Mendoza"],
		thesisTitle: "Automated IoT Environmental Monitoring for Controlled Agriculture",
		abstract: "An end-to-end IoT sensor and edge computing architecture for telemetry collection, micro-climate automation, and nutrient distribution in vertical farming setups.",
		defenseDate: "2026-12-12",
		timeSlot: "10:00 AM – 11:00 AM",
		room: "Conference Room C",
		building: "Science & Technology Hall",
		floor: "2nd Floor, Room 208",
		capacity: "15 Attendees",
		equipment: ["4K Projector", "HDMI & USB-C Display", "Hi-Fi Audio & Lapel Mics", "Air Conditioning", "Campus Wi-Fi 6"],
		adviser: "Dr. Roberto Gonzales",
		panelists: ["Prof. Daniel Reyes", "Dr. Elaine Cruz", "Prof. James Lim"],
		status: "Approved",
		notes: "Official defense schedule confirmed by Department Chair. Proponents requested 15 mins technical setup prior to defense start.",
		updatedAt: "Nov 15, 2026",
	},
	{
		id: "DEF-2026-104",
		groupNumber: "Group 5",
		groupName: "CyberGuard Solutions",
		proponents: ["Marcus Daniel Bautista", "Kirsten Joy Dela Cruz", "Nathaniel Ramos"],
		thesisTitle: "Zero-Trust Security Architecture for Cloud-Native Microservices",
		abstract: "Designing and deploying a continuous mutual TLS and identity verification policy enforcement mesh across Kubernetes clusters to neutralize lateral movement attacks.",
		defenseDate: "2026-12-14",
		timeSlot: "1:00 PM – 2:00 PM",
		room: "Thesis Room A",
		building: "Administration Building",
		floor: "3rd Floor, Room 304",
		capacity: "20 Attendees",
		equipment: ["Interactive Smart Screen", "Dual HDMI Hub", "Conference Speakerphone", "Air Conditioning"],
		adviser: "Prof. Kenneth David",
		panelists: ["Dr. Maria Santos", "Prof. Daniel Reyes", "Dr. Elaine Cruz"],
		status: "Approved",
		notes: "Confirmed. External reviewer joining via hybrid video link.",
		updatedAt: "Nov 16, 2026",
	},
	{
		id: "DEF-2026-108",
		groupNumber: "Group 7",
		groupName: "NeuralVision Lab",
		proponents: ["Sofia Beatrice Lim", "Mark Andrew Navarro", "Joshua Gabriel Torres"],
		thesisTitle: "Edge AI Computer Vision for Assistive Mobility and Navigation",
		abstract: "Real-time obstacle detection and tactile feedback guidance for visually impaired individuals utilizing quantized neural networks on edge TPU hardware.",
		defenseDate: "2026-12-15",
		timeSlot: "9:00 AM – 10:00 AM",
		room: "Thesis Room B",
		building: "Engineering Building",
		floor: "4th Floor, Room 412",
		capacity: "18 Attendees",
		equipment: ["Overhead Projector", "Display Podium", "Wireless Mic System", "Air Conditioning"],
		adviser: "Dr. Elaine Cruz",
		panelists: ["Prof. James Lim", "Prof. Daniel Reyes", "Dr. Maria Santos"],
		status: "Approved",
		notes: "Live hardware prototype demonstration included in presentation phase.",
		updatedAt: "Nov 17, 2026",
	},
	{
		id: "DEF-2026-112",
		groupNumber: "Group 8",
		groupName: "MediPulse Systems",
		proponents: ["Gabriel Paul Aquino", "Janelle Marie Gomez", "Sean Michael Perez"],
		thesisTitle: "Predictive Analytics for Hospital Emergency Patient Triage",
		abstract: "Machine learning model predicting clinical acuity and triage urgency in emergency departments to optimize physician resource allocation.",
		defenseDate: "2026-12-18",
		timeSlot: "2:00 PM – 3:00 PM",
		room: "Conference Room C",
		building: "Science & Technology Hall",
		floor: "2nd Floor, Room 208",
		capacity: "15 Attendees",
		equipment: ["4K Projector", "HDMI Hub", "Hi-Fi Audio", "Air Conditioning"],
		adviser: "Dr. Maria Santos",
		panelists: ["Dr. Elaine Cruz", "Prof. Daniel Reyes", "Prof. James Lim"],
		status: "Approved",
		notes: "Confirmed. Research ethics clearance verified by Academic Board.",
		updatedAt: "Nov 18, 2026",
	},
];

const knownPanelists: PanelMemberInfo[] = [
	{ name: "Dr. Maria Santos", role: "Research Adviser & Panelist", initials: "MS" },
	{ name: "Prof. Daniel Reyes", role: "Lead Panel Member", initials: "DR" },
	{ name: "Dr. Elaine Cruz", role: "Panel Member", initials: "EC" },
	{ name: "Prof. James Lim", role: "Panel Member", initials: "JL" },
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

function mapScheduleRecord(item: any): ScheduledDefense {
    return {
        id: String(item.reservationId || item.id || ""),
        groupNumber: String(item.groupNumber ?? ""),
        groupName: item.groupName || "",
        proponents: Array.isArray(item.proponents) ? item.proponents : [],
        thesisTitle: item.thesisTitle || "",
        abstract: item.abstract || undefined,
        defenseDate: item.defenseDate || "",
        timeSlot: item.timeSlot || formatBackendTimeSlot(
            item.startTime,
            item.endTime
        ),
        room: item.roomName || item.room || item.roomId || "",
        building: item.building || undefined,
        floor: item.floor || undefined,
        capacity: item.capacity ? String(item.capacity) : undefined,
        equipment: Array.isArray(item.equipment) ? item.equipment : undefined,
        adviser: item.adviser || "",
        panelists: Array.isArray(item.panelMembers)
            ? item.panelMembers
            : Array.isArray(item.panelists)
                ? item.panelists
                : [],
        status: "Approved",
        notes: item.secretaryFeedback || item.secretaryRemarks || item.notes || undefined,
        updatedAt: item.updatedAt || undefined,
    };
}

function getInitials(name: string): string {
	if (!name) return "PM";
	return name
		.replace(/^(Dr\.|Prof\.|Engr\.|Mr\.|Ms\.|Mrs\.)\s+/i, "")
		.split(" ")
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

export default function PanelDashboardPage() {
	const router = useRouter();

	// Session & Auth
	const [account, setAccount] = useState<any>(null);
	const [checkingAuth, setCheckingAuth] = useState(true);

	// Navigation & UI state
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const [activeViewMode, setActiveViewMode] = useState<"cards" | "table" | "agenda">("cards");
	const [activeNavTab, setActiveNavTab] = useState<"all" | "my-defenses" | "rooms">("all");

	// Schedule Data
	const [schedule, setSchedule] = useState<ScheduledDefense[]>([]);
	const [rooms, setRooms] = useState<any[]>([]);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [lastUpdated, setLastUpdated] = useState<string>("Just now");

	// Filters
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedRoom, setSelectedRoom] = useState<string>("all");
	const [selectedDateFilter, setSelectedDateFilter] = useState<string>("all");
	const [customDate, setCustomDate] = useState<string>("");
	const [onlyMyDefenses, setOnlyMyDefenses] = useState<boolean>(false);

	// Details Modal
	const [selectedDefense, setSelectedDefense] = useState<ScheduledDefense | null>(null);

	// 1. Authenticate user
	useEffect(() => {
		async function checkAuthentication() {
			try {
				const result = await getCurrentAccount();
				setAccount(result.account);
				if (result.account?.role === "GROUP_LEADER") {
					router.replace("/user-dashboard");
					return;
				}

				if (result.account?.role !== "PANEL_MEMBER") {
					router.replace("/");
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

	// 2. Fetch rooms
	useEffect(() => {
		async function loadRooms() {
			try {
				const data = await getRooms();
				if (data && Array.isArray(data.rooms)) {
					setRooms(data.rooms);
				}
			} catch (error) {
				console.log("Could not load backend rooms, using room records from schedule.");
			}
		}
		loadRooms();
	}, []);

	// 3. Fetch schedule from backend API
	async function fetchLatestSchedule(showToast = false) {
		setIsRefreshing(true);

		try {
			const data = await getSchedule();

			const rawList = data.schedule || data.reservations;

			if (!Array.isArray(rawList)) {
				throw new Error("Invalid schedule response.");
			}

			const approvedOnly: ScheduledDefense[] = rawList
				.filter((item: any) =>
					String(item.status || "").toUpperCase() === "APPROVED"
				)
				.map(mapScheduleRecord)
				.filter((item: ScheduledDefense) => Boolean(item.id));

			setSchedule(approvedOnly);

			setLastUpdated(
				new Date().toLocaleTimeString("en-US", {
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
					title: "Schedule updated",
					text: "Latest approved defenses loaded.",
					showConfirmButton: false,
					timer: 2500,
					timerProgressBar: true,
				});
			}
		} catch (error) {
			if (showToast) {
				Swal.fire({
					toast: true,
					position: "top-end",
					icon: "error",
					title: "Unable to load schedule",
					text: error instanceof Error
						? error.message
						: "Could not retrieve approved defense schedules.",
					showConfirmButton: false,
					timer: 3000,
					timerProgressBar: true,
				});
			}
		} finally {
			setIsRefreshing(false);
		}
	}

	useEffect(() => {
		fetchLatestSchedule(false);
	}, []);

	// Handle escape key to close modal
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape" && selectedDefense) {
				setSelectedDefense(null);
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [selectedDefense]);

	// Logout handler
	async function handleLogout() {
		const confirm = await Swal.fire({
			title: "Sign Out?",
			text: "Are you sure you want to sign out of the Panel Member Portal?",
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
			} catch (error) {
				router.replace("/");
			}
		}
	}

	// Helper to determine if current user is an assigned panelist on a defense
	function normalizePersonName(name: string): string {
		return name
			.replace(/^(Dr\.|Prof\.|Engr\.|Mr\.|Ms\.|Mrs\.)\s+/i, "")
			.replace(/\s+/g, " ")
			.trim()
			.toLowerCase();
	}

	function isUserAssignedToDefense(defense: ScheduledDefense): boolean {
		if (!account) return false;

		const userFullName = normalizePersonName(
			`${account.firstName || ""} ${account.lastName || ""}`
		);

		if (!userFullName) return false;

		return defense.panelists.some(
			(panelist) => normalizePersonName(panelist) === userFullName
		);
	}

	// Distinct room names for filter dropdown
	const availableRoomNames = useMemo(() => {
		const roomSet = new Set<string>();
		rooms.forEach((r) => {
			if (r.name) roomSet.add(r.name);
			if (r.roomName) roomSet.add(r.roomName);
		});
		schedule.forEach((s) => {
			if (s.room) roomSet.add(s.room);
		});
		return Array.from(roomSet);
	}, [rooms, schedule]);

	// Filtered Defenses
	const filteredDefenses = useMemo(() => {
		return schedule.filter((defense) => {
			// PM-03: Strictly ensure only Approved/Confirmed status
			if (defense.status !== "Approved") return false;

			// Filter by "Only My Defenses" tab / checkbox
			const requiresOnlyMine = onlyMyDefenses || activeNavTab === "my-defenses";
			if (requiresOnlyMine && !isUserAssignedToDefense(defense)) {
				return false;
			}

			// Search query (matches title, group name, group number, panelist, room, proponents)
			if (searchQuery.trim()) {
				const q = searchQuery.toLowerCase().trim();
				const matchTitle = defense.thesisTitle.toLowerCase().includes(q);
				const matchGroup = defense.groupName.toLowerCase().includes(q) || defense.groupNumber.toLowerCase().includes(q);
				const matchRoom = defense.room.toLowerCase().includes(q);
				const matchId = defense.id.toLowerCase().includes(q);
				const matchPanelist = defense.panelists.some((p) => p.toLowerCase().includes(q));
				const matchAdviser = defense.adviser.toLowerCase().includes(q);
				const matchProponent = defense.proponents.some((p) => p.toLowerCase().includes(q));

				if (!matchTitle && !matchGroup && !matchRoom && !matchId && !matchPanelist && !matchAdviser && !matchProponent) {
					return false;
				}
			}

			// Filter by Room
			if (selectedRoom !== "all" && defense.room !== selectedRoom) {
				return false;
			}

			// Filter by Date
			if (selectedDateFilter === "today") {
				const todayStr = new Date().toISOString().split("T")[0];
				if (defense.defenseDate !== todayStr) return false;
			} else if (selectedDateFilter === "custom" && customDate) {
				if (defense.defenseDate !== customDate) return false;
			}

			return true;
		});
	}, [schedule, onlyMyDefenses, activeNavTab, searchQuery, selectedRoom, selectedDateFilter, customDate, account]);

	// Stats counts
	const totalPublishedCount = schedule.filter((s) => s.status === "Approved").length;
	const myDefensesCount = schedule.filter((s) => s.status === "Approved" && isUserAssignedToDefense(s)).length;
	const roomsCount = availableRoomNames.length;

	// Export ICS calendar file for a defense
	function exportIcsCalendar(defense: ScheduledDefense) {
		const title = `${defense.groupNumber} Defense: ${defense.thesisTitle}`;
		const description = `Thesis Oral Defense Examination for ${defense.groupName} (${defense.groupNumber}).\\n\\nAdviser: ${defense.adviser}\\nPanelists: ${defense.panelists.join(", ")}\\n\\nVenue: ${defense.room} (${defense.building || "University"}).`;
		const location = `${defense.room}, ${defense.building || "University Campus"}`;
		const dateClean = defense.defenseDate.replace(/-/g, "");

		// Rough parse of slot start/end for ICS
		let startHour = "10";
		let startMin = "00";
		let endHour = "11";
		let endMin = "00";

		if (defense.timeSlot.includes("9:00 AM")) {
			startHour = "09";
			startMin = "00";
			endHour = "10";
			endMin = "00";
		} else if (defense.timeSlot.includes("10:00 AM")) {
			startHour = "10";
			startMin = "00";
			endHour = "11";
			endMin = "00";
		} else if (defense.timeSlot.includes("1:00 PM")) {
			startHour = "13";
			startMin = "00";
			endHour = "14";
			endMin = "00";
		} else if (defense.timeSlot.includes("2:00 PM")) {
			startHour = "14";
			startMin = "00";
			endHour = "15";
			endMin = "00";
		}

		const icsContent = [
			"BEGIN:VCALENDAR",
			"VERSION:2.0",
			"PRODID:-//DefenseDesk//Thesis Defense Schedule//EN",
			"BEGIN:VEVENT",
			`UID:${defense.id}@defensedesk.university`,
			`DTSTAMP:${dateClean}T000000Z`,
			`DTSTART:${dateClean}T${startHour}${startMin}00`,
			`DTEND:${dateClean}T${endHour}${endMin}00`,
			`SUMMARY:${title}`,
			`DESCRIPTION:${description}`,
			`LOCATION:${location}`,
			"STATUS:CONFIRMED",
			"END:VEVENT",
			"END:VCALENDAR",
		].join("\r\n");

		const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.setAttribute("download", `${defense.id}_defense_schedule.ics`);
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);

		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: "Calendar Event Downloaded",
			text: "Open the file to add this defense to your calendar.",
			showConfirmButton: false,
			timer: 2500,
		});
	}

	if (checkingAuth) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-[#0a0a0a]">
				<div className="flex flex-col items-center gap-3">
					<div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
					<p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
						Verifying panel member credentials...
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
						aria-label="Close menu"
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
					{/* Sidebar Header */}
					<div className="mb-10 flex items-center justify-between gap-3 px-2">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg font-bold shadow-xs">
								D
							</div>
							<div>
								<p className="font-semibold tracking-tight">DefenseDesk</p>
								<p className="text-xs text-indigo-100/80">Panel Member Portal</p>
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

					{/* Navigation */}
					<p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-200">
						Defense Schedule
					</p>
					<nav className="space-y-1.5">
						<button
							type="button"
							onClick={() => {
								setActiveNavTab("all");
								setOnlyMyDefenses(false);
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeNavTab === "all"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Calendar className="h-4 w-4" />
							<span>Published Schedule</span>
							<span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
								{totalPublishedCount}
							</span>
						</button>

						<button
							type="button"
							onClick={() => {
								setActiveNavTab("my-defenses");
								setOnlyMyDefenses(true);
								if (sidebarOpen) setSidebarOpen(false);
							}}
							className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
								activeNavTab === "my-defenses"
									? "bg-white/15 text-white shadow-xs"
									: "text-indigo-100 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Users className="h-4 w-4" />
							<span>My Assigned Panels</span>
							{myDefensesCount > 0 && (
								<span className="ml-auto rounded-full bg-emerald-400/25 px-2 py-0.5 text-xs font-semibold text-emerald-200">
									{myDefensesCount}
								</span>
							)}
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
								{roomsCount}
							</span>
						</button>
					</nav>

					{/* User Profile in Sidebar footer */}
					<div className="mt-auto border-t border-white/15 pt-5">
						<div className="flex items-center gap-3 px-1">
							<div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white shadow-xs">
								{account?.firstName?.charAt(0) || "P"}
								{account?.lastName?.charAt(0) || "M"}
							</div>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-white">
									{account?.firstName || "Faculty"} {account?.lastName || "Member"}
								</p>
								<p className="truncate text-xs text-indigo-200">Panel Member</p>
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
									<h1 className="text-base font-bold sm:text-lg">Thesis Defense Schedule</h1>
									<span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 sm:inline-flex">
										<CheckCircle2 className="h-3 w-3" /> Published Defenses
									</span>
								</div>
								<p className="text-xs text-zinc-500 dark:text-zinc-400">
									Academic Year 2026–2027 · Department Defense Calendar
								</p>
							</div>
						</div>

						{/* Top Right Controls */}
						<div className="flex items-center gap-3">
							{/* Live Refresh Button */}
							<button
								type="button"
								onClick={() => fetchLatestSchedule(true)}
								disabled={isRefreshing}
								title="Refresh latest schedule"
								className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-xs transition hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
							>
								<RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-indigo-600" : ""}`} />
								<span className="hidden sm:inline">Refresh</span>
							</button>

							{/* User Profile Menu */}
							<details className="group relative">
								<summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-zinc-200 bg-white p-1 pr-2.5 outline-none transition hover:border-indigo-300 dark:border-white/10 dark:bg-zinc-900">
									<div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
										{account?.firstName?.charAt(0) || "P"}
										{account?.lastName?.charAt(0) || "M"}
									</div>
									<div className="hidden text-left sm:block">
										<p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
											{account?.firstName || "Faculty"} {account?.lastName || "Member"}
										</p>
										<p className="text-[10px] text-zinc-500 dark:text-zinc-400">Panel Member</p>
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
											Role: PANEL_MEMBER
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

					{/* Main Body Container */}
					<main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
						{/* Welcome Banner / Overview Stats */}
						<section className="mb-6 rounded-3xl border border-indigo-100 bg-linear-to-br from-indigo-700 via-indigo-800 to-indigo-900 p-6 text-white shadow-md dark:border-white/10 sm:p-8">
							<div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
								<div className="max-w-2xl">
									<div className="mb-2 flex items-center gap-2">
										<span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
											<Sparkles className="h-3.5 w-3.5 text-amber-300" /> Official Defense Calendar
										</span>
										<span className="text-xs text-indigo-200">
											Refreshed: {lastUpdated}
										</span>
									</div>
									<h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
										Welcome, {account?.firstName ? `Prof. ${account.lastName || account.firstName}` : "Panel Member"}
									</h2>
									<p className="mt-2 text-sm leading-6 text-indigo-100/90 sm:text-base">
										Review assigned thesis defense schedules, inspect defense room assignments, and examine proponent groups. All listings below represent officially approved defense schedules.
									</p>
								</div>

								{/* Quick Stats Pill Cards */}
								<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:flex md:gap-4">
									<div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
										<p className="text-xs font-medium text-indigo-200">Confirmed Defenses</p>
										<p className="mt-1 text-2xl font-bold">{totalPublishedCount}</p>
										<p className="text-[11px] text-indigo-200/80">Approved by department</p>
									</div>
									<div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
										<p className="text-xs font-medium text-indigo-200">My Panel Assignments</p>
										<p className="mt-1 text-2xl font-bold text-amber-300">{myDefensesCount}</p>
										<p className="text-[11px] text-indigo-200/80">Where you are assigned</p>
									</div>
									<div className="col-span-2 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs sm:col-span-1">
										<p className="text-xs font-medium text-indigo-200">Defense Venues</p>
										<p className="mt-1 text-2xl font-bold">{roomsCount}</p>
										<p className="text-[11px] text-indigo-200/80">Available rooms</p>
									</div>
								</div>
							</div>
						</section>

						{/* Content View Switching & Filters Card */}
						<section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-zinc-900 sm:p-5">
							<div className="flex flex-col gap-4">
								{/* Search & Top Action Bar */}
								<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
									{/* Search Input */}
									<div className="relative flex-1">
										<Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
										<input
											type="text"
											value={searchQuery}
											onChange={(e) => setSearchQuery(e.target.value)}
											placeholder="Search thesis title, group name, group #, room, or panelist..."
											className="h-10.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 pl-10 pr-9 text-sm outline-none transition placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-white/10 dark:bg-zinc-800/50 dark:focus:border-indigo-400 dark:focus:bg-zinc-900"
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

									{/* View Mode Switcher & "My Defenses" Toggle */}
									<div className="flex flex-wrap items-center gap-2 sm:gap-3">
										{/* Quick Toggle: All vs My Defenses */}
										<button
											type="button"
											onClick={() => setOnlyMyDefenses((prev) => !prev)}
											className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
												onlyMyDefenses
													? "bg-indigo-600 text-white shadow-xs"
													: "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
											}`}
										>
											<Users className="h-3.5 w-3.5" />
											<span>My Defenses Only</span>
											{onlyMyDefenses && <Check className="h-3.5 w-3.5" />}
										</button>

										{/* View Mode Buttons */}
										<div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-white/10 dark:bg-zinc-800">
											<button
												type="button"
												onClick={() => setActiveViewMode("cards")}
												className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
													activeViewMode === "cards"
														? "bg-white text-indigo-700 shadow-xs dark:bg-zinc-700 dark:text-white"
														: "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
												}`}
											>
												<Layers className="h-3.5 w-3.5" />
												<span className="hidden sm:inline">Cards</span>
											</button>
											<button
												type="button"
												onClick={() => setActiveViewMode("table")}
												className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
													activeViewMode === "table"
														? "bg-white text-indigo-700 shadow-xs dark:bg-zinc-700 dark:text-white"
														: "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
												}`}
											>
												<ListFilter className="h-3.5 w-3.5" />
												<span className="hidden sm:inline">Table</span>
											</button>
										</div>
									</div>
								</div>

								{/* Secondary Filter Row */}
								<div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-zinc-100 dark:border-white/5">
									<div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
										<SlidersHorizontal className="h-3.5 w-3.5" />
										<span>Filters:</span>
									</div>

									{/* Room Filter */}
									<select
										aria-label="Filter by defense room"
										value={selectedRoom}
										onChange={(e) => setSelectedRoom(e.target.value)}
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
												setSelectedDateFilter("all");
												setCustomDate("");
											}}
											className={`h-8.5 rounded-lg px-2.5 text-xs font-medium transition ${
												selectedDateFilter === "all"
													? "bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300"
													: "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
											}`}
										>
											All Dates
										</button>
										<button
											type="button"
											onClick={() => {
												setSelectedDateFilter("today");
												setCustomDate("");
											}}
											className={`h-8.5 rounded-lg px-2.5 text-xs font-medium transition ${
												selectedDateFilter === "today"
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
												setSelectedDateFilter("custom");
											} else {
												setSelectedDateFilter("all");
											}
										}}
										className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
									/>

									{/* Reset All Filters button */}
									{(searchQuery || selectedRoom !== "all" || selectedDateFilter !== "all" || onlyMyDefenses) && (
										<button
											type="button"
											onClick={() => {
												setSearchQuery("");
												setSelectedRoom("all");
												setSelectedDateFilter("all");
												setCustomDate("");
												setOnlyMyDefenses(false);
												setActiveNavTab("all");
											}}
											className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
										>
											<X className="h-3.5 w-3.5" />
											<span>Reset filters</span>
										</button>
									)}
								</div>
							</div>
						</section>

						{/* Results Count & Status Header */}
						<div className="mb-4 flex items-center justify-between px-1">
							<div className="flex items-center gap-2">
								<p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
									Showing {filteredDefenses.length} scheduled defense{filteredDefenses.length === 1 ? "" : "s"}
								</p>
								{onlyMyDefenses && (
									<span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
										Filtered to your panel assignments
									</span>
								)}
							</div>
							<span className="text-xs text-zinc-400">
								Click any defense for full room, proponent & rubric info
							</span>
						</div>

						{/* VIEW 1: Cards View (Default, Mobile-first responsive) */}
						{activeViewMode === "cards" && (
							<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
								{filteredDefenses.length === 0 ? (
									<div className="col-span-full rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-white/15 dark:bg-zinc-900">
										<Calendar className="mx-auto h-10 w-10 text-zinc-400" />
										<h3 className="mt-3 text-base font-semibold text-zinc-900 dark:text-zinc-100">
											No scheduled defenses found
										</h3>
										<p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
											Try adjusting your search terms or clearing the selected filters.
										</p>
										<button
											type="button"
											onClick={() => {
												setSearchQuery("");
												setSelectedRoom("all");
												setSelectedDateFilter("all");
												setOnlyMyDefenses(false);
											}}
											className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
										>
											Clear filters
										</button>
									</div>
								) : (
									filteredDefenses.map((defense) => {
										const isUserAssigned = isUserAssignedToDefense(defense);
										return (
											<article
												key={defense.id}
												onClick={() => setSelectedDefense(defense)}
												className={`group relative flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all hover:border-indigo-400 hover:shadow-md dark:bg-zinc-900 ${
													isUserAssigned
														? "border-indigo-300 ring-2 ring-indigo-500/10 dark:border-indigo-500/40"
														: "border-zinc-200 dark:border-white/10"
												}`}
											>
												<div>
													{/* Card Header: Group & Badge */}
													<div className="mb-3 flex items-start justify-between gap-2">
														<div>
															<div className="flex items-center gap-2">
																<span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
																	{defense.groupNumber}
																</span>
																<span className="text-zinc-300 dark:text-zinc-700">·</span>
																<span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
																	{defense.groupName}
																</span>
															</div>
														</div>
														<div className="flex items-center gap-1.5">
															{isUserAssigned && (
																<span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
																	★ Assigned
																</span>
															)}
															<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
																✓ Approved
															</span>
														</div>
													</div>

													{/* Thesis Title */}
													<h3 className="line-clamp-2 text-base font-bold tracking-tight text-zinc-900 group-hover:text-indigo-600 dark:text-zinc-100 dark:group-hover:text-indigo-400">
														{defense.thesisTitle}
													</h3>

													{/* Schedule Chips: Date & Time */}
													<div className="mt-4 space-y-2 rounded-xl bg-zinc-50 p-3 text-xs text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
														<div className="flex items-center gap-2">
															<Calendar className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
															<span className="font-semibold">{formatDate(defense.defenseDate)}</span>
														</div>
														<div className="flex items-center gap-2">
															<Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
															<span>{defense.timeSlot}</span>
														</div>
														<div className="flex items-center gap-2">
															<MapPin className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
															<span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
																{defense.room}
															</span>
														</div>
													</div>

													{/* Panel Members List */}
													<div className="mt-4">
														<p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
															Panel Members ({defense.panelists.length})
														</p>
														<div className="mt-2 flex flex-wrap gap-1.5">
															{defense.panelists.map((panelist) => {
																const isCurrentUser =
																	account?.lastName &&
																	panelist.toLowerCase().includes(account.lastName.toLowerCase());
																return (
																	<span
																		key={panelist}
																		className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs ${
																			isCurrentUser
																				? "bg-indigo-100 font-bold text-indigo-900 dark:bg-indigo-900/60 dark:text-indigo-200"
																				: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
																		}`}
																	>
																		<span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-zinc-200 text-[9px] font-bold dark:bg-zinc-700">
																			{getInitials(panelist)}
																		</span>
																		<span className="truncate max-w-32.5">{panelist}</span>
																	</span>
																);
															})}
														</div>
													</div>
												</div>

												{/* Card Footer Actions */}
												<div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs dark:border-white/5">
													<span className="text-[11px] text-zinc-400">
														ID: {defense.id}
													</span>
													<div className="flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform dark:text-indigo-400">
														<span>View details</span>
														<ChevronRight className="h-3.5 w-3.5" />
													</div>
												</div>
											</article>
										);
									})
								)}
							</div>
						)}

						{/* VIEW 2: Table View */}
						{activeViewMode === "table" && (
							<div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-white/10 dark:bg-zinc-900">
								<div className="overflow-x-auto">
									<table className="w-full text-left text-xs sm:text-sm">
										<thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300">
											<tr>
												<th className="px-4 py-3.5 sm:px-6">Date & Time</th>
												<th className="px-4 py-3.5">Venue & Room</th>
												<th className="px-4 py-3.5">Thesis Proponents & Title</th>
												<th className="px-4 py-3.5">Panel Composition</th>
												<th className="px-4 py-3.5 text-right sm:px-6">Actions</th>
											</tr>
										</thead>
										<tbody className="divide-y divide-zinc-200 dark:divide-white/10">
											{filteredDefenses.length === 0 ? (
												<tr>
													<td colSpan={5} className="py-12 text-center text-zinc-500">
														No scheduled defenses match your criteria.
													</td>
												</tr>
											) : (
												filteredDefenses.map((defense) => {
													const isUserAssigned = isUserAssignedToDefense(defense);
													return (
														<tr
															key={defense.id}
															onClick={() => setSelectedDefense(defense)}
															className={`cursor-pointer transition hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
																isUserAssigned ? "bg-indigo-50/30 dark:bg-indigo-950/20" : ""
															}`}
														>
															<td className="px-4 py-4 sm:px-6">
																<div className="font-semibold text-zinc-900 dark:text-zinc-100">
																	{formatDate(defense.defenseDate)}
																</div>
																<div className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
																	<Clock className="h-3 w-3" />
																	<span>{defense.timeSlot}</span>
																</div>
															</td>
															<td className="px-4 py-4">
																<div className="font-semibold text-zinc-900 dark:text-zinc-100">
																	{defense.room}
																</div>
																<div className="text-xs text-zinc-500 dark:text-zinc-400">
																	{defense.building || "University Hall"}
																</div>
															</td>
															<td className="px-4 py-4 max-w-xs sm:max-w-md">
																<div className="flex items-center gap-2">
																	<span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
																		{defense.groupNumber}
																	</span>
																	<span className="text-xs text-zinc-500">
																		({defense.groupName})
																	</span>
																	{isUserAssigned && (
																		<span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
																			Assigned
																		</span>
																	)}
																</div>
																<div className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
																	{defense.thesisTitle}
																</div>
															</td>
															<td className="px-4 py-4">
																<div className="space-y-1">
																	<p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
																		{defense.panelists.join(", ")}
																	</p>
																	<p className="text-[11px] text-zinc-500">
																		Adviser: {defense.adviser}
																	</p>
																</div>
															</td>
															<td className="px-4 py-4 text-right sm:px-6">
																<button
																	type="button"
																	onClick={(e) => {
																		e.stopPropagation();
																		setSelectedDefense(defense);
																	}}
																	className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-300"
																>
																	<Eye className="h-3.5 w-3.5" />
																	<span>Details</span>
																</button>
															</td>
														</tr>
													);
												})
											)}
										</tbody>
									</table>
								</div>
							</div>
						)}

						{/* Rooms & Venues Tab Section */}
						{activeNavTab === "rooms" && (
							<section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-zinc-900">
								<div className="mb-6">
									<h3 className="text-lg font-bold">Defense Venues & Facilities</h3>
									<p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
										Room technical capabilities, seating capacity, and presentation equipment.
									</p>
								</div>
								<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
									{rooms.length === 0 ? (
										<div className="col-span-full rounded-xl border border-dashed border-zinc-300 p-8 text-center dark:border-white/15">
											<Building2 className="mx-auto h-8 w-8 text-zinc-400" />
											<p className="mt-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
												No room information available
											</p>
											<p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
												Room details will appear here once they are retrieved.
											</p>
										</div>
									) : (
										rooms.map((venue: any) => {
											const roomName =
												venue.roomName ||
												venue["room-name"] ||
												venue.name ||
												venue.roomId ||
												"Unnamed Room";

											const equipment = Array.isArray(venue.equipment)
												? venue.equipment
												: [];

											return (
												<div
													key={venue.roomId || venue.id || roomName}
													className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800"
												>
													<div className="flex items-center justify-between">
														<h4 className="font-bold text-zinc-900 dark:text-zinc-100">
															{roomName}
														</h4>

														{venue.capacity && (
															<span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
																{venue.capacity}
															</span>
														)}
													</div>

													{(venue.building || venue.floor) && (
														<p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
															{[venue.building, venue.floor]
																.filter(Boolean)
																.join(" · ")}
														</p>
													)}

													{equipment.length > 0 && (
														<div className="mt-4">
															<p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
																Equipment Available:
															</p>

															<div className="mt-2 flex flex-wrap gap-1">
																{equipment.map((eq: string) => (
																	<span
																		key={eq}
																		className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 shadow-2xs dark:bg-zinc-700 dark:text-zinc-200"
																	>
																		✓ {eq}
																	</span>
																))}
															</div>
														</div>
													)}
												</div>
											);
										})
									)}
								</div>
							</section>
						)}
					</main>
				</div>
			</div>

			{/* ========================================================= */}
			{/* Defense Details Modal (PM-05 Requirements)               */}
			{/* ========================================================= */}
			{selectedDefense && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
					onClick={() => setSelectedDefense(null)}
				>
					<div
						className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-zinc-200 bg-white shadow-2xl dark:border-white/10 dark:bg-zinc-900"
						onClick={(e) => e.stopPropagation()}
					>
						{/* Modal Header */}
						<div className="sticky top-0 z-10 flex items-start justify-between border-b border-zinc-200 bg-white/95 px-6 py-5 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/95">
							<div>
								<div className="flex items-center gap-2">
									<span className="rounded-md bg-indigo-100 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
										{selectedDefense.id}
									</span>
									<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
										<CheckCircle2 className="h-3.5 w-3.5" /> Confirmed Defense Schedule
									</span>
								</div>
								<h3 className="mt-2 text-lg font-bold text-zinc-900 dark:text-zinc-100 sm:text-xl">
									Defense Details & Docket
								</h3>
							</div>
							<button
								type="button"
								onClick={() => setSelectedDefense(null)}
								aria-label="Close modal"
								className="rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						{/* Modal Content */}
						<div className="p-6 space-y-6">
							{/* Thesis Title Box */}
							<div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 dark:border-indigo-950/50 dark:bg-indigo-950/20">
								<p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
									Research Title
								</p>
								<h4 className="mt-1 text-base font-bold text-zinc-900 dark:text-zinc-100 sm:text-lg">
									{selectedDefense.thesisTitle}
								</h4>
								{selectedDefense.abstract && (
									<p className="mt-2 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
										{selectedDefense.abstract}
									</p>
								)}
							</div>

							{/* Defense Time & Venue Grid */}
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								{/* Schedule Card */}
								<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800/50">
									<div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
										<Calendar className="h-4 w-4" />
										<span>Defense Schedule</span>
									</div>
									<p className="mt-2 font-bold text-zinc-900 dark:text-zinc-100">
										{formatDate(selectedDefense.defenseDate)}
									</p>
									<p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
										{selectedDefense.timeSlot}
									</p>
								</div>

								{/* Venue Card */}
								<div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-800/50">
									<div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
										<MapPin className="h-4 w-4" />
										<span>Assigned Venue</span>
									</div>
									<p className="mt-2 font-bold text-zinc-900 dark:text-zinc-100">
										{selectedDefense.room}
									</p>
									<p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
										{selectedDefense.building || "Campus Main Building"} · {selectedDefense.floor || "Level 2"}
									</p>
								</div>
							</div>

							{/* Group Proponents */}
							<div>
								<div className="flex items-center justify-between">
									<h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
										Thesis Proponents ({selectedDefense.groupNumber})
									</h4>
									<span className="text-xs font-medium text-zinc-500">
										Team: {selectedDefense.groupName}
									</span>
								</div>
								<div className="mt-3 flex flex-wrap gap-2">
									{selectedDefense.proponents.map((proponent) => (
										<div
											key={proponent}
											className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
										>
											<div className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
												{getInitials(proponent)}
											</div>
											<span>{proponent}</span>
										</div>
									))}
								</div>
							</div>

							{/* Panel Composition */}
							<div>
								<h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
									Defense Examination Panel
								</h4>
								<div className="mt-3 space-y-2">
									{/* Research Adviser */}
									<div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 dark:border-white/10 dark:bg-zinc-800">
										<div className="flex items-center gap-3">
											<div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 font-bold text-xs text-violet-700 dark:bg-violet-950 dark:text-violet-300">
												{getInitials(selectedDefense.adviser)}
											</div>
											<div>
												<p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
													{selectedDefense.adviser}
												</p>
												<p className="text-[11px] text-zinc-500">Research Adviser</p>
											</div>
										</div>
										<span className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
											Adviser
										</span>
									</div>

									{/* Panel Members */}
									{selectedDefense.panelists.map((panelist, idx) => {
										const isCurrentUser =
											account?.lastName &&
											panelist.toLowerCase().includes(account.lastName.toLowerCase());
										return (
											<div
												key={panelist}
												className={`flex items-center justify-between rounded-xl border p-3 transition ${
													isCurrentUser
														? "border-indigo-400 bg-indigo-50/50 dark:border-indigo-500 dark:bg-indigo-950/30"
														: "border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-800"
												}`}
											>
												<div className="flex items-center gap-3">
													<div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 font-bold text-xs text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
														{getInitials(panelist)}
													</div>
													<div>
														<p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
															{panelist}
														</p>
														<p className="text-[11px] text-zinc-500">
															{idx === 0 ? "Lead Panelist" : "Panel Member"}
														</p>
													</div>
												</div>
												<div className="flex items-center gap-1.5">
													{isCurrentUser && (
														<span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
															You
														</span>
													)}
													<span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
														{idx === 0 ? "Chair / Lead" : "Evaluator"}
													</span>
												</div>
											</div>
										);
									})}
								</div>
							</div>

							{/* Presentation Agenda & Instructions */}
							<div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600 dark:border-white/10 dark:bg-zinc-800/40 dark:text-zinc-300">
								<p className="font-bold text-zinc-900 dark:text-zinc-100 mb-2 flex items-center gap-1.5">
									<Info className="h-4 w-4 text-indigo-600" />
									<span>Defense Agenda & Panel Member Rubric</span>
								</p>
								<ul className="list-disc pl-5 space-y-1 text-xs">
									<li><b>20 mins:</b> Proponents Oral Presentation & Demonstration.</li>
									<li><b>25 mins:</b> Panelist Q&A, Defense Inquiries & Methodology Examination.</li>
									<li><b>15 mins:</b> Executive Panel Deliberation and Scoring Sheet Finalization.</li>
								</ul>
								{selectedDefense.notes && (
									<p className="mt-3 rounded-lg bg-white p-2.5 text-[11px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
										<b>Secretary Remarks:</b> {selectedDefense.notes}
									</p>
								)}
							</div>
						</div>

						{/* Modal Footer */}
						<div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-white/95 px-6 py-4 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/95">
							<button
								type="button"
								onClick={() => exportIcsCalendar(selectedDefense)}
								className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-xs transition hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
							>
								<Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
								<span>Export to Calendar (.ics)</span>
							</button>

							<button
								type="button"
								onClick={() => setSelectedDefense(null)}
								className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
							>
								Close
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
