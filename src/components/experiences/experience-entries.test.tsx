import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/actions/entries", () => ({ addEntry: vi.fn(), deleteEntry: vi.fn() }));
vi.mock("@/actions/ratings", () => ({ saveRating: vi.fn() }));

import { AddEntry } from "@/components/entries/add-entry";
import { EntryList } from "@/components/entries/entry-list";
import { ExperienceRating } from "./experience-rating";

describe("experiência sem registros", () => {
  it("estado vazio, botão de marcar como feito e sem botão de nota", () => {
    render(
      <>
        <AddEntry kind="experience" itemId="e1" today="2026-12-07" />
        <EntryList kind="experience" itemId="e1" entries={[]} />
        <ExperienceRating status="want" itemId="e1" doneCount={0} ratings={[]} pendingAuthors={[]} members={[]} />
      </>,
    );
    expect(screen.getByText("Ainda não fizeram")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Marcar como feito" })).toBeInTheDocument();
    expect(screen.getByText("Marque como feito para dar nota")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /avaliar|nota/i })).toBeNull();
  });
});
