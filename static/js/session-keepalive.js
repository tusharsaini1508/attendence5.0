(function () {
  const refreshMeta = document.querySelector('meta[name="session-refresh-url"]');
  const intervalMeta = document.querySelector('meta[name="session-refresh-seconds"]');
  const refreshUrl = refreshMeta ? refreshMeta.getAttribute("content") : "";
  const refreshSeconds = Number(intervalMeta ? intervalMeta.getAttribute("content") : 0);

  if (!refreshUrl || !Number.isFinite(refreshSeconds) || refreshSeconds <= 0) {
    return;
  }

  let inFlight = false;
  let timerId = null;

  function updateCsrfToken(token) {
    if (!token) {
      return;
    }
    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta) {
      meta.setAttribute("content", token);
    }
    document.querySelectorAll('input[name="_csrf_token"]').forEach((input) => {
      if (input.value !== token) {
        input.value = token;
      }
    });
  }

  function schedule() {
    if (timerId) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(ping, Math.max(10, refreshSeconds * 1000));
  }

  async function ping() {
    if (inFlight) {
      schedule();
      return;
    }
    inFlight = true;
    try {
      const response = await fetch(refreshUrl, {
        method: "GET",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        window.location.href = "/login";
        return;
      }
      const data = await response.json();
      if (data && data.ok && data.csrf_token) {
        updateCsrfToken(data.csrf_token);
      }
    } catch (error) {
      // Best effort only.
    } finally {
      inFlight = false;
      schedule();
    }
  }

  schedule();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      ping();
    }
  });
})();
