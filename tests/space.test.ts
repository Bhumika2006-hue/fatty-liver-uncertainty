import { describe, expect, it } from "vitest";
import { spaceAppUrl } from "../src/lib/space";

describe("spaceAppUrl", () => {
  it("works from the Space page address or the app address", () => {
    expect(spaceAppUrl("https://huggingface.co/spaces/Some_User/liver.demo")).toBe("https://some-user-liver-demo.hf.space");
    expect(spaceAppUrl("https://some-user-liver-demo.hf.space/")).toBe("https://some-user-liver-demo.hf.space");
  });
  it("refuses other addresses", () => {
    expect(spaceAppUrl("https://example.com/spaces/a/b")).toBeNull();
    expect(spaceAppUrl("https://huggingface.co/a/b")).toBeNull();
  });
});
