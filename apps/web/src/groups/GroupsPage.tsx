import { routes } from '../routing/routes'
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  BookOpen,
  CalendarDays,
  Archive,
  ChevronDown,
  ChevronRight,
  Clock,
  Crown,
  LayoutGrid,
  Link2,
  List,
  ListMusic,
  LogOut,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  createGroup,
  archiveGroup,
  listMyGroupLifecycle,
  listMyGroups,
  permanentlyDeleteTrashedGroup,
  problemDetail,
  restoreArchivedGroup,
  restoreTrashedGroup,
  type CurrentUser,
  type GroupLifecycleSummary,
  type GroupSummary,
} from "../api/client";
import { useT } from "../i18n";
import { AppLink, type NavigationMode } from '../routing/AppLink'
import { useCopyToClipboard } from "../hooks/useCopyToClipboard";
import { usePersisted } from "../hooks/usePersisted";
import { formatMembershipRole } from "../repertoire/ui";
import {
  GROUP_COVER_EMOJIS,
  NO_COVER,
  coverUsesLightText,
  groupAppearanceKey,
  groupCoverStyle,
  readGroupAppearance,
} from "../shell/groupAccent";
import { Button } from "../ui/button";
import { cn } from "../ui/cn";
import { fieldClass } from "../ui/field";
import { useToast } from "../ui/toast";
import { parseInviteToken } from "../tenancy/inviteToken";
import { useGroupCreationAvailability } from '../plans/useGroupCreationAvailability'

/* ================================================================== */
/* Types and integration contract                                    */
/* ================================================================== */

/**
 * Optional fields the API may start returning in GroupSummary.
 * The card shows them only if present, so you can add them to the backend whenever you want.
 */
export type GroupCardData = GroupSummary & {
  memberCount?: number;
  nextEventAt?: string | null;
  lastActivityAt?: string | null;
};

/**
 * Backend actions required by the authenticated application route.
 * All actions must throw an error if the operation fails.
 */
export type GroupsPageActions = {
  /** Rename (owner only). */
  onRename: (group: GroupCardData, name: string) => Promise<void>;
  /** Leave the group (members only). */
  onLeave: (group: GroupCardData) => Promise<void>;
  /** Delete the group (owner only). */
  onDelete: (group: GroupCardData) => Promise<void>;
  /** Create an invitation link and return its full URL. */
  onCreateInvite: (group: GroupCardData) => Promise<string>;
};

type RoleFilter = "all" | "owner" | "member";
type SortKey = "name" | "role" | "recent";
type ViewMode = "grid" | "list";

type DialogState =
  | null
  | { type: "create" }
  | { type: "join" }
  | { type: "rename"; group: GroupCardData }
  | { type: "leave"; group: GroupCardData }
  | { type: "delete"; group: GroupCardData };

const SEARCH_THRESHOLD = 6; // from here the search box appears
const TOOLBAR_THRESHOLD = 4; // from here filters, sorting and view appear

const isOwner = (group: GroupCardData) =>
  String(group.role).toLowerCase() === "owner";

/* ================================================================== */
/* Reusable pieces: Modal, action menu                                  */
/* ================================================================== */

