import { createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, Download, Search, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EVENTS } from '@/lib/events';
import { apiUrl } from '@/lib/backend-api';

const FILTERS = ['all', 'technical', 'non-technical'] as const;
type FilterValue = (typeof FILTERS)[number];
const FOOD_FILTERS = ['all', 'veg', 'non-veg'] as const;
type FoodFilterValue = (typeof FOOD_FILTERS)[number];

type AdminRegistration = {
  id: string;
  registrationId: string;
  leadParticipant: {
    fullName: string;
    college: string;
    department: string;
    year: string;
    mobile: string;
    email?: string;
    foodPreference?: 'veg' | 'non-veg';
  };
  events: Array<{
    eventName: string;
    category: 'technical' | 'non-technical';
    teamName: string;
    members: Array<{ name: string; role: string; foodPreference?: 'veg' | 'non-veg' }>;
  }>;
  payment: {
    utrNumber: string;
    status: 'pending' | 'verified' | 'rejected';
    proof: {
      ocrStatus: 'match' | 'mismatch' | 'unreadable';
      extractedUtrs: string[];
      extractedAmounts: number[];
      paymentDateTime: string | null;
      contentType: string;
      hasScreenshot: boolean;
    } | null;
  };
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
};

const getStatusBadge = (status: AdminRegistration['status']) => {
  if (status === 'approved') return 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/30';
  if (status === 'rejected') return 'bg-red-500/10 text-red-300 ring-1 ring-red-400/30';
  return 'bg-amber-500/10 text-amber-300 ring-1 ring-amber-400/30';
};

const safeString = (value: unknown, fallback = 'N/A') => {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
};

export const Route = createFileRoute('/admin')({
  component: AdminPage,
});

