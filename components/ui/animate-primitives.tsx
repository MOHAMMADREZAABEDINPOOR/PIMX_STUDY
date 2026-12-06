"use client";

import React, { useEffect } from "react";
import { cva } from "class-variance-authority";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Search,
  X,
} from "lucide-react";
import { Accordion as BaseAccordion } from "@animate-ui/react/primitives/base-ui/accordion";
import { AlertDialog as BaseAlertDialog } from "@animate-ui/react/primitives/base-ui/alert-dialog";
import { Checkbox as BaseCheckbox } from "@animate-ui/react/primitives/base-ui/checkbox";
import { Combobox as BaseCombobox } from "@animate-ui/react/primitives/base-ui/combobox";
import { ContextMenu as BaseContextMenu } from "@animate-ui/react/primitives/base-ui/context-menu";
import { Drawer as BaseDrawer } from "@animate-ui/react/primitives/base-ui/drawer";
import { Menu as BaseMenu } from "@animate-ui/react/primitives/base-ui/menu";
import { Slider as BaseSlider } from "@animate-ui/react/primitives/base-ui/slider";
import { Tabs as BaseTabs } from "@animate-ui/react/primitives/base-ui/tabs";
import { Toast as BaseToast } from "@animate-ui/react/primitives/base-ui/toast";
import { Toggle as BaseToggle } from "@animate-ui/react/primitives/base-ui/toggle";
import { ToggleGroup as BaseToggleGroup } from "@animate-ui/react/primitives/base-ui/toggle-group";
import useEmblaCarousel, {
  CarouselCounter,
  CarouselDots,
} from "@animate-ui/react/primitives/carousel";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* 1. Toaster (Animate-UI Base-UI Toast + ProgressBar + Event Bridge)         */
/* -------------------------------------------------------------------------- */

export type PimxToastTone = "info" | "success" | "warning" | "error";

export interface PimxToastData {
  tone?: PimxToastTone;
}

export const pimxToastManager = BaseToast.createToastManager<PimxToastData>();

export function pushPimxToast(options: {
  title: string;
  description?: string;
  tone?: PimxToastTone;
  timeout?: number;
}) {
  return pimxToastManager.add({
    title: options.title,
    description: options.description,
    type: options.tone ?? "info",
    timeout: options.timeout ?? 4200,
    data: { tone: options.tone ?? "info" },
  });
}

function ToastToneIcon({ tone }: { tone?: PimxToastTone }) {
  switch (tone) {
    case "success":
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />;
    case "warning":
      return <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />;
    case "error":
      return <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />;
    default:
      return <Info className="h-4 w-4 shrink-0 text-[var(--accent)]" />;
  }
}

