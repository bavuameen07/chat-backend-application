import mongoose from 'mongoose';

export const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

export const toObjectId = (value) => new mongoose.Types.ObjectId(value);

export const sameId = (a, b) => {
  if (!a || !b) return false;
  return String(a) === String(b);
};
