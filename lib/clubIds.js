import mongoose from "mongoose";

/**
 * Embedded Club subdocuments use Mongoose's default ObjectId `_id` in Mongo.
 * The in-memory fallback has no schema, so it can keep its readable prefixed IDs.
 */
export function newClubSubdocumentId(persisted, prefix) {
  return persisted
    ? new mongoose.Types.ObjectId()
    : `${prefix}${Math.random().toString(36).slice(2, 9)}`;
}
