import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MovieCard } from "./movie-card";

const base = {
  id: "m1",
  title: "Filme",
  image_url: null as string | null,
  favorite: false,
  rewatch: false,
  metadata: { year: 2020, tmdb_rating: 7.8 },
  score: null as number | null,
};

describe("MovieCard", () => {
  it("sem pôster mostra placeholder e nota do TMDB", () => {
    render(<MovieCard movie={base} />);
    expect(screen.getByTestId("poster-placeholder")).toBeInTheDocument();
    expect(screen.getByText("TMDB 7,8")).toBeInTheDocument();
    expect(screen.getByText("2020")).toBeInTheDocument();
  });

  it("com nota do espaço mostra a nota de vocês", () => {
    render(<MovieCard movie={{ ...base, score: 4.5 }} />);
    expect(screen.getByText("4,5")).toBeInTheDocument();
    expect(screen.queryByText("TMDB 7,8")).toBeNull();
  });
});
