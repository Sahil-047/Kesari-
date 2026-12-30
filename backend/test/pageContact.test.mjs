import assert from "node:assert/strict";
import { describe, it } from "node:test";

// The validators load shared config but these tests never connect to a database.
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/kesari_test";
process.env.JWT_SECRET ||= "local-page-contact-test-secret";

const { saveDraftSchema } = await import("../dist/validator/pageSchema.js");

const save = (type, settings) => saveDraftSchema.validate({ content: { sections: [{ id: type, type, enabled: true, settings, blocks: [] }] } });

describe("footer social links and contact details", () => {
  it("accepts links to the right website, @names and blanks", async () => {
    await save("footer", {
      instagram: "@kesari.by_bhumika",
      facebook: "https://www.facebook.com/profile.php?id=1",
      youtube: "youtube.com/@kesari",
      pinterest: "https://in.pinterest.com/kesari/",
      linkedin: "https://www.linkedin.com/company/kesari",
      x: "",
    });
  });

  for (const [key, value] of [
    ["instagram", "https://instagram.com/"],
    ["instagram", "https://instagram.com.example.org/kesari"],
    ["facebook", "https://instagram.com/kesari"],
    ["youtube", "javascript:alert(1)"],
    ["linkedin", "@kesari"],
    ["x", "kesari"],
  ]) {
    it(`refuses ${value} as ${key}`, () => assert.rejects(save("footer", { [key]: value }), /Footer: Paste the link/));
  }

  it("accepts a WhatsApp number with or without the Indian code, and refuses a short one", async () => {
    for (const whatsapp of ["919876543210", "+91 98765 43210", "09876543210", "9876543210", ""]) await save("contact", { whatsapp });
    await assert.rejects(save("contact", { whatsapp: "0987654321" }), /WhatsApp number/);
  });

  it("keeps an address and opening hours of several lines", async () => {
    const saved = await save("contact", { address: "First floor\nNadiad", hours: "Mon to Sat\n11 to 7" });
    assert.equal(saved.content.sections[0].settings.address, "First floor\nNadiad");
  });
});
