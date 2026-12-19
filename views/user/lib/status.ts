import { messages } from "../i18n/messages";

export type Tone ="success" | "warning" | "danger" | "info" | "neutral";

//foreground / soft background class pairs per tone
export const toneClasses: Record<Tone, { fg: string; bg: string; dot: string }> = {
  success: { fg: "text-np-success", bg: "bg-np-success-soft", dot: "bg-np-success" },
  warning: { fg: "text-np-warning", bg: "bg-np-warning-soft", dot: "bg-np-warning" },
  danger: { fg: "text-np-danger", bg: "bg-np-danger-soft", dot: "bg-np-danger" },
  info: { fg: "text-np-info", bg: "bg-np-info-soft", dot: "bg-np-info" },
  neutral: { fg: "text-np-muted", bg: "bg-np-neutral-soft", dot: "bg-np-muted" },
};

//one place that decides how every backend status reads and is coloured
const STATUS_TONE: Record<string, Tone> = {
  APPROVED: "success",
  PAID: "success",
  ACTIVE: "success",
  COMPLETED: "success",
  PENDING: "warning",
  ON_GOING: "info",
  CLOSED: "info",
  INACTIVE: "neutral",
  REJECTED: "danger",
  CANCELLED: "danger",
  EXPIRED: "danger",
};

export const statusTone = (status?: string | null): Tone => (status && STATUS_TONE[status]) || "neutral";

//labels live in i18n/messages (status.*), in the portal language
export const statusLabel = (status?: string | null): string => (status && messages().status[status]) || status || "—";

//stored paymentMethod values ("Bank", "Cash", "WALLET") as the user reads
//them; anything else an admin typed is shown as-is
export const methodLabel = (method?: string | null): string => (method && messages().methods[method]) || method || "—";
