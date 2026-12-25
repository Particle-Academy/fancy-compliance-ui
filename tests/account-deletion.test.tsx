import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { AccountDeletionPanel, DEFAULT_MESSAGES } from "../src";
import { TEXT_CLASS } from "../src/styles";
import { action, cleanupDom, click, mount, q } from "./helpers";
import { DANGER_ACTION_CLASS } from "../src/styles";
import type { DataErasureView } from "../src";
import { ERASURE_CANCELLED, ERASURE_CLOSED, ERASURE_EXECUTED, ERASURE_PARTIAL, ERASURE_PENDING } from "./data-rights-fixtures";

/*
 * AccountDeletionPanel (CC-fancy-0038 phase 4): a controlled view of a
 * person's erasure request, as fancy-compliance's `GET /fancy-compliance/erasure`
 * serves it. The request is a staged write: propose, then confirm.
 */

afterEach(cleanupDom);

function root(): HTMLElement {
  return q('[data-fancy-compliance="account-deletion"]')!;
}

describe("AccountDeletionPanel", () => {
  it("with no request, offers one and says how long the grace period is", async () => {
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} />);

    expect(root().getAttribute("data-erasure-status")).toBe("none");
    expect(root().hasAttribute("data-erasure-id")).toBe(false);
    expect(action("erasure-request")).not.toBeNull();
    expect(q('[data-fancy-compliance="erasure-intro"]')!.textContent).toBe(
      "When you ask, the data this site holds about you is deleted or made anonymous after 30 days, apart from records the site keeps. Until then you can cancel.",
    );
  });

  it("says deletion is immediate when the grace period is 0", async () => {
    await mount(<AccountDeletionPanel erasure={null} graceDays={0} />);

    expect(q('[data-fancy-compliance="erasure-intro"]')!.textContent).toBe(DEFAULT_MESSAGES["fancy-compliance.erasure.intro-immediate"]);
  });

  it("stages the request: the first click proposes, only confirm calls onRequest", async () => {
    const onRequest = vi.fn();
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} onRequest={onRequest} />);

    await click(action("erasure-request"));
    expect(onRequest).not.toHaveBeenCalled();
    expect(q('[data-fancy-compliance="erasure-confirm-step"]')).not.toBeNull();
    expect(action("erasure-request")).toBeNull();

    await click(action("erasure-confirm"));
    expect(onRequest).toHaveBeenCalledTimes(1);
  });

  it("lets the person keep the account from the confirm step", async () => {
    const onRequest = vi.fn();
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} onRequest={onRequest} />);

    await click(action("erasure-request"));
    await click(action("erasure-keep"));
    expect(onRequest).not.toHaveBeenCalled();
    expect(q('[data-fancy-compliance="erasure-confirm-step"]')).toBeNull();
    expect(action("erasure-request")).not.toBeNull();
  });

  it("calls onRequest on one click when pendingMode is off", async () => {
    const onRequest = vi.fn();
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} pendingMode={false} onRequest={onRequest} />);

    await click(action("erasure-request"));
    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(q('[data-fancy-compliance="erasure-confirm-step"]')).toBeNull();
  });

  it("can hold the confirm step as a controlled prop", async () => {
    const onConfirmingChange = vi.fn();
    const mounted = await mount(<AccountDeletionPanel erasure={null} graceDays={30} confirming={false} onConfirmingChange={onConfirmingChange} />);

    await click(action("erasure-request"));
    expect(onConfirmingChange).toHaveBeenCalledWith(true);
    expect(q('[data-fancy-compliance="erasure-confirm-step"]')).toBeNull();

    await mounted.rerender(<AccountDeletionPanel erasure={null} graceDays={30} confirming onConfirmingChange={onConfirmingChange} />);
    expect(q('[data-fancy-compliance="erasure-confirm-step"]')).not.toBeNull();
  });

  it("disables confirm while requesting", async () => {
    const onRequest = vi.fn();
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} confirming requesting onRequest={onRequest} />);

    expect(action("erasure-confirm")!.disabled).toBe(true);
    await click(action("erasure-confirm"));
    expect(onRequest).not.toHaveBeenCalled();
  });

  it("shows a pending request with its due date, the days left, and a cancel", async () => {
    const onCancel = vi.fn();
    await mount(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} now="2026-11-20T09:30:00Z" onCancel={onCancel} />);

    expect(root().getAttribute("data-erasure-status")).toBe("pending");
    expect(root().getAttribute("data-erasure-id")).toBe(ERASURE_PENDING.id);
    expect(action("erasure-request")).toBeNull();
    expect(q('[data-fancy-compliance="erasure-due"] time')!.getAttribute("dateTime")).toBe(ERASURE_PENDING.dueAt);
    expect(q('[data-fancy-compliance="erasure-countdown"]')!.textContent).toBe("25 days left to cancel");

    await click(action("erasure-cancel"));
    expect(onCancel).toHaveBeenCalledWith(ERASURE_PENDING.id);
  });

  it("shows only the due date when it is not told the time", async () => {
    await mount(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} />);

    expect(q('[data-fancy-compliance="erasure-due"]')).not.toBeNull();
    expect(q('[data-fancy-compliance="erasure-countdown"]')).toBeNull();
  });

  it("disables cancel while cancelling", async () => {
    const onCancel = vi.fn();
    await mount(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} cancelling onCancel={onCancel} />);

    expect(action("erasure-cancel")!.disabled).toBe(true);
    await click(action("erasure-cancel"));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("says a cancelled request deleted nothing, and offers a new one", async () => {
    await mount(<AccountDeletionPanel erasure={ERASURE_CANCELLED} graceDays={30} />);

    expect(root().getAttribute("data-erasure-status")).toBe("cancelled");
    expect(q('[data-fancy-compliance="erasure-state"]')!.textContent).toBe(DEFAULT_MESSAGES["fancy-compliance.erasure.state.cancelled"]);
    expect(action("erasure-request")).not.toBeNull();
    expect(action("erasure-cancel")).toBeNull();
  });

  it("after execution, lists what was kept and why, per table", async () => {
    await mount(<AccountDeletionPanel erasure={ERASURE_EXECUTED} graceDays={30} />);

    expect(root().getAttribute("data-erasure-status")).toBe("executed");
    const retained = Array.from(document.querySelectorAll("[data-erasure-retained]"));
    expect(retained.map((r) => r.getAttribute("data-erasure-retained"))).toEqual(["fancy_compliance_consents", "council_events"]);
    const consents = q('[data-erasure-retained="fancy_compliance_consents"]')!;
    expect(consents.getAttribute("data-erasure-registrant")).toBe("fancy-compliance.consents");
    expect(consents.getAttribute("data-erasure-rekeyed")).toBe("true");
    expect(consents.textContent).toContain("Evidence of consent, kept under a pseudonym.");
    expect(consents.textContent).toContain("4");
    expect(q('[data-erasure-retained="council_events"]')!.textContent).toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.retained.unchanged"]);
  });

  it("marks a partial execution, and names each registrant's status", async () => {
    await mount(<AccountDeletionPanel erasure={ERASURE_PARTIAL} graceDays={30} />);

    expect(root().getAttribute("data-erasure-status")).toBe("partially_executed");
    expect(q('[data-fancy-compliance="erasure-state"]')!.textContent).toBe(DEFAULT_MESSAGES["fancy-compliance.erasure.state.partially_executed"]);
    expect(q('[data-erasure-registrant-status="failed"]')!.getAttribute("data-erasure-registrant")).toBe("fancy-mlm");
    expect(action("erasure-request")).toBeNull();
  });

  it("gives a completion date to a finished request only", async () => {
    const mounted = await mount(<AccountDeletionPanel erasure={ERASURE_EXECUTED} graceDays={30} />);
    expect(q('[data-fancy-compliance="erasure-executed-at"]')!.textContent).toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.executed-at"]);

    const allFailed = { ...ERASURE_PARTIAL, registrants: ERASURE_PARTIAL.registrants.map((r) => ({ ...r, status: "failed", retained: [] })) };
    for (const erasure of [ERASURE_PARTIAL, allFailed]) {
      await mounted.rerender(<AccountDeletionPanel erasure={erasure} graceDays={30} />);
      expect(erasure.executedAt).not.toBeNull();
      expect(q('[data-fancy-compliance="erasure-executed-at"]')).toBeNull();
      expect(root().textContent).not.toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.executed-at"]);
    }
  });

  it("says that a closed request was not finished, what was not removed, and lets the person ask again", async () => {
    await mount(<AccountDeletionPanel erasure={ERASURE_CLOSED} graceDays={30} />);

    expect(root().getAttribute("data-erasure-status")).toBe("closed");
    expect(q('[data-fancy-compliance="erasure-state"]')!.textContent).toBe(DEFAULT_MESSAGES["fancy-compliance.erasure.state.closed"]);
    expect(q('[data-fancy-compliance="erasure-executed-at"]')).toBeNull();
    for (const key of ["fancy-mlm", "app.notes"]) {
      expect(q(`[data-erasure-registrant="${key}"]`)!.textContent).toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.registrant.not-removed"]);
    }
    expect(q('[data-erasure-registrant="fancy-compliance.consents"]')!.textContent).toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.registrant.done"]);
    expect(action("erasure-request")).not.toBeNull();
    expect(action("erasure-cancel")).toBeNull();
  });

  it.each(["reauth_required", "rate_limited", "erasure_pending", "not_cancellable", "erasure_not_configured"])(
    "explains the %s error as an alert",
    async (code) => {
      await mount(<AccountDeletionPanel erasure={null} graceDays={30} error={code} />);

      const alert = q('[data-fancy-compliance="erasure-error"]')!;
      expect(alert.getAttribute("role")).toBe("alert");
      expect(alert.getAttribute("data-erasure-error")).toBe(code);
      expect(alert.textContent).toBe(DEFAULT_MESSAGES[`fancy-compliance.erasure.error.${code}`]);
    },
  );

  it("shows the host's reason when it blocked the request", async () => {
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} error="erasure_blocked" blockedReason="An invoice is still open." />);

    const alert = q('[data-fancy-compliance="erasure-error"]')!;
    expect(alert.textContent).toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.error.erasure_blocked"]);
    expect(alert.textContent).toContain("An invoice is still open.");
  });

  it("sets dir, the AAA text classes and app classes, and 44px targets", async () => {
    await mount(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} dir="rtl" className="p-9" classNames={{ title: "text-xs" }} />);

    expect(root().getAttribute("dir")).toBe("rtl");
    expect(root().className).toContain("p-9");
    for (const cls of TEXT_CLASS.split(" ")) expect(root().className).toContain(cls);
    expect(q('[data-fancy-compliance="erasure-title"]')!.className).toContain("text-xs");
    expect(action("erasure-cancel")!.className).toContain("min-h-11");
  });

  it("is controlled: it never fetches", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const mounted = await mount(<AccountDeletionPanel erasure={null} graceDays={30} />);
    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} />);

    expect(root().getAttribute("data-erasure-status")).toBe("pending");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("offers no cancel once it runs, and says so", async () => {
    await mount(<AccountDeletionPanel erasure={{ ...ERASURE_PENDING, status: "executing" }} graceDays={30} onCancel={vi.fn()} />);

    expect(action("erasure-cancel")).toBeNull();
    expect(action("erasure-request")).toBeNull();
    expect(q('[data-fancy-compliance="erasure-state"]')!.textContent).toContain("can no longer be cancelled");
  });

  it("lets the person ask again after an executed request, not while one is unfinished", async () => {
    const onRequest = vi.fn();
    const mounted = await mount(<AccountDeletionPanel erasure={ERASURE_EXECUTED} graceDays={30} onRequest={onRequest} />);
    await click(action("erasure-request"));
    await click(action("erasure-confirm"));
    expect(onRequest).toHaveBeenCalledTimes(1);

    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_PARTIAL} graceDays={30} onRequest={onRequest} />);
    expect(action("erasure-request")).toBeNull();
  });

  it("does not say a due request still has time left", async () => {
    const mounted = await mount(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} now="2026-12-15T09:30:00Z" />);
    const countdown = () => q('[data-fancy-compliance="erasure-countdown"]')!.textContent;
    expect(countdown()).toBe(DEFAULT_MESSAGES["fancy-compliance.erasure.countdown-due"]);

    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} now="2026-12-15T09:00:00Z" />);
    expect(countdown()).toBe("Less than a day left to cancel");
    // A day and a half is not two days.
    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} now="2026-12-13T21:30:00Z" />);
    expect(countdown()).toBe("1 day left to cancel");
  });

  it("renders the same markup on the server twice", () => {
    const html = renderToString(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} now="2026-11-20T09:30:00Z" />);
    expect(html).toContain('data-erasure-status="pending"');
    expect(renderToString(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} now="2026-11-20T09:30:00Z" />)).toBe(html);
  });
});

