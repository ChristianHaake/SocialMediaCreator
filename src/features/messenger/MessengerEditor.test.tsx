import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useState, type Dispatch, type SetStateAction } from "react";
import { fieldLimits } from "../../domain/constraints";
import { defaultMessenger, type MessengerState } from "../../domain/types";
import { LocaleProvider } from "../../i18n";
import { MessengerEditor, type MessageDraft } from "./MessengerEditor";

function EditorHarness({ value, onChange }: { value: MessengerState; onChange: Dispatch<SetStateAction<MessengerState>> }) {
  const [draft, setDraft] = useState<MessageDraft>({ senderId: defaultMessenger.profiles[0].id,
    text: "", timestamp: "10:00", seen: false });
  return <LocaleProvider><MessengerEditor value={value} images={{}} onChange={onChange}
    onImageError={() => undefined} onProfileImageChange={() => undefined}
    draft={draft} onDraftChange={setDraft} /></LocaleProvider>;
}

function renderEditor(value: MessengerState) {
  const onChange = vi.fn();
  render(<EditorHarness value={value} onChange={onChange} />);
  return onChange;
}

describe("MessengerEditor", () => {
  it("does not allow adding messages beyond the domain limit", () => {
    const value: MessengerState = {
      ...defaultMessenger,
      messages: Array.from(
        { length: fieldLimits.messenger.messages },
        (_, index) => ({
          ...defaultMessenger.messages[0],
          id: `message-${index}`,
        }),
      ),
    };
    const onChange = renderEditor(value);

    fireEvent.change(
      screen.getByRole("textbox", {
        name: /message text|nachrichtentext/i,
      }),
      {
      target: { value: "Noch eine Nachricht" },
      },
    );
    fireEvent.click(
      screen.getByRole("button", { name: /add|hinzufügen/i }),
    );

    expect(
      screen.getByRole("button", { name: /add|hinzufügen/i }),
    ).toBeDisabled();
    expect(
      screen.getByText(/maximum of 200 messages|maximal 200 nachrichten/i),
    ).toBeVisible();
    expect(onChange).not.toHaveBeenCalled();
  }, 15_000);

  it("sends from a current profile after the profiles were replaced", () => {
    const onChange = vi.fn();
    const editor = (value: MessengerState) => <EditorHarness value={value} onChange={onChange} />;
    const { container, rerender } = render(editor(defaultMessenger));
    // A loaded project brings profiles with other ids.
    const loaded: MessengerState = {
      ...defaultMessenger,
      profiles: defaultMessenger.profiles.map((profile, index) => ({
        ...profile,
        id: `loaded-${index}`,
      })) as MessengerState["profiles"],
    };
    rerender(editor(loaded));

    const composer = within(
      container.querySelector<HTMLElement>(".message-composer")!,
    );
    fireEvent.change(
      composer.getByPlaceholderText(
        /what should the message say|was soll in der nachricht stehen/i,
      ),
      { target: { value: "Hallo" } },
    );
    fireEvent.click(composer.getByRole("button", { name: /add|hinzufügen/i }));

    const next = onChange.mock.calls[0][0](loaded) as MessengerState;
    expect(next.messages.at(-1)?.senderId).toBe("loaded-0");
  });
});
