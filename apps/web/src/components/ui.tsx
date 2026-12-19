import { Alert as ShadcnAlert, AlertDescription, AlertTitle } from "./ui/alert";
import { Badge as ShadcnBadge } from "./ui/badge";
import { Button as ShadcnButton } from "./ui/button";
import { Card, CardContent, CardTitle } from "./ui/card";
import {
  Dialog as ShadcnDialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Skeleton } from "./ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Sparkles } from "lucide-react";
import { cn } from "../lib/utils";
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md";
  asChild?: boolean;
};

export function Button({
  variant = "secondary",
  size = "md",
  ...props
}: ButtonProps) {
  const shadcnVariant = {
    primary: "default",
    secondary: "secondary",
    outline: "outline",
    ghost: "ghost",
    danger: "destructive",
  } as const;

  return (
    <ShadcnButton
      variant={shadcnVariant[variant]}
      size={size === "md" ? "default" : "sm"}
      {...props}
    />
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function TextField({
  label,
  hint,
  id,
  className,
  ...props
}: TextFieldProps) {
  const fieldId = id || label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const hintId = hint ? fieldId + "-hint" : undefined;

  return (
    <div className="grid gap-2">
      <Label htmlFor={fieldId}>{label}</Label>
      <Input
        id={fieldId}
        aria-describedby={hintId}
        className={className}
        {...props}
      />
      {hint && (
        <p
          className="text-xs leading-relaxed text-muted-foreground"
          id={hintId}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  variant = "outline",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "accent";
  variant?:
    "default" | "secondary" | "destructive" | "outline" | "ghost" | "link";
  className?: string;
}) {
  const toneClass = {
    neutral: "border-border/80 bg-muted/55 text-muted-foreground",
    success: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    warning: "border-amber-400/25 bg-amber-400/10 text-amber-200",
    accent: "border-primary/30 bg-primary/10 text-primary",
  }[tone];

  return (
    <ShadcnBadge variant={variant} className={cn(toneClass, className)}>
      {children}
    </ShadcnBadge>
  );
}

export function Alert({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: "error" | "success" | "info";
}) {
  const toneClass = {
    error: "border-destructive/30 bg-destructive/10 text-destructive",
    success: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
    info: "border-primary/25 bg-primary/10 text-primary",
  }[tone];

  return (
    <ShadcnAlert
      variant={tone === "error" ? "destructive" : "default"}
      className={"alert-banner " + toneClass}
    >
      <AlertTitle>
        {tone === "error"
          ? "Something needs attention"
          : tone === "success"
            ? "Done"
            : "Heads up"}
      </AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </ShadcnAlert>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <Card className={("panel " + className).trim()}>{children}</Card>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-heading-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  icon?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="empty-state-card">
      <CardContent className="empty-state">
        <span className="empty-icon" aria-hidden="true">
          <Sparkles />
        </span>
        <CardTitle as="h3">{title}</CardTitle>
        <p>{description}</p>
        {action}
      </CardContent>
    </Card>
  );
}

export function LoadingScreen({
  message = "Restoring your workspace",
}: {
  message?: string;
}) {
  return (
    <main className="loading-screen" aria-live="polite" aria-busy="true">
      <span className="loading-brand-mark">N</span>
      <span className="loading-indicator" />
      <h1>{message}</h1>
      <p>Checking your secure session…</p>
      <div className="loading-skeletons">
        <Skeleton className="h-2 w-40" />
        <Skeleton className="h-2 w-28" />
      </div>
    </main>
  );
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
}: {
  columns: { key: string; header: string; render: (row: T) => ReactNode }[];
  rows: T[];
  getRowKey: (row: T) => string;
  caption: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/80">
      <Table>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.key}>{column.header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={getRowKey(row)}>
              {columns.map((column) => (
                <TableCell key={column.key}>{column.render(row)}</TableCell>
              ))}
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-24 text-center text-muted-foreground"
              >
                No records to display.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogId = useId();
  const wasOpen = useRef(open);

  useEffect(() => {
    wasOpen.current = open;
  }, [open]);

  return (
    <ShadcnDialog
      open={open}
      onOpenChange={(nextOpen) => !nextOpen && onClose()}
    >
      <DialogContent aria-labelledby={dialogId + "-title"}>
        <DialogHeader>
          <DialogTitle id={dialogId + "-title"}>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </ShadcnDialog>
  );
}