function ToastStackList() {
  const { toasts } = BaseToast.useToastManager();

  return (
    <BaseToast.Portal>
      <BaseToast.Viewport className="pointer-events-none fixed top-4 left-1/2 z-[9999] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col outline-none">
        {toasts.map((toast) => {
          const tone =
            (toast.data as PimxToastData | undefined)?.tone ??
            ((toast.type as PimxToastTone | undefined) || "info");

          return (
            <BaseToast.Root
              key={toast.id}
              toast={toast}
              swipeDirection={["up", "left", "right"]}
              style={{ zIndex: "calc(1000 - var(--toast-index, 0))" }}
              className={cn(
                "pointer-events-auto group absolute inset-x-0 top-0 origin-top overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-4 py-3 text-[var(--text-primary)] shadow-[0_14px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl select-none",
              )}
            >
              <BaseToast.Content className="flex items-start gap-3">
                <div className="mt-0.5">
                  <ToastToneIcon tone={tone} />
                </div>
                <div className="min-w-0 flex-1 text-start">
                  {toast.title && (
                    <BaseToast.Title className="text-xs font-semibold leading-5 text-[var(--text-primary)]">
                      {toast.title}
                    </BaseToast.Title>
                  )}
                  {toast.description && (
                    <BaseToast.Description className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {toast.description}
                    </BaseToast.Description>
                  )}
                </div>
                <BaseToast.Close
                  aria-label="Dismiss"
                  className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </BaseToast.Close>
              </BaseToast.Content>
            </BaseToast.Root>
          );
        })}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}

export function Toaster({
  progressBar = true,
  children,
}: {
  progressBar?: boolean;
  children?: React.ReactNode;
}) {
  useEffect(() => {
    const onSiteNotify = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          title: string;
          description?: string;
          tone?: PimxToastTone;
          durationMs?: number;
        }>
      ).detail;
      if (!detail) return;
      pimxToastManager.add({
        title: detail.title,
        description: detail.description,
        type: detail.tone ?? "info",
        timeout: detail.durationMs ?? 4200,
        data: { tone: detail.tone ?? "info" },
      });
    };
    window.addEventListener("pimx-notify", onSiteNotify);
    return () => window.removeEventListener("pimx-notify", onSiteNotify);
  }, []);

  return (
    <BaseToast.Provider
      toastManager={pimxToastManager}
      progressBar={progressBar}
      timeout={4200}
    >
      {children}
      <ToastStackList />
    </BaseToast.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Accordion                                                               */
/* -------------------------------------------------------------------------- */

export const Accordion = BaseAccordion.Root;

export function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof BaseAccordion.Item>) {
  return (
    <BaseAccordion.Item
      className={cn(
        "border-b border-[var(--border-subtle)]/80 last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

export function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseAccordion.Trigger>) {
  return (
    <BaseAccordion.Header className="flex">
      <BaseAccordion.Trigger
        className={cn(
          "group flex flex-1 cursor-pointer items-center justify-between gap-4 py-4 text-start text-sm font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
          className,
        )}
        {...props}
      >
        <span className="flex-1">{children}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-300 ease-out group-data-[panel-open]:rotate-180 group-data-[panel-open]:text-[var(--accent)]" />
      </BaseAccordion.Trigger>
    </BaseAccordion.Header>
  );
}

export function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseAccordion.Panel>) {
  return (
    <BaseAccordion.Panel
      className={cn("overflow-hidden text-xs leading-relaxed text-[var(--text-secondary)]", className)}
      {...props}
    >
      <div className="pb-4">{children}</div>
    </BaseAccordion.Panel>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. AlertDialog (Destructive confirmations)                                 */
/* -------------------------------------------------------------------------- */

export const AlertDialog = BaseAlertDialog.Root;
export const AlertDialogTrigger = BaseAlertDialog.Trigger;
export const AlertDialogCancel = BaseAlertDialog.Close;

export function AlertDialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Popup>) {
  return (
    <BaseAlertDialog.Portal>
      <BaseAlertDialog.Backdrop className="fixed inset-0 z-[9980] bg-black/55 backdrop-blur-sm" />
      <BaseAlertDialog.Viewport className="fixed inset-0 z-[9981] flex items-center justify-center p-4">
        <BaseAlertDialog.Popup
          from="bottom"
          className={cn(
            "w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-start text-[var(--text-primary)] shadow-2xl outline-none",
            className,
          )}
          {...props}
        >
          {children}
        </BaseAlertDialog.Popup>
      </BaseAlertDialog.Viewport>
    </BaseAlertDialog.Portal>
  );
}

export function AlertDialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-2 text-start", className)} {...props} />;
}

export function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Title>) {
  return (
    <BaseAlertDialog.Title
      className={cn("text-base font-semibold text-[var(--text-primary)]", className)}
      {...props}
    />
  );
}

export function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Description>) {
  return (
    <BaseAlertDialog.Description
      className={cn("text-xs leading-relaxed text-[var(--text-secondary)]", className)}
      {...props}
    />
  );
}

export function AlertDialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mt-5 flex flex-wrap items-center justify-end gap-2", className)}
      {...props}
    />
  );
}

