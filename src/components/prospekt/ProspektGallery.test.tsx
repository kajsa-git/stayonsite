import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProspektGallery } from "./ProspektGallery";

const images = Array.from({ length: 13 }, (_, i) => `/photo-${i + 1}.webp`);

describe("ProspektGallery", () => {
  beforeEach(() => {
    // Embla använder webbläsar-API:er som saknas i jsdom.
    vi.stubGlobal("matchMedia", vi.fn());
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("visar alla 13 bilder i ordning när besökaren klickar på +6", () => {
    const { container } = render(<ProspektGallery images={images} lang="en" />);
    expect(container.querySelectorAll("img")).toHaveLength(7);

    fireEvent.click(screen.getByText("+6"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("+6")).not.toBeInTheDocument();
    expect(screen.getAllByRole("img").map(img => img.getAttribute("src"))).toEqual(images);
  });

  it.each([7, 13])("förstorar bild %i efter att alla bilder visats", (number) => {
    render(<ProspektGallery images={images} lang="en" />);
    fireEvent.click(screen.getByText("+6"));
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^Enlarge photo ${number}/13`) }));

    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText(`${number} / 13`)).toBeInTheDocument();
    expect(dialog.getByAltText(`Photo ${number}`)).toHaveAttribute("src", images[number - 1]);
  });

  it("förstorar sjunde bilden direkt när det bara finns sju bilder", () => {
    render(<ProspektGallery images={images.slice(0, 7)} />);
    expect(screen.queryByText(/^\+\d+/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Förstora bild 7\/7/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("7 / 7");
  });
});