/** Accessible modal built on the native <dialog> (focus trapped, Esc and backdrop for free). */
function Modal({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the backdrop
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-surface p-0 text-ink shadow-xl backdrop:bg-slate-900/40"
    >
      {open ? (
        <div className="space-y-4 p-5 md:p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="-m-1 rounded-lg p-1 text-muted hover:bg-surface-hover hover:text-muted focus-visible:outline-2 focus-visible:outline-primary"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}

type MenuItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  onSelect?: () => void;
  danger?: boolean;
  separatorBefore?: boolean;
};

/** "⋮" menu with keyboard: arrows, Home/End, Esc and click outside. */
function ActionMenu({ label, items, navigationMode }: { label: string; items: MenuItem[]; navigationMode: NavigationMode }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    wrapRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    const entries = Array.from(
      wrapRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    const index = entries.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => {
      e.preventDefault();
      entries[(i + entries.length) % entries.length]?.focus();
    };
    if (e.key === "ArrowDown") go(index + 1);
    else if (e.key === "ArrowUp") go(index - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(entries.length - 1);
    else if (e.key === "Tab") setOpen(false);
  }

  const itemClass = (danger?: boolean) =>
    `flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm no-underline focus-visible:outline-2 focus-visible:outline-primary ${
      danger
        ? "text-error-ink hover:bg-error/10"
        : "text-ink hover:bg-surface-hover"
    }`;

  return (
    <div ref={wrapRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative z-10 grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
      >
        <MoreVertical className="h-5 w-5" aria-hidden="true" />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 top-full z-30 mt-1 w-60 rounded-xl border border-border-subtle bg-surface p-1 shadow-lg"
        >
          {items.map((item) => {
            const Icon = item.icon;
            const content = (
              <>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </>
            );
            return (
              <div key={item.key}>
                {item.separatorBefore ? (
                  <hr className="my-1 border-border-subtle" />
                ) : null}
                {item.to ? (
                  <AppLink
                    mode={navigationMode}
                    role="menuitem"
                    to={item.to}
                    className={itemClass()}
                    onClick={() => setOpen(false)}
                  >
                    {content}
                  </AppLink>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className={itemClass(item.danger)}
                    onClick={() => {
                      setOpen(false);
                      item.onSelect?.();
                    }}
                  >
                    {content}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/* ================================================================== */
/* Forms inside the modals                                             */
/* ================================================================== */

type TFn = ReturnType<typeof useT>["t"];

function NameForm({
  initial,
  hint,
  submitLabel,
  pendingLabel,
  onSubmit,
  onCancel,
  t,
}: {
  initial: string;
  hint?: string;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (name: string) => Promise<void>;
  onCancel: () => void;
  t: TFn;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    // Wait for the <dialog> to be open before focusing.
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const value = name.trim();
    if (!value) {
      setError(t("groups.nameRequired"));
      inputRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onSubmit(value);
    } catch (err) {
      setError(problemDetail(err, t));
      setPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      <div className="space-y-1.5">
        <label
          htmlFor={id}
          className="block text-sm font-medium text-ink"
        >
          {t("groups.nameLabel")}
        </label>
        <input
          id={id}
          ref={inputRef}
          className={fieldClass}
          value={name}
          maxLength={200}
          autoComplete="off"
          disabled={pending}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <div role="alert">
          {error ? (
            <p id={`${id}-error`} className="text-sm text-error-ink">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={pending}
        >
          {t("groups.cancel")}
        </Button>
        <Button type="submit" disabled={pending || !name.trim()}>
          {pending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function JoinForm({ onCancel, onNavigate, t }: { onCancel: () => void; onNavigate: (to: string) => void; t: TFn }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const token = parseInviteToken(value);
    if (!token) {
      setError(t("groups.joinInvalid"));
      inputRef.current?.focus();
      return;
    }
    onNavigate(routes.joinInvitation(token));
  }

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <p className="text-sm text-muted">{t("groups.joinDialogHint")}</p>
      <div className="space-y-1.5">
        <label
          htmlFor={id}
          className="block text-sm font-medium text-ink"
        >
          {t("groups.joinLabel")}
        </label>
        <input
          id={id}
          ref={inputRef}
          className={fieldClass}
          value={value}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <div role="alert">
          {error ? (
            <p id={`${id}-error`} className="text-sm text-error-ink">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("groups.cancel")}
        </Button>
        <Button type="submit" disabled={!value.trim()}>
          {t("groups.joinSubmit")}
        </Button>
      </div>
    </form>
  );
}

function ConfirmForm({
  body,
  confirmLabel,
  pendingLabel,
  onConfirm,
  onCancel,
  t,
}: {
  body: string;
  confirmLabel: string;
  pendingLabel: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  t: TFn;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(problemDetail(err, t));
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{body}</p>
      <div role="alert">
        {error ? <p className="text-sm text-error-ink">{error}</p> : null}
      </div>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={pending}
        >
          {t("groups.cancel")}
        </Button>
        <Button
          type="button"
          className="bg-error-strong text-white hover:bg-error-strong/90"
          onClick={() => void confirm()}
          disabled={pending}
        >
          {pending ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Group card                                                          */
/* ================================================================== */

/* ---- Card visual helpers ---- */

// Full literal class names so Tailwind detects them.
const AVATAR_TINTS = [
  "bg-primary/15 text-primary-ink",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-sky-100 text-sky-700",
  "bg-rose-100 text-rose-700",
  "bg-violet-100 text-violet-700",
];

/** Stable color per group: the same group always gets the same color. */
function tintFor(id: string | number): string {
  let hash = 0;
  for (const char of String(id)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_TINTS[hash % AVATAR_TINTS.length];
}

/** "Rock Band" → "RB"; "Choir" → "CH". */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const letters =
    words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Next event in natural language ("today", "tomorrow", "in 3 days") or a short date if it is far off. */
function describeNextEvent(
  date: Date,
  lang: string,
): { text: string; soon: boolean } | null {
  const days = Math.round(
    (startOfDay(date) - startOfDay(new Date())) / 86_400_000,
  );
  if (days < 0) return null; // past events are not shown
  if (days <= 6) {
    return {
      text: new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(
        days,
        "day",
      ),
      soon: days <= 1,
    };
  }
  return {
    text: new Intl.DateTimeFormat(lang, {
      day: "numeric",
      month: "short",
    }).format(date),
    soon: false,
  };
}

/** "5 min ago", "2 h ago", "3 days ago"; short date after a month. */
function describeActivity(date: Date, lang: string): string | null {
  const diff = Date.now() - date.getTime();
  if (diff < 0) return null;
  // Short style: "3 min ago", "2 h ago" (same steps: min, h, d).
  const rtf = new Intl.RelativeTimeFormat(lang, {
    style: "short",
    numeric: "auto",
  });
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return rtf.format(0, "minute");
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  const days = Math.floor(hours / 24);
  if (days <= 30) return rtf.format(-days, "day");
  return new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
  }).format(date);
}

/** True when the user has already saved an identity for this group on the device. */
function hasStoredAppearance(groupId: string | number): boolean {
  try {
    return (
      window.localStorage.getItem(groupAppearanceKey(String(groupId))) !== null
    );
  } catch {
    return false;
  }
}

/**
 * Avatar with the group identity: emoji and/or accent saved on this device
 * (the same ones edited by GroupSettingsPage). If no identity is saved the
 * previous behavior is kept: initials with the stable color derived from the id.
 */
function GroupAvatar({ group }: { group: GroupCardData }) {
  const key = String(group.id);
  const appearance = readGroupAppearance(key);
  const cover = hasStoredAppearance(key) ? appearance.cover : null;
  const isEmoji =
    cover !== null && (GROUP_COVER_EMOJIS as readonly string[]).includes(cover);
  const tinted = cover !== null && cover !== NO_COVER;

  return (
    <span
      className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${
        tinted
          ? coverUsesLightText(appearance.cover)
            ? "text-white"
            : "text-ink"
          : tintFor(group.id)
      }`}
      style={
        tinted
          ? groupCoverStyle(appearance.cover, appearance.accent)
          : undefined
      }
      aria-hidden="true"
    >
      <span
        className={`font-bold tracking-wide ${isEmoji ? "text-2xl leading-none" : "text-sm"}`}
      >
        {isEmoji ? appearance.cover : initialsOf(group.name)}
      </span>
    </span>
  );
}

function GroupCardItem({
  group,
  pinned,
  lang,
  t,
  menu,
  onTogglePin,
  onOpen,
  view,
  navigationMode,
}: {
  group: GroupCardData;
  pinned: boolean;
  lang: string;
  t: TFn;
  menu: MenuItem[];
  onTogglePin: () => void;
  onOpen: () => void;
  view: ViewMode;
  navigationMode: NavigationMode;
}) {
  const roleId = `group-role-${group.id}`;
  const metaId = `group-meta-${group.id}`;
  const owner = isOwner(group);

  const nextEvent = useMemo(() => {
    if (!group.nextEventAt) return null;
    const date = new Date(group.nextEventAt);
    return Number.isNaN(date.getTime()) ? null : describeNextEvent(date, lang);
  }, [group.nextEventAt, lang]);

  const activity = useMemo(() => {
    if (!group.lastActivityAt) return null;
    const date = new Date(group.lastActivityAt);
    return Number.isNaN(date.getTime()) ? null : describeActivity(date, lang);
  }, [group.lastActivityAt, lang]);

  const hasMembers = typeof group.memberCount === "number";

  const cardClass = `group relative rounded-2xl border bg-surface transition duration-150 focus-within:border-primary/40 hover:border-primary/40 hover:bg-surface-hover hover:shadow-sm active:scale-[0.995] motion-reduce:transform-none motion-reduce:transition-none ${
    pinned ? "border-primary/30" : "border-border-subtle"
  }`;

  // "Stretched" link: the whole card is clickable without nesting buttons inside <a>.
  // The name truncation lives in an inner <span> so it does not clip the ::after.
  const linkClass =
    "block min-w-0 text-base font-semibold text-ink no-underline after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-primary-ink focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary focus-visible:after:ring-offset-2";

  const stretchyLink = (clamp: "clamp" | "truncate") => (
    <AppLink
      mode={navigationMode}
      to={routes.group(group.id)}
      title={group.name}
      aria-describedby={`${roleId} ${metaId}`}
      onClick={onOpen}
      className={linkClass}
    >
      <span className={clamp === "clamp" ? "line-clamp-2" : "block truncate"}>
        {group.name}
      </span>
    </AppLink>
  );

  const roleChip = (
    <span
      id={roleId}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-medium ${
        owner ? "bg-primary/10 text-primary-ink" : "bg-surface-hover text-muted"
      }`}
    >
      {owner ? <Crown className="h-3 w-3" aria-hidden="true" /> : null}
      {formatMembershipRole(group.role, t)}
    </span>
  );

  const meta = (
    <span
      id={metaId}
      className="inline-flex min-w-0 items-center gap-x-3 gap-y-1 whitespace-nowrap text-xs text-muted"
    >
      {hasMembers ? (
        <span className="inline-flex shrink-0 items-center gap-1">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          {group.memberCount === 1
            ? t("groups.membersOne")
            : t("groups.members", { count: group.memberCount as number })}
        </span>
      ) : null}

      {nextEvent ? (
        <span
          className={`inline-flex shrink-0 items-center gap-1 ${
            nextEvent.soon
              ? "rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary-ink"
              : ""
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {t("groups.nextEvent", { date: nextEvent.text })}
        </span>
      ) : activity ? (
        // With no upcoming event, the last activity takes its place. Only "3 min ago" is shown;
        // the full sentence ("Last activity: …") goes to screen readers.
        <span className="inline-flex shrink-0 items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span aria-hidden="true">{activity}</span>
          <span className="sr-only">
            {t("groups.activity", { when: activity })}
          </span>
        </span>
      ) : null}
    </span>
  );

  const actions = (
    <div className="relative z-10 flex shrink-0 items-center">
      {/* The star only gets in the way when unpinned: on desktop it appears on hover or focus. */}
      <button
        type="button"
        onClick={onTogglePin}
        aria-pressed={pinned}
        aria-label={`${t("groups.pin")}: ${group.name}`}
        title={pinned ? t("groups.unpin") : t("groups.pin")}
        className={`grid h-11 w-11 place-items-center rounded-lg transition motion-reduce:transition-none focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary ${
          pinned
            ? "text-amber-500 hover:bg-amber-50"
            : "text-muted hover:bg-surface-hover hover:text-muted [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
        }`}
      >
        <Star
          className="h-5 w-5"
          fill={pinned ? "currentColor" : "none"}
          aria-hidden="true"
        />
      </button>
      <ActionMenu
        label={t("groups.menuLabel", { name: group.name })}
        items={menu}
        navigationMode={navigationMode}
      />
      {/* The arrow only accompanies the horizontal row; in grid view it adds nothing. */}
      {view === "list" ? (
        <ChevronRight
          className="ml-0.5 hidden h-5 w-5 shrink-0 text-muted transition duration-150 group-hover:translate-x-0.5 group-hover:text-primary-ink motion-reduce:transform-none motion-reduce:transition-none sm:block"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );

  if (view === "list") {
    // Horizontal row: avatar · name · role · metadata · actions.
    // On mobile the metadata drops to its own line (order-last + full width).
    return (
      <div
        className={`${cardClass} flex h-full flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-3 sm:px-4`}
      >
        <GroupAvatar group={group} />
        <div className="min-w-0 flex-1">{stretchyLink("truncate")}</div>
        <div className="order-last flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:order-none sm:w-auto">
          {roleChip}
          {meta}
        </div>
        {actions}
      </div>
    );
  }

  // Vertical card: avatar and actions on top, full-width name,
  // then the role and, separated by a border, the metadata on a single line.
  return (
    <div
      className={`${cardClass} flex h-full flex-col gap-3 px-3 py-3.5 sm:px-4`}
    >
      <div className="flex items-start justify-between gap-2">
        <GroupAvatar group={group} />
        {actions}
      </div>

      <div className="min-w-0 text-base">
        {stretchyLink("clamp")}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          {roleChip}
        </div>
      </div>

      <div className="mt-auto flex min-w-0 items-center gap-3 border-t border-border-subtle/70 pt-2.5">
        {meta}
      </div>
    </div>
  );
}

/** Skeleton with the same grid and structure as the vertical card. */
function GroupCardSkeleton({ label }: { label: string }) {
  const slots = [0, 1, 2, 3, 4, 5];
  return (
    <div
      className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] auto-rows-fr gap-3"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      {slots.map((slot) => (
        <div
          key={slot}
          className="flex h-full flex-col gap-3 rounded-2xl border border-border-subtle bg-surface px-3 py-3.5 sm:px-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="h-12 w-12 animate-pulse rounded-xl bg-surface-hover/80 motion-reduce:animate-none" />
            <div className="flex items-center gap-1">
              <div className="h-9 w-9 animate-pulse rounded-lg bg-surface-hover/80 motion-reduce:animate-none" />
              <div className="h-9 w-9 animate-pulse rounded-lg bg-surface-hover/80 motion-reduce:animate-none" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-surface-hover/80 motion-reduce:animate-none" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-surface-hover/80 motion-reduce:animate-none" />
          </div>
          <div className="mt-auto flex items-center gap-3 border-t border-border-subtle/70 pt-2.5">
            <div className="h-3 w-20 animate-pulse rounded bg-surface-hover/80 motion-reduce:animate-none" />
            <div className="h-3 w-16 animate-pulse rounded bg-surface-hover/80 motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}
/* ================================================================== */
/* Page                                                                */
/* ================================================================== */

export type GroupsPageLocation = { pathname: string; search: string; hash: string; state: unknown }
export type GroupsPageNavigate = (to: string, options?: { replace?: boolean; state?: unknown }) => void

export type GroupsPageProps = {
  user: CurrentUser
  actions: GroupsPageActions
  navigationMode: NavigationMode
  navigate: GroupsPageNavigate
  location: GroupsPageLocation
  initialCreate?: boolean
}

export function GroupsPage({
  user,
  actions,
  navigationMode,
  navigate,
  location,
  initialCreate = false,
}: {
  user: CurrentUser
  actions: GroupsPageActions
  navigationMode: NavigationMode
  navigate: GroupsPageNavigate
  location: GroupsPageLocation
  initialCreate?: boolean
}) {
  const { t, lang } = useT();
  const { canCreateGroup, loading: groupCreationLoading } = useGroupCreationAvailability()
  const searchId = useId();

  const [groups, setGroups] = useState<GroupCardData[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RoleFilter>("all");
  const [sort, setSort] = usePersisted<SortKey>("sonivo:groups:sort", "name");
  const [view, setView] = usePersisted<ViewMode>("sonivo:groups:view", "grid");
  const [pinned, setPinned] = usePersisted<string[]>(
    "sonivo:groups:pinned",
    [],
  );
  const [lastGroupId, setLastGroupId] = usePersisted<string | null>(
    "sonivo:groups:last",
    null,
  );

  const [dialog, setDialog] = useState<DialogState>(null);
  const [lifecycleOpen, setLifecycleOpen] = useState(false);
  const [lifecycleGroups, setLifecycleGroups] = useState<GroupLifecycleSummary[] | null>(null);
  const [lifecycleError, setLifecycleError] = useState<string | null>(null);
  const [lifecycleBusyId, setLifecycleBusyId] = useState<string | null>(null);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState<GroupLifecycleSummary | null>(null);
  const successfulPurgeClose = useRef(false);
  const { showToast } = useToast();
  const { copy } = useCopyToClipboard();

  useEffect(() => {
    if (new URLSearchParams(location.search).get('create') !== '1') return
    if (navigationMode === 'next') {
      window.history.replaceState(window.history.state, '', `${location.pathname}${location.hash}`)
    } else {
      navigate(`${location.pathname}${location.hash}`, { replace: true, state: location.state })
    }
  }, [location.hash, location.pathname, location.search, location.state, navigate, navigationMode])

  useEffect(() => {
    const requested = (location.state as { create?: boolean } | null)?.create
      || initialCreate || new URLSearchParams(location.search).get('create') === '1'
    if (!requested || groupCreationLoading) return
    if (canCreateGroup) setDialog({ type: 'create' })
    else navigate(routes.accountMembership)
  }, [canCreateGroup, groupCreationLoading, initialCreate, location.search, location.state, navigate])

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    listMyGroups()
      .then((data) => {
        if (!cancelled) setGroups(data as GroupCardData[]);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(problemDetail(err, t));
      });
    return () => {
      cancelled = true;
    };
  }, [user.id, reloadKey]);

  const notify = (kind: "ok" | "error" | "info", text: string) =>
    showToast({ kind, text });

  function retry() {
    setGroups(null);
    setReloadKey((key) => key + 1);
  }

  const togglePin = (id: string) =>
    setPinned(
      pinned.includes(id) ? pinned.filter((p) => p !== id) : [...pinned, id],
    );

  const hasRecent = useMemo(
    () => !!groups?.some((g) => g.lastActivityAt),
    [groups],
  );

  const visible = useMemo(() => {
    if (!groups) return [];
    const q = query.trim().toLowerCase();
    const list = groups.filter(
      (g) =>
        (!q || g.name.toLowerCase().includes(q)) &&
        (filter === "all" || (filter === "owner") === isOwner(g)),
    );
    return [...list].sort((a, b) => {
      const pa = pinned.includes(String(a.id));
      const pb = pinned.includes(String(b.id));
      if (pa !== pb) return pa ? -1 : 1;
      if (sort === "role") {
        const d = Number(isOwner(b)) - Number(isOwner(a));
        if (d) return d;
      }
      if (sort === "recent") {
        const d =
          (Date.parse(b.lastActivityAt ?? "") || 0) -
          (Date.parse(a.lastActivityAt ?? "") || 0);
        if (d) return d;
      }
      return a.name.localeCompare(b.name, lang);
    });
  }, [groups, query, filter, sort, pinned, lang]);

  const lastGroup = useMemo(
    () =>
      lastGroupId
        ? (groups?.find((g) => String(g.id) === lastGroupId) ?? null)
        : null,
    [groups, lastGroupId],
  );

  // Pinned and the rest are rendered as separate sections when there are pinned ones.
  const pinnedGroups = useMemo(
    () => visible.filter((g) => pinned.includes(String(g.id))),
    [visible, pinned],
  );
  const otherGroups = useMemo(
    () => visible.filter((g) => !pinned.includes(String(g.id))),
    [visible, pinned],
  );

  async function copyInvite(group: GroupCardData) {
    try {
      const url = await actions.onCreateInvite(group);
      const copied = await copy(url);
      notify(
        copied ? "ok" : "error",
        copied ? t("groups.inviteCopied") : t("groups.copyFailed"),
      );
    } catch (err) {
      notify("error", problemDetail(err, t));
    }
  }

  async function openLifecycle() {
    setLifecycleOpen(true);
    setLifecycleGroups(null);
    setLifecycleError(null);
    try {
      setLifecycleGroups(await listMyGroupLifecycle());
    } catch (err) {
      setLifecycleError(problemDetail(err, t));
    }
  }

  async function restoreLifecycleGroup(group: GroupLifecycleSummary) {
    setLifecycleBusyId(group.id);
    setLifecycleError(null);
    try {
      if (group.status === 'archived') await restoreArchivedGroup(group.id, group.version);
      else await restoreTrashedGroup(group.id, group.version);
      setLifecycleGroups((current) => current?.filter((item) => item.id !== group.id) ?? []);
      setReloadKey((key) => key + 1);
      notify('ok', t('groups.lifecycleRestored'));
    } catch (err) {
      setLifecycleError(problemDetail(err, t));
    } finally {
      setLifecycleBusyId(null);
    }
  }

  function menuFor(group: GroupCardData): MenuItem[] {
    const base = routes.group(group.id);
    const owner = isOwner(group);
    const items: MenuItem[] = [
      {
        key: "library",
        label: t("nav.library"),
        icon: BookOpen,
        to: `${base}/library`,
      },
      {
        key: "setlists",
        label: t("nav.setlists"),
        icon: ListMusic,
        to: `${base}/setlists`,
      },
      {
        key: "events",
        label: t("nav.events"),
        icon: CalendarDays,
        to: `${base}/events`,
      },
      {
        key: "people",
        label: t("nav.people"),
        icon: Users,
        to: `${base}/people`,
      },
      {
        key: "invite",
        label: t("groups.actionInvite"),
        icon: Link2,
        separatorBefore: true,
        onSelect: () => void copyInvite(group),
      },
    ];
    if (owner) {
      items.push(
        {
          key: "rename",
          label: t("groups.actionRename"),
          icon: Pencil,
          onSelect: () => setDialog({ type: "rename", group }),
        },
        {
          key: "settings",
          label: t("group.settings"),
          icon: Settings,
          to: `${base}/settings`,
        },
        {
          key: "archive",
          label: t("groups.archive"),
          icon: Archive,
          onSelect: async () => {
            try {
              await archiveGroup(group.id, group.version);
              setGroups((prev) => prev?.filter((item) => item.id !== group.id) ?? prev);
              notify('ok', t('groups.archivedSuccess'));
            } catch (err) {
              notify('error', problemDetail(err, t));
            }
          },
        },
        {
          key: "delete",
          label: t("groups.actionDelete"),
          icon: Trash2,
          danger: true,
          separatorBefore: true,
          onSelect: () => setDialog({ type: "delete", group }),
        },
      );
    } else {
      items.push({
        key: "leave",
        label: t("groups.actionLeave"),
        icon: LogOut,
        danger: true,
        separatorBefore: true,
        onSelect: () => setDialog({ type: "leave", group }),
      });
    }
    return items;
  }

  const closeDialog = () => setDialog(null);
  const loading = groups === null && !loadError;
  const total = groups?.length ?? 0;
  const showSearch = total >= SEARCH_THRESHOLD;
  const showToolbar = total >= TOOLBAR_THRESHOLD;
  const resultsActive = !!query || filter !== "all";

  const chip = () =>
    "sonivo-choice-trigger min-h-11 rounded-full border border-border-subtle px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary";

  const renderCards = (list: GroupCardData[]) => (
    <ul
      className={
        view === "grid"
          ? "grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] auto-rows-fr gap-3"
          : "space-y-2"
      }
      aria-label={t("groups.listLabel")}
    >
      {list.map((group) => (
        <li key={group.id} className="h-full">
          <GroupCardItem
            group={group}
            pinned={pinned.includes(String(group.id))}
            lang={lang}
            t={t}
            menu={menuFor(group)}
            onTogglePin={() => togglePin(String(group.id))}
            onOpen={() => setLastGroupId(String(group.id))}
            view={view}
            navigationMode={navigationMode}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <section
      className="space-y-6"
      aria-labelledby="groups-heading"
      aria-busy={loading}
    >
      {/* Header with the main actions (replaces the fixed form below) */}
      <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <h1
              id="groups-heading"
              className="sonivo-page-title text-ink"
            >
              {t("groups.title")}
            </h1>
            {total > 0 ? (
              <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-shell-link">
                {total}
              </span>
            ) : null}
          </div>
          <p className="max-w-lg text-sm text-shell-foreground/70">
            {t("groups.subtitle")}
          </p>
          {!groupCreationLoading && !canCreateGroup ? <div className="space-y-1 text-sm text-muted">
            <p>{t('billing.activePlanRequired')}</p>
            <AppLink mode={navigationMode} to={routes.accountMembership} className="font-semibold text-primary-ink no-underline hover:underline">{t('billing.explorePlans')}</AppLink>
          </div> : null}
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:shrink-0 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="button" variant="outline" className="w-full justify-center sm:w-auto" onClick={() => void openLifecycle()}>
            <Archive className="h-4 w-4" aria-hidden="true" />
            {t('groups.lifecycle')}
          </Button>
          {/* Discrete secondary: join with a link. */}
          <Button
            type="button"
            variant="secondary"
            className="w-full justify-center sm:w-auto"
            onClick={() => setDialog({ type: "join" })}
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            {t("groups.join")}
          </Button>
          {/* Primary action. */}
          {canCreateGroup ? <Button
            type="button"
            className="w-full justify-center sm:w-auto"
            onClick={() => setDialog({ type: "create" })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("groups.new")}
          </Button> : null}
        </div>
      </header>

      {loadError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border border-error/20 bg-error/10 px-5 py-4"
        >
          <p className="text-sm text-error-ink">{loadError}</p>
          <Button type="button" variant="outline" onClick={retry}>
            {t("groups.retry")}
          </Button>
        </div>
      ) : null}

      {loading ? (
        <GroupCardSkeleton label={t("groups.loading")} />
      ) : groups && groups.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border-subtle bg-surface-hover/60 px-5 py-8">
          <span
            className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-shell-link"
            aria-hidden="true"
          >
            <Users className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-shell-foreground">
              {t("groups.emptyTitle")}
            </p>
            <p className="max-w-md text-sm text-muted">
              {t("groups.empty")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canCreateGroup ? <Button type="button" onClick={() => setDialog({ type: "create" })}>
              {t("groups.emptyCta")}
            </Button> : <AppLink mode={navigationMode} to={routes.accountMembership} className="inline-flex min-h-11 items-center rounded-xl bg-primary-strong px-4 text-sm font-semibold text-primary-foreground no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{t('billing.explorePlans')}</AppLink>}
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialog({ type: "join" })}
            >
              {t("groups.join")}
            </Button>
          </div>
          <p className="max-w-md text-xs text-muted">
            {t("groups.joinHint")}
          </p>
        </div>
      ) : groups ? (
        <div className="space-y-4">
          {/* Quick access to the last opened group */}
          {lastGroup && total > 1 ? (
            <AppLink
              mode={navigationMode}
              to={routes.group(lastGroup.id)}
              className="flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 no-underline hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="min-w-0">
                <span className="block text-xs font-medium uppercase tracking-wide text-shell-link">
                  {t("groups.continue")}
                </span>
                <span className="block truncate font-semibold text-shell-foreground">
                  {lastGroup.name}
                </span>
              </span>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-shell-link"
                aria-hidden="true"
              />
            </AppLink>
          ) : null}

          {showToolbar ? (
            <div className="flex flex-wrap items-center gap-2">
              {showSearch ? (
                <div className="relative min-w-[12rem] flex-1">
                  <label htmlFor={searchId} className="sr-only">
                    {t("groups.searchLabel")}
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id={searchId}
                    type="search"
                    className={`${fieldClass} min-h-11 pl-9`}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("groups.searchPlaceholder")}
                    autoComplete="off"
                  />
                </div>
              ) : null}

              <div
                role="group"
                aria-label={t("groups.filterLabel")}
                className="flex gap-1.5"
              >
                {(["all", "owner", "member"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    className={cn(chip(), filter !== value && 'text-muted hover:bg-surface-hover')}
                  >
                    {t(
                      value === "all"
                        ? "groups.filterAll"
                        : value === "owner"
                          ? "groups.filterOwner"
                          : "groups.filterMember",
                    )}
                  </button>
                ))}
              </div>

              <div className="ml-auto flex items-center gap-2">
                {/* Sort selector: a real <select> (accessible and usable on mobile) with
                    custom styling and a visible label "Sort: Name". */}
                <div className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface pl-3 pr-2 text-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25">
                  <label
                    htmlFor={`${searchId}-sort`}
                    className="whitespace-nowrap text-shell-foreground/70"
                  >
                    {t("groups.sortLabel")}:
                  </label>
                  <span className="relative flex h-full items-center">
                    <select
                      id={`${searchId}-sort`}
                      className="h-full appearance-none rounded-lg bg-transparent pr-6 text-sm font-medium text-ink outline-none"
                      value={sort}
                      onChange={(e) => setSort(e.target.value as SortKey)}
                    >
                      <option value="name">{t("groups.sortName")}</option>
                      <option value="role">{t("groups.sortRole")}</option>
                      {hasRecent ? (
                        <option value="recent">{t("groups.sortRecent")}</option>
                      ) : null}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-0.5 h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <div
                  role="group"
                  aria-label={t("groups.viewLabel")}
                  className="flex overflow-hidden rounded-xl border border-border-subtle"
                >
                  {(["grid", "list"] as const).map((mode) => {
                    const Icon = mode === "grid" ? LayoutGrid : List;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={view === mode}
                        aria-label={t(
                          mode === "grid"
                            ? "groups.viewGrid"
                            : "groups.viewList",
                        )}
                        onClick={() => setView(mode)}
                        className={cn(
                          'sonivo-choice-trigger grid h-11 w-11 p-0 focus-visible:outline-2 focus-visible:outline-primary',
                          view !== mode && 'bg-surface text-muted hover:bg-surface-hover',
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          <p role="status" aria-live="polite" className="sr-only">
            {resultsActive
              ? t("groups.resultsCount", { count: visible.length })
              : ""}
          </p>

          {/* Visible count when a search or filter is active. */}
          {resultsActive ? (
            <p
              className="text-sm font-medium text-shell-foreground/70"
              aria-hidden="true"
            >
              {t("groups.resultsCount", { count: visible.length })}
            </p>
          ) : null}

          {visible.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-dashed border-border-subtle bg-surface-hover/60 px-5 py-6">
              <p className="text-sm text-muted">{t("groups.noMatches")}</p>
              <button
                type="button"
                className="text-sm font-semibold text-shell-link hover:underline"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                {t("groups.clearSearch")}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {pinnedGroups.length > 0 ? (
                <section
                  className="space-y-2"
                  aria-labelledby="groups-pinned-heading"
                >
                  <h2
                    id="groups-pinned-heading"
                    className="flex items-center gap-1.5 text-sm font-semibold text-shell-foreground"
                  >
                    <Star
                      className="h-4 w-4 text-amber-500"
                      fill="currentColor"
                      aria-hidden="true"
                    />
                    {t("groups.pinnedSection")}
                  </h2>
                  {renderCards(pinnedGroups)}
                </section>
              ) : null}

              {pinnedGroups.length > 0 && otherGroups.length > 0 ? (
                <h2 className="text-sm font-semibold text-shell-foreground">
                  {t("groups.allSection")}
                </h2>
              ) : null}

              {renderCards(pinnedGroups.length > 0 ? otherGroups : visible)}
            </div>
          )}
        </div>
      ) : null}

      {/* ---------------- Dialogs ---------------- */}
      <Modal
        open={dialog?.type === "create"}
        onClose={closeDialog}
        title={t("groups.createTitle")}
        closeLabel={t("groups.close")}
      >
        <NameForm
          initial=""
          hint={t("groups.createHint")}
          submitLabel={t("groups.create")}
          pendingLabel={t("groups.creating")}
          t={t}
          onCancel={closeDialog}
          onSubmit={async (name) => {
            const created = await createGroup(name);
            closeDialog();
            navigate(routes.group(created.id));
          }}
        />
      </Modal>

      <Modal
        open={dialog?.type === "join"}
        onClose={closeDialog}
        title={t("groups.joinTitle")}
        closeLabel={t("groups.close")}
      >
        <JoinForm t={t} onCancel={closeDialog} onNavigate={(to) => navigate(to)} />
      </Modal>

      <Modal
        open={dialog?.type === "rename"}
        onClose={closeDialog}
        title={t("groups.renameTitle")}
        closeLabel={t("groups.close")}
      >
        {dialog?.type === "rename" ? (
          <NameForm
            initial={dialog.group.name}
            submitLabel={t("groups.renameSubmit")}
            pendingLabel={t("dashboard.working")}
            t={t}
            onCancel={closeDialog}
            onSubmit={async (name) => {
              await actions!.onRename!(dialog.group, name);
              setGroups(
                (prev) =>
                  prev?.map((g) =>
                    g.id === dialog.group.id ? { ...g, name } : g,
                  ) ?? prev,
              );
              closeDialog();
              notify("ok", t("groups.renamed"));
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={dialog?.type === "leave"}
        onClose={closeDialog}
        title={t("groups.leaveTitle")}
        closeLabel={t("groups.close")}
      >
        {dialog?.type === "leave" ? (
          <ConfirmForm
            body={t("groups.leaveBody", { name: dialog.group.name })}
            confirmLabel={t("groups.leaveConfirm")}
            pendingLabel={t("dashboard.working")}
            t={t}
            onCancel={closeDialog}
            onConfirm={async () => {
              await actions!.onLeave!(dialog.group);
              setGroups(
                (prev) => prev?.filter((g) => g.id !== dialog.group.id) ?? prev,
              );
              closeDialog();
              notify("ok", t("groups.left"));
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={lifecycleOpen}
        onClose={() => setLifecycleOpen(false)}
        title={t('groups.lifecycleTitle')}
        closeLabel={t('groups.close')}
      >
        {lifecycleError ? <p role="alert" className="text-sm text-error-ink">{lifecycleError}</p> : null}
        {lifecycleGroups === null && !lifecycleError ? <p className="text-sm text-muted">{t('groups.loading')}</p> : null}
        {lifecycleGroups?.length === 0 ? <p className="text-sm text-muted">{t('groups.lifecycleEmpty')}</p> : null}
        {lifecycleGroups?.length ? <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
          {lifecycleGroups.map((group) => {
            const restoreExpired = group.status === 'trash' && !!group.trashExpiresAt
              && Date.parse(group.trashExpiresAt) <= Date.now();
            return <li key={group.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle p-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{group.name}</p>
                <p className="text-xs text-muted">{restoreExpired
                  ? t('groups.restoreExpired')
                  : t(group.status === 'trash' ? 'groups.inTrashUntil' : 'groups.archivedLabel', group.status === 'trash' ? { date: group.trashExpiresAt ? new Date(group.trashExpiresAt).toLocaleDateString(lang) : '' } : {})}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!restoreExpired ? <Button type="button" variant="outline" disabled={lifecycleBusyId !== null} onClick={() => void restoreLifecycleGroup(group)}>
                  {lifecycleBusyId === group.id ? t('dashboard.working') : t('groups.restore')}
                </Button> : null}
                {group.status === 'trash' && group.canPermanentlyDelete ? <Button type="button" variant="outline" className="text-error-ink" disabled={lifecycleBusyId !== null} onClick={() => { setLifecycleOpen(false); setPermanentDeleteTarget(group) }}>
                  {t('groups.permanentDelete')}
                </Button> : null}
              </div>
            </li>
          })}
        </ul> : null}
      </Modal>

      <Modal
        open={permanentDeleteTarget !== null}
        onClose={() => {
          const successful = successfulPurgeClose.current;
          successfulPurgeClose.current = false;
          setPermanentDeleteTarget(null);
          if (!successful) setLifecycleOpen(true);
        }}
        title={t('groups.permanentDeleteTitle')}
        closeLabel={t('groups.close')}
      >
        {permanentDeleteTarget ? <ConfirmForm
          body={t('groups.permanentDeleteBody', { name: permanentDeleteTarget.name })}
          confirmLabel={t('groups.permanentDeleteConfirm')}
          pendingLabel={t('dashboard.deleting')}
          t={t}
          onCancel={() => { setPermanentDeleteTarget(null); setLifecycleOpen(true) }}
          onConfirm={async () => {
            await permanentlyDeleteTrashedGroup(permanentDeleteTarget.id, permanentDeleteTarget.version);
            setLifecycleGroups((current) => current?.filter((item) => item.id !== permanentDeleteTarget.id) ?? []);
            successfulPurgeClose.current = true;
            setPermanentDeleteTarget(null);
            setReloadKey((key) => key + 1);
            notify('ok', t('groups.permanentDeleteSuccess'));
          }}
        /> : null}
      </Modal>

      <Modal
        open={dialog?.type === "delete"}
        onClose={closeDialog}
        title={t("groups.deleteTitle")}
        closeLabel={t("groups.close")}
      >
        {dialog?.type === "delete" ? (
          <ConfirmForm
            body={t("groups.deleteBody", { name: dialog.group.name })}
            confirmLabel={t("groups.deleteConfirm")}
            pendingLabel={t("dashboard.deleting")}
            t={t}
            onCancel={closeDialog}
            onConfirm={async () => {
              await actions!.onDelete!(dialog.group);
              setGroups(
                (prev) => prev?.filter((g) => g.id !== dialog.group.id) ?? prev,
              );
              closeDialog();
              notify("ok", t("groups.deleted"));
            }}
          />
        ) : null}
      </Modal>
    </section>
  );
}
