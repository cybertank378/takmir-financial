import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import CurrencyField, {
  formatRupiahInput,
  parseRupiahInput,
} from "./CurrencyField";

describe("CurrencyField", () => {
  it("formats integer Rupiah values with Indonesian thousand separators", () => {
    expect(formatRupiahInput(1000000)).toBe("Rp 1.000.000");
    expect(formatRupiahInput(0)).toBe("Rp 0");
    expect(formatRupiahInput(null)).toBe("");
  });

  it("rejects negative numbers and strips decimal/float parts to return clean integers", () => {
    expect(parseRupiahInput("-5000")).toBe("REJECT_NEGATIVE");
    expect(parseRupiahInput("100.50")).toBe(100);
    expect(parseRupiahInput("100,75")).toBe(100);
    expect(parseRupiahInput("Rp 1.250.000")).toBe(1250000);
    expect(parseRupiahInput("999999999999999999999")).toBeNull();
  });

  it("renders with tabular-nums and emits clean integer values on change", () => {
    const onChangeSpy = vi.fn();

    function ControlledWrapper() {
      const [amount, setAmount] = useState<number | null>(50000);
      return (
        <CurrencyField
          label="Nominal Infaq"
          value={amount}
          onChange={(next) => {
            setAmount(next);
            onChangeSpy(next);
          }}
        />
      );
    }

    render(<ControlledWrapper />);

    const input = screen.getByLabelText("Nominal Infaq") as HTMLInputElement;
    expect(input.value).toBe("Rp 50.000");
    expect(input.className).toContain("tabular-nums");

    fireEvent.change(input, { target: { value: "1000000" } });
    expect(onChangeSpy).toHaveBeenLastCalledWith(1000000);
    expect(input.value).toBe("Rp 1.000.000");

    // Attempt negative input -> rejected, value remains 1.000.000
    fireEvent.change(input, { target: { value: "-25000" } });
    expect(input.value).toBe("Rp 1.000.000");

    // Attempt float input -> truncated to integer 2500
    fireEvent.change(input, { target: { value: "2500.75" } });
    expect(onChangeSpy).toHaveBeenLastCalledWith(2500);
    expect(input.value).toBe("Rp 2.500");

    // Empty input & non-digit input -> null
    fireEvent.change(input, { target: { value: "" } });
    expect(onChangeSpy).toHaveBeenLastCalledWith(null);
    fireEvent.change(input, { target: { value: "abc" } });
    expect(onChangeSpy).toHaveBeenLastCalledWith(null);
  });

  it("clamps to maxAmount and renders error/helperText states", () => {
    // Arrange
    const onChangeSpy = vi.fn();

    // Act
    render(
      <CurrencyField
        label="Batas Maksimal"
        value={100}
        maxAmount={500000}
        error="Nominal melebihi batas"
        required
        onChange={onChangeSpy}
      />,
    );

    const input = screen.getByLabelText(/Batas Maksimal/) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "900000" } });

    // Assert
    expect(onChangeSpy).toHaveBeenLastCalledWith(500000);
    expect(screen.getByText("Nominal melebihi batas")).toBeTruthy();

    render(
      <CurrencyField
        label="Dengan Bantuan"
        helperText="Masukkan angka bulat"
        disabled
      />,
    );
    expect(screen.getByText("Masukkan angka bulat")).toBeTruthy();
  });
});