function AdminPage() {
  const [passcode, setPasscode] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [foodFilter, setFoodFilter] = useState<FoodFilterValue>('all');
  const [eventFilter, setEventFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<AdminRegistration[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentProofPreview, setPaymentProofPreview] = useState<{ registrationId: string; url: string } | null>(null);

  useEffect(() => {
    return () => {
      if (paymentProofPreview) URL.revokeObjectURL(paymentProofPreview.url);
    };
  }, [paymentProofPreview]);

  const fetchRegistrations = async (suppliedPasscode: string) => {
    if (!suppliedPasscode.trim()) {
      setError('Enter the admin passcode to load registrations.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      if (filter !== 'all') {
        params.set('category', filter);
      }

      const response = await fetch(apiUrl(`/api/admin/registrations?${params.toString()}`), {
        headers: {
          'x-admin-passcode': suppliedPasscode,
        },
      });

      const responseBody = await response.text();
      if (!responseBody.trim()) {
        throw new Error('The admin API returned an empty response. Start the backend with `npm run server:dev` and try again.');
      }

      let parsedPayload: unknown;
      try {
        parsedPayload = JSON.parse(responseBody);
      } catch {
        throw new Error(`The admin API returned an invalid response (HTTP ${response.status}). Confirm the backend is running on port 5000.`);
      }

      if (typeof parsedPayload !== 'object' || parsedPayload === null || Array.isArray(parsedPayload)) {
        throw new Error('The admin API returned an unexpected response. Confirm the backend is running on port 5000.');
      }

      const payload = parsedPayload as {
        data?: unknown;
        errors?: unknown;
        message?: unknown;
      };

      if (!response.ok) {
        const errors = Array.isArray(payload.errors) ? payload.errors : [];
        const firstError = errors[0];
        const errorMessage =
          firstError !== null &&
          typeof firstError === 'object' &&
          'message' in firstError &&
          typeof firstError.message === 'string'
            ? firstError.message
            : typeof payload.message === 'string'
              ? payload.message
              : 'Unable to load registrations.';
        throw new Error(errorMessage);
      }

      if (!Array.isArray(payload.data)) {
        throw new Error('The admin API response did not contain registration data.');
      }

      const registrations = payload.data;
      setItems(
        registrations.map((registration: Partial<AdminRegistration>) => ({
          id: safeString(registration?.id, 'unknown'),
          registrationId: safeString(registration?.registrationId, 'N/A'),
          leadParticipant: {
            fullName: safeString(registration?.leadParticipant?.fullName, 'N/A'),
            college: safeString(registration?.leadParticipant?.college, 'N/A'),
            department: safeString(registration?.leadParticipant?.department, 'N/A'),
            year: safeString(registration?.leadParticipant?.year, 'N/A'),
            mobile: safeString(registration?.leadParticipant?.mobile, 'N/A'),
            email: safeString(registration?.leadParticipant?.email, ''),
            foodPreference: registration?.leadParticipant?.foodPreference === 'non-veg' ? 'non-veg' : 'veg',
          },
          events: Array.isArray(registration?.events) ? registration.events.map((event) => {
            const rawMembers = Array.isArray((event as { members?: unknown[] })?.members)
              ? (event as { members?: unknown[] }).members ?? []
              : [];

            const members = rawMembers.map((member) => {
              if (typeof member === 'string') {
                return { name: safeString(member, 'N/A'), role: 'Member', foodPreference: 'veg' as const };
              }

              return {
                name: safeString((member as { name?: string; fullName?: string })?.name ?? (member as { fullName?: string })?.fullName, 'N/A'),
                role: safeString((member as { role?: string })?.role, 'Member'),
                foodPreference: (member as { foodPreference?: 'veg' | 'non-veg' })?.foodPreference === 'non-veg' ? 'non-veg' as const : 'veg' as const,
              };
            });

            return {
              eventName: safeString((event as { eventName?: string; title?: string; name?: string })?.eventName ?? (event as { title?: string })?.title ?? (event as { name?: string })?.name, 'Unknown event'),
              category: (event as { category?: 'technical' | 'non-technical' })?.category ?? 'technical',
              teamName: safeString((event as { teamName?: string; team?: string })?.teamName ?? (event as { team?: string })?.team, 'N/A'),
              members: members.length > 0 ? members : [{ name: safeString((event as { member2Name?: string; memberName?: string; leaderName?: string })?.member2Name ?? (event as { memberName?: string })?.memberName ?? (event as { leaderName?: string })?.leaderName, 'N/A'), role: 'Member' }],
            };
          }) : [],
          payment: {
            utrNumber: safeString(registration?.payment?.utrNumber, 'N/A'),
            status: (registration?.payment?.status as 'pending' | 'verified' | 'rejected') ?? 'pending',
            proof: registration?.payment?.proof
              ? {
                  ocrStatus: registration.payment.proof.ocrStatus,
                  extractedUtrs: registration.payment.proof.extractedUtrs,
                  extractedAmounts: registration.payment.proof.extractedAmounts ?? [],
                  paymentDateTime: registration.payment.proof.paymentDateTime ?? null,
                  contentType: registration.payment.proof.contentType,
                  hasScreenshot: registration.payment.proof.hasScreenshot ?? false,
                }
              : null,
          },
          status: (registration?.status as AdminRegistration['status']) ?? 'pending',
          createdAt: safeString(registration?.createdAt, new Date().toISOString()),
        })),
      );
      setAuthorized(true);
    } catch (requestError) {
      setAuthorized(false);
      setItems([]);
      setError(requestError instanceof Error ? requestError.message : 'Unable to load registrations.');
    } finally {
      setLoading(false);
    }
  };

  const categoryFilteredItems = useMemo(
    () => (Array.isArray(items) ? items : []).filter((item) => {
      const eventList = Array.isArray(item?.events) ? item.events : [];
      return filter === 'all' || eventList.some((event) => event?.category === filter);
    }),
    [filter, items],
  );

  const eventOptions = useMemo(
    () => EVENTS.filter((event) => filter === 'all' || event.category === filter),
    [filter],
  );

  const eventFilteredItems = useMemo(
    () => categoryFilteredItems.filter((item) =>
      eventFilter === 'all'
        || item.events.some((event) => event.eventName === eventFilter),
    ),
    [categoryFilteredItems, eventFilter],
  );

  const foodCounts = useMemo(() => {
    const participants = new Map<string, 'veg' | 'non-veg'>();

    eventFilteredItems.forEach((item) => {
      const leadName = String(item.leadParticipant.fullName ?? '').trim().toLowerCase();
      if (leadName) {
        participants.set(
          `name:${leadName}`,
          item.leadParticipant.foodPreference === 'non-veg' ? 'non-veg' : 'veg',
        );
      }

      item.events.forEach((event) => {
        event.members.forEach((member) => {
          const name = String(member.name ?? '').trim().toLowerCase();
          if (!name || name === 'n/a') return;
          if (member.role === 'Lead') return;
          participants.set(
            `name:${name}`,
            member.foodPreference === 'non-veg' ? 'non-veg' : 'veg',
          );
        });
      });
    });

    let veg = 0;
    let nonVeg = 0;
    participants.forEach((preference) => {
      if (preference === 'non-veg') nonVeg += 1;
      else veg += 1;
    });

    return { veg, nonVeg, total: veg + nonVeg };
  }, [eventFilteredItems]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return eventFilteredItems.filter((item) => {
      const leadParticipant = item?.leadParticipant ?? {};
      const eventList = Array.isArray(item?.events) ? item.events : [];
      const registrationId = String(item?.registrationId ?? '');
      const fullName = String(leadParticipant.fullName ?? '');
      const mobile = String(leadParticipant.mobile ?? '');
      const utrNumber = String(item?.payment?.utrNumber ?? '');
      const leadPreference = leadParticipant.foodPreference === 'non-veg' ? 'non-veg' : 'veg';
      const hasFoodPreference = foodFilter === 'all'
        || leadPreference === foodFilter
        || eventList.some((event) => event.members.some((member) =>
          (member.role !== 'Lead')
          && (member.foodPreference === 'non-veg' ? 'non-veg' : 'veg') === foodFilter
        ));
      if (!hasFoodPreference) return false;

      if (!query) return true;

      return (
        registrationId.toLowerCase().includes(query) ||
        fullName.toLowerCase().includes(query) ||
        mobile.includes(query) ||
        utrNumber.includes(query) ||
        eventList.some((event) => String(event?.eventName ?? '').toLowerCase().includes(query))
      );
    });
  }, [eventFilteredItems, foodFilter, search]);

  const eventWiseRegistrations = useMemo(() => {
    const groups = new Map<
      string,
      {
        category: 'technical' | 'non-technical';
        eventName: string;
        registrations: Array<{
          registrationId: string;
          fullName: string;
          college: string;
          department: string;
          year: string;
          mobile: string;
          utrNumber: string;
          teamName: string;
          leadFoodPreference: 'veg' | 'non-veg';
          members: Array<{ name: string; foodPreference: 'veg' | 'non-veg' }>;
          status: AdminRegistration['status'];
        }>;
      }
    >();

    filteredItems.forEach((item) => {
      const leadParticipant = item?.leadParticipant ?? {};
      const eventList = Array.isArray(item?.events) ? item.events : [];

      eventList.forEach((event) => {
        const eventName = String(event?.eventName ?? 'Unknown event');
        const eventCategory = (event?.category as 'technical' | 'non-technical') ?? 'technical';
        const key = `${eventCategory}:${eventName}`;
        const current = groups.get(key) ?? {
          category: eventCategory,
          eventName,
          registrations: [],
        };

        current.registrations.push({
          registrationId: String(item?.registrationId ?? 'Unknown'),
          fullName: String(leadParticipant.fullName ?? 'Unknown'),
          college: String(leadParticipant.college ?? 'Unknown'),
          department: String(leadParticipant.department ?? 'Unknown'),
          year: String(leadParticipant.year ?? 'Unknown'),
          mobile: String(leadParticipant.mobile ?? 'Unknown'),
          utrNumber: String(item?.payment?.utrNumber ?? 'N/A'),
          teamName: String(event?.teamName ?? 'N/A'),
          leadFoodPreference: leadParticipant.foodPreference === 'non-veg' ? 'non-veg' : 'veg',
          members: event.members
            .filter((member) => member.role !== 'Lead' && member.name !== 'N/A')
            .map((member) => ({
              name: member.name,
              foodPreference: member.foodPreference === 'non-veg' ? 'non-veg' as const : 'veg' as const,
            })),
          status: item?.status ?? 'pending',
        });

        groups.set(key, current);
      });
    });

    return Array.from(groups.values()).sort((left, right) => left.eventName.localeCompare(right.eventName));
  }, [filteredItems]);

  const eventTeamSummary = useMemo(() => {
    if (eventFilter === 'all') return null;

    const eventGroup = eventWiseRegistrations.find((group) => group.eventName === eventFilter);
    if (!eventGroup) {
      return { eventName: eventFilter, teamCount: 0, participantCount: 0, teams: [] };
    }

    const eventDef = EVENTS.find((event) => event.title === eventFilter);
    const teams = new Map<
      string,
      {
        teamName: string;
        registrationIds: string[];
        participants: Array<{
          name: string;
          role: 'Lead' | 'Member';
          foodPreference: 'veg' | 'non-veg';
        }>;
      }
    >();

    eventGroup.registrations.forEach((registration) => {
      const rawTeamName = String(registration.teamName ?? '').trim();
      const fallbackTeamName = `${registration.fullName} (Individual)`;
      const teamName =
        eventDef?.teamMode === 'solo' || !rawTeamName || rawTeamName === 'N/A'
          ? fallbackTeamName
          : rawTeamName;
      const teamKey = eventDef?.teamMode === 'solo'
        ? `registration:${registration.registrationId}`
        : `team:${teamName.toLowerCase()}`;
      const team = teams.get(teamKey) ?? {
        teamName,
        registrationIds: [],
        participants: [],
      };

      if (!team.registrationIds.includes(registration.registrationId)) {
        team.registrationIds.push(registration.registrationId);
      }
      if (!team.participants.some((participant) => participant.name.toLowerCase() === registration.fullName.toLowerCase())) {
        team.participants.push({
          name: registration.fullName,
          role: 'Lead',
          foodPreference: registration.leadFoodPreference,
        });
      }
      registration.members.forEach((member) => {
        if (!team.participants.some((participant) => participant.name.toLowerCase() === member.name.toLowerCase())) {
          team.participants.push({
            name: member.name,
            role: 'Member',
            foodPreference: member.foodPreference,
          });
        }
      });

      teams.set(teamKey, team);
    });

    const teamList = Array.from(teams.values()).sort((left, right) =>
      left.teamName.localeCompare(right.teamName),
    );

    return {
      eventName: eventFilter,
      teamCount: teamList.length,
      participantCount: teamList.reduce((count, team) => count + team.participants.length, 0),
      teams: teamList,
    };
  }, [eventFilter, eventWiseRegistrations]);

  const handleStatusUpdate = async (id: string, status: 'approved' | 'rejected') => {
    if (!passcode.trim()) {
      setError('Enter the admin passcode first.');
      return;
    }

    try {
      const response = await fetch(apiUrl(`/api/admin/registrations/${id}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-passcode': passcode,
        },
        body: JSON.stringify({ status }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.errors?.[0]?.message ?? payload?.message ?? 'Unable to update registration status.');
      }

      await fetchRegistrations(passcode);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update registration status.');
    }
  };

  const handlePaymentStatusUpdate = async (item: AdminRegistration, status: 'verified' | 'rejected') => {
    if (!passcode.trim()) {
      setError('Enter the admin passcode first.');
      return;
    }

    if (
      status === 'verified' &&
      !window.confirm('Confirm that you checked this payment against trusted transaction records.')
    ) {
      return;
    }

    try {
      const response = await fetch(apiUrl(`/api/admin/registrations/${item.id}/payment-status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-passcode': passcode,
        },
        body: JSON.stringify({ status }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.errors?.[0]?.message ?? payload?.message ?? 'Unable to update payment status.');
      }

      await fetchRegistrations(passcode);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update payment status.');
    }
  };

  const handleViewPaymentProof = async (item: AdminRegistration) => {
    try {
      const response = await fetch(apiUrl(`/api/admin/registrations/${item.id}/payment-proof`), {
        headers: { 'x-admin-passcode': passcode },
      });

      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload?.errors?.[0]?.message ?? payload?.message ?? 'Unable to load payment screenshot.');
      }

      const screenshot = URL.createObjectURL(await response.blob());
      setPaymentProofPreview({ registrationId: item.registrationId, url: screenshot });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load payment screenshot.');
    }
  };

  const handleExport = async (format: 'excel' | 'pdf') => {
    if (!passcode.trim()) {
      setError('Enter the admin passcode first.');
      return;
    }

    try {
      const url = new URL(apiUrl(`/api/admin/export/${format}`), window.location.origin);
      if (filter !== 'all') {
        url.searchParams.set('category', filter);
      }
      if (format === 'pdf' && eventFilter !== 'all') {
        url.searchParams.set('event', eventFilter);
      }

      const response = await fetch(url.toString(), {
        headers: {
          'x-admin-passcode': passcode,
        },
      });

      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload?.errors?.[0]?.message ?? payload?.message ?? `Unable to export ${format}.`);
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      const exportFilter = [
        filter === 'all' ? '' : filter,
        format === 'pdf' && eventFilter !== 'all' ? eventFilter : '',
      ].filter(Boolean).join('-') || 'all';
      anchor.download = `mirror-2k27-${format}-${exportFilter}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      anchor.click();
      URL.revokeObjectURL(downloadUrl);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to export the selected file.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary">Admin dashboard</p>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">MIRROR 2K27 registrations</h1>
      </div>

      <div className="rounded-3xl border border-border bg-card p-5 shadow-[0_0_30px_rgba(147,51,234,0.08)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="mb-2 block text-sm font-medium text-muted-foreground">Admin passcode</label>
            <input
              type="password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              placeholder="Enter admin passcode"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
            />
          </div>

          <button
            type="button"
            onClick={() => fetchRegistrations(passcode)}
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Search className="mr-2 h-4 w-4" />
            Load
          </button>
        </div>

        {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
      </div>

      {authorized ? (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { value: 'all' as const, label: 'All Participants', count: foodCounts.total },
              { value: 'veg' as const, label: 'Veg', count: foodCounts.veg },
              { value: 'non-veg' as const, label: 'Non-Veg', count: foodCounts.nonVeg },
            ].map((card) => (
              <button
                key={card.value}
                type="button"
                onClick={() => setFoodFilter(card.value)}
                className={`rounded-2xl border p-4 text-left transition ${
                  foodFilter === card.value
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card hover:border-primary/50'
                }`}
              >
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-3xl font-black text-primary">{card.count}</p>
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setFilter(value);
                      setEventFilter('all');
                    }}
                    className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                      filter === value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground'
                    }`}
                  >
                    {value === 'all' ? 'All Registrations' : value === 'technical' ? 'Technical Events' : 'Non-Technical Events'}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">Food</span>
                {FOOD_FILTERS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFoodFilter(value)}
                    className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                      foodFilter === value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground'
                    }`}
                  >
                    {value === 'all' ? 'All Food' : value === 'veg' ? 'Veg' : 'Non-Veg'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <label htmlFor="event-filter" className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Event
                </label>
                <select
                  id="event-filter"
                  value={eventFilter}
                  onChange={(changeEvent) => setEventFilter(changeEvent.target.value)}
                  className="min-w-56 rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium text-foreground outline-none transition focus:border-primary"
                >
                  <option value="all">All Events</option>
                  {eventOptions.map((event) => (
                    <option key={event.id} value={event.title}>
                      {event.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleExport('excel')}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-sm font-medium text-foreground"
              >
                <Download className="h-4 w-4" />
                Export Excel
              </button>
              <button
                type="button"
                onClick={() => handleExport('pdf')}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-sm font-medium text-foreground"
              >
                <Download className="h-4 w-4" />
                Export PDF
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-card p-4">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by ID, name, phone, UTR, or event"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
            />
          </div>

          {eventTeamSummary ? (
            <div className="mt-8 rounded-3xl border border-primary/30 bg-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Selected Event</p>
                  <h2 className="mt-1 text-2xl font-bold text-white">{eventTeamSummary.eventName}</h2>
                </div>
                <div className="flex gap-3">
                  <div className="rounded-xl border border-border bg-background px-4 py-3 text-center">
                    <p className="text-xs text-muted-foreground">Teams</p>
                    <p className="text-2xl font-black text-primary">{eventTeamSummary.teamCount}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-background px-4 py-3 text-center">
                    <p className="text-xs text-muted-foreground">Participants</p>
                    <p className="text-2xl font-black text-primary">{eventTeamSummary.participantCount}</p>
                  </div>
                </div>
              </div>

              {eventTeamSummary.teams.length > 0 ? (
                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  {eventTeamSummary.teams.map((team) => (
                    <div key={`${eventTeamSummary.eventName}-${team.teamName}`} className="rounded-2xl border border-border bg-background/50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-semibold text-white">{team.teamName}</h3>
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          {team.participants.length} participant{team.participants.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="mt-3 space-y-2">
                        {team.participants.map((participant) => (
                          <div key={`${team.teamName}-${participant.role}-${participant.name}`} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/80 px-3 py-2 text-sm">
                            <span className="text-foreground">
                              {participant.name}
                              <span className="ml-2 text-xs text-muted-foreground">{participant.role}</span>
                            </span>
                            <span className="text-xs font-medium text-primary">
                              {participant.foodPreference === 'non-veg' ? 'Non-Veg' : 'Veg'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-border p-5 text-center text-muted-foreground">
                  No teams found for this event.
                </div>
              )}
            </div>
          ) : null}

          <div className="mt-8 space-y-6">
            <div className="rounded-3xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">Event-wise registered participants</h2>
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium uppercase tracking-[0.2em] text-primary">
                  {eventWiseRegistrations.reduce((total, eventGroup) => total + eventGroup.registrations.length, 0)} total entries
                </span>
              </div>

              {eventWiseRegistrations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-background/40 p-6 text-center text-muted-foreground">
                  No event-wise participant data available.
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {eventWiseRegistrations.map((eventGroup) => (
                    <div key={`${eventGroup.category}-${eventGroup.eventName}`} className="rounded-2xl border border-border bg-background/50 p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{eventGroup.category}</p>
                          <h3 className="mt-1 text-lg font-semibold text-white">{eventGroup.eventName}</h3>
                        </div>
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          {eventGroup.registrations.length} participant{eventGroup.registrations.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {eventGroup.registrations.map((registration) => (
                          <div key={`${eventGroup.eventName}-${registration.registrationId}`} className="rounded-xl border border-border bg-card/80 p-3">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="font-semibold text-white">{registration.fullName}</p>
                                <p className="text-xs text-muted-foreground">{registration.college} • {registration.department}</p>
                                <p className="mt-1 text-xs font-medium text-primary">
                                  Lead: {registration.leadFoodPreference === 'non-veg' ? 'Non-Veg' : 'Veg'}
                                </p>
                              </div>
                              <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] ${getStatusBadge(registration.status)}`}>
                                {registration.status}
                              </span>
                            </div>

                            <div className="mt-2 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                              <div>
                                <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">Registration ID</span>
                                <span className="text-foreground">{registration.registrationId}</span>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">Team</span>
                                <span className="text-foreground">{registration.teamName || 'N/A'}</span>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">Year</span>
                                <span className="text-foreground">{registration.year}</span>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">Phone</span>
                                <span className="text-foreground">{registration.mobile}</span>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">UTR</span>
                                <span className="text-foreground">{registration.utrNumber}</span>
                              </div>
                              {registration.members.length > 0 ? (
                                <div className="sm:col-span-2">
                                  <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">Team Food Preferences</span>
                                  <span className="text-foreground">
                                    {registration.members.map((member) =>
                                      `${member.name} (${member.foodPreference === 'non-veg' ? 'Non-Veg' : 'Veg'})`
                                    ).join(', ')}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-3xl border border-border bg-card">
              {loading ? (
                <div className="p-8 text-center text-muted-foreground">Loading registrations...</div>
              ) : filteredItems.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">No registrations found for the selected filter.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse text-left text-sm text-foreground">
                    <thead className="bg-muted/30 text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Registration ID</th>
                        <th className="px-4 py-3 font-medium">Lead</th>
                        <th className="px-4 py-3 font-medium">College</th>
                        <th className="px-4 py-3 font-medium">Event</th>
                        <th className="px-4 py-3 font-medium">Team</th>
                        <th className="px-4 py-3 font-medium">Mobile</th>
                        <th className="px-4 py-3 font-medium">UTR</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredItems.map((item) => (
                        <tr key={item.id} className="border-t border-border">
                          <td className="px-4 py-3 font-semibold text-white">{item.registrationId}</td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-white">{item.leadParticipant.fullName}</div>
                            <div className="text-xs text-muted-foreground">{item.leadParticipant.department}</div>
                            <div className="mt-1 text-xs text-primary">
                              {item.leadParticipant.foodPreference === 'non-veg' ? 'Non-Veg' : 'Veg'}
                            </div>
                          </td>
                          <td className="px-4 py-3">{item.leadParticipant.college}</td>
                          <td className="px-4 py-3">
                            {item.events.map((event) => (
                              <div key={`${item.id}-${event.eventName}`} className="mb-1 last:mb-0">
                                {event.eventName}
                              </div>
                            ))}
                          </td>
                          <td className="px-4 py-3">
                            {item.events.map((event) => (
                              <div key={`${item.id}-${event.teamName}`} className="mb-1 last:mb-0">
                                {event.teamName}
                                <div className="mt-1 text-xs text-muted-foreground">
                                  Lead: {item.leadParticipant.fullName}
                                </div>
                                {event.members.some((member) => member.role !== 'Lead' && member.name !== 'N/A') ? (
                                  <div className="mt-1 text-xs text-muted-foreground">
                                    Members: {event.members
                                      .filter((member) => member.role !== 'Lead' && member.name !== 'N/A')
                                      .map((member) => `${member.name} (${member.foodPreference === 'non-veg' ? 'Non-Veg' : 'Veg'})`)
                                      .join(', ')}
                                  </div>
                                ) : null}
                              </div>
                            ))}
                          </td>
                          <td className="px-4 py-3">{item.leadParticipant.mobile}</td>
                          <td className="px-4 py-3">
                            <div>{item.payment.utrNumber}</div>
                            {item.payment.proof ? (
                              <div className="mt-1 space-y-1 text-xs text-muted-foreground">
                                <div>
                                  Screenshot OCR:{' '}
                                  <span className={
                                    item.payment.proof.ocrStatus === 'match'
                                      ? 'text-emerald-300'
                                      : item.payment.proof.ocrStatus === 'mismatch'
                                        ? 'text-red-300'
                                        : 'text-accent'
                                  }>
                                    {item.payment.proof.ocrStatus}
                                  </span>
                                </div>
                                {item.payment.proof.extractedUtrs.length > 0 ? (
                                  <div>Detected: {item.payment.proof.extractedUtrs.join(', ')}</div>
                                ) : null}
                                {item.payment.proof.extractedAmounts.length > 0 ? (
                                  <div>Detected amounts: ₹{item.payment.proof.extractedAmounts.join(', ₹')}</div>
                                ) : null}
                                <div>Payment date/time: {item.payment.proof.paymentDateTime ?? 'Not detected'}</div>
                                <div>Payment: {item.payment.status}</div>
                                {item.payment.proof.hasScreenshot ? (
                                  <button
                                    type="button"
                                    onClick={() => handleViewPaymentProof(item)}
                                    className="text-primary underline-offset-2 hover:underline"
                                  >
                                    View screenshot (temporary review copy)
                                  </button>
                                ) : (
                                  <div>Screenshot not retained</div>
                                )}
                                {item.payment.status === 'pending' ? (
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handlePaymentStatusUpdate(item, 'verified')}
                                      className="text-emerald-300 underline-offset-2 hover:underline"
                                    >
                                      Verify payment
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handlePaymentStatusUpdate(item, 'rejected')}
                                      className="text-red-300 underline-offset-2 hover:underline"
                                    >
                                      Reject payment
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            ) : (
                              <div className="mt-1 text-xs text-muted-foreground">No screenshot uploaded</div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusBadge(item.status)}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(item.id, 'approved')}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(item.id, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}

      {!authorized && !loading && !error ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-6 text-center text-muted-foreground">
          <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-primary" />
          Enter the admin passcode to review registrations and export entries.
        </div>
      ) : null}

      {paymentProofPreview ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Payment screenshot"
          onClick={() => setPaymentProofPreview(null)}
        >
          <div className="max-h-full max-w-4xl overflow-auto rounded-2xl border border-border bg-card p-4" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="font-semibold text-white">Payment screenshot · {paymentProofPreview.registrationId}</h2>
              <button
                type="button"
                onClick={() => setPaymentProofPreview(null)}
                className="rounded-full border border-border px-3 py-1 text-sm text-foreground"
              >
                Close
              </button>
            </div>
            <img src={paymentProofPreview.url} alt={`Payment screenshot for ${paymentProofPreview.registrationId}`} className="max-h-[75vh] max-w-full object-contain" />
            <p className="mt-3 text-xs text-accent">
              An OCR match is only a consistency check. Verify the payment with the transaction provider before approving it.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
