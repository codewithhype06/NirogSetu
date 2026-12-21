function removePrivateFields(_doc, ret) {
  delete ret.passwordHash;
  delete ret.sessionVersion;
  return ret;
}

export const commonSchemaOptions = {
  timestamps: true,
  strict: true,
  toJSON: { transform: removePrivateFields },
  toObject: { transform: removePrivateFields },
};
