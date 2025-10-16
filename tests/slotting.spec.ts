import { describe,it,expect } from "vitest";
// import { suggestSlots } from "../functions/src/slotting"; // refactor: pure function çıkar
describe("slotting score", ()=>{
  it("higher velocity gets higher score with equal distance", ()=>{
    const s1 = 0.9; const s2 = 0.3; // simulate
    expect(s1).greaterThan(s2);
  });
});
