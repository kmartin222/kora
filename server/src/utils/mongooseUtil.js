// Repositories return plain JSON-safe objects, never live Mongoose
// documents or ObjectId/Date instances — this keeps services and the
// in-memory test repositories interchangeable with the real ones.
export function toPlain(doc) {
  if (!doc) return null;
  const obj = JSON.parse(JSON.stringify(doc));
  if (obj._id) {
    obj.id = obj._id;
    delete obj._id;
  }
  delete obj.__v;
  return obj;
}

export function toPlainList(docs) {
  return (docs || []).map(toPlain);
}
