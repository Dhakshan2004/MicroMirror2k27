import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EVENTS, MAX_EVENTS_PER_PARTICIPANT, REGISTRATION_FEE_INR } from '@/lib/events';
import { apiUrl } from '@/lib/backend-api';
import type { RegistrationEventEntry, RegistrationRecord } from '@/lib/registration-store';

const eventMap = Object.fromEntries(EVENTS.map((event) => [event.id, event])) as Record<string, (typeof EVENTS)[number]>;
type FoodPreference = 'veg' | 'non-veg';
type FoodPreferenceSelection = FoodPreference | '';

function normalizeParticipantName(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

interface RegistrationForm {
  full_name: string;
  college_name: string;
  department: string;
  education_level: string;
  year_of_study: string;
  mobile: string;
  email: string;
  food_preference: FoodPreferenceSelection;
  utr: string;
  confirm: boolean;
}

const initialForm: RegistrationForm = {
  full_name: '',
  college_name: '',
  department: '',
  education_level: '',
  year_of_study: '',
  mobile: '',
  email: '',
  food_preference: '',
  utr: '',
  confirm: false,
};

interface TeamState {
  teamName: string;
  member2Phone: string;
  members: string[];
  memberFoodPreferences: FoodPreferenceSelection[];
}

export const Route = createFileRoute('/register')({
  component: RegisterPage,
});

function RegisterPage() {
  return <RegistrationFormPage />;
}

function RegistrationFormPage() {
  const [form, setForm] = useState<RegistrationForm>(initialForm);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [teamDetails, setTeamDetails] = useState<Record<string, TeamState>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<RegistrationRecord | null>(null);
  const [ticketEligibility, setTicketEligibility] = useState<{ eligible: boolean; reasons: string[] } | null>(null);
  const [unavailableQrAmount, setUnavailableQrAmount] = useState<number | null>(null);

  const selectedSummaries = useMemo(
    () => selectedEvents.map((eventId) => eventMap[eventId]).filter((event): event is (typeof EVENTS)[number] => Boolean(event)),
    [selectedEvents],
  );
  const payableParticipantCount = useMemo(() => {
    const participants = new Set<string>();
    const addParticipant = (name: string, fallbackKey: string) => {
      const normalizedName = name.trim().replace(/\s+/g, ' ').toLowerCase();
      participants.add(normalizedName ? `name:${normalizedName}` : `slot:${fallbackKey}`);
    };

    addParticipant(form.full_name, 'lead');
    selectedEvents.forEach((eventId) => {
      const members = (teamDetails[eventId] ?? createTeamState()).members;
      members.forEach((name, index) => addParticipant(name, `${eventId}-member-${index}`));
    });

    return Math.max(1, participants.size);
  }, [form.full_name, selectedEvents, teamDetails]);
  const paymentAmount = payableParticipantCount * REGISTRATION_FEE_INR;
  const paymentQrPath = `/upi-payment-qr-${paymentAmount}-code.png`;
  const hasEarlierMemberEntry = (eventId: string, memberIndex: number, name: string) => {
    const normalizedName = normalizeParticipantName(name);
    if (!normalizedName) return false;

    const eventIndex = selectedEvents.indexOf(eventId);
    const earlierEvents = selectedEvents.slice(0, eventIndex);
    return (
      earlierEvents.some((earlierEventId) =>
        (teamDetails[earlierEventId] ?? createTeamState()).members.some(
          (memberName) => normalizeParticipantName(memberName) === normalizedName,
        ),
      ) ||
      (teamDetails[eventId] ?? createTeamState()).members
        .slice(0, memberIndex)
        .some((memberName) => normalizeParticipantName(memberName) === normalizedName)
    );
  };
  const paymentDetailsReady =
    Boolean(
      form.full_name.trim() &&
        form.college_name.trim() &&
        form.department.trim() &&
        form.education_level.trim() &&
        form.year_of_study.trim() &&
        /^\d{10}$/.test(form.mobile) &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email),
    ) &&
    selectedEvents.length > 0 &&
    selectedEvents.length <= MAX_EVENTS_PER_PARTICIPANT &&
    selectedEvents.every((eventId) => {
      const event = eventMap[eventId];
      if (!event) return false;
      const details = teamDetails[eventId] ?? createTeamState();
      return Boolean(
        details.teamName.trim() &&
          details.members.every((name) => name.trim()) &&
          (event.teamMode !== 'pair' ||
            details.members.length === 0 ||
            /^\d{10}$/.test(details.member2Phone)),
      );
    });
  const previousPaymentAmount = useRef(paymentAmount);

  useEffect(() => {
    if (previousPaymentAmount.current === paymentAmount) return;
    previousPaymentAmount.current = paymentAmount;
    setPaymentScreenshot(null);
    setForm((current) => ({ ...current, utr: '', confirm: false }));
    setErrors((current) => ({ ...current, utr: '', paymentScreenshot: '', confirm: '' }));
  }, [paymentAmount]);

  const toggleEvent = (eventId: string) => {
    setSelectedEvents((prev) => {
      const isSelected = prev.includes(eventId);
      if (isSelected) {
        setTeamDetails((current) => {
          const next = { ...current };
          delete next[eventId];
          return next;
        });
        return prev.filter((id) => id !== eventId);
      }

      if (prev.length >= MAX_EVENTS_PER_PARTICIPANT) {
        setErrors((current) => ({ ...current, selectedEvents: 'You can select a maximum of 2 events.' }));
        return prev;
      }

      setErrors((current) => ({ ...current, selectedEvents: '', eventList: '' }));
      const existing = teamDetails[eventId] ?? createTeamState();
      setTeamDetails((current) => ({ ...current, [eventId]: existing }));
      return [...prev, eventId];
    });
  };

  const updateLeadField = (field: keyof typeof initialForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const updateTeamField = (eventId: string, field: keyof TeamState, value: string | string[]) => {
    setTeamDetails((current) => ({
      ...current,
      [eventId]: {
        ...(current[eventId] ?? createTeamState()),
        [field]: value,
      },
    }));
    setErrors((current) => ({
      ...current,
      [eventId]: '',
      [`team-${eventId}`]: '',
      [`members-${eventId}`]: '',
      [`member2-phone-${eventId}`]: '',
    }));
  };

  const syncMemberFoodPreference = (eventId: string, memberIndex: number, preference: FoodPreferenceSelection) => {
    setTeamDetails((current) => {
      const eventDetails = current[eventId] ?? createTeamState();
      const memberName = normalizeParticipantName(eventDetails.members[memberIndex] ?? '');
      const next = { ...current };

      Object.entries(current).forEach(([currentEventId, details]) => {
        const nextPreferences = [...details.memberFoodPreferences];
        details.members.forEach((name, index) => {
          if (currentEventId === eventId && index === memberIndex) {
            nextPreferences[index] = preference;
          } else if (memberName && normalizeParticipantName(name) === memberName) {
            nextPreferences[index] = preference;
          }
        });
        next[currentEventId] = { ...details, memberFoodPreferences: nextPreferences };
      });

      if (!next[eventId]) {
        const nextPreferences = [...eventDetails.memberFoodPreferences];
        nextPreferences[memberIndex] = preference;
        next[eventId] = { ...eventDetails, memberFoodPreferences: nextPreferences };
      }

      return next;
    });
    setErrors((current) => ({ ...current, [`members-${eventId}`]: '' }));
  };

  const syncPreferenceForNamedMember = (memberName: string) => {
    const normalizedName = normalizeParticipantName(memberName);
    if (!normalizedName) return;

    setTeamDetails((current) => {
      const existingPreference = Object.values(current).find((details) =>
        details.members.some((name, index) =>
          normalizeParticipantName(name) === normalizedName &&
          details.memberFoodPreferences[index] !== '',
        ),
      );
      const preference = existingPreference?.memberFoodPreferences[
        existingPreference.members.findIndex((name, index) =>
          normalizeParticipantName(name) === normalizedName &&
          existingPreference.memberFoodPreferences[index] !== '',
        )
      ];
      if (!preference) return current;

      return Object.fromEntries(
        Object.entries(current).map(([eventId, details]) => [
          eventId,
          {
            ...details,
            memberFoodPreferences: details.memberFoodPreferences.map((currentPreference, index) =>
              normalizeParticipantName(details.members[index] ?? '') === normalizedName
                ? preference
                : currentPreference,
            ),
          },
        ]),
      );
    });
  };

  const updateMemberCount = (eventId: string, count: number) => {
    setTeamDetails((current) => ({
      ...current,
      [eventId]: {
        ...(current[eventId] ?? createTeamState()),
        members: Array.from(
          { length: count - 1 },
          (_, index) => current[eventId]?.members[index] ?? '',
        ),
        memberFoodPreferences: Array.from(
          { length: count - 1 },
          (_, index) => current[eventId]?.memberFoodPreferences[index] ?? '',
        ),
      },
    }));
    setErrors((current) => ({
      ...current,
      [`members-${eventId}`]: '',
      [`member2-phone-${eventId}`]: '',
    }));
  };

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};

    if (!form.full_name.trim()) nextErrors['full_name'] = 'Full name is required.';
    if (!form.college_name.trim()) nextErrors['college_name'] = 'College name is required.';
    if (!form.department.trim()) nextErrors['department'] = 'Department is required.';
    if (!form.education_level.trim()) nextErrors['education_level'] = 'Education level is required.';
    if (!form.year_of_study.trim()) nextErrors['year_of_study'] = 'Year of study is required.';
    if (!/^\d{10}$/.test(form.mobile)) nextErrors['mobile'] = 'Mobile number must contain exactly 10 digits.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors['email'] = 'Enter a valid email address.';
    if (!['veg', 'non-veg'].includes(form.food_preference)) nextErrors['food_preference'] = 'Select a food preference.';
    if (selectedEvents.length === 0) nextErrors['selectedEvents'] = 'Select at least one event.';
    if (selectedEvents.length > MAX_EVENTS_PER_PARTICIPANT) nextErrors['selectedEvents'] = 'Maximum 2 events allowed.';
    if (!/^\d{12}$/.test(form.utr)) nextErrors['utr'] = 'UTR must contain exactly 12 digits.';
    if (!paymentScreenshot) nextErrors['paymentScreenshot'] = 'Upload a screenshot of your payment.';
    else if (!['image/jpeg', 'image/png', 'image/webp'].includes(paymentScreenshot.type)) {
      nextErrors['paymentScreenshot'] = 'Upload a JPEG, PNG, or WebP image.';
    } else if (paymentScreenshot.size > 5 * 1024 * 1024) {
      nextErrors['paymentScreenshot'] = 'The screenshot must be 5 MB or smaller.';
    }
    if (!form.confirm) nextErrors['confirm'] = 'Please confirm the payment and registration details.';

    selectedEvents.forEach((eventId) => {
      const event = eventMap[eventId];
      if (!event) return;
      const details = teamDetails[eventId] ?? createTeamState();
      if (!details.teamName.trim()) {
        nextErrors[`team-${eventId}`] = `${event.title} team name is required.`;
      }

      if (details.members.some((name) => !name.trim())) {
        nextErrors[`members-${eventId}`] = 'Enter the name of every selected team member.';
      }

      if (details.memberFoodPreferences.some((preference) => !['veg', 'non-veg'].includes(preference))) {
        nextErrors[`members-${eventId}`] = 'Select the food preference of every team member.';
      }

      if (event.teamMode === 'pair' && details.members.length > 0) {
        if (!/^\d{10}$/.test(details.member2Phone)) nextErrors[`member2-phone-${eventId}`] = 'Member 2 mobile number must contain exactly 10 digits.';
      }
    });

    return nextErrors;
  };

  const handleDownloadTicket = () => {
    if (ticketEligibility?.eligible && typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateForm();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => {
        const summary = document.getElementById('registration-validation-summary');
        summary?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        summary?.focus();
      });
      return;
    }

    setIsSubmitting(true);

    const backendPayload = {
      leadParticipant: {
        fullName: form.full_name.trim(),
        college: form.college_name.trim(),
        department: form.department.trim(),
        year: `${form.education_level} - ${form.year_of_study}`.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        foodPreference: form.food_preference === 'non-veg' ? 'non-veg' : 'veg',
      },
      events: selectedEvents
        .map((eventId) => {
          const event = eventMap[eventId];
          if (!event) return null;
          const details = teamDetails[eventId] ?? createTeamState();
          return {
            category: event.category,
            eventName: event.title,
            teamName: details.teamName.trim(),
            members: [
              { name: form.full_name.trim(), role: 'Lead', foodPreference: form.food_preference === 'non-veg' ? 'non-veg' : 'veg' },
              ...details.members
                .filter((name) => name.trim())
                .map((name, index) => ({
                  name: name.trim(),
                  role: 'Member' as const,
                  foodPreference: details.memberFoodPreferences[index] === 'non-veg' ? 'non-veg' : 'veg',
                })),
            ],
          };
        })
        .filter(Boolean),
      payment: {
        utrNumber: form.utr.trim(),
      },
    };

    try {
      if (!paymentScreenshot) {
        throw new Error('Upload a payment screenshot before submitting.');
      }

      const requestBody = new FormData();
      requestBody.append('registration', JSON.stringify(backendPayload));
      requestBody.append('paymentScreenshot', paymentScreenshot);

      const response = await fetch(apiUrl('/api/registrations'), {
        method: 'POST',
        body: requestBody,
      });

      const payload = (await response.json().catch(() => null)) as {
        data?: {
          registrationId?: string;
          status?: RegistrationRecord['status'];
          payment?: { amount?: number };
          ticket?: { eligible?: boolean; reasons?: unknown };
        };
        errors?: Array<{ message?: string }>;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(payload?.errors?.[0]?.message ?? payload?.message ?? 'Unable to submit registration.');
      }

      if (!payload?.data?.registrationId) {
        throw new Error('The server did not return a registration ID.');
      }

      const ticketResult = payload.data.ticket;
      if (
        typeof ticketResult?.eligible !== 'boolean' ||
        !Array.isArray(ticketResult.reasons) ||
        ticketResult.reasons.some((reason) => typeof reason !== 'string')
      ) {
        throw new Error('The server did not return valid ticket eligibility details.');
      }

      const record: RegistrationRecord = {
        registration_id: payload.data.registrationId,
        full_name: form.full_name.trim(),
        college_name: form.college_name.trim(),
        department: form.department.trim(),
        year_of_study: `${form.education_level} - ${form.year_of_study}`.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        food_preference: form.food_preference === 'non-veg' ? 'non-veg' : 'veg',
        events: selectedEvents
          .map((eventId) => {
            const event = eventMap[eventId];
            if (!event) return null;
            const details = teamDetails[eventId] ?? createTeamState();
            const eventRecord: RegistrationEventEntry = {
              id: event.id,
              title: event.title,
              category: event.category,
              teamName: details.teamName.trim(),
              member2Phone: details.member2Phone?.trim(),
              members: details.members.filter((name) => name.trim()).map((name) => name.trim()),
              memberFoodPreferences: details.memberFoodPreferences
                .slice(0, details.members.length)
                .map((preference) => preference === 'non-veg' ? 'non-veg' : 'veg'),
            };
            return eventRecord;
          })
          .filter((event): event is RegistrationEventEntry => Boolean(event)),
        utr: form.utr.trim(),
        payment_amount: payload.data.payment?.amount ?? REGISTRATION_FEE_INR,
        status: payload.data.status ?? 'pending',
        verify_token: '',
        created_at: new Date().toISOString(),
      };

      setSubmittedRecord(record);
      setTicketEligibility({
        eligible: ticketResult.eligible,
        reasons: ticketResult.reasons,
      });
      setForm(initialForm);
      setSelectedEvents([]);
      setTeamDetails({});
      setPaymentScreenshot(null);
      setErrors({});
    } catch (submitError) {
      setErrors((current) => ({
        ...current,
        submit: submitError instanceof Error ? submitError.message : 'Unable to submit registration.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const canDownloadTicket =
    ticketEligibility?.eligible === true && ticketEligibility.reasons.length === 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      {submittedRecord ? (
        <div className="mx-auto max-w-4xl">
          <div className="no-print rounded-3xl border border-primary/30 bg-card p-8 text-center shadow-[0_0_40px_rgba(147,51,234,0.15)]">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/30">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.28em] text-primary">
              Registration submitted
            </p>
            <h1 className="text-3xl font-extrabold text-white">
              {canDownloadTicket ? 'Your payment is awaiting verification.' : 'Ticket not issued.'}
            </h1>
            <p className="mt-4 text-muted-foreground">
              Your unique registration ID is <span className="font-semibold text-primary">{submittedRecord.registration_id}</span>.
            </p>
            {canDownloadTicket ? (
              <p className="mt-2 text-sm text-muted-foreground">Please keep it safe for participant lookup and ticket access.</p>
            ) : (
              <div role="alert" className="mx-auto mt-5 max-w-2xl rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-left text-sm text-red-200">
                <p className="font-semibold">We could not verify the payment screenshot:</p>
                {ticketEligibility?.reasons.length ? (
                  <ul className="mt-2 list-inside list-disc space-y-1">
                    {ticketEligibility.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                  </ul>
                ) : (
                  <p className="mt-2">Ticket eligibility could not be confirmed from the screenshot.</p>
                )}
                <p className="mt-3 text-red-100">
                  Your registration is saved for review, but no ticket was generated. If you believe the payment details are correct, contact the event organizers and provide your registration ID.
                </p>
              </div>
            )}
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              {canDownloadTicket ? (
                <button type="button" onClick={handleDownloadTicket} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90">
                  <Download className="h-4 w-4" />
                  Download ticket
                </button>
              ) : null}
              <Link to="/events" className="inline-flex items-center justify-center rounded-full border border-border px-5 py-3 font-semibold text-foreground hover:border-primary/60">
                Explore events
              </Link>
            </div>
          </div>

          {canDownloadTicket ? (
            <div className="print-area mx-auto mt-8 flex aspect-[7/4] w-full max-w-[26.25rem] flex-col justify-between overflow-hidden rounded-2xl border border-primary/30 bg-[linear-gradient(135deg,#180b26_0%,#080808_55%,#28113b_100%)] p-4 shadow-[0_0_45px_rgba(147,51,234,0.18)]">
              <div className="flex items-start justify-between gap-3 border-b border-primary/20 pb-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-primary">MIRROR 2K27</p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Participant ticket</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[8px] uppercase tracking-[0.2em] text-primary">Registration ID</p>
                  <p className="mt-1 text-[10px] font-bold text-white">{submittedRecord.registration_id}</p>
                </div>
              </div>

              <div className="min-w-0 py-2">
                <p className="text-[8px] uppercase tracking-[0.24em] text-primary/80">Lead participant</p>
                <h2 className="mt-1 truncate text-xl font-black leading-tight text-white">{submittedRecord.full_name}</h2>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-foreground">
                  Food: {submittedRecord.food_preference === 'non-veg' ? 'Non-Veg' : 'Veg'}
                </p>
              </div>

              <div className={`grid gap-2 ${submittedRecord.events.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {submittedRecord.events.map((event) => (
                  <div key={`${event.id}-${event.title}`} className="min-w-0 rounded-lg border border-primary/25 bg-muted px-2 py-1.5">
                    <p className="truncate text-[9px] font-bold text-primary">{event.title}</p>
                    <p className="mt-0.5 truncate text-[8px] text-muted-foreground">
                      {event.teamName || 'Individual'} · {(event.members?.length ?? 0) + 1} participants
                    </p>
                    {event.members && event.members.length > 0 ? (
                      <p className="mt-1 truncate text-[7px] text-muted-foreground">
                        Members: {event.members.map((member, index) =>
                          `${member} (${event.memberFoodPreferences?.[index] === 'non-veg' ? 'Non-Veg' : 'Veg'})`
                        ).join(', ')}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>

              <p className="pt-1 text-[8px] font-semibold uppercase tracking-[0.22em] text-primary">Official participant pass</p>
            </div>
          ) : null}
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="registration-form space-y-8">
          <section className="mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border border-primary/30 bg-card shadow-[0_0_40px_rgba(147,51,234,0.15)]">
            <div className="border-b border-primary/20 px-5 py-3">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Registration Demo</h2>
            </div>
            <video
              className="aspect-video w-full bg-black object-cover"
              controls
              playsInline
              preload="metadata"
              aria-label="Registration demo video"
            >
              <source src="/hero-video.mp4" type="video/mp4" />
              Your browser does not support video playback.
            </video>
          </section>

          <div className="text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary">
              Registration
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Secure your place at MIRROR 2K27</h1>
          </div>

          <SectionHeader title="Event Selection" />
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Selected Events: <span className="font-semibold text-primary">{selectedEvents.length}/2</span></p>
              {errors['selectedEvents'] ? <span className="text-sm text-red-400">{errors['selectedEvents']}</span> : null}
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-lg font-semibold text-white">Technical Events</h3>
                <div className="grid gap-3 md:grid-cols-3">
                  {EVENTS.filter((event) => event.category === 'technical').map((event) => {
                    const isSelected = selectedEvents.includes(event.id);
                    const disabled = !isSelected && selectedEvents.length >= MAX_EVENTS_PER_PARTICIPANT;
                    return (
                      <button
                        type="button"
                        key={event.id}
                        onClick={() => toggleEvent(event.id)}
                        disabled={disabled}
                        className={`rounded-2xl border p-4 text-left transition ${
                          isSelected
                            ? 'border-primary bg-primary/10 text-foreground shadow-[0_0_20px_rgba(147,51,234,0.12)]'
                            : disabled
                              ? 'border-border bg-background/60 text-muted-foreground opacity-50'
                              : 'border-border bg-background/60 text-foreground hover:border-primary/60'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-semibold">{event.title}</span>
                          {isSelected ? <CheckCircle2 className="h-4 w-4 text-primary" /> : null}
                        </div>
                        <p className="text-xs text-muted-foreground">{event.teamSizeLabel}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-lg font-semibold text-white">Non-Technical Events</h3>
                <div className="grid gap-3 md:grid-cols-3">
                  {EVENTS.filter((event) => event.category === 'non-technical').map((event) => {
                    const isSelected = selectedEvents.includes(event.id);
                    const disabled = !isSelected && selectedEvents.length >= MAX_EVENTS_PER_PARTICIPANT;
                    return (
                      <button
                        type="button"
                        key={event.id}
                        onClick={() => toggleEvent(event.id)}
                        disabled={disabled}
                        className={`rounded-2xl border p-4 text-left transition ${
                          isSelected
                            ? 'border-primary bg-primary/10 text-foreground shadow-[0_0_20px_rgba(147,51,234,0.12)]'
                            : disabled
                              ? 'border-border bg-background/60 text-muted-foreground opacity-50'
                              : 'border-border bg-background/60 text-foreground hover:border-primary/60'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-semibold">{event.title}</span>
                          {isSelected ? <CheckCircle2 className="h-4 w-4 text-primary" /> : null}
                        </div>
                        <p className="text-xs text-muted-foreground">{event.teamSizeLabel}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <SectionHeader title="Lead Participant Details" />
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Full Name" error={errors['full_name']}>
              <input value={form.full_name} onChange={(event) => updateLeadField('full_name', event.target.value.toUpperCase())} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary" placeholder="Enter full name" />
            </Field>
            <Field label="College Name" error={errors['college_name']}>
              <input value={form.college_name} onChange={(event) => updateLeadField('college_name', event.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary" placeholder="College or institution" />
            </Field>
            <Field label="Department" error={errors['department']}>
              <input value={form.department} onChange={(event) => updateLeadField('department', event.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary" placeholder="Department" />
            </Field>
            <Field label="Education Level" error={errors['education_level']}>
              <select
                value={form.education_level}
                onChange={(event) => {
                  updateLeadField('education_level', event.target.value);
                  updateLeadField('year_of_study', '');
                }}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
              >
                <option value="">Select</option>
                <option value="UG">UG</option>
                <option value="PG">PG</option>
              </select>
            </Field>
            <Field label="Year of Study" error={errors['year_of_study']}>
              <select
                value={form.year_of_study}
                onChange={(event) => updateLeadField('year_of_study', event.target.value)}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
              >
                <option value="">Select</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                {form.education_level !== 'PG' ? <option value="3rd Year">3rd Year</option> : null}
              </select>
            </Field>
            <Field label="Mobile Number" error={errors['mobile']}>
              <input value={form.mobile} onChange={(event) => updateLeadField('mobile', event.target.value.replace(/\D/g, '').slice(0, 10))} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary" placeholder="10-digit mobile number" />
            </Field>
            <Field label="Email Address" error={errors['email']}>
              <input type="email" value={form.email} onChange={(event) => updateLeadField('email', event.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary" placeholder="you@example.com" />
            </Field>
            <div>
              <p className="mb-2 block text-sm font-medium text-foreground/85">Food Preference</p>
              <FoodPreferenceButtons
                label="Lead participant food preference"
                value={form.food_preference}
                onChange={(preference) => updateLeadField('food_preference', preference)}
              />
              {errors['food_preference'] ? (
                <p className="mt-2 text-sm text-red-400">{errors['food_preference']}</p>
              ) : null}
            </div>
          </div>

          <SectionHeader title="Dynamic Team Details" />
          <p className="text-sm text-muted-foreground">
            If the same person is listed for multiple events, their food preference is shared across those events.
          </p>
          {selectedSummaries.length ? (
            <div className="space-y-5">
              {selectedSummaries.map((event) => {
                const eventId = event.id;
                const details = teamDetails[eventId] ?? createTeamState();
                const isSolo = event.teamMode === 'solo';
                const teamError = errors[`team-${eventId}`];
                const memberTwoPhoneError = errors[`member2-phone-${eventId}`];
                const membersError = errors[`members-${eventId}`];

                return (
                  <div key={eventId} className="rounded-2xl border border-border bg-card p-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-xl font-semibold text-white">{event.title}</h3>
                      <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-primary">
                        {event.category}
                      </span>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Field label="Team Name" error={teamError}>
                        <input
                          value={details.teamName}
                          onChange={(event) => updateTeamField(eventId, 'teamName', event.target.value)}
                          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
                          placeholder="Enter team name"
                        />
                      </Field>

                      {!isSolo ? (
                        <Field label="Number of Participants (including you)" error={undefined}>
                          <select
                            value={details.members.length + 1}
                            onChange={(event) => updateMemberCount(eventId, Number(event.target.value))}
                            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
                          >
                            {Array.from({ length: event.maxMembers }, (_, index) => index + 1).map((count) => (
                              <option key={count} value={count}>{count} {count === 1 ? 'participant' : 'participants'}</option>
                            ))}
                          </select>
                        </Field>
                      ) : null}
                    </div>

                    {details.members.length > 0 ? (
                      <div className="mt-5 rounded-2xl border border-border bg-background/40 p-4">
                        <h4 className="mb-3 font-semibold text-white">Additional Team Members</h4>
                        <div className="space-y-3">
                          {details.members.map((member, index) => (
                            <div key={`${eventId}-member-${index}`} className="grid gap-3 sm:grid-cols-[1fr_220px]">
                              <div>
                                <label
                                  htmlFor={`${eventId}-member-${index}-name`}
                                  className="mb-2 block text-sm font-medium text-foreground/85"
                                >
                                  Member {index + 2} Full Name
                                </label>
                                <input
                                  id={`${eventId}-member-${index}-name`}
                                  value={member}
                                  onChange={(changeEvent) => {
                                    const nextMembers = [...details.members];
                                    nextMembers[index] = changeEvent.target.value.toUpperCase();
                                    updateTeamField(eventId, 'members', nextMembers);
                                    if (
                                      normalizeParticipantName(member) &&
                                      normalizeParticipantName(member) !==
                                      normalizeParticipantName(nextMembers[index])
                                    ) {
                                      setTeamDetails((current) => {
                                        const currentDetails = current[eventId] ?? createTeamState();
                                        const nextPreferences = [...currentDetails.memberFoodPreferences];
                                        nextPreferences[index] = '';
                                        return {
                                          ...current,
                                          [eventId]: {
                                            ...currentDetails,
                                            memberFoodPreferences: nextPreferences,
                                          },
                                        };
                                      });
                                    }
                                    syncPreferenceForNamedMember(nextMembers[index]);
                                  }}
                                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
                                  placeholder="Enter full name"
                                />
                              </div>
                              <div>
                                <p className="mb-2 block text-sm font-medium text-foreground/85">Food Preference</p>
                                {hasEarlierMemberEntry(eventId, index, member) ? (
                                  <p className="rounded-xl border border-border bg-background/60 px-4 py-3 text-sm text-muted-foreground">
                                    Preference already selected for this participant.
                                  </p>
                                ) : (
                                  <FoodPreferenceButtons
                                    label={`Food preference for Member ${index + 2}`}
                                    value={details.memberFoodPreferences[index] ?? ''}
                                    onChange={(preference) =>
                                      syncMemberFoodPreference(eventId, index, preference)
                                    }
                                  />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                        {event.teamMode === 'pair' ? (
                          <Field label="Member 2 Mobile Number" error={memberTwoPhoneError} className="mt-4">
                            <input
                              value={details.member2Phone}
                              onChange={(changeEvent) => updateTeamField(eventId, 'member2Phone', changeEvent.target.value.replace(/\D/g, '').slice(0, 10))}
                              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary"
                              placeholder="10-digit number"
                            />
                          </Field>
                        ) : null}
                        {membersError ? <p className="mt-2 text-sm text-red-400">{membersError}</p> : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">
              Select at least one event to generate the team details form.
            </div>
          )}

          <SectionHeader title="Payment Details" />
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-border bg-card p-6">
              {paymentDetailsReady ? (
                <>
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Registration Fee</p>
                      <p className="text-3xl font-extrabold text-primary">₹{paymentAmount}</p>
                    </div>
                    <div className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-primary">
                      Payment due
                    </div>
                  </div>

                  <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-5 text-center">
                    <div className="mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-2xl border border-primary/40 bg-background p-1 sm:max-w-80">
                      {unavailableQrAmount === paymentAmount ? (
                        <div className="flex h-full flex-col items-center justify-center px-2 text-xs text-muted-foreground">
                          <p>₹{paymentAmount} QR is not added yet.</p>
                          <p className="mt-1 break-all">Add {paymentQrPath} to public/.</p>
                        </div>
                      ) : (
                        <img
                          key={paymentAmount}
                          src={paymentQrPath}
                          alt={`UPI payment QR code for ₹${paymentAmount}`}
                          onError={() => setUnavailableQrAmount(paymentAmount)}
                          className="h-full w-full rounded-xl object-contain"
                        />
                      )}
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">Scan to pay ₹{paymentAmount}</p>
                  </div>

                  <section
                    aria-labelledby="payment-screenshot-guidelines"
                    className="mt-5 grid gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:items-center"
                  >
                    <figure className="text-center">
                      <figcaption className="mb-3 text-sm font-semibold text-foreground">
                        Sample payment screenshot
                      </figcaption>
                      <img
                        src="/payment-screenshot-sample.jpeg"
                        alt="Example completed UPI payment screenshot showing the amount and transaction details"
                        className="mx-auto max-h-[34rem] max-w-full rounded-xl object-contain"
                      />
                    </figure>
                    <div className="rounded-xl border border-border bg-background/70 p-4">
                      <h3 id="payment-screenshot-guidelines" className="font-semibold text-primary">
                        Payment screenshot rules
                      </h3>
                      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                        <li>Upload a clear screenshot similar to the sample, showing a completed payment.</li>
                        <li>The paid amount must be clearly visible and match the amount shown above.</li>
                        <li>The full 12-digit UTR / transaction ID must be clearly visible and match the number you enter.</li>
                        <li>Do not crop, blur, or cover the amount or transaction details.</li>
                      </ul>
                    </div>
                  </section>

                  <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                    <li>• Fee: ₹150 × {payableParticipantCount} participant{payableParticipantCount === 1 ? '' : 's'}.</li>
                    <li>• Each participant is charged once, even when they join both selected events.</li>
                    <li>• Pay the displayed amount using its matching UPI QR code.</li>
                    <li>• Enter the 12-digit UTR / transaction reference to complete the registration.</li>
                  </ul>

                  <Field label="UTR / Transaction Reference Number" error={errors['utr']} className="mt-5">
                    <input value={form.utr} onChange={(event) => updateLeadField('utr', event.target.value.replace(/\D/g, '').slice(0, 12))} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary" placeholder="12-digit UTR" />
                  </Field>
                  <Field label="Payment Screenshot" error={errors['paymentScreenshot']} className="mt-5">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        setPaymentScreenshot(event.target.files?.[0] ?? null);
                        setErrors((current) => ({ ...current, paymentScreenshot: '' }));
                      }}
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground file:mr-4 file:rounded-full file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary"
                    />
                  </Field>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Upload a clear JPEG, PNG, or WebP screenshot (up to 5 MB). OCR checks the detected UTR and amount against your entries; payment remains pending until verified against transaction records.
                  </p>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="font-semibold text-foreground">Payment amount is not ready yet</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Complete the participant and event details above to display the correct payment amount and QR code.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-4 flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-white">Confirmation</h3>
              </div>
              {paymentDetailsReady ? (
                <>
                  <p className="text-sm leading-relaxed text-muted-foreground">Please review your registration details and payment reference before submitting. This information is used for verification and participant access.</p>
                  <label className="mt-6 flex items-start gap-3 rounded-2xl border border-border bg-background/60 p-4">
                    <input type="checkbox" checked={form.confirm} onChange={(event) => updateLeadField('confirm', event.target.checked)} className="mt-1 h-4 w-4 rounded border-border bg-background text-primary focus:ring-primary" />
                    <span className="text-sm text-muted-foreground">I confirm that the registration details and payment information provided above are correct.</span>
                  </label>
                  {errors['confirm'] ? <p className="mt-2 text-sm text-red-400">{errors['confirm']}</p> : null}
                </>
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Complete the participant and event details before confirming your payment.
                </p>
              )}
            </div>
          </div>

          <SectionHeader title="Submit Registration" />
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Review and complete your registration.</p>
                <p className="text-sm text-primary">Your registration and payment screenshot are securely submitted for verification.</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70">
                  {isSubmitting ? 'Submitting...' : 'Submit Registration'}
                </button>
              </div>
            </div>

            {Object.entries(errors).some(([key]) => key !== 'submit') ? (
              <div
                id="registration-validation-summary"
                tabIndex={-1}
                role="alert"
                className="mt-5 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300 outline-none"
              >
                <p className="font-semibold">Please complete these items before submitting:</p>
                <ul className="mt-2 list-inside list-disc space-y-1">
                  {Object.entries(errors)
                    .filter(([key]) => key !== 'submit')
                    .map(([key, message]) => <li key={key}>{message}</li>)}
                </ul>
              </div>
            ) : null}

            {errors['submit'] ? <p className="mt-4 text-sm text-red-400">{errors['submit']}</p> : null}
          </div>
        </form>
      )}
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="text-2xl font-semibold text-white">{title}</h2>
  );
}

function Field({ label, error, children, className = '' }: { label: string; error: string | undefined; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-medium text-foreground/85">{label}</span>
      {children}
      {error ? <span className="mt-2 block text-sm text-red-400">{error}</span> : null}
    </label>
  );
}

function createTeamState(): TeamState {
  return {
    teamName: '',
    member2Phone: '',
    members: [],
    memberFoodPreferences: [],
  };
}

function FoodPreferenceButtons({
  label,
  value,
  onChange,
}: {
  label: string;
  value: FoodPreferenceSelection;
  onChange: (preference: FoodPreference) => void;
}) {
  const options: FoodPreference[] = ['veg', 'non-veg'];

  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map((preference) => (
        <button
          key={preference}
          type="button"
          aria-pressed={value === preference}
          onClick={() => onChange(preference)}
          className={`min-h-12 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
            value === preference
              ? 'border-violet-300 bg-violet-700 text-violet-50 shadow-[0_0_16px_rgba(139,92,246,0.35)]'
              : 'border-violet-500/70 bg-violet-950/60 text-violet-200 hover:bg-violet-900/70'
          }`}
        >
          {preference === 'veg' ? 'Veg' : 'Non-Veg'}
        </button>
      ))}
    </div>
  );
}
