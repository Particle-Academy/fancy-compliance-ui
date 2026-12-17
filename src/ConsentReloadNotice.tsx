import { Button, Text } from "@particle-academy/react-fancy";
import { useConsentInternal } from "./context";
import { ACTION_CLASS, ACTION_SIZE, merge, SOFT_TEXT_CLASS } from "./styles";

export interface ConsentReloadNoticeClassNames {
  /** The notice itself. Merged after `className`. */
  surface?: string;
  body?: string;
  /** The reload button. */
  action?: string;
}

export interface ConsentReloadNoticeProps {
  className?: string;
  classNames?: ConsentReloadNoticeClassNames;
}

/**
 * Shown when a withdrawn category's script had already started and could not
 * be stopped from here. Removing a <script> element does not undo code that
 * ran, so the honest offer is a reload. Renders nothing otherwise.
 */
export function ConsentReloadNotice({ className, classNames = {} }: ConsentReloadNoticeProps) {
  const consent = useConsentInternal();
  if (consent.reloadRequired.length === 0) return null;

  return (
    <div
      role="status"
      dir={consent.dir}
      data-fancy-compliance="reload-notice"
      data-fancy-compliance-categories={consent.reloadRequired.join(" ")}
      className={merge(
        "flex flex-col gap-2 rounded-lg border border-[color:var(--fancy-p-warning-300,var(--color-amber-300))] bg-[color:var(--fancy-p-warning-50,var(--color-amber-50))] p-3 sm:flex-row sm:items-center dark:border-[color:var(--fancy-p-warning-700,var(--color-amber-700))] dark:bg-[color:var(--fancy-p-warning-950,var(--color-amber-950))]",
        className,
        classNames.surface,
      )}
    >
      <Text as="p" size="md" data-fancy-compliance="reload-body" className={merge("flex-1 text-start", SOFT_TEXT_CLASS, classNames.body)}>
        {consent.t("fancy-compliance.reload.body")}
      </Text>
      <Button
        type="button"
        size={ACTION_SIZE}
        data-fancy-compliance-action="reload"
        className={merge(ACTION_CLASS, "sm:w-auto", classNames.action)}
        onClick={consent.reload}
      >
        {consent.t("fancy-compliance.action.reload")}
      </Button>
    </div>
  );
}
