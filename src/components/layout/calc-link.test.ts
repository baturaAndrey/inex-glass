import { describe, expect, it } from "vitest";
import { UPLOAD_ANCHOR } from "@/components/how-to-order/copy";
import { SANTEH_PATH, SANTEH_SHOWER_PATH } from "@/lib/santeh/contract";
import { calcHref, quizHref, quizSrc } from "./calc-link";

describe("quizSrc", () => {
  it("keeps trackable paths as they are", () => {
    expect(quizSrc("/")).toBe("/");
    expect(quizSrc("/zakalennoe-steklo/")).toBe("/zakalennoe-steklo/");
    // Whole-segment match only: `/zakazy` is a regular page.
    expect(quizSrc("/zakazy/")).toBe("/zakazy/");
  });

  it("strips the order token from /zakaz/<token>/", () => {
    expect(quizSrc("/zakaz/test-token/")).toBe("/zakaz/");
    expect(quizSrc("/zakaz/test-token")).toBe("/zakaz/");
    expect(quizSrc("/ZAKAZ/Secret-Token/")).toBe("/zakaz/");
    expect(quizSrc("/zakaz")).toBe("/zakaz/");
  });

  it("strips nested admin paths", () => {
    expect(quizSrc("/admin/collections/leads/42")).toBe("/admin/");
  });
});

describe("quizHref", () => {
  it("encodes the current path as src", () => {
    expect(quizHref("/zakalennoe-steklo/")).toBe(
      "/raschet-stoimosti/?src=%2Fzakalennoe-steklo%2F",
    );
  });

  it("never leaks the order token", () => {
    const href = quizHref("/zakaz/test-token/");
    expect(href).toBe("/raschet-stoimosti/?src=%2Fzakaz%2F");
    expect(href).not.toContain("test-token");
  });
});

describe("calcHref", () => {
  it.each([SANTEH_PATH, SANTEH_SHOWER_PATH])("%s: the form of the page, not the quiz", (path) => {
    expect(calcHref(path)).toBe(`#${UPLOAD_ANCHOR}`);
    expect(calcHref(path.slice(0, -1))).toBe(`#${UPLOAD_ANCHOR}`);
  });

  it.each([
    "/",
    "/dushevye-peregorodki/",
    "/zakaz/test-token/",
    "/raschet-stoimosti/",
    `${SANTEH_PATH}other/`,
  ])("%s: the quiz, as before", (path) => {
    expect(calcHref(path)).toBe(quizHref(path));
  });
});
