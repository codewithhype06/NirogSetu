function removePrivateFields(_doc, ret) {
  delete ret.passwordHash;
  delete ret.sessionVersion;
  if (ret.fileStorage && typeof ret.fileStorage === 'object') {
    delete ret.fileStorage.storageKey;
    delete ret.fileStorage.sha256;
  }
  return ret;
}

export const commonSchemaOptions = {
  timestamps: true,
  strict: true,
  toJSON: { transform: removePrivateFields },
  toObject: { transform: removePrivateFields },
};
