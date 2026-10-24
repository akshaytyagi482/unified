import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import Club from "../models/Club.js";
import { newClubSubdocumentId } from "../lib/clubIds.js";

describe("community subdocument IDs", () => {
  it("uses ObjectIds for Mongo-backed posts, replies, and fan art", () => {
    const club = new Club({
      slug: "id-test",
      name: "ID test",
      threads: [{
        _id: newClubSubdocumentId(true, "th_"),
        body: "post",
        replies: [{ _id: newClubSubdocumentId(true, "re_"), body: "reply" }],
      }],
      fanArt: [{ _id: newClubSubdocumentId(true, "fa_"), image: "https://example.com/image.png" }],
    });

    expect(club.validateSync()).toBeUndefined();
    expect(club.threads[0]._id).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(club.threads[0].replies[0]._id).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(club.fanArt[0]._id).toBeInstanceOf(mongoose.Types.ObjectId);
  });

  it("keeps readable prefixed IDs in the in-memory fallback", () => {
    expect(newClubSubdocumentId(false, "th_")).toMatch(/^th_[a-z0-9]+$/);
  });
});