/*
 * The server knows what each part reported, not whether an account is gone. The
 * panel says what was done and no more.
 */
describe("AccountDeletionPanel says what happened", () => {
  const text = () => root().textContent ?? "";

  it("never says the account was deleted on its own", async () => {
    for (const [key, message] of Object.entries(DEFAULT_MESSAGES)) {
      if (!key.startsWith("fancy-compliance.erasure") || key.endsWith("account-deleted")) continue;
      expect(message, key).not.toMatch(/(delet\w*|keep) (my|your) account|your account( and data)? (is|was|were|will|are)/i);
    }
    await mount(<AccountDeletionPanel erasure={ERASURE_EXECUTED} graceDays={30} />);
    expect(text()).not.toContain("account was deleted");
  });

  it("says so only when the registrant the host names deleted rows", async () => {
    const withAccount = (status: string, deleted: Record<string, number>) => ({
      ...ERASURE_EXECUTED,
      status: "executed",
      registrants: [...ERASURE_EXECUTED.registrants, { key: "app.account", status, deleted, anonymised: {}, retained: [] }],
    });
    const said = () => q('[data-fancy-compliance="erasure-account-deleted"]');
    const mounted = await mount(<AccountDeletionPanel erasure={withAccount("done", { users: 1 })} graceDays={30} accountRegistrant="app.account" />);
    expect(said()!.textContent).toBe("Your account was deleted.");

    await mounted.rerender(<AccountDeletionPanel erasure={withAccount("done", { users: 0 })} graceDays={30} accountRegistrant="app.account" />);
    expect(said()).toBeNull();
    await mounted.rerender(<AccountDeletionPanel erasure={withAccount("failed", {})} graceDays={30} accountRegistrant="app.account" />);
    expect(said()).toBeNull();
    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_EXECUTED} graceDays={30} accountRegistrant="app.account" />);
    expect(said()).toBeNull();
  });

  it("counts what each part deleted, made anonymous and kept", async () => {
    const erasure: DataErasureView = {
      ...ERASURE_EXECUTED,
      registrants: [
        { key: "app.orders", status: "done", deleted: { carts: 2, drafts: 3 }, anonymised: { reviews: 1 }, retained: [{ table: "orders", rows: 7, reason: "Kept for tax records.", rekeyed: false }] },
        { key: "app.quiet", status: "done", deleted: {}, anonymised: {}, retained: [] },
      ],
    };
    await mount(<AccountDeletionPanel erasure={erasure} graceDays={30} />);

    const part = (key: string) => q(`[data-fancy-compliance="erasure-registrants"] [data-erasure-registrant="${key}"]`)!.textContent;
    expect(part("app.orders")).toContain("5 deleted, 1 made anonymous, 7 kept");
    expect(part("app.quiet")).toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.registrant.nothing"]);
  });

  it("lists two reasons for one table as two rows", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const row = (rows: number, reason: string, rekeyed: boolean) => ({ table: "fancy_compliance_consents", rows, reason, rekeyed });
    await mount(
      <AccountDeletionPanel
        graceDays={30}
        erasure={{
          ...ERASURE_EXECUTED,
          registrants: [{ ...ERASURE_EXECUTED.registrants[0]!, retained: [row(4, "Evidence of consent.", true), row(1, "Decisions made while signed out.", false)] }],
        }}
      />,
    );

    expect(document.querySelectorAll("[data-erasure-retained]")).toHaveLength(2);
    expect(errors).not.toHaveBeenCalled(); // no duplicate React key
    errors.mockRestore();
  });

  it("does not promise the person will see the result", () => {
    expect(DEFAULT_MESSAGES["fancy-compliance.erasure.kept-note"]).not.toContain("You will see");
    expect(DEFAULT_MESSAGES["fancy-compliance.erasure.state.partially_executed"]).not.toContain("will try again");
  });
});

