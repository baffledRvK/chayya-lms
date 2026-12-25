// A draft lives in the current editor. Never queue a final submission.
export function draftBuffer(initial, version, write, update) {
  let value = initial,
    saved = initial,
    writer,
    lastError,
    retry;
  const dirty = () => value !== saved || !!writer || retry !== undefined;
  const status = () =>
    update({ dirty: dirty(), version, error: lastError, blank: !value.trim() });
  const flush = () => {
    if (writer) return writer;
    if (value === saved && retry === undefined) {
      lastError = null;
      status();
      return Promise.resolve(version);
    }
    writer = Promise.resolve()
      .then(async () => {
        // If the connection broke after the server committed, replay the same version first.
        while (retry !== undefined || value !== saved) {
          const next = retry ?? value;
          if (!next.trim())
            throw Object.assign(
              Error(
                "Add text or discard your changes. The previous draft is still saved.",
              ),
              { status: 400 },
            );
          try {
            await write(next, version);
          } catch (e) {
            if (!e.status || e.status >= 500) retry = next;
            throw e;
          }
          retry = undefined;
          saved = next;
          version++;
          lastError = null;
        }
        return version;
      })
      .catch((e) => {
        lastError = e;
        throw e;
      })
      .finally(() => {
        writer = undefined;
        status();
      });
    return writer;
  };
  return {
    set(text) {
      value = text;
      lastError = null;
      status();
    },
    flush,
    dirty,
    canRetry: () =>
      !!lastError && (!lastError.status || lastError.status >= 500),
    saving: () => !!writer,
  };
}