export function AlertDialogAction({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Close>) {
  return (
    <BaseAlertDialog.Close
      className={cn(
        "inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl bg-rose-500 px-4 text-xs font-bold text-white transition hover:bg-rose-600 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Checkbox (checkAnimation="draw")                                        */
/* -------------------------------------------------------------------------- */

export interface CheckboxProps
  extends React.ComponentProps<typeof BaseCheckbox.Root> {
  label?: React.ReactNode;
}

export function Checkbox({
  className,
  label,
  ...props
}: CheckboxProps) {
  const control = (
    <BaseCheckbox.Root
      className={cn(
        "inline-flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--accent-cta-fg)] transition-colors data-[checked]:border-[var(--accent)] data-[checked]:bg-[var(--accent-cta)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <BaseCheckbox.Indicator
        animation="draw"
        className="flex items-center justify-center text-current"
      />
    </BaseCheckbox.Root>
  );

  if (!label) return control;

  return (
    <label className="inline-flex cursor-pointer items-center gap-2 select-none">
      {control}
      <span className="text-xs font-medium text-[var(--text-primary)]">{label}</span>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Switch                                                                  */
/* -------------------------------------------------------------------------- */

export interface SwitchProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'onClick'> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean, event: Event) => void;
}

export function Switch({
  className,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  ...props
}: SwitchProps) {
  const [uncontrolled, setUncontrolled] = React.useState(Boolean(defaultChecked));
  const isControlled = checked !== undefined;
  const on = isControlled ? Boolean(checked) : uncontrolled;

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const next = !on;
    if (!isControlled) setUncontrolled(next);
    onCheckedChange?.(next, event.nativeEvent);
  };

  return (
    <button
      {...props}
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={toggle}
      className={cn(
        'group relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] disabled:cursor-not-allowed disabled:opacity-50',
        on ? 'bg-[var(--accent-cta)]' : 'bg-[var(--border-strong)]',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-[inset-inline-start] duration-200 ease-out',
          on ? 'start-[calc(100%_-_1.375rem)]' : 'start-0.5',
        )}
      />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Slider                                                                  */
/* -------------------------------------------------------------------------- */

export function Slider({
  className,
  ...props
}: React.ComponentProps<typeof BaseSlider.Root>) {
  return (
    <BaseSlider.Root
      dir="ltr"
      className={cn("w-full touch-none select-none", className)}
      {...props}
    >
      <BaseSlider.Control className="flex w-full cursor-pointer items-center py-2.5">
        <BaseSlider.Track className="relative h-2 w-full rounded-full bg-[var(--bg-elevated)] ring-1 ring-inset ring-[var(--border-subtle)]">
          <BaseSlider.Indicator className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-cta)]" />
          <BaseSlider.Thumb className="top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[var(--accent-cta)] shadow-[0_0_0_3px_var(--accent-soft),0_2px_8px_rgba(0,0,0,0.45)] transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
          </BaseSlider.Thumb>
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. SearchableCombobox (Base-UI Combobox with draw checkmark)               */
/* -------------------------------------------------------------------------- */

export interface ComboboxOptionItem {
  value: string;
  label: string;
  hint?: string;
  badge?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface SearchableComboboxProps {
  items: ComboboxOptionItem[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  ariaLabel?: string;
  className?: string;
  dir?: "rtl" | "ltr";
  disabled?: boolean;
}

export function SearchableCombobox({
  items,
  value,
  onValueChange,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  emptyLabel = "No matches",
  ariaLabel,
  className,
  dir,
  disabled = false,
}: SearchableComboboxProps) {
  const selectedItem = items.find((i) => i.value === value) ?? null;

  return (
    <BaseCombobox.Root
      items={items}
      value={selectedItem}
      onValueChange={(next) => {
        if (next) onValueChange(next.value);
      }}
      itemToStringLabel={(item) => item?.label ?? ""}
      isItemEqualToValue={(a, b) => a?.value === b?.value}
      disabled={disabled}
    >
      <BaseCombobox.Trigger
        aria-label={ariaLabel}
        className={cn(
          "flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:border-[var(--accent)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selectedItem?.icon}
          <span className={cn("truncate", !selectedItem && "text-[var(--text-muted)]")}>
            {selectedItem ? selectedItem.label : placeholder}
          </span>
        </span>
        <BaseCombobox.Icon className="shrink-0 text-[var(--text-muted)]">
          <ChevronDown className="h-3.5 w-3.5" />
        </BaseCombobox.Icon>
      </BaseCombobox.Trigger>

      <BaseCombobox.Portal>
        <BaseCombobox.Positioner sideOffset={6} align="start" className="z-[9960]">
          <BaseCombobox.Popup
            dir={dir}
            className="w-[var(--anchor-width)] min-w-[240px] max-w-[360px] overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-1.5 text-[var(--text-primary)] shadow-2xl backdrop-blur-xl outline-none"
          >
            <div className="mb-1 flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              <BaseCombobox.Input
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>

            <BaseCombobox.Empty className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
              {emptyLabel}
            </BaseCombobox.Empty>

            <BaseCombobox.List className="darsai-scroll max-h-60 overflow-y-auto py-0.5">
              {(item: ComboboxOptionItem) => (
                <BaseCombobox.Item
                  key={item.value}
                  value={item}
                  disabled={item.disabled}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-xs text-[var(--text-primary)] transition-colors outline-none data-[highlighted]:bg-[var(--accent-soft)] data-[highlighted]:text-[var(--accent)] data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {item.icon}
                    <div className="min-w-0">
                      <div className="truncate font-medium">{item.label}</div>
                      {item.hint && (
                        <div className="truncate text-[10px] text-[var(--text-muted)]">
                          {item.hint}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.badge && (
                      <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                        {item.badge}
                      </span>
                    )}
                    <BaseCombobox.ItemIndicator animation="draw" className="text-[var(--accent)]">
                      <Check className="h-3.5 w-3.5" />
                    </BaseCombobox.ItemIndicator>
                  </div>
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. DropdownMenu (Base-UI Menu with glassmorphic blur)                      */
/* -------------------------------------------------------------------------- */

const menuPopupClass =
  "min-w-[210px] overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 p-1.5 text-[var(--text-primary)] shadow-[0_18px_48px_rgba(0,0,0,0.32)] backdrop-blur-xl outline-none";

const menuItemVariants = cva(
  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-start text-xs font-medium transition-colors outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
  {
    variants: {
      tone: {
        default:
          "text-[var(--text-primary)] data-[highlighted]:bg-[var(--accent-soft)] data-[highlighted]:text-[var(--accent)]",
        destructive:
          "text-[var(--danger)] data-[highlighted]:bg-[var(--danger-soft)] data-[highlighted]:text-[var(--danger)]",
      },
    },
    defaultVariants: {
      tone: "default",
    },
  },
);

export const DropdownMenu = BaseMenu.Root;
export const DropdownMenuTrigger = BaseMenu.Trigger;
export const DropdownMenuSub = BaseMenu.SubmenuRoot;
export const DropdownMenuRadioGroup = BaseMenu.RadioGroup;

export function DropdownMenuContent({
  className,
  sideOffset = 8,
  align = "end",
  side = "bottom",
  dir,
  children,
  ...props
}: React.ComponentProps<typeof BaseMenu.Popup> & {
  sideOffset?: number;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  dir?: "rtl" | "ltr";
}) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner sideOffset={sideOffset} align={align} side={side} className="z-[9960]">
        <BaseMenu.Popup dir={dir} className={cn(menuPopupClass, className)} {...props}>
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export function DropdownMenuItem({
  className,
  tone,
  variant,
  ...props
}: React.ComponentProps<typeof BaseMenu.Item> & {
  tone?: "default" | "destructive";
  variant?: "default" | "destructive";
}) {
  const resolvedTone = variant ?? tone ?? "default";
  return (
    <BaseMenu.Item
      className={cn(menuItemVariants({ tone: resolvedTone }), className)}
      {...props}
    />
  );
}

export function DropdownMenuCheckboxItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseMenu.CheckboxItem>) {
  return (
    <BaseMenu.CheckboxItem
      className={cn(menuItemVariants({ tone: "default" }), className)}
      {...props}
    >
      <span className="flex-1">{children}</span>
      <BaseMenu.CheckboxItemIndicator animation="draw" className="text-[var(--accent)]" />
    </BaseMenu.CheckboxItem>
  );
}

export function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseMenu.RadioItem>) {
  return (
    <BaseMenu.RadioItem
      className={cn(menuItemVariants({ tone: "default" }), className)}
      {...props}
    >
      <span className="flex-1">{children}</span>
      <BaseMenu.RadioItemIndicator className="text-[var(--accent)]" />
    </BaseMenu.RadioItem>
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof BaseMenu.Separator>) {
  return (
    <BaseMenu.Separator
      className={cn("my-1 h-px bg-[var(--border-subtle)]", className)}
      {...props}
    />
  );
}

export function DropdownMenuLabel({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-2.5 py-1 text-[10px] font-bold tracking-wide text-[var(--text-muted)]", className)}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 9. ContextMenu (Custom desktop right-click & mobile long-press menu)       */
/* -------------------------------------------------------------------------- */

export const ContextMenu = BaseContextMenu.Root;
export const ContextMenuTrigger = BaseContextMenu.Trigger;
export const ContextMenuSub = BaseContextMenu.SubmenuRoot;
export const ContextMenuRadioGroup = BaseContextMenu.RadioGroup;
export const ContextMenuGroup = BaseContextMenu.Group;

export function ContextMenuContent({
  className,
  dir,
  children,
  ...props
}: React.ComponentProps<typeof BaseContextMenu.Popup> & { dir?: "rtl" | "ltr" }) {
  return (
    <BaseContextMenu.Portal>
      <BaseContextMenu.Positioner className="z-[9970]">
        <BaseContextMenu.Popup
          dir={dir}
          className={cn(menuPopupClass, "min-w-[235px]", className)}
          {...props}
        >
          {children}
        </BaseContextMenu.Popup>
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  );
}

export function ContextMenuItem({
  className,
  tone = "default",
  ...props
}: React.ComponentProps<typeof BaseContextMenu.Item> & {
  tone?: "default" | "destructive";
}) {
  return (
    <BaseContextMenu.Item
      className={cn(menuItemVariants({ tone }), className)}
      {...props}
    />
  );
}

export function ContextMenuCheckboxItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseContextMenu.CheckboxItem>) {
  return (
    <BaseContextMenu.CheckboxItem
      className={cn(menuItemVariants({ tone: "default" }), className)}
      {...props}
    >
      <span className="flex-1">{children}</span>
      <BaseContextMenu.CheckboxItemIndicator animation="draw" className="text-[var(--accent)]" />
    </BaseContextMenu.CheckboxItem>
  );
}

export function ContextMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseContextMenu.RadioItem>) {
  return (
    <BaseContextMenu.RadioItem
      className={cn(menuItemVariants({ tone: "default" }), className)}
      {...props}
    >
      <span className="flex-1">{children}</span>
      <BaseContextMenu.RadioItemIndicator className="text-[var(--accent)]" />
    </BaseContextMenu.RadioItem>
  );
}

export function ContextMenuSubTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseContextMenu.SubmenuTrigger>) {
  return (
    <BaseContextMenu.SubmenuTrigger
      className={cn(menuItemVariants({ tone: "default" }), className)}
      {...props}
    >
      <span className="flex-1">{children}</span>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] rtl:rotate-180" />
    </BaseContextMenu.SubmenuTrigger>
  );
}

export function ContextMenuSubContent({
  className,
  dir,
  children,
  ...props
}: React.ComponentProps<typeof BaseContextMenu.Popup> & { dir?: "rtl" | "ltr" }) {
  return (
    <BaseContextMenu.Portal>
      <BaseContextMenu.Positioner sideOffset={6} className="z-[9975]">
        <BaseContextMenu.Popup
          dir={dir}
          className={cn(menuPopupClass, "min-w-[205px]", className)}
          {...props}
        >
          {children}
        </BaseContextMenu.Popup>
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  );
}

export function ContextMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof BaseContextMenu.Separator>) {
  return (
    <BaseContextMenu.Separator
      className={cn("my-1 h-px bg-[var(--border-subtle)]", className)}
      {...props}
    />
  );
}

export function ContextMenuGroupLabel({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="presentation"
      className={cn(
        "px-2.5 py-1 text-[10px] font-bold tracking-wide text-[var(--text-muted)]",
        className,
      )}
      {...props}
    />
  );
}

export function ContextMenuShortcut({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      dir="ltr"
      className={cn(
        "rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]",
        className,
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Sheet (Animate-UI Base-UI Drawer, RTL side="right" / LTR side="left")  */
/* -------------------------------------------------------------------------- */

const SheetSideContext = React.createContext<"left" | "right" | "bottom" | "top">("right");

export function Sheet({
  side = "right",
  swipeDirection,
  ...props
}: React.ComponentProps<typeof BaseDrawer.Root> & {
  side?: "left" | "right" | "bottom" | "top";
}) {
  const defaultSwipe = side === "top" ? "up" : side === "bottom" ? "down" : side;
  return (
    <SheetSideContext.Provider value={side}>
      <BaseDrawer.Root swipeDirection={swipeDirection ?? defaultSwipe} {...props} />
    </SheetSideContext.Provider>
  );
}

export const SheetTrigger = BaseDrawer.Trigger;
export const SheetClose = BaseDrawer.Close;

export function SheetContent({
  side: sideOverride,
  className,
  dir,
  children,
  ...props
}: React.ComponentProps<typeof BaseDrawer.Popup> & {
  side?: "left" | "right" | "bottom" | "top";
  dir?: "rtl" | "ltr";
}) {
  const ctxSide = React.useContext(SheetSideContext);
  const side = sideOverride ?? ctxSide;

  const sideClass =
    side === "left"
      ? "inset-y-0 left-0 h-full w-[min(86vw,340px)] border-e"
      : side === "right"
        ? "inset-y-0 right-0 h-full w-[min(86vw,340px)] border-s"
        : side === "top"
          ? "inset-x-0 top-0 w-full max-h-[85vh] border-b"
          : "inset-x-0 bottom-0 w-full max-h-[88vh] rounded-t-3xl border-t";

  return (
    <BaseDrawer.Portal>
      <BaseDrawer.Backdrop className="fixed inset-0 z-[9940] bg-black/55 backdrop-blur-xs" />
      <BaseDrawer.Viewport className="fixed inset-0 z-[9941]">
        <BaseDrawer.Popup
          dir={dir}
          className={cn(
            "fixed border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl outline-none",
            sideClass,
            className,
          )}
          {...props}
        >
          <BaseDrawer.Content className="flex h-full flex-col">{children}</BaseDrawer.Content>
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  );
}

export function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof BaseDrawer.Title>) {
  return (
    <BaseDrawer.Title
      className={cn("text-sm font-semibold text-[var(--text-primary)]", className)}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 11. Tabs (Animated sliding indicator)                                      */
/* -------------------------------------------------------------------------- */

export const Tabs = BaseTabs.Root;

export function TabsList({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseTabs.List>) {
  return (
    <BaseTabs.List
      className={cn(
        "relative inline-flex items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1",
        className,
      )}
      {...props}
    >
      {children}
      <BaseTabs.Indicator className="absolute inset-y-1 start-0 z-0 rounded-xl bg-[var(--accent-cta)] shadow-sm transition-all duration-300" />
    </BaseTabs.List>
  );
}

export function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Tab>) {
  return (
    <BaseTabs.Tab
      className={cn(
        "relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors data-[active]:text-[var(--accent-cta-fg)] hover:text-[var(--text-primary)]",
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Panel>) {
  return <BaseTabs.Panel className={cn("outline-none", className)} {...props} />;
}

/* -------------------------------------------------------------------------- */
/* 12. ToggleGroup & Toggle                                                   */
/* -------------------------------------------------------------------------- */

export function ToggleGroup({
  className,
  ...props
}: React.ComponentProps<typeof BaseToggleGroup>) {
  return (
    <BaseToggleGroup
      className={cn(
        "inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1",
        className,
      )}
      {...props}
    />
  );
}

export function ToggleGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof BaseToggle>) {
  return (
    <BaseToggle
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-all hover:text-[var(--text-primary)] data-[pressed]:bg-[var(--accent-cta)] data-[pressed]:text-[var(--accent-cta-fg)] data-[pressed]:shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 13. StudyCarousel (Embla scale={0.8} + Dots + Counter + RTL-safe Arrows)   */
/* -------------------------------------------------------------------------- */

interface StudyCarouselProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  direction?: "rtl" | "ltr";
  visible?: number;
  scale?: number;
  className?: string;
  slideClassName?: string;
  prevLabel?: string;
  nextLabel?: string;
}

export function StudyCarousel<T>({
  items,
  renderItem,
  direction = "rtl",
  visible,
  scale = 0.85,
  className,
  slideClassName = "basis-full px-1.5",
  prevLabel = "Previous",
  nextLabel = "Next",
}: StudyCarouselProps<T>) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: items.length > 1,
    align: "center",
    direction,
    scale,
    ...(visible ? { visible } : {}),
  });

  return (
    <div className={cn("relative space-y-4", className)}>
      <div ref={emblaRef} className="overflow-hidden py-2">
        <div className="flex">
          {items.map((item, index) => (
            <div
              key={index}
              className={cn("min-w-0 shrink-0 grow-0", slideClassName)}
            >
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label={prevLabel}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              aria-label={nextLabel}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>

          <CarouselDots className="flex items-center gap-1.5" />

          <CarouselCounter
            className="font-mono text-[11px] font-medium text-[var(--text-muted)]"
            format={(current, count) => (
              <span dir="ltr">
                {current} / {count}
              </span>
            )}
          />
        </div>
      )}
    </div>
  );
}