describe("AccountDeletionPanel focus and emphasis", () => {
  const step = () => q('[data-fancy-compliance="erasure-confirm-step"]');

  it("moves focus to the confirm step, which is named and described for a screen reader", async () => {
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} />);
    action("erasure-request")!.focus();
    await click(action("erasure-request"));

    expect(document.activeElement).toBe(step());
    expect(step()!.getAttribute("role")).toBe("group");
    const read = (attribute: string) => document.getElementById(step()!.getAttribute(attribute)!)!.textContent;
    expect(read("aria-labelledby")).toBe(DEFAULT_MESSAGES["fancy-compliance.erasure.confirm-title"]);
    expect(read("aria-describedby")).toBe(DEFAULT_MESSAGES["fancy-compliance.erasure.confirm-body"]);
  });

  it("returns focus to the request button on Keep", async () => {
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} />);
    await click(action("erasure-request"));
    await click(action("erasure-keep"));

    expect(document.activeElement).toBe(action("erasure-request"));
  });

  it("does the same when the host controls the step", async () => {
    const mounted = await mount(<AccountDeletionPanel erasure={null} graceDays={30} confirming={false} />);
    await mounted.rerender(<AccountDeletionPanel erasure={null} graceDays={30} confirming />);
    expect(document.activeElement).toBe(step());

    await click(action("erasure-keep"));
    await mounted.rerender(<AccountDeletionPanel erasure={null} graceDays={30} confirming={false} />);
    expect(document.activeElement).toBe(action("erasure-request"));
  });

  it("takes no focus when the page loads with the step open", async () => {
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} confirming />);

    expect(step()).not.toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it("keeps focus in the panel after confirm and cancel, whose buttons go away", async () => {
    const mounted = await mount(<AccountDeletionPanel erasure={null} graceDays={30} onRequest={vi.fn()} />);
    await click(action("erasure-request"));
    action("erasure-confirm")!.focus();
    await click(action("erasure-confirm"));
    expect(document.activeElement).toBe(root());

    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} onCancel={vi.fn()} />);
    action("erasure-cancel")!.focus();
    await click(action("erasure-cancel"));
    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_CANCELLED} graceDays={30} />);
    expect(document.activeElement).toBe(root());
  });

  it("announces the state from a live region that is there before it changes", async () => {
    const mounted = await mount(<AccountDeletionPanel erasure={null} graceDays={30} />);
    const live = q('[data-fancy-compliance="account-deletion"] [role="status"]');
    expect(live).not.toBeNull();

    await mounted.rerender(<AccountDeletionPanel erasure={ERASURE_PENDING} graceDays={30} />);
    expect(q('[data-fancy-compliance="account-deletion"] [role="status"]')).toBe(live);
    expect(live!.textContent).toContain(DEFAULT_MESSAGES["fancy-compliance.erasure.state.pending"]);
  });

  it("makes the button that deletes look different, and only that one", async () => {
    const danger = (name: string) => DANGER_ACTION_CLASS.split(" ").every((cls) => action(name)!.className.split(" ").includes(cls));
    const mounted = await mount(<AccountDeletionPanel erasure={null} graceDays={30} />);
    expect(danger("erasure-request")).toBe(false);
    await click(action("erasure-request"));
    expect(danger("erasure-confirm")).toBe(true);
    expect(danger("erasure-keep")).toBe(false);
    // Ours replaces the kit's red background, rather than competing with it.
    expect(action("erasure-confirm")!.className).not.toMatch(/bg-red-/);
    await mounted.unmount();

    // With no confirm step, the first button is the one that deletes.
    await mount(<AccountDeletionPanel erasure={null} graceDays={30} pendingMode={false} />);
    expect(danger("erasure-request")).toBe(true);
  });
});
